import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import { Category, PlacementMode } from '@prisma/client';

export class QuoteItemDto {
  @IsEnum(Category)
  category: Category;

  @IsEnum(PlacementMode)
  placementMode: PlacementMode;

  @IsIn(['HANGER', 'SHOE_SHELF', 'SHOWCASE'])
  slotTypeCode: 'HANGER' | 'SHOE_SHELF' | 'SHOWCASE';

  @IsInt()
  @Min(0)
  sizesCount: number;

  @IsOptional()
  @IsArray()
  sizeLabels?: string[];
}

export class QuoteRequestDto {
  @IsIn([2, 4])
  durationWeeks: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => QuoteItemDto)
  items: QuoteItemDto[];
}
