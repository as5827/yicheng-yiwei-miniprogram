/**
 * 与后端接口一一对应的类型。
 *
 * 接后端后建议改由 Swagger 生成，避免两边手写漂移；
 * 现在这份是照着技术方案第 5、6 章手抄的，字段名不要随意改。
 */

export type IlloName = 'vessel' | 'mask' | 'mountain' | 'gate' | 'tower' | 'grain'
export type Tone = 'clay' | 'celadon' | 'ochre' | 'plum' | 'paper'

export interface Category {
  id: string
  name: string
}

/** 列表项：不含正文，详情接口才返回 body */
export interface ArticleListItem {
  id: string
  title: string
  tag: string
  categoryId: string
  cityId: number | null // null 表示河南省级通用内容
  excerpt: string
  minutes: number
  illo: IlloName
  tone: Tone
  mark: string
  publishedAt: string
  collections: number
}

export interface Article extends ArticleListItem {
  body: string[]
  quote?: { text: string; from: string }
  tips?: string[]
  source: string
  reviewedAt: string
}

export interface Attraction {
  id: string
  cityId: number
  name: string
  brief: string
  area: string
  suggest: string
  order: number
  illo: IlloName
  tone: Tone
}

/** 景点详情：列表字段 + 正文与实用信息 */
export interface AttractionDetail extends Attraction {
  intro: string[]
  address: string
  hours: string
  tips: string[]
  source: string
}

export interface RouteStop {
  time: string
  name: string
  note: string
}

export interface CityRoute {
  id: string
  cityId: number
  title: string
  duration: string
  stops: RouteStop[]
}

/** 路线详情：列表字段 + 路线说明 */
export interface RouteDetail extends CityRoute {
  intro: string
  tips: string[]
  source: string
}

export interface City {
  id: number
  name: string
  subtitle: string
  intro: string
  tags: string[]
  center: { lat: number; lng: number }
  enabled: boolean
}

export interface Paged<T> {
  page: number
  pageSize: number
  total: number
  list: T[]
}

export interface Overview {
  articles: number
  attractions: number
  routes: number
}

/** 首页聚合：一次请求返回首屏需要的全部内容（技术方案 4.5） */
export interface HomeData {
  overview: Overview
  categories: Category[]
  featured: ArticleListItem | null
  list: Paged<ArticleListItem>
}

export interface ResolveResult {
  province: string
  cityId: number | null
  cityName: string | null
  resolved: boolean
  source: 'location'
}

/** 问答三种状态：正常作答 / 资料不足 / 超出河南范围 */
export type AnswerState = 'ok' | 'low' | 'offscope'

export interface Source {
  id: string
  title: string
  from: string
}

export interface ChatResult {
  conversationId: string
  answer: string
  sources: Source[]
  state: AnswerState
  debug: { hits: number; ms: number }
}

/** 消息反馈：只记有用 / 没用，对应后台 AI 质量模块 */
export type FeedbackRating = 'up' | 'down'

export interface ChatMessageRecord {
  key: string
  role: 'ai' | 'user'
  text: string
  state?: AnswerState
  sources?: Source[]
  welcome?: boolean
  feedback?: FeedbackRating
}

export interface ChatSession {
  id: string
  title: string
  cityId: number | null
  cityName: string
  updatedAt: string
  messages: ChatMessageRecord[]
}

export interface Me {
  id: string
  nickname: string
  avatar: string
  isGuest: boolean
  /** 注册时间，游客为空 */
  joinedAt?: string
}

export interface HistoryItem {
  id: string
  title: string
  tag: string
  at: string
}

/** 城市偏好：与 stores/city.ts 的四个字段对应，落库用 */
export interface CityPreference {
  currentCityId: number | null
  selectionSource: 'location' | 'manual' | 'default'
}
