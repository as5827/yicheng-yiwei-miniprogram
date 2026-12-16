import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength
} from 'class-validator'

export class ChatDto {
  @ApiPropertyOptional({ description: '已有会话 ID；不传则生成新的' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  conversationId?: string

  @ApiProperty({ description: '问题，trim 后 1–200 字' })
  @IsString()
  question!: string

  @ApiPropertyOptional({
    description: '当前城市 ID；只检索省级通用与当前城市的知识',
    nullable: true
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  cityId?: number | null
}

export class FeedbackDto {
  @ApiProperty({ description: '对应消息气泡的 key' })
  @IsString()
  @MaxLength(100)
  messageKey!: string

  @ApiProperty({ enum: ['up', 'down'] })
  @IsIn(['up', 'down'])
  rating!: 'up' | 'down'
}

export class SaveConversationDto {
  @ApiProperty({ description: '会话 ID' })
  @IsString()
  @MaxLength(100)
  id!: string

  @ApiProperty({ description: '会话标题' })
  @IsString()
  @MaxLength(100)
  title!: string

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  cityId?: number | null

  @ApiProperty({ description: '提问时的城市名' })
  @IsString()
  @MaxLength(50)
  cityName!: string

  @ApiProperty({ description: '最近更新时间 ISO 字符串' })
  @IsString()
  @MaxLength(50)
  updatedAt!: string

  @ApiProperty({ type: [Object], description: '前端保存的完整消息数组' })
  @IsArray()
  @ArrayMaxSize(500)
  messages!: unknown[]
}
