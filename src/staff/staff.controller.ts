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

export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @UseGuards(JwtGuard)
  @Post(':restaurantId')
  async createStaff(@Body() dto: CreateStaffDto, @Param('restaurantId') restaurantId: string) {
    return this.staffService.createStaff(dto, restaurantId);
  }

  @UseGuards(JwtGuard)
  @Get(':restaurantId')
  async getStaffByRestaurant(@Param('restaurantId') restaurantId: string) {
    return await this.staffService.getStaffByRestaurant(restaurantId);
  }

  @UseGuards(JwtGuard)
  @Patch(':restaurantId/disable/:staffId')
  async disableStaff(
    @Param('restaurantId') restaurantId: string,
    @Param('staffId') staffId: string,
  ) {
    return await this.staffService.disableStaff(restaurantId, parseInt(staffId));
  }

  @Post(':restaurantId/login')
  async loginStaff(@Param('restaurantId') restaurantId: string, @Body() body: { staffId: string; accessCode: string }) {
    return await this.staffService.loginStaff(restaurantId, body.staffId, body.accessCode);
  }
  
}
