/* eslint-disable prettier/prettier */
import { Module } from '@nestjs/common';
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';
import { MongooseModule } from '@nestjs/mongoose';
import { StaffSchema } from './schema/staff.schema';
import { StaffCounterSchema } from './schema/staff.counter.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Staff', schema: StaffSchema },
      { name: 'StaffCounter', schema: StaffCounterSchema },
    ]),
  ],
  controllers: [StaffController],
  providers: [StaffService]
})
export class StaffModule {}
