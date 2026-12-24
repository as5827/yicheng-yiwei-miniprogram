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
  /** 香友编号：注册后由服务端分配，作为账号对外展示，不会重复 */
  serial: string
  /** 注册时间，游客为空 */
  joinedAt?: string
  /** 手机号（本地档案，可选） */
  phone?: string
  /** 性别（本地档案，可选） */
  gender?: string
  /** 生日 YYYY-MM-DD（本地档案，可选） */
  birthday?: string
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

/* ------------------------------ 香牌 ------------------------------ */

/**
 * 香牌：实物牌背刻着 UID，是城市讲解与专属问答的权益凭证，不是访问闸门。
 * 一枚牌对应一座城；一个账号可以绑多枚，也可以解绑。
 */
export interface IncensePlaque {
  /** 城市系列可选的产品图与讲解 */
  cover?: string
  narration?: string
  story?: string
  /** 牌背印刷的字符串，如 HN-ZZ-0001 */
  uid: string
  cityId: number
  cityName: string
  /** 牌面刻的字 */
  name: string
  /** 香型 */
  scent: string
  /** 闻起来的一句话描述 */
  note: string
  /** 养护提示 */
  care: string
  /** 绑定后可解锁的内容，逐条展示 */
  unlocks: string[]
  illo: IlloName
  tone: Tone
  /** 生产批次，包装盒与牌背都有，溯源用 */
  batch: string
}

/** 我的香牌：香牌信息 + 绑定时间 */
export interface BoundPlaque extends IncensePlaque {
  boundAt: string
}

/* ------------------------------ 香友 ------------------------------ */

/**
 * 香友之间只有「好友 + 群聊」两件事，不做公开广场。
 * 会话与消息的类型见下方「会话」一节。
 */

export type FriendRequestStatus = 'pending' | 'accepted' | 'rejected'

/** 好友申请：双方信息都冗余存一份，列表页不用再查人 */
export interface FriendRequest {
  id: string
  fromId: string
  fromName: string
  fromSerial: string
  toId: string
  toName: string
  toSerial: string
  /** 验证消息，可空 */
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
  /** 头像兜底用的印章字 */
  seal: string
  addedAt: string
}

/* ------------------------------ 会话与消息 ------------------------------ */

export type RoomType = 'single' | 'group'

/** 发送态：本地先摸一条 sending 进列表，失败标 failed 长按重发 */
export type MessageState = 'sending' | 'ok' | 'failed'

/**
 * 单聊与群聊共用一张表，靠 type 区分。
 * 未读数不落库，一律用 lastSeq - lastReadSeq 现算。
 */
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
  /** 房间内单调递增，排序和分页都只认它，不看时间戳 */
  seq: number
  senderId: string
  senderName: string
  text: string
  createdAt: string
  state: MessageState
}

