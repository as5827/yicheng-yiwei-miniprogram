import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { AuthGuard } from '../auth/auth.guard'
import type { AuthUser } from '../auth/user.types'
import { CurrentUser } from '../common/current-user.decorator'
import { ChatDto, FeedbackDto, SaveConversationDto } from './ai.dto'
import { AiService } from './ai.service'

@ApiTags('问牌牌（AI 问答）')
@UseGuards(AuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('chat')
  @ApiOperation({
    summary: '检索式问答',
    description:
      'state=ok 正常作答（带 sources）；low 资料不足；offscope 超出河南范围。后两者仍是 code=0。'
  })
  chat(@CurrentUser() user: AuthUser, @Body() body: ChatDto) {
    return this.ai.chat(user, body)
  }

  @Get('conversations')
  @ApiOperation({ summary: '问答历史' })
  conversations(@CurrentUser() user: AuthUser) {
    return this.ai.listConversations(user)
  }

  @Get('conversations/:id')
  @ApiOperation({ summary: '单条问答会话；不存在返回 null' })
  conversation(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.ai.getConversation(user, id)
  }

  @Post('conversations')
  @ApiOperation({ summary: '保存当前会话（整段 messages）' })
  save(@CurrentUser() user: AuthUser, @Body() body: SaveConversationDto) {
    return this.ai.saveConversation(user, body)
  }

  @Delete('conversations/:id')
  @ApiOperation({ summary: '删除会话' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.ai.deleteConversation(user, id)
  }

  @Post('feedback')
  @ApiOperation({ summary: '答案反馈 up / down' })
  feedback(@CurrentUser() user: AuthUser, @Body() body: FeedbackDto) {
    return this.ai.submitFeedback(user, body.messageKey, body.rating)
  }
}
