/**
 * 用户接口（对应技术方案 5.3「用户」一行）。
 *
 * Demo 里游客身份是本机生成的标识，收藏与浏览记录存在本地；
 * 接后端后这些方法换成 http 请求，页面和 store 不用改。
 */

import { USE_MOCK } from './config'
import { http } from './http'
import * as mock from './mock'
import type { ArticleListItem, CityPreference, HistoryItem, Me } from './types'

export interface ProfilePatch {
  nickname?: string
  avatar?: string
  phone?: string
  gender?: string
  birthday?: string
  sealChar?: string
  sealTone?: string
}

export const getMe: () => Promise<Me> = USE_MOCK ? mock.getMe : () => http.get<Me>('/users/me')

export const updateMe: (patch: ProfilePatch) => Promise<Me> = USE_MOCK
  ? mock.updateMe
  : (patch) => http.patch<Me>('/users/me', patch)

export const listCollections: () => Promise<ArticleListItem[]> = USE_MOCK
  ? mock.listCollections
  : () => http.get<ArticleListItem[]>('/collections')

export const toggleCollection: (
  articleId: string,
  on: boolean
) => Promise<{ collected: boolean; total: number }> = USE_MOCK
  ? mock.toggleCollection
  : (articleId, on) =>
      on
        ? http.post<{ collected: boolean; total: number }>('/collections', { articleId })
        : http.del<{ collected: boolean; total: number }>(`/collections/${articleId}`)

export const listHistory: () => Promise<HistoryItem[]> = USE_MOCK
  ? mock.listHistory
  : () => http.get<HistoryItem[]>('/users/me/history')

export const recordView: (articleId: string) => Promise<{ ok: boolean }> = USE_MOCK
  ? mock.recordView
  : (articleId) => http.post<{ ok: boolean }>('/users/me/history', { articleId })

export const setCityPreference: (pref: CityPreference) => Promise<{ ok: boolean }> = USE_MOCK
  ? mock.setCityPreference
  : (pref) => http.post<{ ok: boolean }>('/user/city-preference', pref)

export const clearUserRecords: () => Promise<{ ok: boolean }> = USE_MOCK
  ? mock.clearUserRecords
  : () => http.del<{ ok: boolean }>('/users/me/history')
