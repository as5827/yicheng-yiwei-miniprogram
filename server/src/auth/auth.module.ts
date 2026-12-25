import { Global, Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import type { JwtSignOptions } from '@nestjs/jwt'
import { AuthController } from './auth.controller'
import { AuthGuard } from './auth.guard'
import { AuthService } from './auth.service'

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET?.trim()
        if (!secret && process.env.NODE_ENV === 'production') {
          throw new Error('生产环境必须配置 JWT_SECRET')
        }
        return {
          secret: secret || 'ycyw-dev-only-secret-change-me',
          signOptions: {
            expiresIn: (process.env.JWT_EXPIRES_IN?.trim() || '30d') as JwtSignOptions['expiresIn']
          }
        }
      }
    })
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard],
  exports: [AuthService, AuthGuard, JwtModule]
})
export class AuthModule {}
