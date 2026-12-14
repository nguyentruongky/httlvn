CREATE TABLE "leadership_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"role" text NOT NULL,
	"name" text NOT NULL,
	"responsibilities" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "leadership_members_role_idx" ON "leadership_members" USING btree ("role");--> statement-breakpoint
CREATE INDEX "leadership_members_sort_idx" ON "leadership_members" USING btree ("sort_order");
