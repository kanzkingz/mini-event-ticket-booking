import { Type } from 'class-transformer'
import { IsBoolean, IsInt, IsMongoId, Max, Min } from 'class-validator'

export class CreateBookingDto {
  @IsMongoId()
  eventId: string

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  quantity: number
}

/** Simulated payment result (no real payment gateway). */
export class PayBookingDto {
  @IsBoolean()
  success: boolean
}
