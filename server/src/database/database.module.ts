import { Global, Module } from '@nestjs/common'
import { DatabaseService } from './database.service'
import { SeedService } from './seed.service'

/**
 * 数据库与种子数据是全局基础设施，所有业务模块都能注入。
 * 目前用内嵌 SQLite，零配置就能跑起来；后续换成 PostgreSQL 时本模块是接入点。
 */
@Global()
@Module({
  providers: [DatabaseService, SeedService],
  exports: [DatabaseService]
})
export class DatabaseModule {}
