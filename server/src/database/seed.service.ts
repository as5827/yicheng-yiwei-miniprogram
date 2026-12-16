import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import fs from 'node:fs'
import path from 'node:path'
import type {
  Article,
  AttractionDetail,
  Category,
  City,
  ChatSession,
  IncensePlaque,
  RouteDetail
} from '../common/models'
import { DatabaseService } from './database.service'

interface ContentSeed {
  categories: Category[]
  cities: City[]
  attractions: AttractionDetail[]
  routes: RouteDetail[]
  articles: Article[]
  knowledge: Array<{
    id: string
    docId: string
    title: string
    source: string
    cityId: number | null
    keywords: string[]
    content: string
  }>
}

interface AiSeed {
  scentStories: Array<{
    title: string
    cityId: number | null
    keywords: string[]
    source: string
    content: string
  }>
  offScopeKeywords: string[]
  seedSessions: ChatSession[]
}

interface SocialSeed {
  users: Array<{
    id: string
    nickname: string
    serial: string
    cityName: string
    seal: string
    isGuest: boolean
  }>
  friends: Array<{ userId: string; friendId: string; daysAgo: number }>
  requests: Array<{
    id: string
    fromId: string
    fromName: string
    fromSerial: string
    toId: string
    toName: string
    toSerial: string
    note: string
    status: 'pending' | 'accepted' | 'rejected'
    createdDaysAgo: number
    handledDaysAgo?: number
  }>
  rooms: Array<{
    id: string
    type: 'single' | 'group'
    name: string
    memberIds: string[]
    ownerId: string
    messages: Array<{
      seq: number
      senderId: string
      senderName: string
      text: string
      minutesAgo: number
    }>
    readSeq: Record<string, number>
  }>
}

/**
 * 首次启动时把与前端 Demo 相同的内容写进数据库。
 *
 * 数据来自 server/seed/*.json，与小程序 src/services/demo-*.ts 的字段和 ID 对齐；
 * 种子只在 meta 里没有 seed 标记时执行一次，重启不会重复插入。
 */
@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name)

  constructor(private readonly db: DatabaseService) {}

  onModuleInit(): void {
    this.seedIfNeeded()
  }

  private seedIfNeeded(): void {
    const seeded = this.db.get<{ value: string }>("SELECT value FROM meta WHERE key = 'seed'")
    if (seeded) return

    const seedDir = path.resolve(__dirname, '..', '..', 'seed')
    const read = <T>(name: string): T => {
      const file = path.join(seedDir, name)
      if (!fs.existsSync(file)) {
        throw new Error(`缺少种子文件：${file}`)
      }
      return JSON.parse(fs.readFileSync(file, 'utf8')) as T
    }
    const content = read<ContentSeed>('content.json')
    const plaques = read<IncensePlaque[]>('plaques.json')
    const ai = read<AiSeed>('ai.json')
    const social = read<SocialSeed>('social.json')
    const now = Date.now()
    const iso = (offsetMs: number) => new Date(now - offsetMs).toISOString()

    this.db.transaction(() => {
      /* ------------------------------ 内容 ------------------------------ */
      content.categories.forEach((c, i) => {
        this.db.run(
          'INSERT OR IGNORE INTO categories (id, name, sort_order) VALUES (?, ?, ?)',
          c.id,
          c.name,
          i
        )
      })

      content.cities.forEach((c) => {
        this.db.run(
          `INSERT OR IGNORE INTO cities
            (id, name, subtitle, intro, tags_json, center_lat, center_lng, enabled)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          c.id,
          c.name,
          c.subtitle,
          c.intro,
          JSON.stringify(c.tags),
          c.center.lat,
          c.center.lng,
          c.enabled ? 1 : 0
        )
      })

      content.attractions.forEach((a) => {
        this.db.run(
          `INSERT OR IGNORE INTO attractions
            (id, city_id, name, brief, area, suggest, sort_order, illo, tone,
             intro_json, address, hours, tips_json, source)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          a.id,
          a.cityId,
          a.name,
          a.brief,
          a.area,
          a.suggest,
          a.order,
          a.illo,
          a.tone,
          JSON.stringify(a.intro ?? []),
          a.address ?? '',
          a.hours ?? '',
          JSON.stringify(a.tips ?? []),
          a.source ?? ''
        )
      })

      content.routes.forEach((r) => {
        this.db.run(
          `INSERT OR IGNORE INTO routes
            (id, city_id, title, duration, stops_json, intro, tips_json, source)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          r.id,
          r.cityId,
          r.title,
          r.duration,
          JSON.stringify(r.stops ?? []),
          r.intro ?? '',
          JSON.stringify(r.tips ?? []),
          r.source ?? ''
        )
      })

      content.articles.forEach((a) => {
        this.db.run(
          `INSERT OR IGNORE INTO articles
            (id, title, tag, category_id, city_id, excerpt, body_json, quote_json, tips_json,
             source, reviewed_at, minutes, illo, tone, mark, published_at, collection_count)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          a.id,
          a.title,
          a.tag,
          a.categoryId,
          a.cityId,
          a.excerpt,
          JSON.stringify(a.body ?? []),
          a.quote ? JSON.stringify(a.quote) : null,
          a.tips ? JSON.stringify(a.tips) : null,
          a.source,
          a.reviewedAt,
          a.minutes,
          a.illo,
          a.tone,
          a.mark,
          a.publishedAt,
          a.collections ?? 0
        )
      })

      content.knowledge.forEach((k, i) => {
        this.db.run(
          `INSERT OR IGNORE INTO knowledge_chunks
            (id, doc_id, title, source, city_id, keywords_json, content, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          k.id,
          k.docId,
          k.title,
          k.source,
          k.cityId,
          JSON.stringify(k.keywords ?? []),
          k.content,
          i
        )
      })

      ai.scentStories.forEach((s, i) => {
        const id = `scent-${i + 1}`
        this.db.run(
          `INSERT OR IGNORE INTO knowledge_chunks
            (id, doc_id, title, source, city_id, keywords_json, content, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          id,
          id,
          s.title,
          s.source,
          s.cityId,
          JSON.stringify(s.keywords ?? []),
          s.content,
          content.knowledge.length + i
        )
      })

      ai.offScopeKeywords.forEach((keyword, i) => {
        this.db.run(
          'INSERT OR IGNORE INTO off_scope_keywords (keyword, sort_order) VALUES (?, ?)',
          keyword,
          i
        )
      })

      /* ------------------------------ 香牌 ------------------------------ */
      plaques.forEach((p, i) => {
        this.db.run(
          `INSERT OR IGNORE INTO plaques
            (uid, city_id, city_name, name, scent, note, story, cover, narration, care,
             unlocks_json, illo, tone, batch, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          p.uid,
          p.cityId,
          p.cityName,
          p.name,
          p.scent,
          p.note,
          p.story ?? null,
          p.cover ?? null,
          p.narration ?? null,
          p.care,
          JSON.stringify(p.unlocks ?? []),
          p.illo,
          p.tone,
          p.batch,
          i
        )
      })

      /* ------------------------------ 用户与好友 ------------------------------ */
      social.users.forEach((u) => {
        this.db.run(
          `INSERT OR IGNORE INTO users
            (id, nickname, avatar, is_guest, serial, city_name, seal, platform, platform_id,
             joined_at, created_at)
           VALUES (?, ?, '', ?, ?, ?, ?, 'dev', ?, ?, ?)`,
          u.id,
          u.nickname,
          u.isGuest ? 1 : 0,
          u.serial,
          u.cityName,
          u.seal,
          u.id,
          '2026-11-30T00:00:00+08:00',
          iso(60 * 86400000)
        )
      })

      social.friends.forEach((f) => {
        this.db.run(
          'INSERT OR IGNORE INTO friendships (user_id, friend_id, added_at) VALUES (?, ?, ?)',
          f.userId,
          f.friendId,
          iso(f.daysAgo * 86400000)
        )
      })

      social.requests.forEach((r) => {
        this.db.run(
          `INSERT OR IGNORE INTO friend_requests
            (id, from_id, to_id, note, status, created_at, handled_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          r.id,
          r.fromId,
          r.toId,
          r.note,
          r.status,
          iso(r.createdDaysAgo * 86400000),
          r.handledDaysAgo === undefined ? null : iso(r.handledDaysAgo * 86400000)
        )
      })

      /* ------------------------------ 会话与消息 ------------------------------ */
      social.rooms.forEach((room) => {
        const last = room.messages[room.messages.length - 1]
        const updatedAt = last ? iso(last.minutesAgo * 60000) : new Date(now).toISOString()
        this.db.run(
          `INSERT OR IGNORE INTO rooms
            (id, type, name, owner_id, last_seq, last_message, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          room.id,
          room.type,
          room.name,
          room.ownerId,
          last?.seq ?? 0,
          last?.text ?? '',
          updatedAt
        )
        room.memberIds.forEach((userId) => {
          this.db.run(
            `INSERT OR IGNORE INTO room_members (room_id, user_id, read_seq, joined_at)
             VALUES (?, ?, ?, ?)`,
            room.id,
            userId,
            room.readSeq[userId] ?? 0,
            iso(30 * 86400000)
          )
        })
        room.messages.forEach((m) => {
          this.db.run(
            `INSERT OR IGNORE INTO messages
              (id, room_id, seq, sender_id, sender_name, text, created_at, state)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'ok')`,
            `m_${room.id}_${m.seq}`,
            room.id,
            m.seq,
            m.senderId,
            m.senderName,
            m.text,
            iso(m.minutesAgo * 60000)
          )
        })
      })

      /* ------------------------------ 问答历史 ------------------------------ */
      social.users.forEach((u) => {
        ai.seedSessions.forEach((s) => {
          this.db.run(
            `INSERT OR IGNORE INTO conversations
              (user_id, id, title, city_id, city_name, updated_at, messages_json)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            u.id,
            s.id,
            s.title,
            s.cityId,
            s.cityName,
            s.updatedAt,
            JSON.stringify(s.messages)
          )
        })
      })

      this.db.run(
        "INSERT OR REPLACE INTO meta (key, value) VALUES ('seed', ?)",
        new Date().toISOString()
      )
    })

    this.logger.log(
      `种子数据已写入：${content.articles.length} 篇文章 / ${content.attractions.length} 个景点 / ` +
        `${content.routes.length} 条路线 / ${plaques.length} 枚香牌 / ${social.users.length} 个演示账号`
    )
  }
}
