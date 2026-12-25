import { Module } from '@nestjs/common'
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core'
import { AiModule } from './ai/ai.module'
import { AuthModule } from './auth/auth.module'
import { ChatModule } from './chat/chat.module'
import { ApiErrorFilter } from './common/api-error.filter'
import { EnvelopeInterceptor } from './common/envelope.interceptor'
import { ContentModule } from './content/content.module'
import { DatabaseModule } from './database/database.module'
import { FriendsModule } from './friends/friends.module'
import { HealthController } from './health/health.controller'
import { PlaquesModule } from './plaques/plaques.module'
import { UsersModule } from './users/users.module'

/**
 * 后端独立服务：目前不和小程序前端建立任何连接。
 * 后续联调时前端只改 services/config.ts 的 BASE_URL 与 USE_MOCK，
 * 本服务的接口路径、响应包与错误码已经按现有前端契约实现。
 */
@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    ContentModule,
    UsersModule,
    PlaquesModule,
    FriendsModule,
    ChatModule,
    AiModule
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: EnvelopeInterceptor },
    { provide: APP_FILTER, useClass: ApiErrorFilter }
  ]
})
export class AppModule {}
