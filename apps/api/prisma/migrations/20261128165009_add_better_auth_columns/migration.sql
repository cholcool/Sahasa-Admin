-- AlterTable
ALTER TABLE `auth_accounts` ADD COLUMN `access_token` TEXT NULL,
    ADD COLUMN `access_token_expires_at` DATETIME(3) NULL,
    ADD COLUMN `id_token` TEXT NULL,
    ADD COLUMN `refresh_token` TEXT NULL,
    ADD COLUMN `refresh_token_expires_at` DATETIME(3) NULL,
    ADD COLUMN `scope` VARCHAR(500) NULL;

-- AlterTable
ALTER TABLE `users` ADD COLUMN `image` VARCHAR(500) NULL;

-- CreateTable
CREATE TABLE `rate_limits` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `key` VARCHAR(255) NOT NULL,
    `count` INTEGER NOT NULL,
    `last_request` BIGINT NOT NULL,

    UNIQUE INDEX `rate_limits_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
