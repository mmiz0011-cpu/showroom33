import { IsNumber, IsOptional, Min } from 'class-validator';

export class UpdateBillingConfigDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  baseSizeN?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  storagePricePerWeek?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  initialDemoQuota?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  demoCooldownDays?: number;
}
