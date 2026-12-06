import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { ScansService } from './scans.service';
import { CreateScanDto, ScanFilterDto } from './dto/create-scan.dto';
import { Role } from '@prisma/client';

@Controller('scans')
export class ScansController {
  constructor(private readonly scansService: ScansService) {}

  @Post()
  create(@Body() dto: CreateScanDto) {
    return this.scansService.create(dto);
  }

  @Get('slot/:slotId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.FRANCHISEE, Role.ADMIN)
  getSlotStats(
    @Param('slotId') slotId: string,
    @Query() filter: ScanFilterDto,
  ) {
    return this.scansService.getStatsBySlot(slotId, filter);
  }

  @Get('seller')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SELLER)
  getSellerStats(
    @CurrentUser() user: AuthenticatedUser,
    @Query() filter: ScanFilterDto,
  ) {
    return this.scansService.getStatsBySeller(user.entityId!, filter);
  }

  @Get('point/:pointId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.FRANCHISEE, Role.ADMIN)
  getPointStats(
    @Param('pointId') pointId: string,
    @Query() filter: ScanFilterDto,
  ) {
    return this.scansService.getStatsByPoint(pointId, filter);
  }
}
