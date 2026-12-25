import { IsInt } from 'class-validator';

export class CreateBookingDto {
  @IsInt()
  classId!: number;

  // TODO(M3): Remove userId from body and take from authenticated req.user.id
  @IsInt()
  userId!: number;
}
