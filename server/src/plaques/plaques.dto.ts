import { ApiProperty } from '@nestjs/swagger'
import { IsString, MaxLength } from 'class-validator'

export class BindPlaqueDto {
  @ApiProperty({ description: '牌背或包装盒上的 UID', example: 'HN-ZZ-0001' })
  @IsString()
  @MaxLength(64)
  uid!: string
}
