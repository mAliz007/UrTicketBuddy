import { MigrationInterface, QueryRunner } from "typeorm";

export class UTB23OrganizerApplications1795436850000 implements MigrationInterface {
  name = "UTB23OrganizerApplications1795436850000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "organizer_applications" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "organizationName" character varying(200) NOT NULL,
        "contactEmail" character varying(255) NOT NULL,
        "venueDescription" text,
        "status" character varying(20) NOT NULL DEFAULT 'PENDING',
        "rejectionReason" character varying(500),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_1146b351673b28f9361fb4fd71d" PRIMARY KEY ("id"),
        CONSTRAINT "FK_6b2a293b59629a4a8d60cd0dc18" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_organizer_applications_user_id"
      ON "organizer_applications" ("userId")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_organizer_applications_status"
      ON "organizer_applications" ("status")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_organizer_applications_status"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_organizer_applications_user_id"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "organizer_applications"`);
  }
}
