import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { HomeQueryDto, ListCulturesQueryDto, OverviewQueryDto, ResolveCityDto } from './content.dto'
import { ContentService } from './content.service'

@ApiTags('内容与城市')
@Controller()
export class ContentController {
  constructor(private readonly content: ContentService) {}

  @Get('home')
  @ApiOperation({ summary: '首页聚合：统计、分类、今日一味、列表' })
  home(@Query() q: HomeQueryDto) {
    return this.content.getHome(q.cityId)
  }

  @Get('categories')
  @ApiOperation({ summary: '文化分类' })
  categories() {
    return this.content.getCategories()
  }

  @Get('cultures')
  @ApiOperation({ summary: '文化内容列表（城市过滤 + 分类 + 关键词 + 分页）' })
  cultures(@Query() q: ListCulturesQueryDto) {
    return this.content.getCultures(q)
  }

  @Get('cultures/:id')
  @ApiOperation({ summary: '文化内容详情' })
  culture(@Param('id') id: string) {
    return this.content.getCulture(id)
  }

  @Get('overview')
  @ApiOperation({ summary: '首页统计数字' })
  overview(@Query() q: OverviewQueryDto) {
    return this.content.getOverview(q.cityId)
  }

  @Get('cities')
  @ApiOperation({ summary: '已开放城市列表' })
  cities() {
    return this.content.getCities()
  }

  @Get('cities/:id')
  @ApiOperation({ summary: '城市详情' })
  city(@Param('id', ParseIntPipe) id: number) {
    return this.content.getCity(id)
  }

  @Get('cities/:id/attractions')
  @ApiOperation({ summary: '城市景点列表' })
  attractions(@Param('id', ParseIntPipe) id: number) {
    return this.content.getAttractions(id)
  }

  @Get('attractions/:id')
  @ApiOperation({ summary: '景点详情' })
  attraction(@Param('id') id: string) {
    return this.content.getAttraction(id)
  }

  @Get('cities/:id/routes')
  @ApiOperation({ summary: '城市路线列表' })
  routes(@Param('id', ParseIntPipe) id: number) {
    return this.content.getRoutes(id)
  }

  @Get('routes/:id')
  @ApiOperation({ summary: '路线详情' })
  route(@Param('id') id: string) {
    return this.content.getRoute(id)
  }

  @Post('location/resolve-city')
  @ApiOperation({ summary: '坐标反查河南城市；省外返回 resolved=false' })
  resolveCity(@Body() body: ResolveCityDto) {
    return this.content.resolveCity(body)
  }
}
