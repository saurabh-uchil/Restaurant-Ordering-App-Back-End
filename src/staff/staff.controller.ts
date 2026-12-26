/* eslint-disable prettier/prettier */

import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";

import { StaffService } from "./staff.service";
import { JwtGuard } from "../auth/guards/jwt/jwt.guard";
import { CreateStaffDto } from "./dto/staff.dto";

@Controller("staff")
@UseGuards(JwtGuard)
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Post(':restaurantId')
  async createStaff(@Body() dto: CreateStaffDto, @Param('restaurantId') restaurantId: string) {
    return this.staffService.createStaff(dto, restaurantId);
  }

  @Get(':restaurantId')
  async getStaffByRestaurant(@Param('restaurantId') restaurantId: string) {
    return await this.staffService.getStaffByRestaurant(restaurantId);
  }

  @Patch(':restaurantId/disable/:staffId')
  async disableStaff(
    @Param('restaurantId') restaurantId: string,
    @Param('staffId') staffId: string,
  ) {
    return await this.staffService.disableStaff(restaurantId, parseInt(staffId));
  }
}
