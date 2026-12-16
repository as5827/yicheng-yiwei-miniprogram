import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common'
import { ApiError, ERR } from '../common/api-error'
import type { TracedRequest } from '../common/trace'
import { AuthService } from './auth.service'

/**
 * 解析当前身份：有 Bearer token 用 token，没有就用 x-guest-id 建/取游客。
 * 两条都没有的请求在受保护接口上直接 401，不会静默落到某个公共账号。
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<TracedRequest>()
    const authorization = req.header('authorization')
    if (authorization?.startsWith('Bearer ')) {
      const token = authorization.slice('Bearer '.length).trim()
      if (!token) throw new ApiError(ERR.UNAUTHORIZED, '登录已失效，请重新登录')
      req.user = await this.auth.verifyToken(token)
      return true
    }

    const guestId = req.header('x-guest-id')
    if (!guestId) throw new ApiError(ERR.UNAUTHORIZED, '缺少游客标识或登录凭证')
    req.user = await this.auth.ensureGuest(guestId)
    return true
  }
}
