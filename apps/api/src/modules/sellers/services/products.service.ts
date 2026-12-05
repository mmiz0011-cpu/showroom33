import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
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

  async remove(id: string, sellerId: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Товар не найден');
    if (product.sellerId !== sellerId) throw new ForbiddenException('Нет доступа к этому товару');

    return this.prisma.product.delete({ where: { id } });
  }
}
