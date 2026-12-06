import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { ProductsService } from './services/products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Role } from '@prisma/client';

@Controller('sellers/products')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @Roles(Role.SELLER)
  create(@Body() dto: CreateProductDto, @CurrentUser() user: AuthenticatedUser) {
    return this.productsService.create(user.entityId!, dto);
  }

  @Get()
  @Roles(Role.SELLER)
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.productsService.findAllBySeller(user.entityId!);
  }

  @Get(':id')
  @Roles(Role.SELLER, Role.FRANCHISEE, Role.ADMIN)
  findOne(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.productsService.findOne(id, user.entityId!);
  }

  @Put(':id')
  @Roles(Role.SELLER)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.update(id, user.entityId!, dto);
  }

  @Post(':id/submit')
  @Roles(Role.SELLER)
  submitForModeration(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.productsService.submitForModeration(id, user.entityId!);
  }

  @Post(':id/approve')
  @Roles(Role.FRANCHISEE, Role.ADMIN)
  approve(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.productsService.approve(id, user.entityId!);
  }

  @Post(':id/reject')
  @Roles(Role.FRANCHISEE, Role.ADMIN)
  reject(
    @Param('id') id: string,
    @Body() body: { reason: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.reject(id, user.entityId!, body.reason);
  }

  @Post(':id/ship')
  @Roles(Role.SELLER)
  markShipped(
    @Param('id') id: string,
    @Body() body: { trackingNumber: string; deliveryService: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.markShipped(id, user.entityId!, body.trackingNumber, body.deliveryService);
  }

  @Post(':id/receive')
  @Roles(Role.FRANCHISEE, Role.ADMIN)
  markReceived(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.productsService.markReceived(id, user.entityId!);
  }

  @Post(':id/ready')
  @Roles(Role.FRANCHISEE, Role.ADMIN)
  markReady(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.productsService.markReady(id, user.entityId!);
  }

  @Post(':id/display')
  @Roles(Role.FRANCHISEE, Role.ADMIN)
  markDisplayed(
    @Param('id') id: string,
    @Body() body: { photos: string[]; notes?: string },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.markDisplayed(id, user.entityId!, body.photos, body.notes);
  }

  @Post(':id/return')
  @Roles(Role.SELLER)
  markReturned(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.productsService.markReturned(id, user.entityId!);
  }

  @Delete(':id')
  @Roles(Role.SELLER)
  remove(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.productsService.remove(id, user.entityId!);
  }
}
