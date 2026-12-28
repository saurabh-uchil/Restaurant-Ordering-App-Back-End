/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable prettier/prettier */
import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomInt } from 'crypto';
import * as bcrypt from 'bcrypt';
import { Staff } from './schema/staff.schema';
import { StaffCounter } from './schema/staff.counter.schema';
import { CreateStaffDto } from './dto/staff.dto';
import { Types } from 'mongoose';
import { JwtService } from '@nestjs/jwt';


@Injectable()
export class StaffService {
  constructor(
    @InjectModel('Staff')
    private readonly staffModel: Model<Staff>,

    @InjectModel('StaffCounter')
    private readonly counterModel: Model<StaffCounter>,

    private readonly jwtService: JwtService
  ) {}

  async createStaff(dto: CreateStaffDto, restaurantId: string) {
    const name = dto.name.trim();

    if (!name) {
      throw new BadRequestException('Staff name is required');
    }

    // Generate the next sequential Staff ID
    const counter = await this.counterModel.findOneAndUpdate(
      { name: `staff:${restaurantId}` },
      { $inc: { sequence: 1 } },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      },
    );

    const staffId = counter.sequence;

    // Generate a random 4-digit PIN
    const pin = randomInt(1000, 10000).toString();

    // Hash PIN before storing
    const salt = await bcrypt.genSalt(10);
    const pinHash = await bcrypt.hash(pin, salt);
    const restaurantObjectId = new Types.ObjectId(restaurantId);

    const staff = await this.staffModel.create({
      staffId,
      name,
      restaurantId: restaurantObjectId,
      pinHash,
    });

    return {
      staff: {
        _id: staff._id,
        staffId: staff.staffId,
        name: staff.name,
        restaurantId: staff.restaurantId,
        isActive: staff.isActive,
      },
      accessCode: pin,
    };
  }

  async getStaffByRestaurant(restaurantId: string) {
    const restaurantObjectId = new Types.ObjectId(restaurantId);
    return await this.staffModel
      .find({ restaurantId: restaurantObjectId })
      .select('-pinHash');
  }

  async disableStaff(restaurantId: string, staffId: number) {
    const restaurantObjectId = new Types.ObjectId(restaurantId);
    return await this.staffModel
      .findOneAndUpdate(
        { restaurantId: restaurantObjectId, staffId },
        { isActive: false },
        { new: true },
      )
      .select('-pinHash');
  }

  async generateToken(payload, expiry){
        const token = await this.jwtService.signAsync(payload, {
            secret: process.env.JWT_SECRET,
            expiresIn: expiry
        });
        return token;
    }

  async loginStaff(restaurantId: string, staffId: string, accessCode: string) {
    const restaurantObjectId = new Types.ObjectId(restaurantId);
    const staff = await this.staffModel.findOne({ staffId: parseInt(staffId), restaurantId: restaurantObjectId });
    console.log('Staff found:', staff); // Debugging line
    if (!staff) {
      throw new BadRequestException('Invalid Staff ID or Access Code');
    }

    const isMatch = await bcrypt.compare(accessCode, staff.pinHash);

    if (!isMatch) {
      throw new BadRequestException('Invalid Staff ID or Access Code');
    }

    const payload = { sub: staff._id, staffId: staff.staffId, restaurantId: staff.restaurantId };
    const accessToken = await this.generateToken(payload, '15m'); 


    return { id: staff._id, name: staff.name, accessToken };
  }
}
