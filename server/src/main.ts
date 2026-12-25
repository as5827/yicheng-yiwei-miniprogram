import 'dotenv/config'
import 'reflect-metadata'
import { Logger } from '@nestjs/common'
import { createApp } from './app.factory'

async function bootstrap(): Promise<void> {
  const app = await createApp()
  const port = Number(process.env.PORT ?? 3001) || 3001
  await app.listen(port, '0.0.0.0')
  Logger.log(`一城一味后端已启动：http://127.0.0.1:${port}/api/v1`, 'Bootstrap')
}

bootstrap().catch((error) => {
  // 启动失败必须让进程退出，而不是留一个半死的服务
  console.error(error)
  process.exitCode = 1
})
