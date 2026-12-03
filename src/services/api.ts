/**
 * 数据层对外只暴露这一个文件。
 *
 * 页面和 store 一律从这里 import，不要直接引用 mock 或 http。
 * 这样接后端时只改下面那个开关 + http.ts 里的地址，其他地方都不用动。
 */

import * as mock from './mock'
import { http } from './http'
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

/**
 * 是否使用本地示例数据。
 * true  = 不连后端，数据来自 services/demo-data.ts（当前状态，方便直接跑 Demo）
 * false = 走 services/http.ts 里的真实接口
 */
export const USE_MOCK = true

/* ------------------------------------------------------------------
 * 城市
 * ------------------------------------------------------------------ */

export const getCities: () => Promise<City[]> = USE_MOCK
  ? mock.getCities
  : () => http.get<City[]>('/cities')

export const getCitySpots: (cityId: number) => Promise<{ attractions: Attraction[]; route: CityRoute | null }> =
  USE_MOCK ? mock.getCitySpots : (cityId) => http.get(`/cities/${cityId}/spots`)

export const resolveCity: (p: {
  latitude: number
  longitude: number
  coordType: 'gcj02' | 'wgs84'
}) => Promise<ResolveResult> = USE_MOCK
  ? mock.resolveCity
  : (p) => http.post<ResolveResult>('/location/resolve-city', p)

/* ------------------------------------------------------------------
 * 内容
 * ------------------------------------------------------------------ */

export const getCategories: () => Promise<Category[]> = USE_MOCK
  ? mock.getCategories
  : () => http.get<Category[]>('/categories')

export const getCultures: (q?: {
  page?: number
  pageSize?: number
  cityId?: number | null
  categoryId?: string
  keyword?: string
}) => Promise<Paged<ArticleListItem>> = USE_MOCK
  ? mock.getCultures
  : (q = {}) =>
      http.get<Paged<ArticleListItem>>('/cultures', {
        page: q.page,
        pageSize: q.pageSize,
        cityId: q.cityId,
        categoryId: q.categoryId,
        keyword: q.keyword
      })

export const getCulture: (id: string) => Promise<Article> = USE_MOCK
  ? mock.getCulture
  : (id) => http.get<Article>(`/cultures/${id}`)

export const getOverview: (cityId: number) => Promise<{ articles: number; attractions: number; routes: number }> =
  USE_MOCK ? mock.getOverview : (cityId) => http.get('/overview', { cityId })

/* ------------------------------------------------------------------
 * 问答
 * ------------------------------------------------------------------ */

export const chat: (input: {
  conversationId?: string
  question: string
  cityId: number | null
}) => Promise<ChatResult> = USE_MOCK ? mock.chat : (input) => http.post<ChatResult>('/ai/chat', input)

/* ------------------------------------------------------------------
 * 用户
 * ------------------------------------------------------------------ */

export const getMe: () => Promise<Me> = USE_MOCK ? mock.getMe : () => http.get<Me>('/users/me')

export const listCollections: () => Promise<ArticleListItem[]> = USE_MOCK
  ? mock.listCollections
  : () => http.get<ArticleListItem[]>('/collections')

export const toggleCollection: (articleId: string, on: boolean) => Promise<{ collected: boolean; total: number }> =
  USE_MOCK
    ? mock.toggleCollection
    : (articleId, on) =>
        on
          ? http.post('/collections', { articleId })
          : http.del<{ collected: boolean; total: number }>(`/collections/${articleId}`)

export const listHistory: () => Promise<HistoryItem[]> = USE_MOCK
  ? mock.listHistory
  : () => http.get<HistoryItem[]>('/users/me/history')

export const recordView: (articleId: string) => Promise<{ ok: boolean }> = USE_MOCK
  ? mock.recordView
  : (articleId) => http.post('/users/me/history', { articleId })
