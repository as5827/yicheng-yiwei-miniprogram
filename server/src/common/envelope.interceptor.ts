import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common'
import type { Observable } from 'rxjs'
import { map } from 'rxjs/operators'
import type { TracedRequest } from './trace'
import { randomTraceId } from './trace'

export interface Envelope<T> {
  code: number
  message: string
  data: T | null
  traceId: string
}

/** 所有成功响应统一包成 { code: 0, message: 'ok', data, traceId } */
@Injectable()
export class EnvelopeInterceptor<T> implements NestInterceptor<T, Envelope<T | null>> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<Envelope<T | null>> {
    const req = context.switchToHttp().getRequest<TracedRequest>()
    const traceId = req.traceId ?? randomTraceId()
    return next.handle().pipe(
      map((data) => ({
        code: 0,
        message: 'ok',
        data: data === undefined ? null : data,
        traceId
      }))
    )
  }
}
