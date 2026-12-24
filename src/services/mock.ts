/**
 * Demo 版数据层：把后端的接口在本地实现一遍。
 *
 * 目的只有一个 —— 让小程序不接后端也能完整点一遍。
 * 接真后端时把 services/config.ts 里的 USE_MOCK 改成 false，本文件就不用管了。
 *
 * 刻意保留后端的三个行为，方便前端提前适配：
 *   1. 每个接口都有 150~400ms 延迟，加载态才有意义；
 *   2. 找不到的数据抛 40401，前端走同一套错误分支；
 *   3. 会话、收藏、浏览记录都按当前身份存本地，换账号读不到上一个人的数据。
 */

import { getAuth, saveAuth, userSerial, WECHAT_LOCAL_ID } from '../platform/auth'
import { storage } from '../platform/storage'
import { ensureDemoSession, switchActiveUser } from './mock-session'
import { getAccount, upsertAccount, ensureWechatAccount } from './accounts'
import {
  articles,
  attractions,
  categories,
  cities,
  knowledge,
  offScopeKeywords,
  routes
} from './demo-data'
import { attractionExtras, routeExtras, seedSessions } from './demo-extra'
import { ApiError } from './error'
import type {
  Article,
  ArticleListItem,
  Attraction,
  AttractionDetail,
  Category,
  ChatResult,
  ChatSession,
  City,
  CityRoute,
  FeedbackRating,
  HistoryItem,
  HomeData,
  Me,
  Overview,
  Paged,
  ResolveResult,
  RouteDetail
} from './types'

/* ------------------------------ 小工具 ------------------------------ */

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const delay = () => sleep(150 + Math.random() * 250)

const KEY_COLLECTIONS = 'collections'
const KEY_HISTORY = 'history'
const KEY_SESSIONS = 'ai:sessions'
const KEY_FEEDBACK = 'ai:feedback'

function toListItem(a: Article): ArticleListItem {
  const { body, quote, tips, source, reviewedAt, ...rest } = a
  void body
  void quote
  void tips
  void source
  void reviewedAt
  return rest
}

function overviewOf(cityId: number): Overview {
  return {
    articles: articles.filter((a) => a.cityId === null || a.cityId === cityId).length,
    attractions: attractions.filter((x) => x.cityId === cityId).length,
    routes: routes.filter((r) => r.cityId === cityId).length
  }
}

/* ------------------------------ 城市 ------------------------------ */

export async function getCities(): Promise<City[]> {
  await delay()
  return cities.filter((c) => c.enabled)
}

export async function getCity(id: number): Promise<City> {
  await delay()
  const hit = cities.find((c) => c.id === id)
  if (!hit) throw new ApiError(40401, '城市不存在或已下线')
  return hit
}

export async function getAttractions(cityId: number): Promise<Attraction[]> {
  await delay()
  return attractions.filter((a) => a.cityId === cityId).sort((a, b) => a.order - b.order)
}

export async function getAttraction(id: string): Promise<AttractionDetail> {
  await delay()
  const hit = attractions.find((a) => a.id === id)
  if (!hit) throw new ApiError(40401, '景点不存在或已下线')
  const extra = attractionExtras[id]
  return {
    ...hit,
    intro: extra?.intro ?? [hit.brief],
    address: extra?.address ?? '',
    hours: extra?.hours ?? '',
    tips: extra?.tips ?? [],
    source: extra?.source ?? ''
  }
}

export async function getRoutes(cityId: number): Promise<CityRoute[]> {
  await delay()
  return routes.filter((r) => r.cityId === cityId)
}

export async function getRoute(id: string): Promise<RouteDetail> {
  await delay()
  const hit = routes.find((r) => r.id === id)
  if (!hit) throw new ApiError(40401, '路线不存在或已下线')
  const extra = routeExtras[id]
  return {
    ...hit,
    intro: extra?.intro ?? '',
    tips: extra?.tips ?? [],
    source: extra?.source ?? ''
  }
}

/**
 * 坐标 → 城市。真实项目由服务端调逆地理编码再做映射，
 * 这里用「离哪个城市中心近」近似；超过阈值就当省外。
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
export async function getCultures(
  q: {
    page?: number
    pageSize?: number
    cityId?: number | null
    categoryId?: string
    keyword?: string
  } = {}
): Promise<Paged<ArticleListItem>> {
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

/** 香文化页固定更新帖：省级通用内容，按时间倒序取前 N 条，不挂城市 */
export async function getHomePosts(limit = 6): Promise<ArticleListItem[]> {
  await delay()
  return articles
    .filter((a) => a.cityId === null)
    .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))
    .slice(0, limit)
    .map(toListItem)
}

export async function getCulture(id: string): Promise<Article> {
  await delay()
  const hit = articles.find((a) => a.id === id)
  if (!hit) throw new ApiError(40401, '内容不存在或已下线')
  return hit
}

export async function getOverview(cityId: number): Promise<Overview> {
  await delay()
  return overviewOf(cityId)
}

/** 首页聚合：统计、分类、今日一味、列表一次返回，避免串行请求（方案 4.5） */
export async function getHome(cityId: number): Promise<HomeData> {
  await delay()
  const list = await getCultures({ cityId, pageSize: 20 })
  return {
    overview: overviewOf(cityId),
    categories,
    featured: list.list.find((a) => a.cityId === null) ?? list.list[0] ?? null,
    list
  }
}

/* ------------------------------ 问答 ------------------------------ */

const chatHits: number[] = []
let conversationSeq = 0

function readSessions(): ChatSession[] {
  const saved = storage.get<ChatSession[] | null>(KEY_SESSIONS, null)
  if (saved) return saved
  storage.set(KEY_SESSIONS, seedSessions)
  return seedSessions
}

const scentStories = [
  {
    title: '梁祝化蝶',
    cityId: null,
    keywords: ['梁祝', '化蝶', '蝴蝶兰'],
    source: '一城一味 · 梁祝香牌设计手记',
    content:
      '驻马店款取材于梁祝传说。牌面是舒展的蝶翼，香方选了蝴蝶兰，粉白流苏和串珠上的小蝶与它呼应。'
  },
  {
    title: '耿氏制香',
    cityId: null,
    keywords: ['制香', '压模', '香粉', '香牌怎么做'],
    source: '一城一味 · 制香手记',
    content: '先把处理好的香材研成细粉，和植物粘粉一起加水揉成香泥，再按入模具，脱模后自然晾干。'
  },
  {
    title: '香牌养护',
    cityId: null,
    keywords: ['养护', '香牌怎么保存', '香牌能洗'],
    source: '一城一味 · 香牌养护说明',
    content:
      '香牌要避潮、避开热源和阳光直晒，不要水洗。点开「我的香牌」，还能查看每一款的养护说明。'
  }
]

/**
 * 检索：cityId 为 null 表示只判到省一级（河南全省资料全过一遍）；
 * 指定 cityId 时收窄成「省级通用 + 该城」，再按关键词打分取前两条。
 */
function retrieve(question: string, cityId: number | null) {
  const q = question.toLowerCase()
  return [...knowledge, ...scentStories]
    .filter((k) => cityId === null || k.cityId === null || k.cityId === cityId)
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
export async function chat(input: {
  conversationId?: string
  question: string
  cityId: number | null
}): Promise<ChatResult> {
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
      answer:
        '这个问题我目前的资料里没有收录，先不乱讲。可以换个更具体的问法，比如某一座城市、某一项非遗或某件器物。',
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

export async function listConversations(): Promise<ChatSession[]> {
  await delay()
  return readSessions().slice().sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
}

export async function getConversation(id: string): Promise<ChatSession | null> {
  await sleep(60)
  return readSessions().find((s) => s.id === id) ?? null
}

export async function saveConversation(session: ChatSession): Promise<ChatSession> {
  await sleep(60)
  const rows = readSessions().filter((s) => s.id !== session.id)
  rows.unshift(session)
  storage.set(KEY_SESSIONS, rows.slice(0, 20))
  return session
}

export async function deleteConversation(id: string): Promise<{ ok: boolean }> {
  await sleep(80)
  storage.set(
    KEY_SESSIONS,
    readSessions().filter((s) => s.id !== id)
  )
  return { ok: true }
}

export async function submitFeedback(messageKey: string, rating: FeedbackRating): Promise<{ ok: boolean }> {
  await sleep(120)
  const rows = storage.get<Record<string, FeedbackRating>>(KEY_FEEDBACK, {})
  rows[messageKey] = rating
  storage.set(KEY_FEEDBACK, rows)
  return { ok: true }
}

/* ------------------------------ 用户 ------------------------------ */

export async function getMe(): Promise<Me> {
  await sleep(80)
  const auth = getAuth()
  if (auth.isGuest) {
    return {
      id: auth.userId,
      nickname: auth.nickname,
      avatar: auth.avatar,
      isGuest: true,
      serial: userSerial(auth.userId)
    }
  }
  if (auth.userId === WECHAT_LOCAL_ID) {
    // 微信登录：建档并把当前账号落到微信本地账号
    ensureWechatAccount()
    switchActiveUser(WECHAT_LOCAL_ID)
  } else {
    ensureDemoSession()
  }
  const current = getAuth()
  const acc = getAccount(current.userId) ?? ensureWechatAccount()
  return {
    id: acc.id,
    nickname: acc.nickname,
    avatar: acc.avatar,
    isGuest: false,
    serial: acc.serial,
    joinedAt: acc.joinedAt,
    phone: acc.phone,
    gender: acc.gender,
    birthday: acc.birthday
  }
}

export async function updateMe(patch: {
  nickname?: string
  avatar?: string
  phone?: string
  gender?: string
  birthday?: string
  sealChar?: string
  sealTone?: string
}): Promise<Me> {
  await sleep(150)
  const auth = getAuth()
  if (auth.isGuest) {
    saveAuth({ ...auth, nickname: patch.nickname ?? auth.nickname, avatar: patch.avatar ?? auth.avatar })
    return getMe()
  }
  upsertAccount(auth.userId, patch)
  const acc = getAccount(auth.userId)
  saveAuth({ ...auth, nickname: acc?.nickname ?? auth.nickname, avatar: acc?.avatar ?? auth.avatar })
  return getMe()
}

export async function listCollections(): Promise<ArticleListItem[]> {
  await delay()
  const ids = storage.get<string[]>(KEY_COLLECTIONS, [])
  return ids
    .map((id) => articles.find((a) => a.id === id))
    .filter((a): a is Article => Boolean(a))
    .map(toListItem)
}

export async function toggleCollection(
  articleId: string,
  on: boolean
): Promise<{ collected: boolean; total: number }> {
  await sleep(120)
  if (!articles.some((a) => a.id === articleId)) throw new ApiError(40401, '内容不存在或已下线')
  const ids = new Set(storage.get<string[]>(KEY_COLLECTIONS, []))
  if (on) ids.add(articleId)
  else ids.delete(articleId)
  const next = Array.from(ids)
  storage.set(KEY_COLLECTIONS, next)
  return { collected: on, total: next.length }
}

export async function listHistory(): Promise<HistoryItem[]> {
  await sleep(80)
  return storage.get<HistoryItem[]>(KEY_HISTORY, [])
}

export async function recordView(articleId: string): Promise<{ ok: boolean }> {
  const a = articles.find((x) => x.id === articleId)
  if (!a) return { ok: false }
  const rows = storage.get<HistoryItem[]>(KEY_HISTORY, []).filter((h) => h.id !== articleId)
  rows.unshift({ id: a.id, title: a.title, tag: a.tag, at: new Date().toISOString() })
  storage.set(KEY_HISTORY, rows.slice(0, 30))
  return { ok: true }
}

/** 城市偏好：后端落库后多端一致，本地仍保留一份用于冷启动恢复 */
export async function setCityPreference(pref: {
  currentCityId: number | null
  selectionSource: 'location' | 'manual' | 'default'
}): Promise<{ ok: boolean }> {
  await sleep(60)
  storage.set('city:preference', pref)
  return { ok: true }
}

export async function clearUserRecords(): Promise<{ ok: boolean }> {
  await sleep(120)
  storage.remove(KEY_COLLECTIONS)
  storage.remove(KEY_HISTORY)
  storage.remove(KEY_SESSIONS)
  storage.remove(KEY_FEEDBACK)
  return { ok: true }
}
