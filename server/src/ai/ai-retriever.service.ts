import { Injectable } from '@nestjs/common'
import { parseJson } from '../common/json'
import { DatabaseService } from '../database/database.service'

interface KnowledgeRow {
  id: string
  doc_id: string
  title: string
  source: string
  city_id: number | null
  keywords_json: string
  content: string
  sort_order: number
}

export interface RetrievedChunk {
  id: string
  docId: string
  title: string
  source: string
  cityId: number | null
  keywords: string[]
  content: string
}

/**
 * 本地检索式问答。
 *
 * 规则与前端 services/mock.ts 的 retrieve 完全一致：先按城市范围过滤，
 * 再按关键词命中打分，取前两条。后续换成 Embedding 检索时保持本方法签名即可。
 */
@Injectable()
export class AiRetrieverService {
  constructor(private readonly db: DatabaseService) {}

  retrieve(question: string, cityId: number | null): RetrievedChunk[] {
    const rows =
      cityId === null
        ? this.db.all<KnowledgeRow>(
            'SELECT * FROM knowledge_chunks WHERE city_id IS NULL ORDER BY sort_order ASC'
          )
        : this.db.all<KnowledgeRow>(
            'SELECT * FROM knowledge_chunks WHERE city_id IS NULL OR city_id = ? ORDER BY sort_order ASC',
            cityId
          )

    const q = question.toLowerCase()
    return rows
      .map((row) => {
        const chunk: RetrievedChunk = {
          id: row.id,
          docId: row.doc_id,
          title: row.title,
          source: row.source,
          cityId: row.city_id,
          keywords: parseJson<string[]>(row.keywords_json, []),
          content: row.content
        }
        let score = 0
        for (const keyword of chunk.keywords) {
          if (q.includes(keyword.toLowerCase())) score += keyword.length >= 2 ? 2 : 1
        }
        if (q.includes(chunk.title.slice(0, 3))) score += 1
        return { chunk, score }
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2)
      .map((x) => x.chunk)
  }

  findOffScope(question: string): string | undefined {
    return this.db
      .all<{ keyword: string }>('SELECT keyword FROM off_scope_keywords ORDER BY sort_order ASC')
      .find((row) => question.includes(row.keyword))?.keyword
  }
}
