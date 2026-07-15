import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { AlertPriority, IncidentStatus } from '../common/enums';

export type IncidentComment = {
  author: string;
  message: string;
  createdAt: string;
};

@Entity('incidents')
@Index(['status', 'priority'])
export class Incident {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'enum', enum: IncidentStatus, default: IncidentStatus.Open })
  status: IncidentStatus;

  @Column({ type: 'enum', enum: AlertPriority })
  priority: AlertPriority;

  @Column()
  assignedTo: string;

  @Column()
  reporter: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'jsonb', default: [] })
  comments: IncidentComment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
