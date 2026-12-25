import { Injectable, Logger } from '@nestjs/common'
import { randomBytes } from 'node:crypto'
import { ApiError, ERR } from '../common/api-error'
import { parseJson } from '../common/json'
import type { ChatMessageRecord, ChatResult, ChatSession, Source } from '../common/models'
import type { AuthUser } from '../auth/user.types'
import { DatabaseService } from '../database/database.service'
import { AiRateLimiterService } from './ai-rate-limiter.service'
import { AiRetrieverService } from './ai-retriever.service'
import type { SaveConversationDto } from './ai.dto'
import { DifyService } from './dify.service'

interface ConversationRow {
  user_id: string
  id: string
  title: string
  city_id: number | null
  city_name: string
  updated_at: string
  messages_json: string
}

const LOW_ANSWER =
  '这个问题我目前的资料里没有收录，先不乱讲。可以换个更具体的问法，比如某一座城市、某一项非遗或某件器物。'

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name)

  constructor(
    private readonly db: DatabaseService,
    private readonly retriever: AiRetrieverService,
    private readonly rateLimiter: AiRateLimiterService,
    private readonly dify: DifyService
  ) {}

  /* ------------------------------ 问答 ------------------------------ */

  async chat(
    user: AuthUser,
    input: { conversationId?: string; question: string; cityId?: number | null }
  ): Promise<ChatResult> {
    this.rateLimiter.assertAllowed(user.id)

    const question = input.question.trim()
    if (!question) throw new ApiError(ERR.INVALID, '问题不能为空')
    if (question.length > 200) {
      throw new ApiError(ERR.INVALID, '问题太长了，尽量控制在 200 字以内')
    }

    const conversationId = input.conversationId?.trim() || this.newConversationId()
    const cityId = input.cityId ?? null

    const off = this.retriever.findOffScope(question)
    if (off) {
      return {
        conversationId,
        answer:
          `资料里只收了河南的内容，「${off}」不在范围内，我不做跨省对比。` +
          '如果你想了解河南本地的对应内容，我可以接着查。',
        sources: [],
        state: 'offscope',
        debug: { hits: 0, ms: 0 }
      }
    }

    if (this.dify.isEnabled()) {
      try {
        const cityName = cityId
          ? (this.db.get<{ name: string }>('SELECT name FROM cities WHERE id = ?', cityId)?.name ??
            '')
          : ''
        const started = Date.now()
        const result = await this.dify.chat({
          question,
          userId: user.id,
          cityId,
          cityName
        })
        const ms = Date.now() - started
        // 有出处才敢答；Dify 没检索到知识库片段时按资料不足处理
        if (result.answer && result.sources.length > 0) {
          return {
            conversationId,
            answer: result.answer,
            sources: result.sources,
            state: 'ok',
            debug: { hits: result.sources.length, ms }
          }
        }
        return {
          conversationId,
          answer: LOW_ANSWER,
          sources: [],
          state: 'low',
          debug: { hits: 0, ms }
        }
      } catch (e) {
        this.logger.warn(
          `Dify 问答失败，降级到本地检索：${e instanceof Error ? e.message : String(e)}`
        )
      }
    }

    return this.localChat(question, cityId, conversationId)
  }

  private localChat(question: string, cityId: number | null, conversationId: string): ChatResult {
    const started = Date.now()
    const chunks = this.retriever.retrieve(question, cityId)
    const ms = Date.now() - started

    if (chunks.length === 0) {
      return {
        conversationId,
        answer: LOW_ANSWER,
        sources: [],
        state: 'low',
        debug: { hits: 0, ms: 0 }
      }
    }

    const sources: Source[] = chunks.map((chunk, i) => ({
      id: String(i + 1),
      title: chunk.title,
      from: chunk.source
    }))
    const answer =
      `按现有资料，${chunks[0].content}` + (chunks[1] ? `\n\n再补一点：${chunks[1].content}` : '')
    return {
      conversationId,
      answer,
      sources,
      state: 'ok',
      debug: { hits: chunks.length, ms }
    }
  }

  private newConversationId(): string {
    return `c_${Date.now().toString(36)}${randomBytes(4).toString('hex')}`
  }

  /* ------------------------------ 会话历史 ------------------------------ */

  listConversations(user: AuthUser): ChatSession[] {
    return this.db
      .all<ConversationRow>(
        'SELECT * FROM conversations WHERE user_id = ? ORDER BY updated_at DESC',
        user.id
      )
      .map((row) => this.toSession(row))
  }

  getConversation(user: AuthUser, id: string): ChatSession | null {
    const row = this.db.get<ConversationRow>(
      'SELECT * FROM conversations WHERE user_id = ? AND id = ?',
      user.id,
      id
    )
    return row ? this.toSession(row) : null
  }

  saveConversation(user: AuthUser, dto: SaveConversationDto): ChatSession {
    const now = new Date().toISOString()
    const updatedAt = dto.updatedAt || now
    this.db.transaction(() => {
      this.db.run(
        `INSERT INTO conversations
          (user_id, id, title, city_id, city_name, updated_at, messages_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, id) DO UPDATE SET
           title = excluded.title,
           city_id = excluded.city_id,
           city_name = excluded.city_name,
           updated_at = excluded.updated_at,
           messages_json = excluded.messages_json`,
        user.id,
        dto.id,
        dto.title,
        dto.cityId ?? null,
        dto.cityName,
        updatedAt,
        JSON.stringify(dto.messages)
      )
      // 每个用户最多保留 20 条会话，和前端 mock 的上限一致
      this.db.run(
        `DELETE FROM conversations
          WHERE user_id = ?
            AND id NOT IN (
              SELECT id FROM conversations
               WHERE user_id = ?
               ORDER BY updated_at DESC, rowid DESC
               LIMIT 20
            )`,
        user.id,
        user.id
      )
    })
    const saved = this.getConversation(user, dto.id)
    if (!saved) throw new ApiError(ERR.INTERNAL, '会话保存失败')
    return saved
  }

  deleteConversation(user: AuthUser, id: string): { ok: boolean } {
    this.db.run('DELETE FROM conversations WHERE user_id = ? AND id = ?', user.id, id)
    return { ok: true }
  }

  submitFeedback(user: AuthUser, messageKey: string, rating: 'up' | 'down'): { ok: boolean } {
    this.db.run(
      `INSERT INTO ai_feedback (user_id, message_key, rating, created_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, message_key) DO UPDATE SET
         rating = excluded.rating,
         created_at = excluded.created_at`,
      user.id,
      messageKey,
      rating,
      new Date().toISOString()
    )
    return { ok: true }
  }

  private toSession(row: ConversationRow): ChatSession {
    return {
      id: row.id,
      title: row.title,
      cityId: row.city_id,
      cityName: row.city_name,
      updatedAt: row.updated_at,
      messages: parseJson<ChatMessageRecord[]>(row.messages_json, [])
    }
  }
}
