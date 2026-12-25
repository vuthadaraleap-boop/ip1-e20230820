import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsDate,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateClassDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @Type(() => Date)
  @IsDate()
  startsAt!: Date;

  @IsInt()
  @Min(15)
  durationMinutes!: number;

  @IsInt()
  @Min(1)
  capacity!: number;

  @IsInt()
  categoryId!: number;

  @IsInt()
  coachId!: number;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  tagIds?: number[];
}
