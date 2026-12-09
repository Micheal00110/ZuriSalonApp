import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_users_service_interests" AS ENUM('Hair', 'Nails', 'Spa');
  CREATE TYPE "public"."enum__users_v_version_service_interests" AS ENUM('Hair', 'Nails', 'Spa');
  CREATE TABLE "users_service_interests" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_users_service_interests",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_users_v_version_service_interests" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__users_v_version_service_interests",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "users" ADD COLUMN "phone" varchar;
  ALTER TABLE "users" ADD COLUMN "phone_contact_consent" boolean DEFAULT false;
  ALTER TABLE "_users_v" ADD COLUMN "version_phone" varchar;
  ALTER TABLE "_users_v" ADD COLUMN "version_phone_contact_consent" boolean DEFAULT false;
  ALTER TABLE "users_service_interests" ADD CONSTRAINT "users_service_interests_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v_version_service_interests" ADD CONSTRAINT "_users_v_version_service_interests_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_users_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_service_interests_order_idx" ON "users_service_interests" USING btree ("order");
  CREATE INDEX "users_service_interests_parent_idx" ON "users_service_interests" USING btree ("parent_id");
  CREATE INDEX "_users_v_version_service_interests_order_idx" ON "_users_v_version_service_interests" USING btree ("order");
  CREATE INDEX "_users_v_version_service_interests_parent_idx" ON "_users_v_version_service_interests" USING btree ("parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users_service_interests" CASCADE;
  DROP TABLE "_users_v_version_service_interests" CASCADE;
  ALTER TABLE "users" DROP COLUMN "phone";
  ALTER TABLE "users" DROP COLUMN "phone_contact_consent";
  ALTER TABLE "_users_v" DROP COLUMN "version_phone";
  ALTER TABLE "_users_v" DROP COLUMN "version_phone_contact_consent";
  DROP TYPE "public"."enum_users_service_interests";
  DROP TYPE "public"."enum__users_v_version_service_interests";`)
}
