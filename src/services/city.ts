/**
 * 城市、景点、路线接口（对应技术方案 5.3「城市」「景点路线」两行）。
 *
 * 定位解析放服务端：地图密钥不进前端包，逆地理编码可缓存可限流。
 */

import { USE_MOCK } from './config'
import { http } from './http'
import * as mock from './mock'
import type { Attraction, AttractionDetail, City, CityRoute, ResolveResult, RouteDetail } from './types'

export const getCities: () => Promise<City[]> = USE_MOCK
  ? mock.getCities
  : () => http.get<City[]>('/cities')

export const getCity: (id: number) => Promise<City> = USE_MOCK
  ? mock.getCity
  : (id) => http.get<City>(`/cities/${id}`)

export const getAttractions: (cityId: number) => Promise<Attraction[]> = USE_MOCK
  ? mock.getAttractions
  : (cityId) => http.get<Attraction[]>(`/cities/${cityId}/attractions`)

export const getAttraction: (id: string) => Promise<AttractionDetail> = USE_MOCK
  ? mock.getAttraction
  : (id) => http.get<AttractionDetail>(`/attractions/${id}`)

export const getRoutes: (cityId: number) => Promise<CityRoute[]> = USE_MOCK
  ? mock.getRoutes
  : (cityId) => http.get<CityRoute[]>(`/cities/${cityId}/routes`)

export const getRoute: (id: string) => Promise<RouteDetail> = USE_MOCK
  ? mock.getRoute
  : (id) => http.get<RouteDetail>(`/routes/${id}`)

export const resolveCity: (p: {
  latitude: number
  longitude: number
  coordType: 'gcj02' | 'wgs84'
}) => Promise<ResolveResult> = USE_MOCK
  ? mock.resolveCity
  : (p) => http.post<ResolveResult>('/location/resolve-city', p)
