/**
 * 文化内容接口（对应技术方案 5.3「文化」一行）。
 *
 * 页面只从这里取数据，不直接引用 mock 或 http。
 */

import { USE_MOCK } from './config'
import { http } from './http'
import * as mock from './mock'
import type { Article, ArticleListItem, Category, HomeData, Overview, Paged } from './types'

export const getHomePosts: (limit?: number) => Promise<ArticleListItem[]> = USE_MOCK
  ? mock.getHomePosts
  : () => http.get<ArticleListItem[]>('/home/posts')

export const getHome: (cityId: number) => Promise<HomeData> = USE_MOCK
  ? mock.getHome
  : (cityId) => http.get<HomeData>('/home', { cityId })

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

export const getOverview: (cityId: number) => Promise<Overview> = USE_MOCK
  ? mock.getOverview
  : (cityId) => http.get<Overview>('/overview', { cityId })
