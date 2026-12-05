import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { SlotsService } from './slots.service';
import { CreateSlotDto } from './dto/create-slot.dto';
import { UpdateSlotDto } from './dto/update-slot.dto';
import { Role } from '@prisma/client';

@Controller('franchisee/points')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.FRANCHISEE)
export class SlotsController {
  constructor(private readonly slotsService: SlotsService) {}

  @Post(':pointId/slots')
  create(
    @Param('pointId') pointId: string,
    @Body() dto: CreateSlotDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.slotsService.create(pointId, user.entityId!, dto);
  }

  @Get(':pointId/slots')
  findAll(
    @Param('pointId') pointId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.slotsService.findAllByPoint(pointId, user.entityId!);
  }

  @Put('slots/:id/status')
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.slotsService.updateStatus(id, user.entityId!, status);
  }
}
