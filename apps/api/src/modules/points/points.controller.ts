import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PointsService } from './points.service';
import { CreatePointDto } from './dto/create-point.dto';
import { UpdatePointDto } from './dto/update-point.dto';
import { Role } from '@prisma/client';

@Controller('franchisee/point')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.FRANCHISEE)
export class PointsController {
  constructor(private readonly pointsService: PointsService) {}

  @Post()
  create(@Body() dto: CreatePointDto, @CurrentUser() user: AuthenticatedUser) {
    return this.pointsService.create(user.entityId!, dto);
  }

  @Get()
  findOne(@CurrentUser() user: AuthenticatedUser) {
    return this.pointsService.findOne(user.entityId!);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePointDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.pointsService.update(id, user.entityId!, dto);
  }
}
