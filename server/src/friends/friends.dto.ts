import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator'

export class SearchFriendQueryDto {
  @ApiProperty({ description: '香友编号，可省 YC- 前缀', example: 'YC-100001' })
  @IsString()
  @MaxLength(20)
  serial!: string
}

export class SendFriendRequestDto {
  @ApiProperty({ description: '对方香友编号', example: 'YC-100001' })
  @IsString()
  @MaxLength(20)
  serial!: string

  @ApiPropertyOptional({ description: '验证消息，最长 40 字' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  note?: string
}

export class HandleFriendRequestDto {
  @ApiProperty({ description: 'true 通过，false 拒绝' })
  @IsBoolean()
  accept!: boolean
}
