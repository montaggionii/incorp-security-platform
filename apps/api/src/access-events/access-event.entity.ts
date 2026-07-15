import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { AccessResult } from '../common/enums';
import { Employee } from '../employees/employee.entity';

@Entity('access_events')
@Index(['building', 'createdAt'])
@Index(['result', 'createdAt'])
export class AccessEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Employee, { nullable: true, onDelete: 'SET NULL' })
  employee?: Employee;

  @Column()
  employeeName: string;

  @Column()
  door: string;

  @Column()
  building: string;

  @Column()
  zone: string;

  @Column({ type: 'enum', enum: AccessResult })
  result: AccessResult;

  @Column()
  ipAddress: string;

  @Column()
  browser: string;

  @Column()
  operatingSystem: string;

  @Column()
  location: string;

  @Column()
  status: string;

  @CreateDateColumn()
  createdAt: Date;
}
