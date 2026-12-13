import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'
import { AUTH } from '@mini/shared'
import type { LoginPayload, RegisterPayload } from '@mini/shared'

import { AuthService } from './auth.service'

@Controller()
export class AuthMicroservice {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern(AUTH.REGISTER)
  register(@Payload() payload: RegisterPayload) {
    return this.authService.register(payload)
  }

  @MessagePattern(AUTH.LOGIN)
  login(@Payload() payload: LoginPayload) {
    return this.authService.login(payload)
  }

  @MessagePattern(AUTH.PROFILE)
  profile(@Payload() payload: { userId: string }) {
    return this.authService.profile(payload.userId)
  }
}
