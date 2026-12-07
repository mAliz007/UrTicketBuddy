import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "./user.entity";

@Entity("organizer_applications")
export class OrganizerApplication {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index("idx_organizer_applications_user_id")
  @Column({ type: "uuid" })
  userId!: string;

  @Column({ type: "varchar", length: 200 })
  organizationName!: string;

  @Column({ type: "varchar", length: 255 })
  contactEmail!: string;

  @Column({ type: "text", nullable: true })
  venueDescription!: string | null;

  @Index("idx_organizer_applications_status")
  @Column({ type: "varchar", length: 20, default: "PENDING" })
  status!: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  rejectionReason!: string | null;

  @CreateDateColumn({ type: "timestamp with time zone" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamp with time zone" })
  updatedAt!: Date;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;
}
