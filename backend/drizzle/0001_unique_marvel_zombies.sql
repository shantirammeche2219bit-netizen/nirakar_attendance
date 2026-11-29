CREATE TABLE `attendance_accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`mobile` varchar(24) NOT NULL,
	`password_hash` varchar(256) NOT NULL,
	`role` enum('admin','employee') NOT NULL,
	`name` varchar(160) NOT NULL,
	`designation` varchar(120),
	`active` int NOT NULL DEFAULT 1,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `attendance_accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendance_accounts_mobile_unique` UNIQUE(`mobile`)
);
--> statement-breakpoint
CREATE TABLE `attendance_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`account_id` int NOT NULL,
	`attendance_date` date NOT NULL,
	`check_in_at` timestamp,
	`check_in_photo` mediumtext,
	`check_in_mime` varchar(32),
	`check_out_at` timestamp,
	`check_out_photo` mediumtext,
	`check_out_mime` varchar(32),
	`worked_minutes` int,
	`status` enum('present','incomplete') NOT NULL DEFAULT 'incomplete',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `attendance_records_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendance_account_date_uq` UNIQUE(`account_id`,`attendance_date`)
);
--> statement-breakpoint
CREATE TABLE `attendance_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`account_id` int NOT NULL,
	`expires_at` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attendance_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendance_sessions_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `backup_snapshots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`created_by` varchar(32) NOT NULL,
	`compressed_json` longtext NOT NULL,
	`byte_length` bigint NOT NULL,
	CONSTRAINT `backup_snapshots_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `attendance_date_idx` ON `attendance_records` (`attendance_date`);--> statement-breakpoint
CREATE INDEX `attendance_sessions_account_idx` ON `attendance_sessions` (`account_id`);