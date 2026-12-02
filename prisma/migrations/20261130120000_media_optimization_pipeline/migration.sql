-- AlterTable: background image optimization pipeline
ALTER TABLE `media`
    ADD COLUMN `status` VARCHAR(20) NOT NULL DEFAULT 'ready',
    ADD COLUMN `source_filename` VARCHAR(255) NULL,
    ADD COLUMN `original_size` INTEGER NULL,
    ADD COLUMN `dominant_color` VARCHAR(9) NULL,
    ADD COLUMN `attempts` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `processing_error` TEXT NULL,
    ADD COLUMN `processed_at` DATETIME(3) NULL;

-- CreateIndex
CREATE INDEX `media_status_idx` ON `media`(`status`);

-- CreateIndex
CREATE INDEX `media_source_filename_idx` ON `media`(`source_filename`);
