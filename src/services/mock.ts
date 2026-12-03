/**
 * Demo 版数据层：把后端的接口在本地实现一遍。
 *
 * 目的只有一个 —— 让小程序不接后端也能完整点一遍。
 * 接真后端时把 services/api.ts 里的 USE_MOCK 改成 false，本文件就不用管了。
 *
 * 这里刻意保留了后端的两个行为，方便前端提前适配：
 *   1. 每个接口都有 150~400ms 的延迟，加载态才有意义；
 *   2. 找不到的数据抛 40401，前端走同一套错误分支。
 */

import {
  articles,
  attractions,
  categories,
  cities,
  knowledge,
  offScopeKeywords,
  routes
} from './demo-data'
import type {
  Article,
  ArticleListItem,
  Attraction,
  Category,
  ChatResult,
  City,
  CityRoute,
  HistoryItem,
  Me,
  Paged,
  ResolveResult
} from './types'

/* ------------------------------ 小工具 ------------------------------ */

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const delay = () => sleep(150 + Math.random() * 250)

/** 与后端 ApiError 对应：code 走同一套业务码 */
export class ApiError extends Error {
  code: number
  constructor(code: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

const STORAGE_COLLECTIONS = 'ycyw:collections'
const STORAGE_HISTORY = 'ycyw:history'

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = uni.getStorageSync(key)
    return raw ? (JSON.parse(raw as string) as T) : fallback
  } catch {
    return fallback
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    uni.setStorageSync(key, JSON.stringify(value))
  } catch {
    // 存储满了就算了，演示环境不阻塞主流程
  }
}

function toListItem(a: Article): ArticleListItem {
  const { body, quote, tips, source, reviewedAt, ...rest } = a
  void body
  void quote
  void tips
  void source
  void reviewedAt
  return rest
}

/* ------------------------------ 城市 ------------------------------ */

export async function getCities(): Promise<City[]> {
  await delay()
  return cities.filter((c) => c.enabled)
}

export async function getCitySpots(cityId: number): Promise<{ attractions: Attraction[]; route: CityRoute | null }> {
  await delay()
  return {
    attractions: attractions.filter((a) => a.cityId === cityId).sort((a, b) => a.order - b.order),
    route: routes.find((r) => r.cityId === cityId) ?? null
  }
}

/**
 * 坐标 → 城市。真实项目由服务端调逆地理编码再做映射，
 * 这里用「离哪个城市中心近」近似；超过阈值就认为在省外。
 */
export async function resolveCity(payload: {
  latitude: number
  longitude: number
  coordType: 'gcj02' | 'wgs84'
}): Promise<ResolveResult> {
  await sleep(400)
  if (!Number.isFinite(payload.latitude) || !Number.isFinite(payload.longitude)) {
    throw new ApiError(42201, '经纬度参数不合法')
  }
  let best: { city: City; d: number } | null = null
  for (const c of cities) {
    const d = Math.hypot(c.center.lat - payload.latitude, c.center.lng - payload.longitude)
    if (!best || d < best.d) best = { city: c, d }
  }
  if (best && best.d < 0.9) {
    return { province: '河南省', cityId: best.city.id, cityName: best.city.name, resolved: true, source: 'location' }
  }
  return { province: '河南省外', cityId: null, cityName: null, resolved: false, source: 'location' }
}

/* ------------------------------ 内容 ------------------------------ */

export async function getCategories(): Promise<Category[]> {
  await delay()
  return categories
}

/**
 * 列表。城市过滤规则和后端一致：
 * city_id 为空（省级通用）或等于当前城市，都算命中。
 */
export async function getCultures(q: {
  page?: number
  pageSize?: number
  cityId?: number | null
  categoryId?: string
  keyword?: string
} = {}): Promise<Paged<ArticleListItem>> {
  await delay()
  const page = Math.max(1, q.page ?? 1)
  const pageSize = Math.min(50, q.pageSize ?? 20)

  let rows = articles.slice()
  if (q.cityId !== undefined && q.cityId !== null) {
    rows = rows.filter((a) => a.cityId === null || a.cityId === q.cityId)
  }
  if (q.categoryId) {
    rows = rows.filter((a) => a.categoryId === q.categoryId)
  }
  if (q.keyword) {
    const k = q.keyword.trim()
    if (k) rows = rows.filter((a) => (a.title + a.excerpt + a.tag).includes(k))
  }

  rows.sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))
  const start = (page - 1) * pageSize
  return {
    page,
    pageSize,
    total: rows.length,
    list: rows.slice(start, start + pageSize).map(toListItem)
  }
}

export async function getCulture(id: string): Promise<Article> {
  await delay()
  const hit = articles.find((a) => a.id === id)
  if (!hit) throw new ApiError(40401, '内容不存在或已下线')
  return hit
}

export async function getOverview(cityId: number): Promise<{ articles: number; attractions: number; routes: number }> {
  await delay()
  return {
    articles: articles.filter((a) => a.cityId === null || a.cityId === cityId).length,
    attractions: attractions.filter((x) => x.cityId === cityId).length,
    routes: routes.filter((r) => r.cityId === cityId).length
  }
}

/* ------------------------------ 问答 ------------------------------ */

const chatHits: number[] = []
let conversationSeq = 0

/** 检索：先按城市范围过滤，再按关键词打分，取前两条 */
function retrieve(question: string, cityId: number | null) {
  const q = question.toLowerCase()
  return knowledge
    .filter((k) => k.cityId === null || k.cityId === cityId)
    .map((k) => {
      let score = 0
      for (const kw of k.keywords) {
        if (q.includes(kw.toLowerCase())) score += kw.length >= 2 ? 2 : 1
      }
      if (q.includes(k.title.slice(0, 3))) score += 1
      return { k, score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((x) => x.k)
}

/**
 * 一次问答。返回里的 state 是重点：
 * ok 正常作答 / low 资料不足 / offscope 超出河南范围。
 * 这三种都不算错误，页面按 state 渲染不同气泡。
 */
export async function chat(input: { conversationId?: string; question: string; cityId: number | null }): Promise<ChatResult> {
  const now = Date.now()
  while (chatHits.length && now - chatHits[0] > 60_000) chatHits.shift()
  if (chatHits.length >= 5) {
    throw new ApiError(42901, '提问太快了，歇一下再问')
  }
  chatHits.push(now)

  await sleep(500 + Math.random() * 400)

  const question = input.question.trim()
  if (!question) throw new ApiError(42201, '问题不能为空')
  if (question.length > 200) throw new ApiError(42201, '问题太长了，尽量控制在 200 字以内')

  const conversationId = input.conversationId ?? `demo_${++conversationSeq}`

  const off = offScopeKeywords.find((w) => question.includes(w))
  if (off) {
    return {
      conversationId,
      answer: `资料里只收了河南的内容，「${off}」不在范围内，我不做跨省对比。如果你想了解河南本地的对应内容，我可以接着查。`,
      sources: [],
      state: 'offscope',
      debug: { hits: 0, ms: 0 }
    }
  }

  const chunks = retrieve(question, input.cityId)
  if (chunks.length === 0) {
    return {
      conversationId,
      answer: '这个问题我目前的资料里没有收录，先不乱讲。可以换个更具体的问法，比如某一座城市、某一项非遗或某件器物。',
      sources: [],
      state: 'low',
      debug: { hits: 0, ms: 0 }
    }
  }

  return {
    conversationId,
    answer: `按现有资料，${chunks[0].content}` + (chunks[1] ? `\n\n再补一点：${chunks[1].content}` : ''),
    sources: chunks.map((c, i) => ({ id: String(i + 1), title: c.title, from: c.source })),
    state: 'ok',
    debug: { hits: chunks.length, ms: 0 }
  }
}

/* ------------------------------ 用户 ------------------------------ */

export async function getMe(): Promise<Me> {
  await sleep(80)
  return { id: 'guest', nickname: '游客', isGuest: true }
}

export async function listCollections(): Promise<ArticleListItem[]> {
  await delay()
  const ids = readStorage<string[]>(STORAGE_COLLECTIONS, [])
  return ids
    .map((id) => articles.find((a) => a.id === id))
    .filter((a): a is Article => Boolean(a))
    .map(toListItem)
}

export async function toggleCollection(articleId: string, on: boolean): Promise<{ collected: boolean; total: number }> {
  await sleep(120)
  if (!articles.some((a) => a.id === articleId)) throw new ApiError(40401, '内容不存在或已下线')
  const ids = new Set(readStorage<string[]>(STORAGE_COLLECTIONS, []))
  if (on) ids.add(articleId)
  else ids.delete(articleId)
  const next = Array.from(ids)
  writeStorage(STORAGE_COLLECTIONS, next)
  return { collected: on, total: next.length }
}

export async function listHistory(): Promise<HistoryItem[]> {
  await sleep(80)
  return readStorage<HistoryItem[]>(STORAGE_HISTORY, [])
}

export async function recordView(articleId: string): Promise<{ ok: boolean }> {
  const a = articles.find((x) => x.id === articleId)
  if (!a) return { ok: false }
  const rows = readStorage<HistoryItem[]>(STORAGE_HISTORY, []).filter((h) => h.id !== articleId)
  rows.unshift({ id: a.id, title: a.title, tag: a.tag, at: new Date().toISOString() })
  writeStorage(STORAGE_HISTORY, rows.slice(0, 30))
  return { ok: true }
}
