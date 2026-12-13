import { PartialType } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator'

export class CreateEventDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  title: string

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string

  @IsString()
  @MinLength(2)
  venue: string

  /** @example "2027-01-31T19:00:00.000Z" */
  @IsDateString()
  date: string

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price: number

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  totalSeats: number
}

export class UpdateEventDto extends PartialType(CreateEventDto) {}
