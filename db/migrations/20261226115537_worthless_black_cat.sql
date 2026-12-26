CREATE TABLE `calendar_milestones` (
	`id` text PRIMARY KEY NOT NULL,
	`draft` text,
	`published` text,
	`calendar_key` text,
	`google_id` text,
	`baseline` text,
	`revision` integer NOT NULL,
	CONSTRAINT "calendar_draft" CHECK("calendar_milestones"."draft" IS NULL OR json_valid("calendar_milestones"."draft")),
	CONSTRAINT "calendar_published" CHECK("calendar_milestones"."published" IS NULL OR json_valid("calendar_milestones"."published")),
	CONSTRAINT "calendar_baseline" CHECK("calendar_milestones"."baseline" IS NULL OR json_valid("calendar_milestones"."baseline"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `calendar_google_event` ON `calendar_milestones` (`calendar_key`,`google_id`);