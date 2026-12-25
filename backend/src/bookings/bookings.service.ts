import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, ClassStatus, MembershipStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId?: number, filter?: 'upcoming' | 'past', page = 1, limit = 10) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(50, Math.max(1, limit));
    const now = new Date();

    const where: Prisma.BookingWhereInput = {
      ...(userId ? { userId } : {}),
      ...(filter === 'upcoming' ? { gymClass: { startsAt: { gt: now } } } : {}),
      ...(filter === 'past' ? { gymClass: { startsAt: { lte: now } } } : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: { gymClass: { include: { category: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.booking.count({ where }),
    ]);

    return { data, total, page: safePage, limit: safeLimit };
  }

  async findOne(id: number) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: { gymClass: true },
    });
    if (!booking) {
      throw new NotFoundException(`Booking #${id} not found.`);
    }
    return booking;
  }

  async create(dto: CreateBookingDto) {
    return this.prisma.$transaction(
      async (tx) => {
        const gymClass = await tx.gymClass.findUnique({ where: { id: dto.classId } });
        if (!gymClass) {
          throw new NotFoundException(`Class #${dto.classId} not found.`);
        }
        if (gymClass.status !== ClassStatus.SCHEDULED || gymClass.startsAt <= new Date()) {
          throw new BadRequestException('This class is not open for booking.');
        }

        const activeMembership = await tx.membership.findFirst({
          where: {
            userId: dto.userId,
            status: MembershipStatus.ACTIVE,
            startDate: { lte: gymClass.startsAt },
            endDate: { gte: gymClass.startsAt },
          },
        });
        if (!activeMembership) {
          throw new BadRequestException(
            'An active membership covering the class date is required.',
          );
        }

        const existing = await tx.booking.findUnique({
          where: { classId_userId: { classId: dto.classId, userId: dto.userId } },
        });
        if (existing && existing.status === BookingStatus.BOOKED) {
          throw new BadRequestException('You already booked this class.');
        }

        const bookedCount = await tx.booking.count({
          where: { classId: dto.classId, status: BookingStatus.BOOKED },
        });
        if (bookedCount >= gymClass.capacity) {
          throw new BadRequestException('Class is full.');
        }

        if (existing) {
          return tx.booking.update({
            where: { id: existing.id },
            data: { status: BookingStatus.BOOKED, cancelledAt: null },
          });
        }

        return tx.booking.create({
          data: {
            classId: dto.classId,
            userId: dto.userId,
            status: BookingStatus.BOOKED,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async cancel(id: number) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: { gymClass: true },
    });
    if (!booking) {
      throw new NotFoundException(`Booking #${id} not found.`);
    }
    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('Booking is already cancelled.');
    }

    const twoHoursMs = 2 * 60 * 60 * 1000;
    if (booking.gymClass.startsAt.getTime() - Date.now() < twoHoursMs) {
      throw new BadRequestException('Too late to cancel.');
    }

    await this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED, cancelledAt: new Date() },
    });
  }
}
