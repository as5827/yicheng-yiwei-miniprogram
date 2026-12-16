import { Body, Controller, Headers, Post } from '@nestjs/common'
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger'
import { LoginDto } from './auth.dto'
import { AuthService } from './auth.service'

@ApiTags('登录')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @ApiOperation({
    summary: '平台登录（微信小程序 / 演示账号）',
    description:
      '微信通道用 code 换 openid；dev 通道仅非生产环境可用。响应里的 token 放到 Authorization: Bearer。'
  })
  @ApiHeader({
    name: 'x-guest-id',
    required: false,
    description: '可选。带上的话会把当前游客用户升级为正式账号，收藏、好友与群聊不丢'
  })
  login(@Body() dto: LoginDto, @Headers('x-guest-id') guestId?: string) {
    return this.auth.login(dto, guestId)
  }
}
