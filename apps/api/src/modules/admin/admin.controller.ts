import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { AdminService } from './admin.service';
import { Role } from '@prisma/client';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  getUsers() {
    return this.adminService.getUsers();
  }

  @Post('users/:id/toggle-active')
  toggleUserActive(@Param('id') id: string) {
    return this.adminService.toggleUserActive(id);
  }

  @Get('stats')
  getPlatformStats() {
    return this.adminService.getPlatformStats();
  }

  @Post('franchisees')
  createFranchisee(@Body() dto: any) {
    return this.adminService.createFranchiseeWithPoint(dto);
  }

  @Get('tariffs')
  getTariffs() {
    return this.adminService.getTariffs();
  }

  @Post('tariffs')
  createTariff(@Body() dto: any) {
    return this.adminService.createTariff(dto);
  }

  @Post('tariffs/:id/toggle-active')
  toggleTariffActive(@Param('id') id: string) {
    return this.adminService.toggleTariffActive(id);
  }
}
