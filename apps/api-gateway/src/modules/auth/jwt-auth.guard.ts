import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import type { JwtPayload, Role } from '@mini/shared'

import { IS_PUBLIC, ROLES } from '../../constants'

/** Global guard: every route needs a valid Bearer token unless marked @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()]
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true

    const req = ctx.switchToHttp().getRequest()
    const [type, token] = (req.headers.authorization ?? '').split(' ')
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Missing bearer token')
    try {
      req.user = await this.jwt.verifyAsync<JwtPayload>(token)
    } catch {
      throw new UnauthorizedException('Invalid or expired token')
    }

    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES, targets)
    if (roles?.length && !roles.includes(req.user.role)) {
      throw new ForbiddenException('Insufficient role')
    }
    return true
  }
}
