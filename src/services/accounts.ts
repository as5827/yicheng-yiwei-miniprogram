/**
 * 本地账号档案（Demo 阶段无后端）。
 *
 * 每个账号一份档案：昵称、头像、手机号、性别、生日、印字印色、编号、注册时间。
 * 演示账号用静态数据做种子；微信登录在本机单独建档（纯前端拿不到 openid，
 * 先用本地固定标识记住「这台设备上的微信账号」，接后端后换成 openid）。
 *
 * 档案表存在设备级存储里（跨账号共用），档案内的字段按账号隔离；
 * 收藏、浏览、会话等业务数据仍按账号分区，不在本表。
 */

import { WECHAT_LOCAL_ID } from '../platform/auth'
import { storage } from '../platform/storage'
import { DEMO_USERS } from './demo-users'

export type AccountKind = 'demo' | 'wechat'
export type AccountSealTone = 'clay' | 'ochre' | 'plum' | 'celadon' | 'ink'

export interface LocalAccount {
  id: string
  kind: AccountKind
  nickname: string
  avatar: string
  phone: string
  gender: string
  birthday: string
  sealChar: string
  sealTone: AccountSealTone
  serial: string
  cityName: string
  seal: string
  joinedAt: string
}

const ACCOUNTS_KEY = 'accounts:v1'
const DEFAULT_TONE: AccountSealTone = 'ochre'

/** 与 platform/auth 同一套 6 位编号派生，保证微信账号编号稳定 */
function serialOf(id: string): string {
  let h = 7
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 1000000
  return `YC-${String(h).padStart(6, '0')}`
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function seedDemo(): LocalAccount[] {
  return DEMO_USERS.map((u) => ({
    id: u.id,
    kind: 'demo' as AccountKind,
    nickname: u.nickname,
    avatar: '',
    phone: '',
    gender: '',
    birthday: '',
    sealChar: u.seal,
    sealTone: DEFAULT_TONE,
    serial: u.serial,
    cityName: u.cityName,
    seal: u.seal,
    joinedAt: '2026-11-30'
  }))
}

function emptyTemplate(id: string): LocalAccount {
  return {
    id,
    kind: 'wechat' as AccountKind,
    nickname: '微信用户',
    avatar: '',
    phone: '',
    gender: '',
    birthday: '',
    sealChar: '香',
    sealTone: DEFAULT_TONE,
    serial: serialOf(id),
    cityName: '',
    seal: '香',
    joinedAt: today()
  }
}

function readAll(): Record<string, LocalAccount> {
  const saved = storage.deviceGet<Record<string, LocalAccount> | null>(ACCOUNTS_KEY, null)
  const table: Record<string, LocalAccount> = {}
  // 演示账号：静态种子打底，已保存的改动覆盖上去
  for (const d of seedDemo()) table[d.id] = { ...d, ...(saved?.[d.id] ?? {}) }
  // 其余账号（微信本地账号等）原样保留
  if (saved) {
    for (const [id, acc] of Object.entries(saved)) {
      if (!table[id]) table[id] = acc
    }
  }
  return table
}

function writeAll(table: Record<string, LocalAccount>) {
  storage.deviceSet(ACCOUNTS_KEY, table)
}

/** 全部可切换账号：演示账号在前，微信本地账号在后（若已建档） */
export function listAccounts(): LocalAccount[] {
  return Object.values(readAll())
}

export function getAccount(id: string): LocalAccount | undefined {
  return readAll()[id]
}

export type AccountPatch = Partial<Omit<LocalAccount, 'id' | 'kind' | 'serial' | 'sealTone'>> & {
  sealTone?: string
}

export function upsertAccount(id: string, patch: AccountPatch): LocalAccount {
  const table = readAll()
  const base = table[id] ?? emptyTemplate(id)
  const { sealTone, ...rest } = patch
  const next: LocalAccount = { ...base, ...rest, id, kind: base.kind, serial: base.serial }
  next.sealTone = isAccountTone(sealTone) ? sealTone : base.sealTone
  table[id] = next
  writeAll(table)
  return next
}

function isAccountTone(value: unknown): value is AccountSealTone {
  return typeof value === 'string' && ['clay', 'ochre', 'plum', 'celadon', 'ink'].includes(value)
}

/** 确保本机微信账号已建档，返回这份档案 */
export function ensureWechatAccount(): LocalAccount {
  const table = readAll()
  if (!table[WECHAT_LOCAL_ID]) {
    table[WECHAT_LOCAL_ID] = emptyTemplate(WECHAT_LOCAL_ID)
    writeAll(table)
  }
  return table[WECHAT_LOCAL_ID]
}
