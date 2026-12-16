import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { AuthGuard } from '../auth/auth.guard'
import type { AuthUser } from '../auth/user.types'
import { CurrentUser } from '../common/current-user.decorator'
import { HandleFriendRequestDto, SearchFriendQueryDto, SendFriendRequestDto } from './friends.dto'
import { FriendsService } from './friends.service'

@ApiTags('香友')
@UseGuards(AuthGuard)
@Controller('friends')
export class FriendsController {
  constructor(private readonly friends: FriendsService) {}

  @Get('search')
  @ApiOperation({ summary: '按香友编号精确查找（不返回自己）' })
  search(@CurrentUser() user: AuthUser, @Query() q: SearchFriendQueryDto) {
    return this.friends.searchBySerial(user, q.serial)
  }

  @Get()
  @ApiOperation({ summary: '好友列表' })
  list(@CurrentUser() user: AuthUser) {
    return this.friends.listFriends(user)
  }

  @Get('requests')
  @ApiOperation({ summary: '收到的与发出的好友申请' })
  requests(@CurrentUser() user: AuthUser) {
    return this.friends.listRequests(user)
  }

  @Post('requests')
  @ApiOperation({ summary: '发送好友申请' })
  send(@CurrentUser() user: AuthUser, @Body() body: SendFriendRequestDto) {
    return this.friends.sendRequest(user, body.serial, body.note)
  }

  @Post('requests/:id')
  @ApiOperation({ summary: '通过或拒绝好友申请' })
  handle(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: HandleFriendRequestDto
  ) {
    return this.friends.handleRequest(user, id, body.accept)
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除好友（双向）' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.friends.removeFriend(user, id)
  }
}
