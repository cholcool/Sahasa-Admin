-- Order status flow 2026-12-01: received -> confirmed -> in_transit -> delivered (+ cancelled)
-- 1) allow the new value next to the old ones
ALTER TABLE `orders` MODIFY `status` ENUM('received', 'awaiting_confirm', 'confirmed', 'in_production', 'ready_to_ship', 'in_transit', 'delivered', 'cancelled') NOT NULL DEFAULT 'received';

-- 2) move existing rows: sent to the factory = confirmed, accepted by the factory = in_transit
UPDATE `orders` SET `status` = 'confirmed' WHERE `status` = 'awaiting_confirm';
UPDATE `orders` SET `status` = 'in_transit' WHERE `status` IN ('in_production', 'ready_to_ship');

-- 3) drop the old values
ALTER TABLE `orders` MODIFY `status` ENUM('received', 'confirmed', 'in_transit', 'delivered', 'cancelled') NOT NULL DEFAULT 'received';
