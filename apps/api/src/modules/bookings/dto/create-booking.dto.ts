import { IsString, IsDateString } from 'class-validator';

export class CreateBookingDto {
  @IsString()
  slotId!: string;

  @IsString()
  productId!: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;
}
