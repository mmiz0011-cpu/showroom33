import { IsString, IsOptional, IsDateString } from 'class-validator';

export class CreateScanDto {
  @IsString()
  slotId!: string;

  @IsString()
  @IsOptional()
  productId?: string;

  @IsString()
  @IsOptional()
  utmSource?: string;

  @IsString()
  @IsOptional()
  utmShelf?: string;
}

export class ScanFilterDto {
  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;
}
