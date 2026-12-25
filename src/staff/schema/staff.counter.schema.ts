/* eslint-disable prettier/prettier */

import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";

@Schema()
export class StaffCounter extends Document {
  @Prop({ required: true, unique: true })
  name!: string;

  @Prop({ required: true, default: 1000 })
  sequence!: number;
}

export const StaffCounterSchema = SchemaFactory.createForClass(StaffCounter);
