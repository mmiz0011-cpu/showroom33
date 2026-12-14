import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { BillingService } from './billing.service';
import { QuoteRequestDto } from './dto/quote-request.dto';

@Controller('billing')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SELLER, Role.ADMIN)
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post('quote')
  quote(@Body() dto: QuoteRequestDto) {
    return this.billingService.quote(dto);
  }
}
