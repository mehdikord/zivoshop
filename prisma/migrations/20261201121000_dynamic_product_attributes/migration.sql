-- =============================================================================
-- Dynamic product attributes
-- Replaces the fixed colors / sizes tables with attributes -> attribute_values
-- -> product_attribute_values. Existing colors, sizes and their product links
-- are copied over before the old tables are dropped.
-- =============================================================================

-- CreateTable
CREATE TABLE `attributes` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `code` VARCHAR(50) NULL,
    `is_selectable` BOOLEAN NOT NULL DEFAULT true,
    `is_filterable` BOOLEAN NOT NULL DEFAULT true,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NULL,

    UNIQUE INDEX `attributes_name_key`(`name`),
    UNIQUE INDEX `attributes_code_key`(`code`),
    INDEX `attributes_sort_order_idx`(`sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `attribute_values` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `attribute_id` BIGINT UNSIGNED NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `hex` VARCHAR(7) NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NULL,

    INDEX `attribute_values_attribute_id_sort_order_idx`(`attribute_id`, `sort_order`),
    UNIQUE INDEX `attribute_values_attribute_id_name_key`(`attribute_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_attribute_values` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `product_id` BIGINT UNSIGNED NOT NULL,
    `attribute_value_id` BIGINT UNSIGNED NOT NULL,
    `is_available` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NULL,

    INDEX `product_attribute_values_attribute_value_id_idx`(`attribute_value_id`),
    UNIQUE INDEX `product_attribute_values_product_id_attribute_value_id_key`(`product_id`, `attribute_value_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `attribute_values` ADD CONSTRAINT `attribute_values_attribute_id_fkey` FOREIGN KEY (`attribute_id`) REFERENCES `attributes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `product_attribute_values` ADD CONSTRAINT `product_attribute_values_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `product_attribute_values` ADD CONSTRAINT `product_attribute_values_attribute_value_id_fkey` FOREIGN KEY (`attribute_value_id`) REFERENCES `attribute_values`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- -----------------------------------------------------------------------------
-- Data: the built-in color attribute (code = 'color', cannot be deleted) and
-- size, which becomes a regular, editable attribute.
-- -----------------------------------------------------------------------------
INSERT INTO `attributes` (`name`, `code`, `is_selectable`, `is_filterable`, `sort_order`, `created_at`, `updated_at`)
VALUES ('رنگ', 'color', true, true, 1, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
       ('سایز', NULL, true, true, 2, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3));

-- Colors -> values of the color attribute (keep hex, order by old id)
INSERT INTO `attribute_values` (`attribute_id`, `name`, `hex`, `sort_order`, `created_at`, `updated_at`)
SELECT a.`id`, c.`name`, c.`hex`, c.`id`, c.`created_at`, CURRENT_TIMESTAMP(3)
FROM `colors` c
JOIN `attributes` a ON a.`code` = 'color'
ORDER BY c.`id`;

-- Sizes -> values of the size attribute (keep their sort order)
INSERT INTO `attribute_values` (`attribute_id`, `name`, `hex`, `sort_order`, `created_at`, `updated_at`)
SELECT a.`id`, s.`name`, NULL, s.`sort_order`, s.`created_at`, CURRENT_TIMESTAMP(3)
FROM `sizes` s
JOIN `attributes` a ON a.`name` = 'سایز' AND a.`code` IS NULL
ORDER BY s.`sort_order`, s.`id`;

-- Product colors -> product attribute values
INSERT INTO `product_attribute_values` (`product_id`, `attribute_value_id`, `is_available`, `created_at`, `updated_at`)
SELECT pc.`product_id`, av.`id`, true, pc.`created_at`, CURRENT_TIMESTAMP(3)
FROM `product_colors` pc
JOIN `colors` c ON c.`id` = pc.`color_id`
JOIN `attributes` a ON a.`code` = 'color'
JOIN `attribute_values` av ON av.`attribute_id` = a.`id` AND av.`name` = c.`name`;

-- Product sizes -> product attribute values. A size was shown as sold out when
-- it was inactive, or when the product tracked per-size stock and it had none.
INSERT INTO `product_attribute_values` (`product_id`, `attribute_value_id`, `is_available`, `created_at`, `updated_at`)
SELECT ps.`product_id`, av.`id`,
       (ps.`is_active` AND (ps.`stock` > 0 OR NOT EXISTS (
           SELECT 1 FROM `product_sizes` ps2 WHERE ps2.`product_id` = ps.`product_id` AND ps2.`stock` > 0
       ))),
       ps.`created_at`, CURRENT_TIMESTAMP(3)
FROM `product_sizes` ps
JOIN `sizes` s ON s.`id` = ps.`size_id`
JOIN `attributes` a ON a.`name` = 'سایز' AND a.`code` IS NULL
JOIN `attribute_values` av ON av.`attribute_id` = a.`id` AND av.`name` = s.`name`;

-- AlterTable: snapshot of the chosen attribute values on each order line
ALTER TABLE `order_items` ADD COLUMN `options` JSON NULL;

-- -----------------------------------------------------------------------------
-- Drop the old fixed tables
-- -----------------------------------------------------------------------------
ALTER TABLE `product_colors` DROP FOREIGN KEY `product_colors_color_id_fkey`;
ALTER TABLE `product_colors` DROP FOREIGN KEY `product_colors_product_id_fkey`;
ALTER TABLE `product_sizes` DROP FOREIGN KEY `product_sizes_product_id_fkey`;
ALTER TABLE `product_sizes` DROP FOREIGN KEY `product_sizes_size_id_fkey`;
ALTER TABLE `product_variants` DROP FOREIGN KEY `product_variants_color_id_fkey`;
ALTER TABLE `product_variants` DROP FOREIGN KEY `product_variants_product_id_fkey`;
ALTER TABLE `product_variants` DROP FOREIGN KEY `product_variants_size_id_fkey`;

DROP TABLE `product_colors`;
DROP TABLE `product_sizes`;
DROP TABLE `product_variants`;
DROP TABLE `colors`;
DROP TABLE `sizes`;
