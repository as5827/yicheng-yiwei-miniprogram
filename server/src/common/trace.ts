import { randomBytes } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import type { AuthUser } from '../auth/user.types'

export interface TracedRequest extends Request {
  traceId?: string
  user?: AuthUser
}

export function randomTraceId(): string {
  return randomBytes(6).toString('hex')
}

/**
 * 每个请求一个 traceId。客户端带了合法值就沿用，
 * 响应头也回写，前端报错时能把 code 和服务端日志对上。
 */
export function traceMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header('x-trace-id')?.trim()
  const traceId = incoming && /^[A-Za-z0-9._-]{1,64}$/.test(incoming) ? incoming : randomTraceId()
  ;(req as TracedRequest).traceId = traceId
  res.setHeader('x-trace-id', traceId)
  next()
}
