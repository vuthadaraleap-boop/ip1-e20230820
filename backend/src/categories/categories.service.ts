import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.category.findMany({
      include: { children: true },
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { children: true },
    });
    if (!category) {
      throw new NotFoundException(`Category #${id} not found.`);
    }
    return category;
  }

  async create(dto: CreateCategoryDto) {
    if (dto.parentId !== undefined && dto.parentId !== null) {
      const parent = await this.prisma.category.findUnique({ where: { id: dto.parentId } });
      if (!parent) {
        throw new BadRequestException(`Parent category #${dto.parentId} not found.`);
      }
    }
    return this.prisma.category.create({ data: dto });
  }

  async update(id: number, dto: UpdateCategoryDto) {
    await this.findOne(id);
    if (dto.parentId === id) {
      throw new BadRequestException('A category cannot be its own parent.');
    }
    return this.prisma.category.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    const [childCount, classCount] = await Promise.all([
      this.prisma.category.count({ where: { parentId: id } }),
      this.prisma.gymClass.count({ where: { categoryId: id } }),
    ]);

    if (childCount > 0) {
      throw new BadRequestException('Cannot delete a category that has child categories.');
    }
    if (classCount > 0) {
      throw new BadRequestException('Cannot delete a category assigned to existing classes.');
    }

    await this.prisma.category.delete({ where: { id } });
  }
}
