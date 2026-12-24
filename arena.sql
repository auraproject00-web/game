CREATE TABLE `arena_runs` (
	`code` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`runner` text NOT NULL,
	`name` text NOT NULL,
	`score` integer NOT NULL,
	`meters` integer NOT NULL,
	`tape` text NOT NULL,
	`ts` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_best` ON `arena_runs` (`day`,`runner`);--> statement-breakpoint
CREATE INDEX `leaders` ON `arena_runs` (`day`,`score`,`meters`);