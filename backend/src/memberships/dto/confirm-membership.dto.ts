import { PaymentMethod } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class ConfirmMembershipDto {
  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;
}
