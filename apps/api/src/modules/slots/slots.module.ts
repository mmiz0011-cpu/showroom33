import { Module } from '@nestjs/common';
import { SlotsService } from './slots.service';
import { SlotsController } from './slots.controller';
import { PublicSlotsController } from './public-slots.controller';
import { PublicSlotController } from './public-slot.controller';

@Module({
  controllers: [SlotsController, PublicSlotsController, PublicSlotController],
  providers: [SlotsService],
  exports: [SlotsService],
})
export class SlotsModule {}
