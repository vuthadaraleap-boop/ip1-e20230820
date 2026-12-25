import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { MembershipStatus } from '@prisma/client';
import { MembershipsService } from './memberships.service';
import { CreateMembershipDto } from './dto/create-membership.dto';
import { ConfirmMembershipDto } from './dto/confirm-membership.dto';

@Controller('memberships')
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Get()
  findAll(@Query('status') status?: string) {
    if (status && !Object.values(MembershipStatus).includes(status as MembershipStatus)) {
      throw new BadRequestException('Invalid status filter. Use PENDING, ACTIVE, or CANCELLED.');
    }
    return this.membershipsService.findAll(status as MembershipStatus | undefined);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.membershipsService.findOne(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateMembershipDto) {
    return this.membershipsService.requestPlan(dto);
  }

  @Patch(':id/confirm')
  confirm(@Param('id', ParseIntPipe) id: number, @Body() dto: ConfirmMembershipDto) {
    return this.membershipsService.confirmPayment(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.membershipsService.cancel(id);
  }
}
