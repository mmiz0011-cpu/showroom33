import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { SlotsService } from './slots.service';
import { Role } from '@prisma/client';

@Controller('sellers/available-slots')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SELLER)
export class PublicSlotsController {
  constructor(private readonly slotsService: SlotsService) {}

  @Get()
  findAllFree() {
    return this.slotsService.findAllFree();
  }
}
