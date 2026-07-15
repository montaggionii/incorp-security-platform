import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { AccessLevel, EmployeeStatus } from '../common/enums';

export type SessionRecord = {
  id: string;
  startedAt: string;
  endedAt?: string;
  ipAddress: string;
  device: string;
  browser: string;
  operatingSystem: string;
  result: 'success' | 'failed';
};

@Entity('employees')
@Index(['department', 'accessLevel'])
@Index(['status'])
export class Employee {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  employeeCode: string;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  @Column()
  phone: string;

  @Column()
  photoUrl: string;

  @Column()
  position: string;

  @Column()
  department: string;

  @Column({ type: 'int' })
  accessLevel: AccessLevel;

  @Column({ type: 'enum', enum: EmployeeStatus, default: EmployeeStatus.Active })
  status: EmployeeStatus;

  @Column()
  shift: string;

  @Column()
  supervisor: string;

  @Column({ type: 'date' })
  hiredAt: string;

  @Column({ type: 'timestamptz', nullable: true })
  lastAccessAt?: Date;

  @Column({ nullable: true })
  lastIpAddress?: string;

  @Column({ nullable: true })
  lastDevice?: string;

  @Column({ type: 'jsonb', default: [] })
  permissions: string[];

  @Column({ type: 'jsonb', default: [] })
  sessions: SessionRecord[];

  @Column({ type: 'jsonb', default: [] })
  registeredDevices: string[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
