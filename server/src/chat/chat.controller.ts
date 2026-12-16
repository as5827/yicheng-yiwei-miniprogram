import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { AuthGuard } from '../auth/auth.guard'
import type { AuthUser } from '../auth/user.types'
import { CurrentUser } from '../common/current-user.decorator'
import {
  CreateGroupDto,
  InviteToGroupDto,
  ListMessagesQueryDto,
  MarkReadDto,
  OpenSingleRoomDto,
  SendMessageDto
} from './chat.dto'
import { ChatService } from './chat.service'

@ApiTags('会话与消息')
@UseGuards(AuthGuard)
@Controller('rooms')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  @ApiOperation({ summary: '我的会话列表（含未读数计算所需的 lastReadSeq）' })
  rooms(@CurrentUser() user: AuthUser) {
    return this.chat.listRooms(user)
  }

  @Post('single')
  @ApiOperation({ summary: '打开或创建与某位好友的单聊' })
  single(@CurrentUser() user: AuthUser, @Body() body: OpenSingleRoomDto) {
    return this.chat.openSingleRoom(user, body.friendId)
  }

  @Post('group')
  @ApiOperation({ summary: '创建群聊（只能邀请自己的香友）' })
  group(@CurrentUser() user: AuthUser, @Body() body: CreateGroupDto) {
    return this.chat.createGroup(user, body.name, body.memberIds)
  }

  @Get(':roomId/messages')
  @ApiOperation({ summary: '消息列表：从新到旧取，返回时按 seq 升序' })
  messages(
    @CurrentUser() user: AuthUser,
    @Param('roomId') roomId: string,
    @Query() query: ListMessagesQueryDto
  ) {
    return this.chat.listMessages(user, roomId, query.beforeSeq, query.size)
  }

  @Post(':roomId/messages')
  @ApiOperation({ summary: '发送消息；seq 由服务端在房间内单调递增' })
  send(
    @CurrentUser() user: AuthUser,
    @Param('roomId') roomId: string,
    @Body() body: SendMessageDto
  ) {
    return this.chat.sendMessage(user, roomId, body.text)
  }

  @Post(':roomId/read')
  @ApiOperation({ summary: '已读游标只前进不回退' })
  read(@CurrentUser() user: AuthUser, @Param('roomId') roomId: string, @Body() body: MarkReadDto) {
    return this.chat.markRead(user, roomId, body.seq)
  }

  @Post(':roomId/members')
  @ApiOperation({ summary: '邀请好友进群' })
  invite(
    @CurrentUser() user: AuthUser,
    @Param('roomId') roomId: string,
    @Body() body: InviteToGroupDto
  ) {
    return this.chat.inviteToGroup(user, roomId, body.memberIds)
  }

  @Delete(':roomId/members/me')
  @ApiOperation({ summary: '退出群聊（单聊为从自己的列表移除）' })
  leave(@CurrentUser() user: AuthUser, @Param('roomId') roomId: string) {
    return this.chat.leaveGroup(user, roomId)
  }

  @Get(':roomId/members')
  @ApiOperation({ summary: '会话成员' })
  members(@CurrentUser() user: AuthUser, @Param('roomId') roomId: string) {
    return this.chat.listMembers(user, roomId)
  }

  @Get(':id')
  @ApiOperation({ summary: '单个会话；不是成员时返回 null' })
  room(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.chat.getRoom(user, id)
  }
}
