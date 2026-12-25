import { IsInt } from 'class-validator';

export class CreateMembershipDto {
  @IsInt()
  planId!: number;

  // TODO(M3): Remove userId from body and take from authenticated req.user.id
  @IsInt()
  userId!: number;
}
