CREATE TABLE `works` (
	`slug` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`description` text NOT NULL,
	`role` text NOT NULL,
	`started_on` text NOT NULL,
	`tags` text NOT NULL,
	`href` text NOT NULL,
	`tool_slug` text,
	`tool_label` text,
	`case_visual` text,
	`case_completed` text,
	`case_challenge` text,
	`case_implementation` text,
	`case_outcome` text,
	`case_resource_label` text,
	`case_resource_href` text,
	`featured_order` integer,
	CONSTRAINT "works_category" CHECK("works"."category" IN ('app', 'library', 'tool')),
	CONSTRAINT "works_tags" CHECK(json_valid("works"."tags") AND json_type("works"."tags") = 'array'),
	CONSTRAINT "works_tool" CHECK(("works"."tool_slug" IS NULL) = ("works"."tool_label" IS NULL)),
	CONSTRAINT "works_case_visual" CHECK("works"."case_visual" IS NULL OR "works"."case_visual" IN ('studio', 'dialog', 'gearmesh', 'plan'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `works_featured_order` ON `works` (`featured_order`);--> statement-breakpoint
CREATE INDEX `works_started_on` ON `works` (`started_on`);