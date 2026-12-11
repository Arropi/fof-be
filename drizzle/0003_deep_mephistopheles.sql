DROP INDEX "account_user_id_idx";--> statement-breakpoint
DROP INDEX "account_provider_account_idx";--> statement-breakpoint
DROP INDEX "cart_user_id_idx";--> statement-breakpoint
DROP INDEX "cart_product_id_idx";--> statement-breakpoint
DROP INDEX "log_product_order_id_idx";--> statement-breakpoint
DROP INDEX "order_redeem_code_unique";--> statement-breakpoint
DROP INDEX "order_user_id_idx";--> statement-breakpoint
DROP INDEX "order_status_idx";--> statement-breakpoint
DROP INDEX "order_detail_order_id_idx";--> statement-breakpoint
DROP INDEX "order_detail_product_id_idx";--> statement-breakpoint
DROP INDEX "product_detail_product_id_idx";--> statement-breakpoint
DROP INDEX "product_sizing_product_id_idx";--> statement-breakpoint
DROP INDEX "user_email_unique";--> statement-breakpoint
DROP INDEX "user_email_idx";--> statement-breakpoint
DROP INDEX "user_session_refresh_token_unique";--> statement-breakpoint
DROP INDEX "user_session_session_token_unique";--> statement-breakpoint
DROP INDEX "user_session_user_id_idx";--> statement-breakpoint
DROP INDEX "user_session_token_idx";--> statement-breakpoint
DROP INDEX "verification_identifier_idx";--> statement-breakpoint
ALTER TABLE `sponsor` ALTER COLUMN "url_image" TO "url_image" text;--> statement-breakpoint
CREATE INDEX `account_user_id_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE INDEX `account_provider_account_idx` ON `account` (`provider_id`,`account_id`);--> statement-breakpoint
CREATE INDEX `cart_user_id_idx` ON `cart` (`user_id`);--> statement-breakpoint
CREATE INDEX `cart_product_id_idx` ON `cart` (`product_id`);--> statement-breakpoint
CREATE INDEX `log_product_order_id_idx` ON `log_product` (`order_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `order_redeem_code_unique` ON `order` (`redeem_code`);--> statement-breakpoint
CREATE INDEX `order_user_id_idx` ON `order` (`user_id`);--> statement-breakpoint
CREATE INDEX `order_status_idx` ON `order` (`status`);--> statement-breakpoint
CREATE INDEX `order_detail_order_id_idx` ON `order_detail` (`order_id`);--> statement-breakpoint
CREATE INDEX `order_detail_product_id_idx` ON `order_detail` (`product_id`);--> statement-breakpoint
CREATE INDEX `product_detail_product_id_idx` ON `product_detail` (`product_id`);--> statement-breakpoint
CREATE INDEX `product_sizing_product_id_idx` ON `product_sizing` (`product_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE INDEX `user_email_idx` ON `user` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `user_session_refresh_token_unique` ON `user_session` (`refresh_token`);--> statement-breakpoint
CREATE UNIQUE INDEX `user_session_session_token_unique` ON `user_session` (`session_token`);--> statement-breakpoint
CREATE INDEX `user_session_user_id_idx` ON `user_session` (`user_id`);--> statement-breakpoint
CREATE INDEX `user_session_token_idx` ON `user_session` (`session_token`);--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);