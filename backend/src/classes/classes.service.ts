import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, ClassStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';

export interface ClassFilterQuery {
  search?: string;
  categoryId?: number;
  tagId?: number;
  from?: Date;
  to?: Date;
  page?: number;
  limit?: number;
}

@Injectable()
export class ClassesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ClassFilterQuery) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 10));
    const now = new Date();

    const startsAtFilter: Prisma.DateTimeFilter = {
      gt: query.from && query.from > now ? query.from : now,
      ...(query.to ? { lte: query.to } : {}),
    };

    const where: Prisma.GymClassWhereInput = {
      status: ClassStatus.SCHEDULED,
      startsAt: startsAtFilter,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.tagId ? { tags: { some: { tagId: query.tagId } } } : {}),
      ...(query.search ? { title: { contains: query.search, mode: 'insensitive' } } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.gymClass.findMany({
        where,
        orderBy: { startsAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: true,
          coach: { select: { id: true, name: true } },
          tags: { include: { tag: true } },
          _count: { select: { bookings: { where: { status: BookingStatus.BOOKED } } } },
        },
      }),
      this.prisma.gymClass.count({ where }),
    ]);

    const data = items.map(({ _count, ...cls }) => ({
      ...cls,
      seatsLeft: Math.max(0, cls.capacity - _count.bookings),
    }));

    return { data, total, page, limit };
  }

  async findOne(id: number) {
    const cls = await this.prisma.gymClass.findUnique({
      where: { id },
      include: {
        category: true,
        coach: { select: { id: true, name: true } },
        tags: { include: { tag: true } },
        _count: { select: { bookings: { where: { status: BookingStatus.BOOKED } } } },
      },
    });
    if (!cls) {
      throw new NotFoundException(`Class #${id} not found.`);
    }
    const { _count, ...rest } = cls;
    return { ...rest, seatsLeft: Math.max(0, rest.capacity - _count.bookings) };
  }

  async create(dto: CreateClassDto) {
    if (dto.startsAt <= new Date()) {
      throw new BadRequestException('Class start time must be in the future.');
    }

    const [category, coach] = await Promise.all([
      this.prisma.category.findUnique({ where: { id: dto.categoryId } }),
      this.prisma.user.findUnique({ where: { id: dto.coachId } }),
    ]);

    if (!category || !category.active) {
      throw new BadRequestException('Invalid or inactive category.');
    }
    if (!coach) {
      throw new NotFoundException(`Coach #${dto.coachId} not found.`);
    }

    const { tagIds, ...classData } = dto;
    return this.prisma.gymClass.create({
      data: {
        ...classData,
        tags: tagIds?.length ? { create: tagIds.map((tagId) => ({ tagId })) } : undefined,
      },
      include: {
        category: true,
        coach: { select: { id: true, name: true } },
        tags: { include: { tag: true } },
      },
    });
  }

  async update(id: number, dto: UpdateClassDto) {
    const existing = await this.prisma.gymClass.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Class #${id} not found.`);
    }
    if (existing.status !== ClassStatus.SCHEDULED || existing.startsAt <= new Date()) {
      throw new BadRequestException('Only scheduled classes that have not started can be edited.');
    }
    if (dto.startsAt && dto.startsAt <= new Date()) {
      throw new BadRequestException('Updated start time must be in the future.');
    }

    const { tagIds, ...data } = dto;
    return this.prisma.gymClass.update({
      where: { id },
      data: {
        ...data,
        ...(tagIds !== undefined
          ? {
              tags: {
                deleteMany: {},
                create: tagIds.map((tagId) => ({ tagId })),
              },
            }
          : {}),
      },
      include: {
        category: true,
        coach: { select: { id: true, name: true } },
        tags: { include: { tag: true } },
      },
    });
  }

  async remove(id: number) {
    const existing = await this.prisma.gymClass.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Class #${id} not found.`);
    }
    if (existing.startsAt <= new Date()) {
      throw new BadRequestException('Cannot cancel a class that has already started.');
    }

    await this.prisma.gymClass.update({
      where: { id },
      data: { status: ClassStatus.CANCELLED },
    });
  }
}
