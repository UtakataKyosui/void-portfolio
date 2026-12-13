CREATE TABLE `dashboard_actions` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`user_id` integer NOT NULL,
	`payload_hash` text NOT NULL,
	`operation_key` text NOT NULL,
	`kind` text NOT NULL,
	`target` text NOT NULL,
	`title` text,
	`source_id` integer,
	`status` text NOT NULL,
	`expires_at` integer NOT NULL,
	`started_at` integer,
	`updated_at` integer NOT NULL,
	`url` text,
	`error` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dashboard_one_unresolved_action` ON `dashboard_actions` (`user_id`,`operation_key`) WHERE status IN ('processing', 'pending', 'unknown');--> statement-breakpoint
CREATE INDEX `dashboard_action_history` ON `dashboard_actions` (`user_id`,`updated_at`);--> statement-breakpoint
CREATE TABLE `dashboard_oauth` (
	`state_hash` text PRIMARY KEY NOT NULL,
	`verifier` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dashboard_rate` (
	`key` text PRIMARY KEY NOT NULL,
	`window` integer NOT NULL,
	`count` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `dashboard_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` integer NOT NULL,
	`login` text NOT NULL,
	`csrf` text NOT NULL,
	`expires_at` integer NOT NULL
);
