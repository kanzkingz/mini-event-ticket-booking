import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator'

export class RegisterDto {
  /** @example "alice@example.com" */
  @IsEmail()
  email: string

  /** @example "secret123" */
  @IsString()
  @MinLength(6)
  @MaxLength(72)
  password: string

  /** @example "Alice" */
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name: string
}

export class LoginDto {
  /** @example "alice@example.com" */
  @IsEmail()
  email: string

  /** @example "secret123" */
  @IsString()
  @MinLength(1)
  password: string
}
