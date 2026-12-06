import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateProductDto } from '../dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async create(sellerId: string, dto: CreateProductDto) {
    return this.prisma.product.create({
      data: {
        ...dto,
        sellerId,
        status: 'DRAFT',
      },
    });
  }

  async findAllBySeller(sellerId: string) {
    return this.prisma.product.findMany({
      where: { sellerId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, sellerId: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Товар не найден');
    if (product.sellerId !== sellerId) throw new ForbiddenException('Нет доступа к этому товару');
    return product;
  }

  async update(id: string, sellerId: string, dto: UpdateProductDto) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Товар не найден');
    if (product.sellerId !== sellerId) throw new ForbiddenException('Нет доступа к этому товару');

    return this.prisma.product.update({
      where: { id },
      data: dto,
    });
  }

  async submitForModeration(id: string, sellerId: string) {
    const product = await this.findOne(id, sellerId);
    if (product.status !== 'DRAFT') {
      throw new BadRequestException('Можно отправить на модерацию только черновик');
    }
    return this.prisma.product.update({
      where: { id },
      data: { status: 'SUBMITTED' },
    });
  }

  async approve(id: string, franchiseeId: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Товар не найден');
    
    const booking = await this.prisma.booking.findFirst({
      where: {
        productId: id,
        slot: { point: { franchiseeId } },
      },
    });
    if (!booking) throw new ForbiddenException('Нет доступа к этому товару');

    return this.prisma.product.update({
      where: { id },
      data: { status: 'APPROVED' },
    });
  }

  async reject(id: string, franchiseeId: string, reason: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Товар не найден');
    
    const booking = await this.prisma.booking.findFirst({
      where: {
        productId: id,
        slot: { point: { franchiseeId } },
      },
    });
    if (!booking) throw new ForbiddenException('Нет доступа к этому товару');

    return this.prisma.product.update({
      where: { id },
      data: { status: 'REJECTED', rejectionReason: reason },
    });
  }

  async markShipped(id: string, sellerId: string, trackingNumber: string, deliveryService: string) {
    const product = await this.findOne(id, sellerId);
    if (product.status !== 'APPROVED') {
      throw new BadRequestException('Можно отправить только одобренный товар');
    }
    return this.prisma.product.update({
      where: { id },
      data: { 
        status: 'SHIPPING', 
        trackingNumber, 
        deliveryService,
        shippedAt: new Date(),
      },
    });
  }

  async markReceived(id: string, franchiseeId: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Товар не найден');
    
    const booking = await this.prisma.booking.findFirst({
      where: {
        productId: id,
        slot: { point: { franchiseeId } },
      },
    });
    if (!booking) throw new ForbiddenException('Нет доступа к этому товару');

    return this.prisma.product.update({
      where: { id },
      data: { status: 'DELIVERED', receivedAt: new Date() },
    });
  }

  async markReady(id: string, franchiseeId: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Товар не найден');
    
    const booking = await this.prisma.booking.findFirst({
      where: {
        productId: id,
        slot: { point: { franchiseeId } },
      },
    });
    if (!booking) throw new ForbiddenException('Нет доступа к этому товару');

    return this.prisma.product.update({
      where: { id },
      data: { status: 'PREPARING', readyAt: new Date() },
    });
  }

  async markDisplayed(id: string, franchiseeId: string, photos: string[], notes?: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Товар не найден');
    
    const booking = await this.prisma.booking.findFirst({
      where: {
        productId: id,
        slot: { point: { franchiseeId } },
      },
    });
    if (!booking) throw new ForbiddenException('Нет доступа к этому товару');

    return this.prisma.product.update({
      where: { id },
      data: { 
        status: 'DISPLAYED', 
        displayedAt: new Date(),
        displayPhotos: photos,
        displayNotes: notes,
      },
    });
  }

  async markReturned(id: string, sellerId: string) {
    const product = await this.findOne(id, sellerId);
    return this.prisma.product.update({
      where: { id },
      data: { status: 'RETURNED', returnedAt: new Date() },
    });
  }

  async remove(id: string, sellerId: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Товар не найден');
    if (product.sellerId !== sellerId) throw new ForbiddenException('Нет доступа к этому товару');

    return this.prisma.product.delete({ where: { id } });
  }
}
