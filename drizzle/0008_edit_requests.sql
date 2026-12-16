CREATE TABLE "edit_requests" (
 "id" serial PRIMARY KEY,
 "target_type" text NOT NULL CHECK (target_type IN ('church', 'pastor')),
 "target_id" integer NOT NULL,
 "target_name" text NOT NULL,
 "requester_name" text NOT NULL,
 "requester_email" text NOT NULL,
 "reason" text NOT NULL,
 "changes" jsonb NOT NULL,
 "previous_values" jsonb NOT NULL,
 "status" text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
 "notification_sent_at" timestamptz,
 "reviewed_by" integer REFERENCES "users"("id"),
 "reviewed_at" timestamptz,
 "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "edit_requests_status_idx" ON "edit_requests" ("status");
