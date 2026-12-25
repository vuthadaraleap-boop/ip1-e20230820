import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';

@Injectable()
export class PlansService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(activeOnly?: boolean) {
    return this.prisma.plan.findMany({
      where: activeOnly ? { active: true } : undefined,
      orderBy: { priceCents: 'asc' },
    });
  }

  async findOne(id: number) {
    const plan = await this.prisma.plan.findUnique({ where: { id } });
    if (!plan) {
      throw new NotFoundException(`Plan #${id} not found.`);
    }
    return plan;
  }

  create(dto: CreatePlanDto) {
    return this.prisma.plan.create({ data: dto });
  }

  async update(id: number, dto: UpdatePlanDto) {
    await this.findOne(id);
    return this.prisma.plan.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    const linkedCount = await this.prisma.membership.count({ where: { planId: id } });
    if (linkedCount > 0) {
      throw new BadRequestException(
        'Cannot delete a plan with existing memberships; deactivate it instead.',
      );
    }
    await this.prisma.plan.delete({ where: { id } });
  }
}
