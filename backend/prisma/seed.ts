import { PrismaClient, Role, ClassStatus, MembershipStatus, PaymentMethod } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 1. Seed one account per role
  const admin = await prisma.user.upsert({
    where: { email: 'admin@gym.local' },
    update: {},
    create: { name: 'Admin User', email: 'admin@gym.local', passwordHash, role: Role.ADMIN },
  });

  const staff = await prisma.user.upsert({
    where: { email: 'staff@gym.local' },
    update: {},
    create: { name: 'Coach Dara', email: 'staff@gym.local', passwordHash, role: Role.STAFF },
  });

  const member = await prisma.user.upsert({
    where: { email: 'member@gym.local' },
    update: {},
    create: { name: 'Sokha Member', email: 'member@gym.local', passwordHash, role: Role.MEMBER },
  });

  // 2. Seed 3 plans
  let monthlyPlan = await prisma.plan.findFirst({ where: { name: 'Monthly Standard' } });
  if (!monthlyPlan) {
    const plans = await prisma.plan.createManyAndReturn({
      data: [
        {
          name: 'Monthly Standard',
          description: 'Full gym access and group classes for 30 days',
          priceCents: 3500,
          durationDays: 30,
          active: true,
        },
        {
          name: 'Quarterly Pro',
          description: '90-day full access at a discounted rate',
          priceCents: 9000,
          durationDays: 90,
          active: true,
        },
        {
          name: 'Annual Elite',
          description: '365-day unlimited gym and class access',
          priceCents: 30000,
          durationDays: 365,
          active: true,
        },
      ],
    });
    monthlyPlan = plans[0];
  }

  // 3. Seed category tree
  let strengthCat = await prisma.category.findFirst({ where: { name: 'Strength' } });
  if (!strengthCat) {
    strengthCat = await prisma.category.create({ data: { name: 'Strength', active: true } });
    await prisma.category.create({
      data: { name: 'Hypertrophy', parentId: strengthCat.id, active: true },
    });
  }

  let cardioCat = await prisma.category.findFirst({ where: { name: 'Cardio' } });
  if (!cardioCat) {
    cardioCat = await prisma.category.create({ data: { name: 'Cardio', active: true } });
    await prisma.category.create({
      data: { name: 'HIIT', parentId: cardioCat.id, active: true },
    });
  }

  // 4. Seed tag tree
  let intensityTag = await prisma.tag.findFirst({ where: { name: 'Intensity' } });
  let beginnerTag = await prisma.tag.findFirst({ where: { name: 'Beginner Friendly' } });
  if (!intensityTag) {
    intensityTag = await prisma.tag.create({ data: { name: 'Intensity', active: true } });
    beginnerTag = await prisma.tag.create({
      data: { name: 'Beginner Friendly', parentId: intensityTag.id, active: true },
    });
    await prisma.tag.create({
      data: { name: 'High Intensity', parentId: intensityTag.id, active: true },
    });
  }

  // 5. Seed active membership for the seeded member
  const existingMembership = await prisma.membership.findFirst({ where: { userId: member.id } });
  if (!existingMembership && monthlyPlan) {
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + monthlyPlan.durationDays - 1);

    await prisma.membership.create({
      data: {
        userId: member.id,
        planId: monthlyPlan.id,
        status: MembershipStatus.ACTIVE,
        priceCents: monthlyPlan.priceCents,
        durationDays: monthlyPlan.durationDays,
        startDate,
        endDate,
        paidAt: startDate,
        paymentMethod: PaymentMethod.CASH,
      },
    });
  }

  // 6. Seed upcoming classes
  const classCount = await prisma.gymClass.count();
  if (classCount === 0) {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const inTwoDays = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const upperBody = await prisma.gymClass.create({
      data: {
        title: 'Upper Body Strength',
        description: 'Compound lifts targeting chest, back, shoulders, and arms.',
        startsAt: tomorrow,
        durationMinutes: 60,
        capacity: 12,
        status: ClassStatus.SCHEDULED,
        categoryId: strengthCat.id,
        coachId: staff.id,
      },
    });

    await prisma.gymClass.create({
      data: {
        title: 'Morning HIIT Conditioning',
        description: 'High-energy interval circuits for stamina and conditioning.',
        startsAt: inTwoDays,
        durationMinutes: 45,
        capacity: 15,
        status: ClassStatus.SCHEDULED,
        categoryId: cardioCat.id,
        coachId: staff.id,
      },
    });

    if (beginnerTag) {
      await prisma.classTag.create({
        data: { classId: upperBody.id, tagId: beginnerTag.id },
      });
    }
  }

  console.log('Seed completed:', {
    admin: { id: admin.id, email: admin.email },
    staff: { id: staff.id, email: staff.email },
    member: { id: member.id, email: member.email },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
