import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum ShiftStatus {
  OPEN = 'OPEN',
  COMPLETED = 'COMPLETED',
  INCOMPLETE = 'INCOMPLETE',
}

@Entity('processed_shifts')
export class ProcessedShift {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  employee_id: string;

  @Column({ type: 'date' })
  date: string;

  @Column()
  check_in_time: string;

  @Column({ nullable: true })
  check_out_time: string;

  @Column({ type: 'varchar', default: ShiftStatus.OPEN })
  status: ShiftStatus;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}