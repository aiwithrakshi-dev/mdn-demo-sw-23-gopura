-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
-- mydesignnexus
-- Append-only toolset configuration history. Snapshot fields contain configuration only;
-- credentials and other secrets are never copied into this table.
CREATE TABLE IF NOT EXISTS `gopura_toolset_versions` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `workspace_id` int NOT NULL,
  `toolset_id` int NOT NULL,
  `version` int NOT NULL,
  `name` varchar(160) NOT NULL,
  `slug` varchar(96) NOT NULL,
  `tool_names` json NOT NULL,
  `write_enabled` tinyint NOT NULL DEFAULT 0,
  `snapshot` json NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY `gopura_toolset_versions_workspace_toolset` (`workspace_id`,`toolset_id`,`version`),
  KEY `gopura_toolset_versions_workspace` (`workspace_id`)
);
