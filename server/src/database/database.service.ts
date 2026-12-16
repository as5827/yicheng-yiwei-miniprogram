import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common'
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import { SCHEMA_SQL } from './schema'

export type SqlParam = string | number | bigint | Buffer | null

/**
 * 薄薄一层 better-sqlite3 封装。
 *
 * 业务代码只拿同步的 get / all / run / transaction，不直接依赖驱动细节；
 * 以后换 PostgreSQL（或交给 Prisma / TypeORM）时替换这个类与模块即可。
 */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name)
  private readonly db: Database.Database
  private closed = false

  constructor() {
    // __dirname 在编译后是 server/dist/database，需要回退两级到 server 根目录
    const raw = process.env.DB_PATH?.trim() || path.resolve(__dirname, '..', '..', 'data', 'ycyw.sqlite')
    const file = raw === ':memory:' ? ':memory:' : path.resolve(raw)
    if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true })

    this.db = new Database(file)
    if (file !== ':memory:') this.db.pragma('journal_mode = WAL')
    this.db.pragma('foreign_keys = ON')
    this.db.pragma('busy_timeout = 5000')
    this.db.exec(SCHEMA_SQL)
    this.logger.log(`SQLite 已就绪：${file}`)
  }

  get<T>(sql: string, ...params: SqlParam[]): T | undefined {
    return this.db.prepare(sql).get(...params) as T | undefined
  }

  all<T>(sql: string, ...params: SqlParam[]): T[] {
    return this.db.prepare(sql).all(...params) as T[]
  }

  run(sql: string, ...params: SqlParam[]): Database.RunResult {
    return this.db.prepare(sql).run(...params)
  }

  exec(sql: string): void {
    this.db.exec(sql)
  }

  transaction<T>(fn: () => T): T {
    return this.db.transaction(fn)()
  }

  ping(): boolean {
    const row = this.get<{ ok: number }>('SELECT 1 AS ok')
    return row?.ok === 1
  }

  onModuleDestroy(): void {
    if (!this.closed) {
      this.closed = true
      this.db.close()
    }
  }
}
