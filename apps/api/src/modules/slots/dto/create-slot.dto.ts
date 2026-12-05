import { IsString, IsEnum, IsOptional } from 'class-validator';

export class CreateSlotDto {
  @IsString()
  number!: string;

  @IsEnum(['STANDARD', 'PREMIUM', 'ENTRANCE'])
  @IsOptional()
  zone?: 'STANDARD' | 'PREMIUM' | 'ENTRANCE';
}
