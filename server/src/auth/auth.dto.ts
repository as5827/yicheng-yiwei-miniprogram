import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator'

export type LoginPlatform = 'weixin' | 'alipay' | 'dev'

export class LoginDto {
  @ApiProperty({
    enum: ['weixin', 'alipay', 'dev'],
    description: '登录通道。dev 仅非生产环境可用，code 传香友 ID 或编号'
  })
  @IsIn(['weixin', 'alipay', 'dev'])
  platform!: LoginPlatform

  @ApiProperty({
    description: '平台登录凭证；dev 通道传演示用户 ID（如 u_100000）或香友编号'
  })
  @IsString()
  @MaxLength(200)
  code!: string

  @ApiPropertyOptional({ description: '可选昵称，最长 24 字' })
  @IsOptional()
  @IsString()
  @MaxLength(24)
  nickname?: string
}
