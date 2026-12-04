/**
 * 真实后端的请求封装（当前 USE_MOCK = true，没启用）。
 *
 * 约定与后端一致：
 *   - 所有接口返回 { code, message, data, traceId }；
 *   - code !== 0 一律抛 ApiError，页面只处理 ApiError；
 *   - 鉴权头从 platform/auth 取，不再自己读存储。
 */

import { BASE_URL } from './config'
import { ApiError } from './error'
import type { Envelope } from './types-extra'
import { getAuth } from '../platform/auth'

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

interface RequestOptions {
  query?: Record<string, string | number | null | undefined>
  data?: unknown
}

function buildQuery(query?: RequestOptions['query']): string {
  if (!query) return ''
  const parts: string[] = []
  for (const key of Object.keys(query)) {
    const v = query[key]
    if (v === undefined || v === null || v === '') continue
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`)
  }
  return parts.length ? `?${parts.join('&')}` : ''
}

export async function request<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  const url = BASE_URL + path + buildQuery(options.query)
  const auth = getAuth()

  return new Promise<T>((resolve, reject) => {
    uni.request({
      url,
      // uni.request 的类型定义里漏了 PATCH，运行时支持，这里只绕类型检查
      method: method as 'GET' | 'POST' | 'DELETE' | 'OPTIONS' | 'HEAD' | 'PUT' | 'TRACE' | 'CONNECT',
      data: options.data as Record<string, unknown> | undefined,
      header: {
        'content-type': 'application/json',
        // 登录后带 token；游客态带设备标识，后端据此建临时会话
        ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
        'x-guest-id': auth.userId
      },
      timeout: 15000,
      success: (res) => {
        const body = res.data as Envelope<T> | undefined
        if (!body || typeof body !== 'object') {
          reject(new ApiError(50001, `服务端返回异常（HTTP ${res.statusCode}）`))
          return
        }
        if (body.code !== 0) {
          reject(new ApiError(body.code, body.message || '请求失败', body.traceId))
          return
        }
        resolve(body.data as T)
      },
      fail: (err) => {
        console.error('[http] 请求失败', url, err)
        reject(new ApiError(50001, '连不上服务端，检查网络或域名白名单'))
      }
    })
  })
}

export const http = {
  get: <T>(path: string, query?: RequestOptions['query']) => request<T>('GET', path, { query }),
  post: <T>(path: string, data?: unknown) => request<T>('POST', path, { data }),
  patch: <T>(path: string, data?: unknown) => request<T>('PATCH', path, { data }),
  del: <T>(path: string) => request<T>('DELETE', path)
}
