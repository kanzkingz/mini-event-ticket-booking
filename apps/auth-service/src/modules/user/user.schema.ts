import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument } from 'mongoose'
import type { Role, UserDto } from '@mini/shared'

@Schema({ collection: 'users', timestamps: true })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string

  @Prop({ required: true })
  passwordHash: string

  @Prop({ required: true, trim: true })
  name: string

  @Prop({ type: String, enum: ['user', 'admin'], default: 'user' })
  role: Role

  createdAt: Date
}

export type UserDocument = HydratedDocument<User>
export const UserSchema = SchemaFactory.createForClass(User)

export const toUserDto = (u: UserDocument): UserDto => ({
  id: u._id.toString(),
  email: u.email,
  name: u.name,
  role: u.role,
  createdAt: u.createdAt?.toISOString(),
})
