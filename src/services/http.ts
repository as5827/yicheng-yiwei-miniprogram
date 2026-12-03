/**
 * 真实后端的请求封装（现在没启用，先把壳写好）。
 *
 * 约定与后端一致：
 *   - 所有接口返回 { code, message, data, traceId }；
 *   - code !== 0 一律抛 ApiError，页面只处理 ApiError；
 *   - 业务码和 HTTP 状态码是两套，前端按 code 兜底。
 *
 * 启用的方法：把 services/api.ts 里的 USE_MOCK 改成 false，
 * 再把下面的 BASE_URL 换成自己的域名（小程序需要在后台配 request 合法域名）。
 */

import type { Envelope } from './types-extra'

/** TODO: 换成真实网关地址，例如 https://api.your-domain.com/api/v1 */
const BASE_URL = 'https://api.example.com/api/v1'

export class ApiError extends Error {
  code: number
  traceId: string

  constructor(code: number, message: string, traceId = '') {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.traceId = traceId
  }
}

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

  return new Promise<T>((resolve, reject) => {
    uni.request({
      url,
      method,
      data: options.data as Record<string, unknown> | undefined,
      header: {
        'content-type': 'application/json',
        // 演示阶段用本地生成的游客标识；接登录后换成 Authorization
        'x-guest-id': uni.getStorageSync('ycyw:guest-id') || 'guest'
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
        // 网络层失败：没网、域名没配、超时
        console.error('[http] 请求失败', url, err)
        reject(new ApiError(50001, '连不上服务端，检查网络或域名白名单'))
      }
    })
  })
}

export const http = {
  get: <T>(path: string, query?: RequestOptions['query']) => request<T>('GET', path, { query }),
  post: <T>(path: string, data?: unknown) => request<T>('POST', path, { data }),
  del: <T>(path: string) => request<T>('DELETE', path)
}
