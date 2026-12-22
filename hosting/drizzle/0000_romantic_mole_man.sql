CREATE TABLE `feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`predicted` text NOT NULL,
	`actual` text NOT NULL,
	`mode` text NOT NULL,
	`tonic` text NOT NULL,
	`confidence` integer,
	`model` text NOT NULL,
	`created` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
