import { IsNumber, IsOptional, Min } from 'class-validator';

export class UpdateSlotRateDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  basePrice?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  overSizeSurcharge?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  demoPrice?: number | null;
}
