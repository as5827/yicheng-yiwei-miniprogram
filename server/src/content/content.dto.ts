import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'

export class HomeQueryDto {
  @ApiProperty({ description: '当前城市 ID', example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cityId!: number
}

export class OverviewQueryDto {
  @ApiProperty({ description: '当前城市 ID', example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cityId!: number
}

export class ListCulturesQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number

  @ApiPropertyOptional({ default: 20, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number

  @ApiPropertyOptional({ description: '省级通用内容（cityId=null）也会包含在结果里' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cityId?: number

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  categoryId?: string

  @ApiPropertyOptional({ description: '标题、摘要、标签内子串匹配' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  keyword?: string
}

export class ResolveCityDto {
  @ApiProperty({ example: 34.7466 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number

  @ApiProperty({ example: 113.6253 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number

  @ApiProperty({ enum: ['gcj02', 'wgs84'] })
  @IsIn(['gcj02', 'wgs84'])
  coordType!: 'gcj02' | 'wgs84'
}
