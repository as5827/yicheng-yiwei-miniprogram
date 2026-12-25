import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger
} from '@nestjs/common'
import type { Response } from 'express'
import { ApiError, ERR, httpStatusFor } from './api-error'
import { randomTraceId, type TracedRequest } from './trace'

/**
 * 业务错误、参数校验错误、未知异常最终都落到同一个响应包。
 * 前端 http.ts 只认 code，所以这里绝不把未处理的异常原样抛给前端。
 */
@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiErrorFilter.name)

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp()
    const res = ctx.getResponse<Response>()
    const req = ctx.getRequest<TracedRequest>()
    const traceId = req.traceId ?? randomTraceId()

    let code: number = ERR.INTERNAL
    let message = '服务开了个小差，请稍后再试'
    let status = HttpStatus.INTERNAL_SERVER_ERROR

    if (exception instanceof ApiError) {
      code = exception.code
      message = exception.message
      status = exception.httpStatus
    } else if (exception instanceof HttpException) {
      status = exception.getStatus()
      const body = exception.getResponse()
      const raw =
        typeof body === 'string'
          ? body
          : typeof body === 'object' && body !== null && 'message' in body
            ? (body as { message?: unknown }).message
            : undefined
      message = Array.isArray(raw)
        ? raw.join('；')
        : typeof raw === 'string' && raw
          ? raw
          : exception.message
      if (status === HttpStatus.NOT_FOUND && /^Cannot (GET|POST|PATCH|DELETE|PUT) /.test(message)) {
        message = '接口不存在'
      }
      // 校验失败在业务码里是 42201，HTTP 状态码也跟着用 422，保持两套码一致
      if (status === HttpStatus.BAD_REQUEST) status = HttpStatus.UNPROCESSABLE_ENTITY
      code = codeForHttpStatus(status)
    } else {
      this.logger.error(
        `[${traceId}] ${req.method} ${req.originalUrl} 未处理异常`,
        exception instanceof Error ? exception.stack : String(exception)
      )
    }

    res.setHeader('x-trace-id', traceId)
    res.status(status).json({
      code,
      message,
      data: null,
      traceId
    } satisfies { code: number; message: string; data: null; traceId: string })
  }
}

function codeForHttpStatus(status: number): number {
  switch (status) {
    case HttpStatus.UNAUTHORIZED:
      return ERR.UNAUTHORIZED
    case HttpStatus.FORBIDDEN:
      return ERR.FORBIDDEN
    case HttpStatus.NOT_FOUND:
      return ERR.NOT_FOUND
    case HttpStatus.TOO_MANY_REQUESTS:
      return ERR.RATE_LIMITED
    case HttpStatus.SERVICE_UNAVAILABLE:
      return ERR.SERVICE_UNAVAILABLE
    case HttpStatus.BAD_REQUEST:
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return ERR.INVALID
    default:
      return status >= 500 ? ERR.INTERNAL : httpStatusFor(ERR.INVALID)
  }
}
