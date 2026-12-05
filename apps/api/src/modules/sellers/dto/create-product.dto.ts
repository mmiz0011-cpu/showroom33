import { IsString, IsOptional, IsUrl, IsArray } from 'class-validator';

export class CreateProductDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];

  @IsOptional()
  @IsUrl()
  wbUrl?: string;

  @IsOptional()
  @IsUrl()
  ozonUrl?: string;

  @IsString()
  promoCode!: string;
}
