import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { AlertPriority } from '../common/enums';

@Entity('security_alerts')
@Index(['priority', 'createdAt'])
@Index(['status'])
export class SecurityAlert {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column()
  category: string;

  @Column({ type: 'enum', enum: AlertPriority })
  priority: AlertPriority;

  @Column({ default: 'open' })
  status: 'open' | 'reviewing' | 'closed';

  @Column()
  source: string;

  @Column()
  affectedUser: string;

  @Column()
  description: string;

  @Column({ type: 'jsonb', default: {} })
  evidence: Record<string, unknown>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
