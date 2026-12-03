/** 统一响应包。后端所有接口都是这个形状。 */
export interface Envelope<T> {
  code: number
  message: string
  data: T | null
  traceId: string
}

/** 业务码表，与后端 api/src/common/api-error.ts 保持一致 */
export const ERR = {
  UNAUTHORIZED: 40101,
  FORBIDDEN: 40301,
  NOT_FOUND: 40401,
  INVALID: 42201,
  RATE_LIMITED: 42901,
  INTERNAL: 50001,
  AI_DEGRADED: 50301
} as const
