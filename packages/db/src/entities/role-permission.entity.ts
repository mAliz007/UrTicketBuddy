import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { Role } from "./role.entity";

@Entity("role_permissions")
@Index("uq_role_permissions_role_perm", ["roleId", "permission"], {
  unique: true,
})
export class RolePermission {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index("idx_role_permissions_role_id")
  @Column({ type: "uuid" })
  roleId!: string;

  @Column({ type: "varchar", length: 100 })
  permission!: string;

  @CreateDateColumn({ type: "timestamp with time zone" })
  createdAt!: Date;

  @ManyToOne(() => Role, { onDelete: "CASCADE" })
  @JoinColumn({ name: "roleId" })
  role!: Role;
}
