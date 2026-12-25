import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MembershipStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMembershipDto } from './dto/create-membership.dto';
import { ConfirmMembershipDto } from './dto/confirm-membership.dto';

@Injectable()
export class MembershipsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(status: MembershipStatus = MembershipStatus.PENDING) {
    return this.prisma.membership.findMany({
      where: { status },
      include: {
        user: { select: { id: true, name: true, email: true } },
        plan: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const membership = await this.prisma.membership.findUnique({
      where: { id },
      include: {
        plan: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
    if (!membership) {
      throw new NotFoundException(`Membership #${id} not found.`);
    }
    return membership;
  }

  async requestPlan(dto: CreateMembershipDto) {
    const [plan, user] = await Promise.all([
      this.prisma.plan.findUnique({ where: { id: dto.planId } }),
      this.prisma.user.findUnique({ where: { id: dto.userId } }),
    ]);

    if (!user) {
      throw new NotFoundException(`User #${dto.userId} not found.`);
    }
    if (!plan || !plan.active) {
      throw new BadRequestException('Selected plan is not available.');
    }

    const now = new Date();
    const blocking = await this.prisma.membership.findFirst({
      where: {
        userId: dto.userId,
        OR: [
          { status: MembershipStatus.PENDING },
          { status: MembershipStatus.ACTIVE, endDate: { gte: now } },
        ],
      },
    });

    if (blocking) {
      throw new BadRequestException(
        blocking.status === MembershipStatus.PENDING
          ? 'You already have a pending membership request.'
          : 'You already have an active membership.',
      );
    }

    return this.prisma.membership.create({
      data: {
        userId: dto.userId,
        planId: plan.id,
        status: MembershipStatus.PENDING,
        priceCents: plan.priceCents,
        durationDays: plan.durationDays,
      },
    });
  }

  async confirmPayment(id: number, dto: ConfirmMembershipDto) {
    const membership = await this.findOne(id);
    if (membership.status !== MembershipStatus.PENDING) {
      throw new BadRequestException('Only PENDING memberships can be confirmed.');
    }

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + membership.durationDays - 1);

    return this.prisma.membership.update({
      where: { id },
      data: {
        status: MembershipStatus.ACTIVE,
        paymentMethod: dto.paymentMethod,
        paidAt: startDate,
        startDate,
        endDate,
      },
    });
  }

  async cancel(id: number) {
    const membership = await this.findOne(id);
    if (membership.status === MembershipStatus.CANCELLED) {
      throw new BadRequestException('Membership is already cancelled.');
    }
    await this.prisma.membership.update({
      where: { id },
      data: { status: MembershipStatus.CANCELLED },
    });
  }
}
