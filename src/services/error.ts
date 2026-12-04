/**
 * 业务错误。
 *
 * 方案 5.2：业务码与 HTTP 状态码是两套，前端按 code 兜底。
 * mock 和 http 都抛这个类，页面只需要处理一种错误。
 */

import { ERR } from './types-extra'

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

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError
}

/** 拿不到具体文案时，按码段给一句兜底（1xx 内容、2xx AI、3xx 用户、5xx 系统） */
export function messageForCode(code: number, fallback = '操作失败了，稍后再试'): string {
  switch (code) {
    case ERR.UNAUTHORIZED:
      return '登录已失效，请重新登录'
    case ERR.FORBIDDEN:
      return '没有权限访问该内容'
    case ERR.NOT_FOUND:
      return '内容不存在或已下线'
    case ERR.INVALID:
      return '参数不对，请检查后重试'
    case ERR.RATE_LIMITED:
      return '操作太频繁，稍后再试'
    case ERR.AI_DEGRADED:
      return '暂时无法回答，稍后再问'
    case ERR.INTERNAL:
      return '服务开了个小差，请稍后再试'
    default:
      return fallback
  }
}
