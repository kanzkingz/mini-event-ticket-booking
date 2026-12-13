import { Type } from 'class-transformer'
import { IsIn, IsInt, IsMongoId, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'
import type { BookingStatus } from '@mini/shared'

export class PageQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number
}

export class ListUsersQueryDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string
}

export class ListBookingsQueryDto extends PageQueryDto {
  @IsOptional()
  @IsIn(['PENDING', 'CONFIRMED', 'FAILED'])
  status?: BookingStatus

  @IsOptional()
  @IsMongoId()
  eventId?: string
}
