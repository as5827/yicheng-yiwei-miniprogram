import { Injectable, Logger } from '@nestjs/common'
import type { Source } from '../common/models'

interface DifyResource {
  document_name?: string
  dataset_name?: string
  title?: string
}

interface DifyResponse {
  answer?: string
  conversation_id?: string
  metadata?: {
    retriever_resources?: DifyResource[]
  }
}

export interface DifyAnswer {
  answer: string
  sources: Source[]
}

/**
 * 项目计划书里指定的 Dify 工作流 / Agent 接入。
 * 只有 AI_PROVIDER=dify 且配置了 DIFY_API_KEY 时才会被调用，
 * 失败由上层降级到本地知识库检索。
 */
@Injectable()
export class DifyService {
  private readonly logger = new Logger(DifyService.name)

  isEnabled(): boolean {
    return (
      (process.env.AI_PROVIDER ?? 'local').toLowerCase() === 'dify' &&
      Boolean(process.env.DIFY_API_KEY?.trim())
    )
  }

  async chat(input: {
    question: string
    userId: string
    cityId: number | null
    cityName: string
  }): Promise<DifyAnswer> {
    const base = (process.env.DIFY_API_URL?.trim() || 'https://api.dify.ai/v1').replace(/\/+$/, '')
    const key = process.env.DIFY_API_KEY?.trim()
    if (!key) throw new Error('缺少 DIFY_API_KEY')

    const res = await fetch(`${base}/chat-messages`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${key}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        inputs: {
          cityId: input.cityId === null ? '' : String(input.cityId),
          cityName: input.cityName
        },
        query: input.question,
        response_mode: 'blocking',
        conversation_id: '',
        user: input.userId
      }),
      signal: AbortSignal.timeout(15_000)
    })
    if (!res.ok) {
      this.logger.warn(`Dify 返回 HTTP ${res.status}`)
      throw new Error(`Dify HTTP ${res.status}`)
    }
    const data = (await res.json()) as DifyResponse
    const resources = data.metadata?.retriever_resources ?? []
    const sources = resources.map((r, i) => ({
      id: String(i + 1),
      title: r.document_name || r.title || '知识库片段',
      from: r.dataset_name || 'Dify 知识库'
    }))
    return { answer: data.answer?.trim() ?? '', sources }
  }
}
