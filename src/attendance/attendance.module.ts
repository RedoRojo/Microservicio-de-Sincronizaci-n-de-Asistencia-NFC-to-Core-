import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttendanceService } from './attendance.service';
import { AttendanceController } from './attendance.controller';
import { RawLog } from './entities/raw-log.entity';
import { ProcessedShift } from './entities/processed-shift.entity';

@Module({
  imports: [TypeOrmModule.forFeature([RawLog, ProcessedShift])],
  controllers: [AttendanceController],
  providers: [AttendanceService],
})
export class AttendanceModule {}