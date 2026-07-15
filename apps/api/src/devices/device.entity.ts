import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('devices')
@Index(['status', 'type'])
export class Device {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  assetTag: string;

  @Column()
  name: string;

  @Column()
  type: string;

  @Column()
  owner: string;

  @Column()
  operatingSystem: string;

  @Column()
  ipAddress: string;

  @Column()
  location: string;

  @Column({ default: 'healthy' })
  status: 'healthy' | 'warning' | 'quarantined' | 'offline';

  @Column({ type: 'timestamptz', nullable: true })
  lastSeenAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
