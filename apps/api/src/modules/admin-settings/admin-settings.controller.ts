import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { AdminSettingsService } from './admin-settings.service';
import { UpdateSlotTypeDto } from './dto/update-slot-type.dto';
import { UpdateSlotRateDto } from './dto/update-slot-rate.dto';
import { UpdateBillingConfigDto } from './dto/update-billing-config.dto';
import { CreateSizeValueDto } from './dto/create-size-value.dto';

@Controller('admin/settings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminSettingsController {
  constructor(private readonly service: AdminSettingsService) {}

  @Get('slot-types')
  getSlotTypes() {
    return this.service.getSlotTypes();
  }

  @Patch('slot-types/:id')
  updateSlotType(@Param('id') id: string, @Body() dto: UpdateSlotTypeDto) {
    return this.service.updateSlotType(id, dto);
  }

  @Get('slot-rates')
  getSlotRates() {
    return this.service.getSlotRates();
  }

  @Patch('slot-rates/:id')
  updateSlotRate(@Param('id') id: string, @Body() dto: UpdateSlotRateDto) {
    return this.service.updateSlotRate(id, dto);
  }

  @Get('billing-config')
  getBillingConfig() {
    return this.service.getBillingConfig();
  }

  @Patch('billing-config')
  updateBillingConfig(@Body() dto: UpdateBillingConfigDto) {
    return this.service.updateBillingConfig(dto);
  }

  @Get('size-values')
  getSizeValues() {
    return this.service.getSizeValues();
  }

  @Post('size-values')
  createSizeValue(@Body() dto: CreateSizeValueDto) {
    return this.service.createSizeValue(dto);
  }

  @Delete('size-values/:id')
  deleteSizeValue(@Param('id') id: string) {
    return this.service.deleteSizeValue(id);
  }
}
