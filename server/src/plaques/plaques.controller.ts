import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { AuthGuard } from '../auth/auth.guard'
import type { AuthUser } from '../auth/user.types'
import { CurrentUser } from '../common/current-user.decorator'
import { BindPlaqueDto } from './plaques.dto'
import { PlaquesService } from './plaques.service'

@ApiTags('香牌')
@UseGuards(AuthGuard)
@Controller('plaques')
export class PlaquesController {
  constructor(private readonly plaques: PlaquesService) {}

  @Get()
  @ApiOperation({ summary: '我的香牌（含绑定时间）' })
  mine(@CurrentUser() user: AuthUser) {
    return this.plaques.listPlaques(user)
  }

  @Get('catalog')
  @ApiOperation({ summary: '可绑定香牌目录' })
  catalog() {
    return this.plaques.listCatalog()
  }

  @Get(':uid')
  @ApiOperation({ summary: '按 UID 查香牌' })
  one(@Param('uid') uid: string) {
    return this.plaques.getPlaque(uid)
  }

  @Post()
  @ApiOperation({ summary: '绑定香牌' })
  bind(@CurrentUser() user: AuthUser, @Body() body: BindPlaqueDto) {
    return this.plaques.bind(user, body.uid)
  }

  @Delete(':uid')
  @ApiOperation({ summary: '解绑香牌' })
  unbind(@CurrentUser() user: AuthUser, @Param('uid') uid: string) {
    return this.plaques.unbind(user, uid)
  }
}
