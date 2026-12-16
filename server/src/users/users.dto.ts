import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator'

export class UpdateMeDto {
  @ApiPropertyOptional({ maxLength: 24 })
  @IsOptional()
  @IsString()
  @MaxLength(24)
  nickname?: string

  @ApiPropertyOptional({ description: '头像地址或本地临时路径', maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  avatar?: string
}

export class ArticleIdDto {
  @ApiProperty({ description: '文化内容 ID' })
  @IsString()
  @MaxLength(100)
  articleId!: string
}

export class CityPreferenceDto {
  @ApiPropertyOptional({
    description: '当前浏览城市；传 null 表示清空',
    nullable: true
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  currentCityId?: number | null

  @ApiProperty({ enum: ['location', 'manual', 'default'] })
  @IsIn(['location', 'manual', 'default'])
  selectionSource!: 'location' | 'manual' | 'default'
}
