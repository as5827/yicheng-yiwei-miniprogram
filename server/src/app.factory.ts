import 'reflect-metadata'
import { Logger, ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { AppModule } from './app.module'
import { traceMiddleware } from './common/trace'

/** main.ts 和端到端测试共用同一套应用装配，避免测试跑的和线上不是同一个 app */
export async function createApp(): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule)
  app.setGlobalPrefix('api/v1')
  app.use(traceMiddleware)

  const origins = process.env.CORS_ORIGIN?.split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  app.enableCors({
    origin: origins && origins.length ? origins : true,
    credentials: false
  })

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false
    })
  )

  const swaggerConfig = new DocumentBuilder()
    .setTitle('一城一味 API')
    .setDescription(
      '河南地域文化小程序配套后端（独立服务，暂未接入前端）。\n\n' +
        '统一响应包：{ code, message, data, traceId }。业务码：0 成功、40101 未登录、' +
        '40301 无权限、40401 不存在、42201 参数/业务校验、42901 限流、50001 服务异常、50301 依赖不可用。\n\n' +
        '鉴权：登录后传 `Authorization: Bearer <token>`；游客态传 `x-guest-id`。'
    )
    .setVersion('0.1.0')
    .addBearerAuth()
    .addApiKey({ type: 'apiKey', in: 'header', name: 'x-guest-id' }, 'guest-id')
    .addTag('内容与城市')
    .addTag('登录')
    .addTag('用户、收藏与浏览记录')
    .addTag('香牌')
    .addTag('香友')
    .addTag('会话与消息')
    .addTag('问牌牌（AI 问答）')
    .build()
  const document = SwaggerModule.createDocument(app, swaggerConfig)
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true }
  })

  app.enableShutdownHooks()
  Logger.log('Swagger 文档：/docs', 'Bootstrap')
  return app
}
