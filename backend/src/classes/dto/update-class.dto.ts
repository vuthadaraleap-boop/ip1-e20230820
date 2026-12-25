import { PartialType } from '@nestjs/mapped-types';
import { ClassStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { CreateClassDto } from './create-class.dto';

export class UpdateClassDto extends PartialType(CreateClassDto) {
  @IsOptional()
  @IsEnum(ClassStatus)
  status?: ClassStatus;
}
