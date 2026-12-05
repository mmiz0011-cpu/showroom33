import { IsString } from 'class-validator';

export class CreatePointDto {
  @IsString()
  address!: string;

  @IsString()
  tcName!: string;
}
