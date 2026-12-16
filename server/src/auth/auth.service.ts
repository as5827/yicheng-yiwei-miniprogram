import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { createHash } from 'node:crypto'
import { ApiError, ERR } from '../common/api-error'
import type { Me } from '../common/models'
import { firstChar, normalizeSerial, userSerial } from '../common/serial'
import { DatabaseService } from '../database/database.service'
import type { LoginDto } from './auth.dto'
import { toAuthUser, toMe, type AuthUser, type UserRow } from './user.types'

export interface LoginResult {
  token: string
  user: Me
}

const GUEST_ID_RE = /^[A-Za-z0-9_-]{1,64}$/

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService
  ) {}

  /* ------------------------------ 身份解析 ------------------------------ */

  async verifyToken(token: string): Promise<AuthUser> {
    let payload: { sub?: string }
    try {
      payload = await this.jwt.verifyAsync<{ sub?: string }>(token)
    } catch {
      throw new ApiError(ERR.UNAUTHORIZED, '登录已失效，请重新登录')
    }
    if (!payload?.sub) throw new ApiError(ERR.UNAUTHORIZED, '登录已失效，请重新登录')
    const row = this.db.get<UserRow>('SELECT * FROM users WHERE id = ?', payload.sub)
    if (!row) throw new ApiError(ERR.UNAUTHORIZED, '登录已失效，请重新登录')
    return toAuthUser(row)
  }

  /**
   * 游客标识就是前端设备 ID（x-guest-id）。
   * 第一次见到设备时建一条游客用户，后续收藏、浏览记录都挂在这条用户下。
   */
  async ensureGuest(rawGuestId: string): Promise<AuthUser> {
    const guestId = rawGuestId.trim()
    if (!GUEST_ID_RE.test(guestId)) {
      throw new ApiError(ERR.INVALID, '游客标识不合法')
    }
    const existing = this.db.get<UserRow>('SELECT * FROM users WHERE id = ?', guestId)
    if (existing) {
      // 游客标识撞上已注册账号时不能当游客放行，否则等于绕过登录
      if (existing.is_guest !== 1) {
        throw new ApiError(ERR.UNAUTHORIZED, '该游客标识已被注册账号占用，请使用登录凭证')
      }
      return toAuthUser(existing)
    }

    const now = new Date().toISOString()
    const serial = this.pickGuestSerial(guestId)
    this.db.transaction(() => {
      this.db.run(
        `INSERT INTO users
          (id, nickname, avatar, is_guest, serial, city_name, seal, platform, platform_id,
           joined_at, created_at)
         VALUES (?, '游客', '', 1, ?, '', '游', NULL, NULL, NULL, ?)`,
        guestId,
        serial,
        now
      )
    })
    const row = this.db.get<UserRow>('SELECT * FROM users WHERE id = ?', guestId)
    if (!row) throw new ApiError(ERR.INTERNAL, '游客身份创建失败')
    return toAuthUser(row)
  }

  /* ------------------------------ 登录 ------------------------------ */

  async login(dto: LoginDto, guestId?: string): Promise<LoginResult> {
    if (dto.platform === 'dev') return this.devLogin(dto, guestId)
    if (dto.platform === 'weixin') return this.weixinLogin(dto, guestId)
    if (dto.platform === 'alipay') {
      throw new ApiError(ERR.SERVICE_UNAVAILABLE, '支付宝登录暂未接入，可先使用游客身份')
    }
    throw new ApiError(ERR.INVALID, '不支持的登录方式')
  }

  private async devLogin(dto: LoginDto, guestId?: string): Promise<LoginResult> {
    if (process.env.NODE_ENV === 'production') {
      throw new ApiError(ERR.FORBIDDEN, '生产环境已关闭演示登录')
    }
    const code = dto.code.trim()
    if (!code) throw new ApiError(ERR.INVALID, '缺少登录凭证')

    const serial = normalizeSerial(code)
    const candidate = this.db.get<UserRow>(
      'SELECT * FROM users WHERE id = ? OR serial = ? LIMIT 1',
      code,
      serial || code
    )
    if (candidate) {
      if (candidate.is_guest === 1) {
        return this.loginWithPlatform('dev', `guest:${candidate.id}`, dto.nickname, candidate.id)
      }
      return this.issueToken(candidate)
    }
    return this.loginWithPlatform('dev', code, dto.nickname, guestId)
  }

  private async weixinLogin(dto: LoginDto, guestId?: string): Promise<LoginResult> {
    const appid = process.env.WECHAT_APPID?.trim()
    const secret = process.env.WECHAT_SECRET?.trim()
    if (!appid || !secret) {
      throw new ApiError(ERR.SERVICE_UNAVAILABLE, '微信登录未配置（WECHAT_APPID / WECHAT_SECRET）')
    }
    const code = dto.code.trim()
    if (!code) throw new ApiError(ERR.INVALID, '缺少微信登录凭证')

    const url = new URL('https://api.weixin.qq.com/sns/jscode2session')
    url.searchParams.set('appid', appid)
    url.searchParams.set('secret', secret)
    url.searchParams.set('js_code', code)
    url.searchParams.set('grant_type', 'authorization_code')

    let data: { openid?: string; errcode?: number; errmsg?: string }
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
      data = (await res.json()) as typeof data
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
    } catch (e) {
      this.logger.warn(
        `微信 jscode2session 请求失败：${e instanceof Error ? e.message : String(e)}`
      )
      throw new ApiError(ERR.SERVICE_UNAVAILABLE, '微信登录服务暂时不可用')
    }
    if (data.errcode || !data.openid) {
      this.logger.warn(
        `微信 jscode2session 返回错误：${data.errcode ?? 'unknown'} ${data.errmsg ?? ''}`
      )
      throw new ApiError(ERR.UNAUTHORIZED, '微信登录凭证无效或已过期')
    }
    return this.loginWithPlatform('weixin', data.openid, dto.nickname, guestId)
  }

  /**
   * 已有平台身份 → 直接登录；
   * 否则如果带着游客身份，就把这条游客用户升级为正式账号（收藏、好友、群聊全部保留）；
   * 都没有才新建账号。
   */
  private async loginWithPlatform(
    platform: string,
    platformId: string,
    rawNickname: string | undefined,
    guestId?: string
  ): Promise<LoginResult> {
    const existing = this.db.get<UserRow>(
      'SELECT * FROM users WHERE platform = ? AND platform_id = ?',
      platform,
      platformId
    )
    if (existing) return this.issueToken(existing)

    const defaultNickname = platform === 'weixin' ? '微信用户' : '香友'
    const wanted = rawNickname?.trim()
    const nickname = wanted && wanted !== '游客' ? wanted : defaultNickname

    const guest =
      guestId?.trim() && GUEST_ID_RE.test(guestId.trim())
        ? this.db.get<UserRow>('SELECT * FROM users WHERE id = ?', guestId.trim())
        : undefined

    if (guest && guest.is_guest === 1) {
      const finalNickname =
        wanted && wanted !== '游客'
          ? wanted
          : guest.nickname !== '游客'
            ? guest.nickname
            : defaultNickname
      const seal =
        guest.seal === '游' || guest.seal === '香' ? firstChar(finalNickname, '香') : guest.seal
      const now = new Date().toISOString()
      this.db.run(
        `UPDATE users
           SET platform = ?, platform_id = ?, is_guest = 0, nickname = ?, seal = ?, joined_at = ?
         WHERE id = ? AND is_guest = 1`,
        platform,
        platformId,
        finalNickname,
        seal,
        now,
        guest.id
      )
      const upgraded = this.db.get<UserRow>('SELECT * FROM users WHERE id = ?', guest.id)
      if (!upgraded) throw new ApiError(ERR.INTERNAL, '账号升级失败')
      return this.issueToken(upgraded)
    }

    const prefix = platform === 'weixin' ? 'wx_' : 'dev_'
    const digest = createHash('sha256').update(platformId).digest('hex')
    let id = `${prefix}${digest.slice(0, 16)}`
    let suffix = 0
    while (this.db.get<{ one: number }>('SELECT 1 AS one FROM users WHERE id = ?', id)) {
      suffix += 1
      id = `${prefix}${digest.slice(0, 12)}_${suffix}`
    }

    const now = new Date().toISOString()
    const serial = this.allocateSerial()
    this.db.run(
      `INSERT INTO users
        (id, nickname, avatar, is_guest, serial, city_name, seal, platform, platform_id,
         joined_at, created_at)
       VALUES (?, ?, '', 0, ?, '', ?, ?, ?, ?, ?)`,
      id,
      nickname,
      serial,
      firstChar(nickname, '香'),
      platform,
      platformId,
      now,
      now
    )
    const created = this.db.get<UserRow>('SELECT * FROM users WHERE id = ?', id)
    if (!created) throw new ApiError(ERR.INTERNAL, '账号创建失败')
    return this.issueToken(created)
  }

  private async issueToken(row: UserRow): Promise<LoginResult> {
    const token = await this.jwt.signAsync({ sub: row.id })
    return { token, user: toMe(toAuthUser(row)) }
  }

  /* ------------------------------ 香友编号 ------------------------------ */

  private pickGuestSerial(guestId: string): string {
    const derived = userSerial(guestId)
    if (!this.serialTaken(derived)) return derived
    return this.allocateSerial()
  }

  private serialTaken(serial: string): boolean {
    return Boolean(
      this.db.get<{ one: number }>('SELECT 1 AS one FROM users WHERE serial = ?', serial)
    )
  }

  /** 注册账号的香友编号：YC-100006 起递增，不重复 */
  private allocateSerial(): string {
    const max = this.db.get<{ max: number | null }>(
      `SELECT MAX(CAST(substr(serial, 4) AS INTEGER)) AS max
         FROM users
        WHERE serial GLOB 'YC-[0-9][0-9][0-9][0-9][0-9][0-9]'`
    )?.max
    let next = (max ?? 99999) + 1
    while (next <= 999999) {
      const serial = `YC-${String(next).padStart(6, '0')}`
      if (!this.serialTaken(serial)) return serial
      next += 1
    }
    throw new ServiceUnavailableException('香友编号已用尽')
  }
}
