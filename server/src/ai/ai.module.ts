import { Module } from '@nestjs/common'
import { AiController } from './ai.controller'
import { AiRateLimiterService } from './ai-rate-limiter.service'
import { AiRetrieverService } from './ai-retriever.service'
import { AiService } from './ai.service'
import { DifyService } from './dify.service'

@Module({
  controllers: [AiController],
  providers: [AiService, AiRetrieverService, AiRateLimiterService, DifyService]
})
export class AiModule {}
