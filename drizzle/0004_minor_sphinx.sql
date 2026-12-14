CREATE TABLE "pastor_histories" (
	"id" serial PRIMARY KEY NOT NULL,
	"pastor_id" integer NOT NULL,
	"title" text NOT NULL,
	"workplace" text NOT NULL,
	"start_year" integer,
	"end_year" integer,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pastor_histories" ADD CONSTRAINT "pastor_histories_pastor_id_pastors_id_fk" FOREIGN KEY ("pastor_id") REFERENCES "public"."pastors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pastor_histories_pastor_idx" ON "pastor_histories" USING btree ("pastor_id");--> statement-breakpoint
CREATE INDEX "pastor_histories_sort_idx" ON "pastor_histories" USING btree ("pastor_id","sort_order");