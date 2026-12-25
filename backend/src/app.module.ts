import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { PlansModule } from './plans/plans.module';
import { CategoriesModule } from './categories/categories.module';
import { ClassesModule } from './classes/classes.module';
import { MembershipsModule } from './memberships/memberships.module';
import { BookingsModule } from './bookings/bookings.module';

@Module({
  imports: [
    PrismaModule,
    PlansModule,
    CategoriesModule,
    ClassesModule,
    MembershipsModule,
    BookingsModule,
  ],
})
export class AppModule {}
