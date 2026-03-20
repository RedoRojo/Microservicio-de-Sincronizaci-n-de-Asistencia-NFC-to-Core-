import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { RawLog } from './entities/raw-log.entity';
import { ProcessedShift, ShiftStatus } from './entities/processed-shift.entity';
import { CreateAttendanceDto } from './dto/create-attendance.dto';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectRepository(RawLog)
    private readonly rawLogRepo: Repository<RawLog>,
    @InjectRepository(ProcessedShift)
    private readonly shiftRepo: Repository<ProcessedShift>,
  ) {}

  async processMark(payload: CreateAttendanceDto) {
    const incomingTime = new Date(payload.timestamp);
    const incomingDateString = payload.timestamp.split('T')[0];
    let isDuplicate = false;

    const lastLog = await this.rawLogRepo.findOne({
      where: { employee_id: payload.employee_id },
      order: { timestamp: 'DESC' },
    });

    if (lastLog) {
      const lastLogTime = new Date(lastLog.timestamp).getTime();
      const diffInSeconds = (incomingTime.getTime() - lastLogTime) / 1000;
      if (diffInSeconds < 60) {
        isDuplicate = true;
      }
    }

    const newLog = this.rawLogRepo.create({
      device_id: payload.device_id,
      employee_id: payload.employee_id,
      timestamp: payload.timestamp,
      is_duplicate: isDuplicate,
    });
    await this.rawLogRepo.save(newLog);

    if (isDuplicate) {
      console.log(`[DEBOUNCE] Duplicate mark ignored for ${payload.employee_id}`);
      return { success: true, message: 'Mark registered (Duplicate ignored)' };
    }

    const pastOpenShifts = await this.shiftRepo.find({
      where: {
        employee_id: payload.employee_id,
        status: ShiftStatus.OPEN,
        date: Not(incomingDateString),
      },
    });

    if (pastOpenShifts.length > 0) {
      for (const shift of pastOpenShifts) {
        shift.status = ShiftStatus.INCOMPLETE;
        await this.shiftRepo.save(shift);
        console.log(`[FORCED CLOSURE] Shift for date ${shift.date} marked as INCOMPLETE for ${payload.employee_id}`);
      }
    }

    const todayOpenShift = await this.shiftRepo.findOne({
      where: {
        employee_id: payload.employee_id,
        date: incomingDateString,
        status: ShiftStatus.OPEN,
      },
    });

    if (todayOpenShift) {
      todayOpenShift.check_out_time = payload.timestamp;
      todayOpenShift.status = ShiftStatus.COMPLETED;
      await this.shiftRepo.save(todayOpenShift);
      console.log(`[CHECK-OUT] Check-out registered for ${payload.employee_id}`);
      
      return { success: true, message: 'Check-out processed successfully' };
    } else {
      const newShift = this.shiftRepo.create({
        employee_id: payload.employee_id,
        date: incomingDateString,
        check_in_time: payload.timestamp,
        status: ShiftStatus.OPEN,
      });
      await this.shiftRepo.save(newShift);
      console.log(`[CHECK-IN] Check-in registered for ${payload.employee_id}`);
      
      return { success: true, message: 'Check-in processed successfully' };
    }
  }
}