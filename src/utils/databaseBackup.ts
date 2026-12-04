import { CrmStoreState } from '../data/seedData';

function sqlVal(val: unknown): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? '1' : '0';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '0';
  const str = String(val)
    .replace(/\\/g, '\\\\')
    .replace(/\0/g, '\\0')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/'/g, "\\'")
    .replace(/\x1a/g, '\\Z');
  return `'${str}'`;
}

function sqlDateTime(iso?: string): string {
  if (!iso) return 'NULL';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return sqlVal(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  const formatted = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(
    d.getUTCHours()
  )}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  return `'${formatted}'`;
}

function sqlDate(val?: string): string {
  if (!val) return `'2026-01-01'`;
  const m = String(val).match(/^\d{4}-\d{2}-\d{2}/);
  if (m) return `'${m[0]}'`;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return `'2026-01-01'`;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `'${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}'`;
}

function scopeState(state: CrmStoreState, companyId?: number): CrmStoreState {
  if (!companyId) return state;
  return {
    ...state,
    companies: state.companies.filter((c) => c.id === companyId),
    roles: state.roles.filter((r) => r.companyId === companyId),
    employees: state.employees.filter((e) => e.companyId === companyId),
    customers: state.customers.filter((c) => c.companyId === companyId),
    leads: state.leads.filter((l) => l.companyId === companyId),
    hotels: state.hotels.filter((h) => h.companyId === companyId),
    transportAgents: state.transportAgents.filter((a) => a.companyId === companyId),
    vehicles: state.vehicles.filter((v) => v.companyId === companyId),
    packages: state.packages.filter((p) => p.companyId === companyId),
    bookings: state.bookings.filter((b) => b.companyId === companyId),
    bills: state.bills.filter((b) => b.companyId === companyId),
    vendorPayments: state.vendorPayments.filter((v) => v.companyId === companyId),
    bookingRequests: state.bookingRequests.filter((r) => r.companyId === companyId),
    webhookLogs: state.webhookLogs.filter((w) => w.companyId === companyId),
    activeCompanyId: companyId,
  };
}

export function generateMySqlBackupSql(fullState: CrmStoreState, companyId?: number): string {
  const s = scopeState(fullState, companyId);
  const lines: string[] = [];

  lines.push('-- ================================================================');
  lines.push('-- Assist CRM 4 Travellers — MySQL / MariaDB Database Backup');
  lines.push(`-- Exported At (UTC): ${new Date().toISOString()}`);
  lines.push(
    `-- Scope: ${companyId ? `Single Agency (company_id = ${companyId})` : 'Full Multi-Tenant Platform'}`
  );
  lines.push('-- Import directly in Hostinger phpMyAdmin -> Import or mysql CLI');
  lines.push('-- Note: Password hashes and API secrets are excluded by design.');
  lines.push('-- ================================================================');
  lines.push('');
  lines.push('SET NAMES utf8mb4;');
  lines.push('SET FOREIGN_KEY_CHECKS = 0;');
  lines.push('');

  // Schema DDL
  lines.push(`CREATE TABLE IF NOT EXISTS \`companies\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`name\` VARCHAR(160) NOT NULL,
  \`email\` VARCHAR(190) NOT NULL,
  \`phone\` VARCHAR(40) NOT NULL DEFAULT '',
  \`whatsapp_phone\` VARCHAR(32) NOT NULL DEFAULT '',
  \`address\` TEXT,
  \`gst_number\` VARCHAR(40) NOT NULL DEFAULT '',
  \`status\` ENUM('active','suspended') NOT NULL DEFAULT 'active',
  \`marketplace_opt_in\` TINYINT(1) NOT NULL DEFAULT 0,
  \`marketplace_tier\` ENUM('standard','featured','premium') NOT NULL DEFAULT 'standard',
  \`rank_order\` INT NOT NULL DEFAULT 100,
  \`default_inclusions\` TEXT,
  \`default_exclusions\` TEXT,
  \`default_terms\` TEXT,
  \`default_payment_policy\` TEXT,
  \`wa_phone_number_id\` VARCHAR(80) NOT NULL DEFAULT '',
  \`wa_business_account_id\` VARCHAR(80) NOT NULL DEFAULT '',
  \`wa_verify_token\` VARCHAR(120) NOT NULL DEFAULT '',
  \`wa_webhook_url\` VARCHAR(255) NOT NULL DEFAULT '',
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`roles\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`name\` VARCHAR(100) NOT NULL,
  \`description\` TEXT,
  \`is_system\` TINYINT(1) NOT NULL DEFAULT 0,
  \`permissions_json\` JSON NOT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_roles_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`employees\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`role_id\` INT UNSIGNED NOT NULL,
  \`name\` VARCHAR(140) NOT NULL,
  \`email\` VARCHAR(190) NOT NULL,
  \`phone\` VARCHAR(40) NOT NULL DEFAULT '',
  \`password_hash\` VARCHAR(255) DEFAULT NULL,
  \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uq_employees_email\` (\`email\`),
  KEY \`idx_employees_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`customers\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`name\` VARCHAR(160) NOT NULL,
  \`phone\` VARCHAR(40) NOT NULL,
  \`alternate_phone\` VARCHAR(40) DEFAULT NULL,
  \`email\` VARCHAR(190) DEFAULT NULL,
  \`address\` TEXT,
  \`reference\` VARCHAR(160) DEFAULT NULL,
  \`notes\` TEXT,
  \`lead_id\` INT UNSIGNED DEFAULT NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_customers_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`leads\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`name\` VARCHAR(160) NOT NULL,
  \`phone\` VARCHAR(40) NOT NULL,
  \`email\` VARCHAR(190) DEFAULT NULL,
  \`destination\` VARCHAR(160) NOT NULL DEFAULT '',
  \`travel_dates\` VARCHAR(120) DEFAULT NULL,
  \`source\` ENUM('whatsapp','website','manual','marketplace') NOT NULL DEFAULT 'manual',
  \`status\` ENUM('new','contacted','quoted','converted','lost') NOT NULL DEFAULT 'new',
  \`notes\` TEXT,
  \`follow_up_date\` VARCHAR(40) NOT NULL DEFAULT '',
  \`assigned_employee_id\` INT UNSIGNED DEFAULT NULL,
  \`customer_id\` INT UNSIGNED DEFAULT NULL,
  \`last_inbound_at\` DATETIME DEFAULT NULL,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_leads_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`whatsapp_messages\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`lead_id\` INT UNSIGNED NOT NULL,
  \`direction\` ENUM('inbound','outbound') NOT NULL,
  \`msg_type\` ENUM('text','template','package','invoice') NOT NULL DEFAULT 'text',
  \`body\` TEXT NOT NULL,
  \`template_name\` VARCHAR(120) DEFAULT NULL,
  \`package_name\` VARCHAR(160) DEFAULT NULL,
  \`delivery_status\` ENUM('sent','delivered','read') DEFAULT NULL,
  \`sent_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_wa_company_lead\` (\`company_id\`, \`lead_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`hotels\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`name\` VARCHAR(160) NOT NULL,
  \`location\` VARCHAR(160) NOT NULL,
  \`room_type\` VARCHAR(120) NOT NULL,
  \`vendor_price_per_night\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`customer_price_per_night\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`max_adults_per_room\` INT NOT NULL DEFAULT 2,
  \`max_children_per_room\` INT NOT NULL DEFAULT 1,
  \`contact_phone\` VARCHAR(40) NOT NULL DEFAULT '',
  \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (\`id\`),
  KEY \`idx_hotels_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`transport_agents\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`name\` VARCHAR(160) NOT NULL,
  \`phone\` VARCHAR(40) NOT NULL DEFAULT '',
  \`city\` VARCHAR(120) NOT NULL DEFAULT '',
  \`notes\` TEXT,
  \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (\`id\`),
  KEY \`idx_transport_agents_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`vehicles\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`agent_id\` INT UNSIGNED NOT NULL,
  \`vehicle_type\` VARCHAR(120) NOT NULL,
  \`vehicle_number\` VARCHAR(60) NOT NULL DEFAULT '',
  \`seat_capacity\` INT NOT NULL DEFAULT 4,
  \`vendor_price_per_day\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`customer_price_per_day\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (\`id\`),
  KEY \`idx_vehicles_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`tour_packages\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`name\` VARCHAR(180) NOT NULL,
  \`destination\` VARCHAR(140) NOT NULL,
  \`duration_days\` INT NOT NULL DEFAULT 1,
  \`duration_nights\` INT NOT NULL DEFAULT 0,
  \`summary\` TEXT,
  \`artwork\` VARCHAR(40) NOT NULL DEFAULT 'himachal',
  \`is_public\` TINYINT(1) NOT NULL DEFAULT 0,
  \`public_price_adult\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`public_price_child\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`inclusions\` TEXT,
  \`exclusions\` TEXT,
  \`terms\` TEXT,
  \`payment_policy\` TEXT,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_packages_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`itinerary_templates\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`package_id\` INT UNSIGNED NOT NULL,
  \`name\` VARCHAR(120) NOT NULL,
  \`summary\` TEXT,
  PRIMARY KEY (\`id\`),
  KEY \`idx_templates_package\` (\`package_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`itinerary_days\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`template_id\` INT UNSIGNED NOT NULL,
  \`day_number\` INT NOT NULL,
  \`title\` VARCHAR(180) NOT NULL,
  \`description\` TEXT,
  \`hotel_id\` INT UNSIGNED DEFAULT NULL,
  \`vehicle_id\` INT UNSIGNED DEFAULT NULL,
  PRIMARY KEY (\`id\`),
  KEY \`idx_days_template\` (\`template_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`bookings\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`reference_code\` VARCHAR(60) NOT NULL,
  \`customer_id\` INT UNSIGNED NOT NULL,
  \`lead_id\` INT UNSIGNED DEFAULT NULL,
  \`package_id\` INT UNSIGNED NOT NULL,
  \`template_id\` INT UNSIGNED NOT NULL,
  \`package_name\` VARCHAR(180) NOT NULL,
  \`template_name\` VARCHAR(120) NOT NULL,
  \`destination\` VARCHAR(140) NOT NULL,
  \`start_date\` DATE NOT NULL,
  \`end_date\` DATE NOT NULL,
  \`adults\` INT NOT NULL DEFAULT 2,
  \`children\` INT NOT NULL DEFAULT 0,
  \`status\` ENUM('confirmed','in_progress','completed','cancelled') NOT NULL DEFAULT 'confirmed',
  \`notes\` TEXT,
  \`total_amount\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_bookings_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`booking_hotel_stays\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`booking_id\` INT UNSIGNED NOT NULL,
  \`hotel_id\` INT UNSIGNED NOT NULL,
  \`hotel_name\` VARCHAR(160) NOT NULL,
  \`location\` VARCHAR(160) NOT NULL,
  \`check_in_date\` DATE NOT NULL,
  \`check_out_date\` DATE NOT NULL,
  \`nights\` INT NOT NULL DEFAULT 1,
  \`rooms\` INT NOT NULL DEFAULT 1,
  \`rate_per_night\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`total_cost\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (\`id\`),
  KEY \`idx_bhs_booking\` (\`booking_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`booking_vehicle_assignments\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`booking_id\` INT UNSIGNED NOT NULL,
  \`vehicle_id\` INT UNSIGNED NOT NULL,
  \`agent_id\` INT UNSIGNED NOT NULL,
  \`agent_name\` VARCHAR(160) NOT NULL,
  \`vehicle_type\` VARCHAR(120) NOT NULL,
  \`start_date\` DATE NOT NULL,
  \`end_date\` DATE NOT NULL,
  \`inclusive_days\` INT NOT NULL DEFAULT 1,
  \`rate_per_day\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`total_cost\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (\`id\`),
  KEY \`idx_bva_booking\` (\`booking_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`booking_extra_charges\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`booking_id\` INT UNSIGNED NOT NULL,
  \`description\` VARCHAR(220) NOT NULL,
  \`amount\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (\`id\`),
  KEY \`idx_bec_booking\` (\`booking_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`bills\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`invoice_number\` VARCHAR(60) NOT NULL,
  \`booking_id\` INT UNSIGNED NOT NULL,
  \`customer_id\` INT UNSIGNED NOT NULL,
  \`subtotal\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`discount_type\` ENUM('none','percent','fixed') NOT NULL DEFAULT 'none',
  \`discount_value\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`discount_amount\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`final_total\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`payment_mode\` ENUM('full','emi') NOT NULL DEFAULT 'full',
  \`advance_amount\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_bills_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`bill_line_items\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`bill_id\` INT UNSIGNED NOT NULL,
  \`description\` VARCHAR(220) NOT NULL,
  \`amount\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (\`id\`),
  KEY \`idx_bli_bill\` (\`bill_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`emi_installments\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`bill_id\` INT UNSIGNED NOT NULL,
  \`installment_number\` INT NOT NULL,
  \`due_date\` DATE NOT NULL,
  \`amount\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`paid_amount\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`status\` ENUM('pending','partial','paid') NOT NULL DEFAULT 'pending',
  PRIMARY KEY (\`id\`),
  KEY \`idx_emi_bill\` (\`bill_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`customer_payments\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`bill_id\` INT UNSIGNED NOT NULL,
  \`amount\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`paid_on\` DATE NOT NULL,
  \`method\` ENUM('UPI','Bank Transfer','Card','Cash') NOT NULL DEFAULT 'UPI',
  \`reference\` VARCHAR(120) NOT NULL DEFAULT '',
  \`installment_id\` INT UNSIGNED DEFAULT NULL,
  \`notes\` TEXT,
  PRIMARY KEY (\`id\`),
  KEY \`idx_cp_bill\` (\`bill_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`vendor_payment_dues\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`booking_id\` INT UNSIGNED NOT NULL,
  \`due_type\` ENUM('hotel','vehicle','other') NOT NULL DEFAULT 'hotel',
  \`vendor_name\` VARCHAR(160) NOT NULL,
  \`description\` VARCHAR(255) NOT NULL DEFAULT '',
  \`calculation_meta\` VARCHAR(255) NOT NULL DEFAULT '',
  \`amount_owed\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`amount_paid\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_vpd_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`vendor_payment_logs\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`due_id\` INT UNSIGNED NOT NULL,
  \`amount\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`paid_on\` DATE NOT NULL,
  \`method\` ENUM('Bank Transfer','UPI','Cash','Cheque') NOT NULL DEFAULT 'Bank Transfer',
  \`reference\` VARCHAR(120) NOT NULL DEFAULT '',
  \`notes\` TEXT,
  PRIMARY KEY (\`id\`),
  KEY \`idx_vpl_due\` (\`due_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`booking_requests\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`package_id\` INT UNSIGNED NOT NULL,
  \`template_id\` INT UNSIGNED NOT NULL,
  \`package_name\` VARCHAR(180) NOT NULL,
  \`template_name\` VARCHAR(120) NOT NULL,
  \`destination\` VARCHAR(140) NOT NULL,
  \`traveler_email\` VARCHAR(190) NOT NULL,
  \`traveler_name\` VARCHAR(160) NOT NULL,
  \`traveler_phone\` VARCHAR(40) NOT NULL,
  \`start_date\` DATE NOT NULL,
  \`adults\` INT NOT NULL DEFAULT 2,
  \`children\` INT NOT NULL DEFAULT 0,
  \`estimated_total\` DECIMAL(12,2) NOT NULL DEFAULT 0,
  \`notes\` TEXT,
  \`status\` ENUM('open','contacted','converted','closed') NOT NULL DEFAULT 'open',
  \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_br_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`webhook_logs\` (
  \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  \`company_id\` INT UNSIGNED NOT NULL,
  \`received_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`event_type\` ENUM('messages','status','verify') NOT NULL DEFAULT 'messages',
  \`sender_phone\` VARCHAR(40) NOT NULL DEFAULT '',
  \`payload_summary\` VARCHAR(255) NOT NULL DEFAULT '',
  \`raw_payload\` LONGTEXT,
  \`result\` ENUM('processed','ignored','error') NOT NULL DEFAULT 'processed',
  PRIMARY KEY (\`id\`),
  KEY \`idx_wl_company\` (\`company_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`);
  lines.push('');

  // Data INSERTS
  for (const c of s.companies) {
    lines.push(
      `REPLACE INTO \`companies\` (\`id\`,\`name\`,\`email\`,\`phone\`,\`whatsapp_phone\`,\`address\`,\`gst_number\`,\`status\`,\`marketplace_opt_in\`,\`marketplace_tier\`,\`rank_order\`,\`default_inclusions\`,\`default_exclusions\`,\`default_terms\`,\`default_payment_policy\`,\`wa_phone_number_id\`,\`wa_business_account_id\`,\`wa_verify_token\`,\`wa_webhook_url\`,\`created_at\`) VALUES (${sqlVal(c.id)},${sqlVal(c.name)},${sqlVal(c.email)},${sqlVal(c.phone)},${sqlVal(c.whatsappPhone)},${sqlVal(c.address)},${sqlVal(c.gstNumber)},${sqlVal(c.status)},${sqlVal(c.marketplaceOptIn)},${sqlVal(c.marketplaceTier)},${sqlVal(c.rankOrder)},${sqlVal(c.itineraryDefaults.inclusions)},${sqlVal(c.itineraryDefaults.exclusions)},${sqlVal(c.itineraryDefaults.terms)},${sqlVal(c.itineraryDefaults.paymentPolicy)},${sqlVal(c.whatsappConfig.phoneNumberId)},${sqlVal(c.whatsappConfig.businessAccountId)},${sqlVal(c.whatsappConfig.verifyToken)},${sqlVal(c.whatsappConfig.webhookUrl)},${sqlDateTime(c.createdAt)});`
    );
  }

  for (const r of s.roles) {
    lines.push(
      `REPLACE INTO \`roles\` (\`id\`,\`company_id\`,\`name\`,\`description\`,\`is_system\`,\`permissions_json\`) VALUES (${sqlVal(r.id)},${sqlVal(r.companyId)},${sqlVal(r.name)},${sqlVal(r.description)},${sqlVal(Boolean(r.isSystem))},${sqlVal(JSON.stringify(r.permissions))});`
    );
  }

  for (const e of s.employees) {
    lines.push(
      `REPLACE INTO \`employees\` (\`id\`,\`company_id\`,\`role_id\`,\`name\`,\`email\`,\`phone\`,\`password_hash\`,\`is_active\`,\`created_at\`) VALUES (${sqlVal(e.id)},${sqlVal(e.companyId)},${sqlVal(e.roleId)},${sqlVal(e.name)},${sqlVal(e.email)},${sqlVal(e.phone)},NULL,${sqlVal(e.isActive)},${sqlDateTime(e.createdAt)});`
    );
  }

  for (const cu of s.customers) {
    lines.push(
      `REPLACE INTO \`customers\` (\`id\`,\`company_id\`,\`name\`,\`phone\`,\`alternate_phone\`,\`email\`,\`address\`,\`reference\`,\`notes\`,\`lead_id\`,\`created_at\`) VALUES (${sqlVal(cu.id)},${sqlVal(cu.companyId)},${sqlVal(cu.name)},${sqlVal(cu.phone)},${sqlVal(cu.alternatePhone ?? null)},${sqlVal(cu.email ?? null)},${sqlVal(cu.address ?? null)},${sqlVal(cu.reference ?? null)},${sqlVal(cu.notes ?? null)},${sqlVal(cu.leadId ?? null)},${sqlDateTime(cu.createdAt)});`
    );
  }

  let waMsgId = 1;
  for (const l of s.leads) {
    lines.push(
      `REPLACE INTO \`leads\` (\`id\`,\`company_id\`,\`name\`,\`phone\`,\`email\`,\`destination\`,\`travel_dates\`,\`source\`,\`status\`,\`notes\`,\`follow_up_date\`,\`assigned_employee_id\`,\`customer_id\`,\`last_inbound_at\`,\`created_at\`) VALUES (${sqlVal(l.id)},${sqlVal(l.companyId)},${sqlVal(l.name)},${sqlVal(l.phone)},${sqlVal(l.email ?? null)},${sqlVal(l.destination)},${sqlVal(l.travelDates ?? null)},${sqlVal(l.source)},${sqlVal(l.status)},${sqlVal(l.notes)},${sqlVal(l.followUpDate)},${sqlVal(l.assignedEmployeeId ?? null)},${sqlVal(l.customerId ?? null)},${sqlDateTime(l.lastInboundAt)},${sqlDateTime(l.createdAt)});`
    );
    for (const m of l.messages) {
      lines.push(
        `REPLACE INTO \`whatsapp_messages\` (\`id\`,\`company_id\`,\`lead_id\`,\`direction\`,\`msg_type\`,\`body\`,\`template_name\`,\`package_name\`,\`delivery_status\`,\`sent_at\`) VALUES (${sqlVal(waMsgId++)},${sqlVal(l.companyId)},${sqlVal(l.id)},${sqlVal(m.direction)},${sqlVal(m.type)},${sqlVal(m.body)},${sqlVal(m.templateName ?? null)},${sqlVal(m.packageName ?? null)},${sqlVal(m.deliveryStatus ?? null)},${sqlDateTime(m.timestamp)});`
      );
    }
  }

  for (const h of s.hotels) {
    lines.push(
      `REPLACE INTO \`hotels\` (\`id\`,\`company_id\`,\`name\`,\`location\`,\`room_type\`,\`vendor_price_per_night\`,\`customer_price_per_night\`,\`max_adults_per_room\`,\`max_children_per_room\`,\`contact_phone\`,\`is_active\`) VALUES (${sqlVal(h.id)},${sqlVal(h.companyId)},${sqlVal(h.name)},${sqlVal(h.location)},${sqlVal(h.roomType)},${sqlVal(h.vendorPricePerNight)},${sqlVal(h.customerPricePerNight)},${sqlVal(h.maxAdultsPerRoom)},${sqlVal(h.maxChildrenPerRoom)},${sqlVal(h.contactPhone)},${sqlVal(h.isActive)});`
    );
  }

  for (const a of s.transportAgents) {
    lines.push(
      `REPLACE INTO \`transport_agents\` (\`id\`,\`company_id\`,\`name\`,\`phone\`,\`city\`,\`notes\`,\`is_active\`) VALUES (${sqlVal(a.id)},${sqlVal(a.companyId)},${sqlVal(a.name)},${sqlVal(a.phone)},${sqlVal(a.city)},${sqlVal(a.notes ?? null)},${sqlVal(a.isActive)});`
    );
  }

  for (const v of s.vehicles) {
    lines.push(
      `REPLACE INTO \`vehicles\` (\`id\`,\`company_id\`,\`agent_id\`,\`vehicle_type\`,\`vehicle_number\`,\`seat_capacity\`,\`vendor_price_per_day\`,\`customer_price_per_day\`,\`is_active\`) VALUES (${sqlVal(v.id)},${sqlVal(v.companyId)},${sqlVal(v.agentId)},${sqlVal(v.vehicleType)},${sqlVal(v.vehicleNumber)},${sqlVal(v.seatCapacity)},${sqlVal(v.vendorPricePerDay)},${sqlVal(v.customerPricePerDay)},${sqlVal(v.isActive)});`
    );
  }

  let dayRowId = 1;
  for (const p of s.packages) {
    lines.push(
      `REPLACE INTO \`tour_packages\` (\`id\`,\`company_id\`,\`name\`,\`destination\`,\`duration_days\`,\`duration_nights\`,\`summary\`,\`artwork\`,\`is_public\`,\`public_price_adult\`,\`public_price_child\`,\`inclusions\`,\`exclusions\`,\`terms\`,\`payment_policy\`,\`created_at\`) VALUES (${sqlVal(p.id)},${sqlVal(p.companyId)},${sqlVal(p.name)},${sqlVal(p.destination)},${sqlVal(p.durationDays)},${sqlVal(p.durationNights)},${sqlVal(p.summary)},${sqlVal(p.artwork)},${sqlVal(p.isPublic)},${sqlVal(p.publicPriceAdult)},${sqlVal(p.publicPriceChild)},${sqlVal(p.inclusions)},${sqlVal(p.exclusions)},${sqlVal(p.terms)},${sqlVal(p.paymentPolicy)},${sqlDateTime(p.createdAt)});`
    );
    for (const t of p.templates) {
      lines.push(
        `REPLACE INTO \`itinerary_templates\` (\`id\`,\`company_id\`,\`package_id\`,\`name\`,\`summary\`) VALUES (${sqlVal(t.id)},${sqlVal(p.companyId)},${sqlVal(p.id)},${sqlVal(t.name)},${sqlVal(t.summary)});`
      );
      for (const d of t.days) {
        lines.push(
          `REPLACE INTO \`itinerary_days\` (\`id\`,\`template_id\`,\`day_number\`,\`title\`,\`description\`,\`hotel_id\`,\`vehicle_id\`) VALUES (${sqlVal(dayRowId++)},${sqlVal(t.id)},${sqlVal(d.dayNumber)},${sqlVal(d.title)},${sqlVal(d.description)},${sqlVal(d.hotelId ?? null)},${sqlVal(d.vehicleId ?? null)});`
        );
      }
    }
  }

  let bhsId = 1;
  let bvaId = 1;
  let becId = 1;
  for (const b of s.bookings) {
    lines.push(
      `REPLACE INTO \`bookings\` (\`id\`,\`company_id\`,\`reference_code\`,\`customer_id\`,\`lead_id\`,\`package_id\`,\`template_id\`,\`package_name\`,\`template_name\`,\`destination\`,\`start_date\`,\`end_date\`,\`adults\`,\`children\`,\`status\`,\`notes\`,\`total_amount\`,\`created_at\`) VALUES (${sqlVal(b.id)},${sqlVal(b.companyId)},${sqlVal(b.referenceCode)},${sqlVal(b.customerId)},${sqlVal(b.leadId ?? null)},${sqlVal(b.packageId)},${sqlVal(b.templateId)},${sqlVal(b.packageName)},${sqlVal(b.templateName)},${sqlVal(b.destination)},${sqlDate(b.startDate)},${sqlDate(b.endDate)},${sqlVal(b.adults)},${sqlVal(b.children)},${sqlVal(b.status)},${sqlVal(b.notes)},${sqlVal(b.totalAmount)},${sqlDateTime(b.createdAt)});`
    );
    for (const hs of b.hotelStays) {
      lines.push(
        `REPLACE INTO \`booking_hotel_stays\` (\`id\`,\`booking_id\`,\`hotel_id\`,\`hotel_name\`,\`location\`,\`check_in_date\`,\`check_out_date\`,\`nights\`,\`rooms\`,\`rate_per_night\`,\`total_cost\`) VALUES (${sqlVal(bhsId++)},${sqlVal(b.id)},${sqlVal(hs.hotelId)},${sqlVal(hs.hotelName)},${sqlVal(hs.location)},${sqlDate(hs.checkInDate)},${sqlDate(hs.checkOutDate)},${sqlVal(hs.nights)},${sqlVal(hs.rooms)},${sqlVal(hs.ratePerNight)},${sqlVal(hs.totalCost)});`
      );
    }
    for (const va of b.vehicleAssignments) {
      lines.push(
        `REPLACE INTO \`booking_vehicle_assignments\` (\`id\`,\`booking_id\`,\`vehicle_id\`,\`agent_id\`,\`agent_name\`,\`vehicle_type\`,\`start_date\`,\`end_date\`,\`inclusive_days\`,\`rate_per_day\`,\`total_cost\`) VALUES (${sqlVal(bvaId++)},${sqlVal(b.id)},${sqlVal(va.vehicleId)},${sqlVal(va.agentId)},${sqlVal(va.agentName)},${sqlVal(va.vehicleType)},${sqlDate(va.startDate)},${sqlDate(va.endDate)},${sqlVal(va.inclusiveDays)},${sqlVal(va.ratePerDay)},${sqlVal(va.totalCost)});`
      );
    }
    for (const ec of b.extraCharges) {
      lines.push(
        `REPLACE INTO \`booking_extra_charges\` (\`id\`,\`booking_id\`,\`description\`,\`amount\`) VALUES (${sqlVal(becId++)},${sqlVal(b.id)},${sqlVal(ec.description)},${sqlVal(ec.amount)});`
      );
    }
  }

  let bliId = 1;
  let emiId = 1;
  let cpId = 1;
  for (const bill of s.bills) {
    lines.push(
      `REPLACE INTO \`bills\` (\`id\`,\`company_id\`,\`invoice_number\`,\`booking_id\`,\`customer_id\`,\`subtotal\`,\`discount_type\`,\`discount_value\`,\`discount_amount\`,\`final_total\`,\`payment_mode\`,\`advance_amount\`,\`created_at\`) VALUES (${sqlVal(bill.id)},${sqlVal(bill.companyId)},${sqlVal(bill.invoiceNumber)},${sqlVal(bill.bookingId)},${sqlVal(bill.customerId)},${sqlVal(bill.subtotal)},${sqlVal(bill.discountType)},${sqlVal(bill.discountValue)},${sqlVal(bill.discountAmount)},${sqlVal(bill.finalTotal)},${sqlVal(bill.paymentMode)},${sqlVal(bill.advanceAmount)},${sqlDateTime(bill.createdAt)});`
    );
    for (const li of bill.lineItems) {
      lines.push(
        `REPLACE INTO \`bill_line_items\` (\`id\`,\`bill_id\`,\`description\`,\`amount\`) VALUES (${sqlVal(bliId++)},${sqlVal(bill.id)},${sqlVal(li.description)},${sqlVal(li.amount)});`
      );
    }
    for (const inst of bill.installments) {
      lines.push(
        `REPLACE INTO \`emi_installments\` (\`id\`,\`bill_id\`,\`installment_number\`,\`due_date\`,\`amount\`,\`paid_amount\`,\`status\`) VALUES (${sqlVal(emiId++)},${sqlVal(bill.id)},${sqlVal(inst.installmentNumber)},${sqlDate(inst.dueDate)},${sqlVal(inst.amount)},${sqlVal(inst.paidAmount)},${sqlVal(inst.status)});`
      );
    }
    for (const pay of bill.payments) {
      lines.push(
        `REPLACE INTO \`customer_payments\` (\`id\`,\`bill_id\`,\`amount\`,\`paid_on\`,\`method\`,\`reference\`,\`installment_id\`,\`notes\`) VALUES (${sqlVal(cpId++)},${sqlVal(bill.id)},${sqlVal(pay.amount)},${sqlDate(pay.paidOn)},${sqlVal(pay.method)},${sqlVal(pay.reference)},${sqlVal(pay.installmentId ?? null)},${sqlVal(pay.notes ?? null)});`
      );
    }
  }

  let vplId = 1;
  for (const vp of s.vendorPayments) {
    lines.push(
      `REPLACE INTO \`vendor_payment_dues\` (\`id\`,\`company_id\`,\`booking_id\`,\`due_type\`,\`vendor_name\`,\`description\`,\`calculation_meta\`,\`amount_owed\`,\`amount_paid\`,\`created_at\`) VALUES (${sqlVal(vp.id)},${sqlVal(vp.companyId)},${sqlVal(vp.bookingId)},${sqlVal(vp.type)},${sqlVal(vp.vendorName)},${sqlVal(vp.description)},${sqlVal(vp.calculationMeta)},${sqlVal(vp.amountOwed)},${sqlVal(vp.amountPaid)},${sqlDateTime(vp.createdAt)});`
    );
    for (const log of vp.logs) {
      lines.push(
        `REPLACE INTO \`vendor_payment_logs\` (\`id\`,\`due_id\`,\`amount\`,\`paid_on\`,\`method\`,\`reference\`,\`notes\`) VALUES (${sqlVal(vplId++)},${sqlVal(vp.id)},${sqlVal(log.amount)},${sqlDate(log.paidOn)},${sqlVal(log.method)},${sqlVal(log.reference)},${sqlVal(log.notes ?? null)});`
      );
    }
  }

  for (const br of s.bookingRequests) {
    lines.push(
      `REPLACE INTO \`booking_requests\` (\`id\`,\`company_id\`,\`package_id\`,\`template_id\`,\`package_name\`,\`template_name\`,\`destination\`,\`traveler_email\`,\`traveler_name\`,\`traveler_phone\`,\`start_date\`,\`adults\`,\`children\`,\`estimated_total\`,\`notes\`,\`status\`,\`created_at\`) VALUES (${sqlVal(br.id)},${sqlVal(br.companyId)},${sqlVal(br.packageId)},${sqlVal(br.templateId)},${sqlVal(br.packageName)},${sqlVal(br.templateName)},${sqlVal(br.destination)},${sqlVal(br.travelerEmail)},${sqlVal(br.travelerName)},${sqlVal(br.travelerPhone)},${sqlDate(br.startDate)},${sqlVal(br.adults)},${sqlVal(br.children)},${sqlVal(br.estimatedTotal)},${sqlVal(br.notes)},${sqlVal(br.status)},${sqlDateTime(br.createdAt)});`
    );
  }

  for (const wl of s.webhookLogs) {
    lines.push(
      `REPLACE INTO \`webhook_logs\` (\`id\`,\`company_id\`,\`received_at\`,\`event_type\`,\`sender_phone\`,\`payload_summary\`,\`raw_payload\`,\`result\`) VALUES (${sqlVal(wl.id)},${sqlVal(wl.companyId)},${sqlDateTime(wl.receivedAt)},${sqlVal(wl.eventType)},${sqlVal(wl.senderPhone)},${sqlVal(wl.payloadSummary)},${sqlVal(wl.rawPayload)},${sqlVal(wl.result)});`
    );
  }

  lines.push('');
  lines.push('SET FOREIGN_KEY_CHECKS = 1;');
  return lines.join('\n');
}

export function generateJsonBackup(fullState: CrmStoreState, companyId?: number): string {
  const scoped = scopeState(fullState, companyId);
  return JSON.stringify(
    {
      format: 'assist-crm-backup-v1',
      exportedAt: new Date().toISOString(),
      scope: companyId ? `company:${companyId}` : 'full',
      data: scoped,
    },
    null,
    2
  );
}

const REQUIRED_ARRAY_KEYS: (keyof CrmStoreState)[] = [
  'companies',
  'roles',
  'employees',
  'leads',
  'customers',
  'hotels',
  'transportAgents',
  'vehicles',
  'packages',
  'bookings',
  'bills',
  'vendorPayments',
  'bookingRequests',
  'webhookLogs',
];

function stripDangerousKeys<T>(val: T): T {
  if (Array.isArray(val)) return val.map(stripDangerousKeys) as unknown as T;
  if (val && typeof val === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      clean[k] = stripDangerousKeys(v);
    }
    return clean as T;
  }
  return val;
}

export function parseJsonBackupForRestore(
  rawText: string
): { ok: true; state: CrmStoreState } | { ok: false; error: string } {
  try {
    const parsed = stripDangerousKeys(JSON.parse(rawText)) as Record<string, unknown>;
    const candidate = (
      parsed && typeof parsed === 'object' && parsed.format === 'assist-crm-backup-v1' && parsed.data
        ? parsed.data
        : parsed
    ) as Record<string, unknown>;

    if (!candidate || typeof candidate !== 'object') {
      return { ok: false, error: 'Backup file does not contain valid CRM data.' };
    }
    for (const key of REQUIRED_ARRAY_KEYS) {
      if (!Array.isArray(candidate[key])) {
        return { ok: false, error: `Backup file is missing required table: ${key}.` };
      }
    }
    const companies = candidate.companies as { id: number }[];
    if (companies.length === 0) {
      return { ok: false, error: 'Backup file must contain at least one company.' };
    }
    const restored = candidate as unknown as CrmStoreState;
    return {
      ok: true,
      state: {
        ...restored,
        activeCompanyId: Number(restored.activeCompanyId) || companies[0].id,
        activeEmployeeId:
          Number(restored.activeEmployeeId) || restored.employees[0]?.id || 1,
      },
    };
  } catch {
    return { ok: false, error: 'Could not parse JSON backup file. Ensure it is a valid .json export.' };
  }
}

export function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
