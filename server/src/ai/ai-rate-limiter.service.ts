import { Injectable } from '@nestjs/common'
import { ApiError, ERR } from '../common/api-error'

/**
 * 单用户 60 秒内最多 5 次提问，和前端 mock 的节奏一致。
 * 进程内滑动窗口足够单实例演示；多实例部署时换成 Redis 计数。
 */
@Injectable()
export class AiRateLimiterService {
  private readonly hits = new Map<string, number[]>()

  assertAllowed(userId: string): void {
    const now = Date.now()
    const recent = (this.hits.get(userId) ?? []).filter((t) => now - t < 60_000)
    if (recent.length >= 5) {
      this.hits.set(userId, recent)
      throw new ApiError(ERR.RATE_LIMITED, '提问太快了，歇一下再问')
    }
    recent.push(now)
    this.hits.set(userId, recent)

    // 防止长期运行后 Map 无限增长
    if (this.hits.size > 5000) {
      for (const [key, times] of this.hits) {
        if (!times.some((t) => now - t < 60_000)) this.hits.delete(key)
      }
    }
  }
}
