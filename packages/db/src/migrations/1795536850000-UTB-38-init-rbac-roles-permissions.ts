import { MigrationInterface, QueryRunner } from "typeorm";

export class UTB38InitRbacRolesPermissions1795536850000 implements MigrationInterface {
  name = "UTB38InitRbacRolesPermissions1795536850000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Create roles catalog table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "roles" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(32) NOT NULL,
        "description" character varying(255) NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_roles_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "idx_roles_name"
      ON "roles" ("name")
    `);

    // 2. Create role_permissions table with PK, FK to roles, covering FK index, and unique (roleId, permission)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "role_permissions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "roleId" uuid NOT NULL,
        "permission" character varying(100) NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_role_permissions_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_b4599f8b8f548d35850afa2d12c" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_role_permissions_role_id"
      ON "role_permissions" ("roleId")
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "uq_role_permissions_role_perm"
      ON "role_permissions" ("roleId", "permission")
    `);

    // 3. Seed canonical RBAC roles (idempotent)
    await queryRunner.query(`
      INSERT INTO "roles" ("name", "description")
      VALUES
        ('ADMIN', 'Platform super administrator with moderation, partner approval, fee configuration, and audit access'),
        ('ORGANIZER', 'Approved event organizer with venue builder, event publishing, gate staff, and analytics access'),
        ('GATE_STAFF', 'Tenant-scoped turnstile operator authorized to scan and verify dynamic QR tickets'),
        ('CUSTOMER', 'Standard ticket buyer able to hold seats, purchase tickets, trade capped resale, and apply as organizer'),
        ('ATTENDEE', 'Ticket holder able to purchase tickets, access wallet passes, and participate in capped resale')
      ON CONFLICT ("name") DO NOTHING
    `);

    // 4. Seed baseline role permissions (idempotent)
    await queryRunner.query(`
      INSERT INTO "role_permissions" ("roleId", "permission")
      SELECT r."id", p."permission"
      FROM "roles" r
      JOIN (
        VALUES
          ('ADMIN', 'admin:manage'),
          ('ADMIN', 'organizers:approve'),
          ('ADMIN', 'users:suspend'),
          ('ADMIN', 'orders:flag'),
          ('ADMIN', 'tickets:revoke'),
          ('ADMIN', 'settings:commission'),
          ('ADMIN', 'audit:read'),
          ('ADMIN', 'venues:manage'),
          ('ADMIN', 'events:manage'),
          ('ADMIN', 'gate:scan'),
          ('ADMIN', 'tickets:purchase'),
          ('ADMIN', 'resale:trade'),
          ('ORGANIZER', 'venues:manage'),
          ('ORGANIZER', 'events:manage'),
          ('ORGANIZER', 'gate_staff:manage'),
          ('ORGANIZER', 'analytics:read'),
          ('ORGANIZER', 'tickets:purchase'),
          ('ORGANIZER', 'resale:trade'),
          ('GATE_STAFF', 'gate:scan'),
          ('GATE_STAFF', 'gate:metrics'),
          ('CUSTOMER', 'tickets:purchase'),
          ('CUSTOMER', 'tickets:wallet'),
          ('CUSTOMER', 'resale:trade'),
          ('CUSTOMER', 'organizer:apply'),
          ('ATTENDEE', 'tickets:purchase'),
          ('ATTENDEE', 'tickets:wallet'),
          ('ATTENDEE', 'resale:trade')
      ) AS p("role_name", "permission")
        ON r."name" = p."role_name"
      ON CONFLICT ("roleId", "permission") DO NOTHING
    `);

    // 5. Provision restricted read-only PostgreSQL database role for RBAC tables
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'utb_app_rbac_reader') THEN
          CREATE ROLE utb_app_rbac_reader NOLOGIN;
        END IF;
      END
      $$;
    `);

    await queryRunner.query(`
      GRANT USAGE ON SCHEMA public TO utb_app_rbac_reader;
      GRANT SELECT ON TABLE "roles", "role_permissions" TO utb_app_rbac_reader;
      REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE "roles", "role_permissions" FROM utb_app_rbac_reader;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'utb_app_rbac_reader') THEN
          REVOKE ALL PRIVILEGES ON TABLE "roles", "role_permissions" FROM utb_app_rbac_reader;
          REVOKE USAGE ON SCHEMA public FROM utb_app_rbac_reader;
          DROP ROLE utb_app_rbac_reader;
        END IF;
      END
      $$;
    `);

    await queryRunner.query(
      `DROP INDEX IF EXISTS "uq_role_permissions_role_perm"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_role_permissions_role_id"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "role_permissions"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_roles_name"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "roles"`);
  }
}
