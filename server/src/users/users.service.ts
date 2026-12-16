import { Injectable } from '@nestjs/common'
import { ApiError, ERR } from '../common/api-error'
import type { Article, ArticleListItem, HistoryItem, Me } from '../common/models'
import { firstChar } from '../common/serial'
import type { AuthUser } from '../auth/user.types'
import { toAuthUser, toMe, type UserRow } from '../auth/user.types'
import { ContentService } from '../content/content.service'
import { DatabaseService } from '../database/database.service'

@Injectable()
export class UsersService {
  constructor(
    private readonly db: DatabaseService,
    private readonly content: ContentService
  ) {}

  getMe(user: AuthUser): Me {
    return toMe(user)
  }

  updateMe(user: AuthUser, patch: { nickname?: string; avatar?: string }): Me {
    const row = this.db.get<UserRow>('SELECT * FROM users WHERE id = ?', user.id)
    if (!row) throw new ApiError(ERR.UNAUTHORIZED, '登录已失效，请重新登录')

    let nickname = row.nickname
    if (patch.nickname !== undefined) {
      const trimmed = patch.nickname.trim()
      if (!trimmed) throw new ApiError(ERR.INVALID, '昵称不能为空')
      nickname = trimmed
    }
    const avatar = patch.avatar !== undefined ? patch.avatar : row.avatar

    const oldFirst = firstChar(row.nickname)
    const seal =
      row.seal === '游' || row.seal === '香' || row.seal === oldFirst
        ? firstChar(nickname, row.seal)
        : row.seal

    this.db.run(
      'UPDATE users SET nickname = ?, avatar = ?, seal = ? WHERE id = ?',
      nickname,
      avatar,
      seal,
      user.id
    )
    const updated = this.db.get<UserRow>('SELECT * FROM users WHERE id = ?', user.id)
    if (!updated) throw new ApiError(ERR.INTERNAL, '用户资料更新失败')
    return toMe(toAuthUser(updated))
  }

  /* ------------------------------ 收藏 ------------------------------ */

  listCollections(user: AuthUser): ArticleListItem[] {
    const ids = this.db
      .all<{ article_id: string }>(
        `SELECT article_id FROM collections
          WHERE user_id = ?
          ORDER BY created_at ASC, rowid ASC`,
        user.id
      )
      .map((row) => row.article_id)
    return ids
      .map((id) => this.content.findCulture(id))
      .filter((article): article is Article => article !== null)
      .map((article) => this.toListItem(article))
  }

  addCollection(user: AuthUser, articleId: string): { collected: boolean; total: number } {
    const article = this.content.findCulture(articleId)
    if (!article) throw new ApiError(ERR.NOT_FOUND, '内容不存在或已下线')
    this.db.run(
      `INSERT OR IGNORE INTO collections (user_id, article_id, created_at)
       VALUES (?, ?, ?)`,
      user.id,
      articleId,
      new Date().toISOString()
    )
    return { collected: true, total: this.collectionCount(user.id) }
  }

  removeCollection(user: AuthUser, articleId: string): { collected: boolean; total: number } {
    const article = this.content.findCulture(articleId)
    if (!article) throw new ApiError(ERR.NOT_FOUND, '内容不存在或已下线')
    this.db.run('DELETE FROM collections WHERE user_id = ? AND article_id = ?', user.id, articleId)
    return { collected: false, total: this.collectionCount(user.id) }
  }

  private collectionCount(userId: string): number {
    return (
      this.db.get<{ n: number }>('SELECT COUNT(*) AS n FROM collections WHERE user_id = ?', userId)
        ?.n ?? 0
    )
  }

  /* ------------------------------ 浏览记录 ------------------------------ */

  listHistory(user: AuthUser): HistoryItem[] {
    return this.db.all<HistoryItem>(
      `SELECT h.article_id AS id, a.title AS title, a.tag AS tag, h.viewed_at AS at
         FROM view_history h
         JOIN articles a ON a.id = h.article_id
        WHERE h.user_id = ?
        ORDER BY h.viewed_at DESC
        LIMIT 30`,
      user.id
    )
  }

  recordView(user: AuthUser, articleId: string): { ok: boolean } {
    const article = this.content.findCulture(articleId)
    if (!article) return { ok: false }
    this.db.transaction(() => {
      this.db.run(
        `INSERT INTO view_history (user_id, article_id, viewed_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id, article_id) DO UPDATE SET viewed_at = excluded.viewed_at`,
        user.id,
        articleId,
        new Date().toISOString()
      )
      // 和前端 mock 一样只留最近 30 条
      this.db.run(
        `DELETE FROM view_history
          WHERE user_id = ?
            AND article_id NOT IN (
              SELECT article_id FROM view_history
               WHERE user_id = ?
               ORDER BY viewed_at DESC
               LIMIT 30
            )`,
        user.id,
        user.id
      )
    })
    return { ok: true }
  }

  /* ------------------------------ 城市偏好与清理 ------------------------------ */

  setCityPreference(
    user: AuthUser,
    pref: { currentCityId?: number | null; selectionSource: 'location' | 'manual' | 'default' }
  ): { ok: boolean } {
    const cityId = pref.currentCityId ?? null
    if (cityId !== null) {
      const city = this.db.get<{ name: string }>('SELECT name FROM cities WHERE id = ?', cityId)
      if (!city) throw new ApiError(ERR.INVALID, '城市不存在')
      this.db.run('UPDATE users SET city_name = ? WHERE id = ?', city.name, user.id)
    }
    this.db.run(
      `INSERT INTO city_preferences (user_id, current_city_id, selection_source, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         current_city_id = excluded.current_city_id,
         selection_source = excluded.selection_source,
         updated_at = excluded.updated_at`,
      user.id,
      cityId,
      pref.selectionSource,
      new Date().toISOString()
    )
    return { ok: true }
  }

  /** 与前端「清除本地记录」一致：收藏、浏览记录、问答历史、AI 反馈 */
  clearRecords(user: AuthUser): { ok: boolean } {
    this.db.transaction(() => {
      this.db.run('DELETE FROM collections WHERE user_id = ?', user.id)
      this.db.run('DELETE FROM view_history WHERE user_id = ?', user.id)
      this.db.run('DELETE FROM conversations WHERE user_id = ?', user.id)
      this.db.run('DELETE FROM ai_feedback WHERE user_id = ?', user.id)
    })
    return { ok: true }
  }

  private toListItem(a: Article): ArticleListItem {
    return {
      id: a.id,
      title: a.title,
      tag: a.tag,
      categoryId: a.categoryId,
      cityId: a.cityId,
      excerpt: a.excerpt,
      minutes: a.minutes,
      illo: a.illo,
      tone: a.tone,
      mark: a.mark,
      publishedAt: a.publishedAt,
      collections: a.collections
    }
  }
}
