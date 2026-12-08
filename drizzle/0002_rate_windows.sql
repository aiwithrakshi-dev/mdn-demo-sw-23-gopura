-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
-- mydesignnexus
CREATE TABLE IF NOT EXISTS `gopura_rate_windows` (`workspace_id` int NOT NULL, `subject` varchar(80) NOT NULL, `window_start` bigint NOT NULL, `hits` int NOT NULL DEFAULT 0, `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(`workspace_id`,`subject`,`window_start`));
