import { Controller, Get } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { DatabaseService } from '../database/database.service'

@ApiTags('健康检查')
@Controller('health')
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  @ApiOperation({ summary: '服务与数据库健康检查' })
  check() {
    return {
      status: 'ok',
      service: 'ycyw-server',
      version: '0.1.0',
      db: this.db.ping(),
      time: new Date().toISOString()
    }
  }
}
