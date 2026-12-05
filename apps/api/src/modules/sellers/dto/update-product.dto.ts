import { IsString, IsOptional, IsUrl } from 'class-validator';

export class UpdateProductDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsUrl()
  @IsOptional()
  wbUrl?: string;

  @IsUrl()
  @IsOptional()
  ozonUrl?: string;

  @IsString()
  @IsOptional()
  promoCode?: string;
}
