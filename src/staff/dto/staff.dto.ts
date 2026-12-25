/* eslint-disable prettier/prettier */

import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class CreateStaffDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;
}
