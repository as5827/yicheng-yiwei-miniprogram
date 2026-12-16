import { Module } from '@nestjs/common'
import { PlaquesController } from './plaques.controller'
import { PlaquesService } from './plaques.service'

@Module({
  controllers: [PlaquesController],
  providers: [PlaquesService]
})
export class PlaquesModule {}
