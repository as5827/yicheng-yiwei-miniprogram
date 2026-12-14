/**
 * 香牌接口（我的香牌、查牌、绑定、解绑）。
 *
 * 和其他 services 一样只做转发：USE_MOCK 打开走本地实现，
 * 关掉就换成 /plaques 下的真实接口，页面不用改。
 */

import { USE_MOCK } from './config'
import { http } from './http'
import * as mock from './mock-plaque'
import type { BoundPlaque, IncensePlaque } from './types'

export const listPlaques: () => Promise<BoundPlaque[]> = USE_MOCK
  ? mock.listPlaques
  : () => http.get<BoundPlaque[]>('/plaques')

export const listCatalog: () => Promise<IncensePlaque[]> = USE_MOCK
  ? mock.listCatalog
  : () => http.get<IncensePlaque[]>('/plaques/catalog')

export const getPlaque: (uid: string) => Promise<IncensePlaque> = USE_MOCK
  ? mock.getPlaque
  : (uid) => http.get<IncensePlaque>(`/plaques/${uid}`)

export const bindPlaque: (uid: string) => Promise<BoundPlaque> = USE_MOCK
  ? mock.bindPlaque
  : (uid) => http.post<BoundPlaque>('/plaques', { uid })

export const unbindPlaque: (uid: string) => Promise<{ ok: boolean }> = USE_MOCK
  ? mock.unbindPlaque
  : (uid) => http.del<{ ok: boolean }>(`/plaques/${uid}`)
