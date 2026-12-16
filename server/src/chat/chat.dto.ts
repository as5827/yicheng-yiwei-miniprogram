import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min
} from 'class-validator'

export class ListMessagesQueryDto {
  @ApiPropertyOptional({ description: '只取 seq 小于该值的消息，用于向上翻页' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  beforeSeq?: number

  @ApiPropertyOptional({ default: 30, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  size?: number
}

export class SendMessageDto {
  @ApiProperty({ description: '消息正文，服务端会 trim，最长 500 字', maxLength: 500 })
  @IsString()
  text!: string
}

export class MarkReadDto {
  @ApiProperty({ description: '读到第几条（房间内 seq）' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  seq!: number
}

export class OpenSingleRoomDto {
  @ApiProperty({ description: '好友用户 ID' })
  @IsString()
  @MaxLength(100)
  friendId!: string
}

export class CreateGroupDto {
  @ApiPropertyOptional({ description: '群名称；留空则用成员昵称拼接', maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  name?: string

  @ApiProperty({ type: [String], description: '除自己以外的成员 ID' })
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  memberIds!: string[]
}

export class InviteToGroupDto {
  @ApiProperty({ type: [String], description: '要拉进群的用户 ID' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsString({ each: true })
  memberIds!: string[]
}
