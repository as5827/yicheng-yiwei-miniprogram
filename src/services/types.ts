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

/* ------------------------------ 香友会 ------------------------------ */

/** 香友发的帖子。正文用 \n\n 分段，详情页按段落渲染 */
export interface Post {
  id: string
  authorName: string
  /** 头像上的一个字，没有头像图时用印章样式兜底 */
  authorSeal: string
  cityName: string
  tag: string
  title: string
  body: string
  illo: IlloName
  tone: Tone
  createdAt: string
}

/** 列表项：在帖子基础上带上计数和当前用户的互动状态 */
export interface PostWithState extends Post {
  likes: number
  collects: number
  comments: number
  liked: boolean
  collected: boolean
}

/** 发帖入参：城市与作者由服务端按当前身份补 */
export interface PostInput {
  title: string
  body: string
  tag: string
}

export interface PostComment {
  id: string
  postId: string
  /** 帖子的标题，按条展示评论时不用再查一次帖子 */
  postTitle: string
  userId: string
  userName: string
  text: string
  at: string
}

/** 点赞 / 收藏记录，按条存，计数直接从记录算 */
export type InteractionKind = 'like' | 'collect'

export interface InteractionRecord {
  id: string
  kind: InteractionKind
  postId: string
  postTitle: string
  userId: string
  userName: string
  at: string
}
