/* eslint-disable prettier/prettier */

import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Types } from "mongoose";

@Schema({ timestamps: true })
export class Staff extends Document {
  @Prop({ required: true, unique: true })
  staffId!: number;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({
    type: Types.ObjectId,
    ref: "Restaurant",
    required: true,
  })
  restaurantId!: Types.ObjectId;

  @Prop({ required: true, select: false })
  pinHash!: string;

  @Prop({ default: true })
  isActive!: boolean;
}

export const StaffSchema = SchemaFactory.createForClass(Staff);
