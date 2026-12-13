import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { InjectModel } from '@nestjs/mongoose'
import * as bcrypt from 'bcryptjs'
import { Model, Types } from 'mongoose'
import type {
  AuthResult,
  JwtPayload,
  ListUsersQuery,
  LoginPayload,
  Paginated,
  RegisterPayload,
  UserDto,
} from '@mini/shared'

import { escapeRegex, toPage } from '../../utils/pagination'
import { assertObjectId, rpcError } from '../../utils/rpc-error'
import { User, UserDocument, toUserDto } from '../user/user.schema'

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    const { email, password } = this.config.getOrThrow('admin')
    if (!email || !password) return
    const exists = await this.userModel.exists({ email: email.toLowerCase() })
    if (exists) return
    await this.userModel.create({
      email,
      name: 'Admin',
      role: 'admin',
      passwordHash: await this.hash(password),
    })
    this.logger.log(`Seeded admin ${email}`)
  }

  async register({ email, password, name }: RegisterPayload): Promise<AuthResult> {
    if (await this.userModel.exists({ email: email.toLowerCase() })) {
      throw rpcError(409, 'Email is already registered')
    }
    try {
      const user = await this.userModel.create({
        email,
        name,
        passwordHash: await this.hash(password),
      })
      return this.issue(user)
    } catch (e: any) {
      // race between exists() and create(): unique index wins
      if (e?.code === 11000) throw rpcError(409, 'Email is already registered')
      throw e
    }
  }

  async login({ email, password }: LoginPayload): Promise<AuthResult> {
    const user = await this.userModel.findOne({ email: email.toLowerCase() })
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw rpcError(401, 'Invalid email or password')
    }
    return this.issue(user)
  }

  async profile(userId: string): Promise<UserDto> {
    assertObjectId(userId, 'user id')
    const user = await this.userModel.findById(userId)
    if (!user) throw rpcError(404, 'User not found')
    return toUserDto(user)
  }

  async listUsers(query: ListUsersQuery): Promise<Paginated<UserDto>> {
    const { page, limit, skip } = toPage(query)
    const q = query.search?.trim()
    const filter = q
      ? { $or: [{ email: new RegExp(escapeRegex(q), 'i') }, { name: new RegExp(escapeRegex(q), 'i') }] }
      : {}
    const [users, total] = await Promise.all([
      this.userModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      this.userModel.countDocuments(filter),
    ])
    return { items: users.map(toUserDto), total, page, limit }
  }

  async findUsers(ids: string[]): Promise<UserDto[]> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id))
    const users = await this.userModel.find({ _id: { $in: valid } })
    return users.map(toUserDto)
  }

  private hash(password: string) {
    return bcrypt.hash(password, this.config.getOrThrow<number>('authentication.hashSize'))
  }

  private async issue(user: UserDocument): Promise<AuthResult> {
    const payload: JwtPayload = { sub: user._id.toString(), email: user.email, role: user.role }
    return { accessToken: await this.jwt.signAsync(payload), user: toUserDto(user) }
  }
}
