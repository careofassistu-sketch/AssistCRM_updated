-- Assist CRM 4 Travellers — Multi-Tenant MySQL / MariaDB Schema
-- Compatible with Hostinger MySQL / phpMyAdmin (InnoDB, utf8mb4)
-- Every tenant table is scoped by company_id for strict multi-tenant isolation.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `companies` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(160) NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `phone` VARCHAR(40) NOT NULL DEFAULT '',
  `whatsapp_phone` VARCHAR(32) NOT NULL DEFAULT '',
  `address` TEXT,
  `gst_number` VARCHAR(40) NOT NULL DEFAULT '',
  `status` ENUM('active','suspended') NOT NULL DEFAULT 'active',
  `marketplace_opt_in` TINYINT(1) NOT NULL DEFAULT 0,
  `marketplace_tier` ENUM('standard','featured','premium') NOT NULL DEFAULT 'standard',
  `rank_order` INT NOT NULL DEFAULT 100,
  `default_inclusions` TEXT,
  `default_exclusions` TEXT,
  `default_terms` TEXT,
  `default_payment_policy` TEXT,
  `wa_phone_number_id` VARCHAR(80) NOT NULL DEFAULT '',
  `wa_business_account_id` VARCHAR(80) NOT NULL DEFAULT '',
  `wa_verify_token` VARCHAR(120) NOT NULL DEFAULT '',
  `wa_webhook_url` VARCHAR(255) NOT NULL DEFAULT '',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `roles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT,
  `is_system` TINYINT(1) NOT NULL DEFAULT 0,
  `permissions_json` JSON NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_roles_company` (`company_id`),
  CONSTRAINT `fk_roles_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `employees` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `role_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(140) NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `phone` VARCHAR(40) NOT NULL DEFAULT '',
  `password_hash` VARCHAR(255) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_employees_email` (`email`),
  KEY `idx_employees_company` (`company_id`),
  CONSTRAINT `fk_employees_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_employees_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `customers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `alternate_phone` VARCHAR(40) DEFAULT NULL,
  `email` VARCHAR(190) DEFAULT NULL,
  `address` TEXT,
  `reference` VARCHAR(160) DEFAULT NULL,
  `notes` TEXT,
  `lead_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_customers_company` (`company_id`),
  CONSTRAINT `fk_customers_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `leads` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `email` VARCHAR(190) DEFAULT NULL,
  `destination` VARCHAR(160) NOT NULL DEFAULT '',
  `travel_dates` VARCHAR(120) DEFAULT NULL,
  `source` ENUM('whatsapp','website','manual','marketplace') NOT NULL DEFAULT 'manual',
  `status` ENUM('new','contacted','quoted','converted','lost') NOT NULL DEFAULT 'new',
  `notes` TEXT,
  `follow_up_date` VARCHAR(40) NOT NULL DEFAULT '',
  `assigned_employee_id` INT UNSIGNED DEFAULT NULL,
  `customer_id` INT UNSIGNED DEFAULT NULL,
  `last_inbound_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_leads_company` (`company_id`),
  CONSTRAINT `fk_leads_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `whatsapp_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `lead_id` INT UNSIGNED NOT NULL,
  `direction` ENUM('inbound','outbound') NOT NULL,
  `msg_type` ENUM('text','template','package','invoice') NOT NULL DEFAULT 'text',
  `body` TEXT NOT NULL,
  `template_name` VARCHAR(120) DEFAULT NULL,
  `package_name` VARCHAR(160) DEFAULT NULL,
  `delivery_status` ENUM('sent','delivered','read') DEFAULT NULL,
  `sent_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_wa_company_lead` (`company_id`, `lead_id`),
  CONSTRAINT `fk_wa_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `hotels` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `location` VARCHAR(160) NOT NULL,
  `room_type` VARCHAR(120) NOT NULL,
  `vendor_price_per_night` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `customer_price_per_night` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `max_adults_per_room` INT NOT NULL DEFAULT 2,
  `max_children_per_room` INT NOT NULL DEFAULT 1,
  `contact_phone` VARCHAR(40) NOT NULL DEFAULT '',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `idx_hotels_company` (`company_id`),
  CONSTRAINT `fk_hotels_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `transport_agents` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(40) NOT NULL DEFAULT '',
  `city` VARCHAR(120) NOT NULL DEFAULT '',
  `notes` TEXT,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `idx_transport_agents_company` (`company_id`),
  CONSTRAINT `fk_transport_agents_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vehicles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `agent_id` INT UNSIGNED NOT NULL,
  `vehicle_type` VARCHAR(120) NOT NULL,
  `vehicle_number` VARCHAR(60) NOT NULL DEFAULT '',
  `seat_capacity` INT NOT NULL DEFAULT 4,
  `vendor_price_per_day` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `customer_price_per_day` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `idx_vehicles_company` (`company_id`),
  CONSTRAINT `fk_vehicles_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_vehicles_agent` FOREIGN KEY (`agent_id`) REFERENCES `transport_agents` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `tour_packages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(180) NOT NULL,
  `destination` VARCHAR(140) NOT NULL,
  `duration_days` INT NOT NULL DEFAULT 1,
  `duration_nights` INT NOT NULL DEFAULT 0,
  `summary` TEXT,
  `artwork` VARCHAR(40) NOT NULL DEFAULT 'himachal',
  `is_public` TINYINT(1) NOT NULL DEFAULT 0,
  `public_price_adult` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `public_price_child` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `inclusions` TEXT,
  `exclusions` TEXT,
  `terms` TEXT,
  `payment_policy` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_packages_company` (`company_id`),
  CONSTRAINT `fk_packages_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `itinerary_templates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `package_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `summary` TEXT,
  PRIMARY KEY (`id`),
  KEY `idx_templates_package` (`package_id`),
  CONSTRAINT `fk_templates_package` FOREIGN KEY (`package_id`) REFERENCES `tour_packages` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `itinerary_days` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `template_id` INT UNSIGNED NOT NULL,
  `day_number` INT NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `description` TEXT,
  `hotel_id` INT UNSIGNED DEFAULT NULL,
  `vehicle_id` INT UNSIGNED DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_days_template` (`template_id`),
  CONSTRAINT `fk_days_template` FOREIGN KEY (`template_id`) REFERENCES `itinerary_templates` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bookings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `reference_code` VARCHAR(60) NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `lead_id` INT UNSIGNED DEFAULT NULL,
  `package_id` INT UNSIGNED NOT NULL,
  `template_id` INT UNSIGNED NOT NULL,
  `package_name` VARCHAR(180) NOT NULL,
  `template_name` VARCHAR(120) NOT NULL,
  `destination` VARCHAR(140) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `adults` INT NOT NULL DEFAULT 2,
  `children` INT NOT NULL DEFAULT 0,
  `status` ENUM('confirmed','in_progress','completed','cancelled') NOT NULL DEFAULT 'confirmed',
  `notes` TEXT,
  `total_amount` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_bookings_company` (`company_id`),
  CONSTRAINT `fk_bookings_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `booking_hotel_stays` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_id` INT UNSIGNED NOT NULL,
  `hotel_id` INT UNSIGNED NOT NULL,
  `hotel_name` VARCHAR(160) NOT NULL,
  `location` VARCHAR(160) NOT NULL,
  `check_in_date` DATE NOT NULL,
  `check_out_date` DATE NOT NULL,
  `nights` INT NOT NULL DEFAULT 1,
  `rooms` INT NOT NULL DEFAULT 1,
  `rate_per_night` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `total_cost` DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_bhs_booking` (`booking_id`),
  CONSTRAINT `fk_bhs_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `booking_vehicle_assignments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_id` INT UNSIGNED NOT NULL,
  `vehicle_id` INT UNSIGNED NOT NULL,
  `agent_id` INT UNSIGNED NOT NULL,
  `agent_name` VARCHAR(160) NOT NULL,
  `vehicle_type` VARCHAR(120) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `inclusive_days` INT NOT NULL DEFAULT 1,
  `rate_per_day` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `total_cost` DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_bva_booking` (`booking_id`),
  CONSTRAINT `fk_bva_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `booking_extra_charges` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_id` INT UNSIGNED NOT NULL,
  `description` VARCHAR(220) NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_bec_booking` (`booking_id`),
  CONSTRAINT `fk_bec_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bills` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `invoice_number` VARCHAR(60) NOT NULL,
  `booking_id` INT UNSIGNED NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `discount_type` ENUM('none','percent','fixed') NOT NULL DEFAULT 'none',
  `discount_value` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `discount_amount` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `final_total` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `payment_mode` ENUM('full','emi') NOT NULL DEFAULT 'full',
  `advance_amount` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_bills_company` (`company_id`),
  CONSTRAINT `fk_bills_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bill_line_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `bill_id` INT UNSIGNED NOT NULL,
  `description` VARCHAR(220) NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_bli_bill` (`bill_id`),
  CONSTRAINT `fk_bli_bill` FOREIGN KEY (`bill_id`) REFERENCES `bills` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `emi_installments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `bill_id` INT UNSIGNED NOT NULL,
  `installment_number` INT NOT NULL,
  `due_date` DATE NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `paid_amount` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `status` ENUM('pending','partial','paid') NOT NULL DEFAULT 'pending',
  PRIMARY KEY (`id`),
  KEY `idx_emi_bill` (`bill_id`),
  CONSTRAINT `fk_emi_bill` FOREIGN KEY (`bill_id`) REFERENCES `bills` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `customer_payments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `bill_id` INT UNSIGNED NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `paid_on` DATE NOT NULL,
  `method` ENUM('UPI','Bank Transfer','Card','Cash') NOT NULL DEFAULT 'UPI',
  `reference` VARCHAR(120) NOT NULL DEFAULT '',
  `installment_id` INT UNSIGNED DEFAULT NULL,
  `notes` TEXT,
  PRIMARY KEY (`id`),
  KEY `idx_cp_bill` (`bill_id`),
  CONSTRAINT `fk_cp_bill` FOREIGN KEY (`bill_id`) REFERENCES `bills` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vendor_payment_dues` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `booking_id` INT UNSIGNED NOT NULL,
  `due_type` ENUM('hotel','vehicle','other') NOT NULL DEFAULT 'hotel',
  `vendor_name` VARCHAR(160) NOT NULL,
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `calculation_meta` VARCHAR(255) NOT NULL DEFAULT '',
  `amount_owed` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `amount_paid` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_vpd_company` (`company_id`),
  CONSTRAINT `fk_vpd_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vendor_payment_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `due_id` INT UNSIGNED NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `paid_on` DATE NOT NULL,
  `method` ENUM('Bank Transfer','UPI','Cash','Cheque') NOT NULL DEFAULT 'Bank Transfer',
  `reference` VARCHAR(120) NOT NULL DEFAULT '',
  `notes` TEXT,
  PRIMARY KEY (`id`),
  KEY `idx_vpl_due` (`due_id`),
  CONSTRAINT `fk_vpl_due` FOREIGN KEY (`due_id`) REFERENCES `vendor_payment_dues` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `booking_requests` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `package_id` INT UNSIGNED NOT NULL,
  `template_id` INT UNSIGNED NOT NULL,
  `package_name` VARCHAR(180) NOT NULL,
  `template_name` VARCHAR(120) NOT NULL,
  `destination` VARCHAR(140) NOT NULL,
  `traveler_email` VARCHAR(190) NOT NULL,
  `traveler_name` VARCHAR(160) NOT NULL,
  `traveler_phone` VARCHAR(40) NOT NULL,
  `start_date` DATE NOT NULL,
  `adults` INT NOT NULL DEFAULT 2,
  `children` INT NOT NULL DEFAULT 0,
  `estimated_total` DECIMAL(12,2) NOT NULL DEFAULT 0,
  `notes` TEXT,
  `status` ENUM('open','contacted','converted','closed') NOT NULL DEFAULT 'open',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_br_company` (`company_id`),
  CONSTRAINT `fk_br_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `webhook_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_id` INT UNSIGNED NOT NULL,
  `received_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `event_type` ENUM('messages','status','verify') NOT NULL DEFAULT 'messages',
  `sender_phone` VARCHAR(40) NOT NULL DEFAULT '',
  `payload_summary` VARCHAR(255) NOT NULL DEFAULT '',
  `raw_payload` LONGTEXT,
  `result` ENUM('processed','ignored','error') NOT NULL DEFAULT 'processed',
  PRIMARY KEY (`id`),
  KEY `idx_wl_company` (`company_id`),
  CONSTRAINT `fk_wl_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
