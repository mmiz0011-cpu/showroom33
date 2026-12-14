import { IsInt, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateSizeValueDto {
  @IsString()
  @MinLength(1)
  label: string;

  @IsOptional()
  @IsInt()
  sort?: number;
}
