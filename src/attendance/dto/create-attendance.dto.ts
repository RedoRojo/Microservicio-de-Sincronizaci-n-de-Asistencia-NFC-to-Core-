import { IsISO8601, IsNotEmpty, IsString } from "class-validator";

export class CreateAttendanceDto {
  @IsString()
  @IsNotEmpty() 
  device_id: string;

  @IsString()
	@IsNotEmpty()
  employee_id: string; 

  @IsISO8601() 
  @IsNotEmpty()
  timestamp: string;
}