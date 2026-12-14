import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateSlotTypeDto {
  @IsOptional()
  @IsBoolean()
  demoAllowed?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
