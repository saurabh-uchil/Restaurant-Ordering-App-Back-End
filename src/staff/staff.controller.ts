/* eslint-disable prettier/prettier */

import {
  Body,
  Controller,
  Post,
  UseGuards,
} from "@nestjs/common";

import { StaffService } from "./staff.service";
import { JwtGuard } from "../auth/guards/jwt/jwt.guard";
import { CreateStaffDto } from "./dto/staff.dto";

// Replace this with your existing admin authentication guard.


@Controller("staff")
@UseGuards(JwtGuard)
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Post()
  async createStaff(@Body() dto: CreateStaffDto) {
    // Obtain this from the authenticated admin, never the request body.
    // Adjust this property to match your existing authenticated user.
    const restaurantId = "REPLACE_WITH_AUTHENTICATED_ADMIN_RESTAURANT_ID";

    return this.staffService.createStaff(dto, restaurantId);
  }
}
