/**
 * 业务错误。业务码与 HTTP 状态码是两套，前端只按 code 兜底，
 * HTTP 状态码用来让网关、日志和调试工具看得懂。
 */

export const ERR = {
  UNAUTHORIZED: 40101,
  FORBIDDEN: 40301,
  NOT_FOUND: 40401,
  INVALID: 42201,
  RATE_LIMITED: 42901,
  INTERNAL: 50001,
  /** 服务/依赖暂不可用；AI 降级也复用这个码，前端文案按状态码兜底 */
  SERVICE_UNAVAILABLE: 50301,
  AI_DEGRADED: 50301
} as const

export function httpStatusFor(code: number): number {
  switch (code) {
    case ERR.UNAUTHORIZED:
      return 401
    case ERR.FORBIDDEN:
      return 403
    case ERR.NOT_FOUND:
      return 404
    case ERR.INVALID:
      return 422
    case ERR.RATE_LIMITED:
      return 429
    case ERR.SERVICE_UNAVAILABLE:
      return 503
    default:
      return code >= 50000 ? 500 : 400
  }
}

export class ApiError extends Error {
  readonly code: number
  readonly httpStatus: number

  constructor(code: number, message: string, httpStatus?: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.httpStatus = httpStatus ?? httpStatusFor(code)
  }
}
