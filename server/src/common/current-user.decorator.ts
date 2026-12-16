import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import type { AuthUser } from '../auth/user.types'
import { ApiError, ERR } from './api-error'
import type { TracedRequest } from './trace'

/** 取 AuthGuard 解析好的当前用户；没有就说明 guard 漏挂了 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const req = ctx.switchToHttp().getRequest<TracedRequest>()
    if (!req.user) throw new ApiError(ERR.UNAUTHORIZED, '缺少登录凭证')
    return req.user
  }
)
