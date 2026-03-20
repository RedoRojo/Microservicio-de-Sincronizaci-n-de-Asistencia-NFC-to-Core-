import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from 'typeorm';

@Entity('raw_logs')
export class RawLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  device_id: string;

  @Column()
  employee_id: string;

  @Column()
  timestamp: string;

  @Column({ default: false })
  is_duplicate: boolean;

  @CreateDateColumn()
  created_at: Date;
}