/**
 * 与小程序 src/services/types.ts 一一对应的接口模型。
 *
 * 字段名和可空性都按前端现有契约来，接后端时前端一行不用改。
 * 如果以后前端换成 OpenAPI 生成类型，这份文件就是对照物。
 */

export type IlloName = 'vessel' | 'mask' | 'mountain' | 'gate' | 'tower' | 'grain'
export type Tone = 'clay' | 'celadon' | 'ochre' | 'plum' | 'paper'

export interface Category {
  id: string
  name: string
}

export interface ArticleListItem {
  id: string
  title: string
  tag: string
  categoryId: string
  cityId: number | null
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
  serial: string
  joinedAt?: string
}

export interface HistoryItem {
  id: string
  title: string
  tag: string
  at: string
}

export interface CityPreference {
  currentCityId: number | null
  selectionSource: 'location' | 'manual' | 'default'
}

export interface IncensePlaque {
  cover?: string
  narration?: string
  story?: string
  uid: string
  cityId: number
  cityName: string
  name: string
  scent: string
  note: string
  care: string
  unlocks: string[]
  illo: IlloName
  tone: Tone
  batch: string
}

export interface BoundPlaque extends IncensePlaque {
  boundAt: string
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'rejected'

export interface FriendRequest {
  id: string
  fromId: string
  fromName: string
  fromSerial: string
  toId: string
  toName: string
  toSerial: string
  note: string
  status: FriendRequestStatus
  createdAt: string
  handledAt?: string
}

export interface Friend {
  id: string
  name: string
  serial: string
  cityName: string
  seal: string
  addedAt: string
}

export type RoomType = 'single' | 'group'
export type MessageState = 'sending' | 'ok' | 'failed'

export interface Room {
  id: string
  type: RoomType
  name: string
  memberIds: string[]
  ownerId: string
  lastSeq: number
  lastMessage: string
  updatedAt: string
  lastReadSeq: number
}

export interface Message {
  id: string
  roomId: string
  seq: number
  senderId: string
  senderName: string
  text: string
  createdAt: string
  state: MessageState
}
