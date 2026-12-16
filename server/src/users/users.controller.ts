import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { AuthGuard } from '../auth/auth.guard'
import type { AuthUser } from '../auth/user.types'
import { CurrentUser } from '../common/current-user.decorator'
import { ArticleIdDto, CityPreferenceDto, UpdateMeDto } from './users.dto'
import { UsersService } from './users.service'

@ApiTags('用户、收藏与浏览记录')
@UseGuards(AuthGuard)
@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('users/me')
  @ApiOperation({ summary: '当前用户（游客或登录账号）' })
  me(@CurrentUser() user: AuthUser) {
    return this.users.getMe(user)
  }

  @Patch('users/me')
  @ApiOperation({ summary: '更新昵称、头像' })
  updateMe(@CurrentUser() user: AuthUser, @Body() body: UpdateMeDto) {
    return this.users.updateMe(user, body)
  }

  @Get('collections')
  @ApiOperation({ summary: '收藏列表' })
  collections(@CurrentUser() user: AuthUser) {
    return this.users.listCollections(user)
  }

  @Post('collections')
  @ApiOperation({ summary: '收藏一篇文章' })
  collect(@CurrentUser() user: AuthUser, @Body() body: ArticleIdDto) {
    return this.users.addCollection(user, body.articleId)
  }

  @Delete('collections/:articleId')
  @ApiOperation({ summary: '取消收藏' })
  uncollect(@CurrentUser() user: AuthUser, @Param('articleId') articleId: string) {
    return this.users.removeCollection(user, articleId)
  }

  @Get('users/me/history')
  @ApiOperation({ summary: '浏览记录（最近 30 条）' })
  history(@CurrentUser() user: AuthUser) {
    return this.users.listHistory(user)
  }

  @Post('users/me/history')
  @ApiOperation({ summary: '记录一次浏览' })
  recordView(@CurrentUser() user: AuthUser, @Body() body: ArticleIdDto) {
    return this.users.recordView(user, body.articleId)
  }

  @Delete('users/me/history')
  @ApiOperation({ summary: '清空收藏、浏览记录与问答历史' })
  clear(@CurrentUser() user: AuthUser) {
    return this.users.clearRecords(user)
  }

  @Post('user/city-preference')
  @ApiOperation({ summary: '保存城市偏好' })
  cityPreference(@CurrentUser() user: AuthUser, @Body() body: CityPreferenceDto) {
    return this.users.setCityPreference(user, body)
  }
}
