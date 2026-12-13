import { Body, Controller, Get, HttpCode, Inject, Post } from '@nestjs/common'
import { ClientProxy } from '@nestjs/microservices'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { AUTH, CLIENTS } from '@mini/shared'
import type { AuthResult, JwtPayload, UserDto } from '@mini/shared'

import { CurrentUser, Public } from '../../decorators/auth.decorator'
import { call } from '../../utils/rpc'
import { LoginDto, RegisterDto } from './dto/auth.dto'

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(@Inject(CLIENTS.AUTH) private readonly authClient: ClientProxy) {}

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return call<AuthResult>(this.authClient, AUTH.REGISTER, dto)
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return call<AuthResult>(this.authClient, AUTH.LOGIN, dto)
  }

  @ApiBearerAuth()
  @Get('me')
  me(@CurrentUser() user: JwtPayload) {
    return call<UserDto>(this.authClient, AUTH.PROFILE, { userId: user.sub })
  }
}
