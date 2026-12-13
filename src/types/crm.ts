export type PermissionKey =
  | 'leads.view'
  | 'leads.manage'
  | 'customers.manage'
  | 'bookings.manage'
  | 'billing.manage'
  | 'vendors.manage'
  | 'packages.manage'
  | 'hotels.manage'
  | 'transport.manage'
  | 'reports.view'
  | 'employees.manage'
  | 'roles.manage'
  | 'settings.manage';

export const ALL_PERMISSIONS: { key: PermissionKey; label: string; group: string }[] = [
  { key: 'leads.view', label: 'View Leads & Conversations', group: 'Sales' },
  { key: 'leads.manage', label: 'Create, Reply & Update Leads', group: 'Sales' },
  { key: 'customers.manage', label: 'Manage Customers', group: 'Sales' },
  { key: 'bookings.manage', label: 'Create & Edit Bookings', group: 'Operations' },
  { key: 'billing.manage', label: 'Generate Bills, Discounts & Log Payments', group: 'Finance' },
  { key: 'vendors.manage', label: 'Manage Vendor Dues & Payments', group: 'Finance' },
  { key: 'packages.manage', label: 'Manage Tour Packages & Itineraries', group: 'Catalog' },
  { key: 'hotels.manage', label: 'Manage Hotels & Room Pricing', group: 'Catalog' },
  { key: 'transport.manage', label: 'Manage Transport Agents & Vehicles', group: 'Catalog' },
  { key: 'reports.view', label: 'View Financial Reports & P&L', group: 'Finance' },
  { key: 'employees.manage', label: 'Manage Employees', group: 'Administration' },
  { key: 'roles.manage', label: 'Manage Custom Roles & Permissions', group: 'Administration' },
  { key: 'settings.manage', label: 'Manage Company Settings & Webhooks', group: 'Administration' },
];

export type MarketplaceTier = 'standard' | 'featured' | 'premium';

export interface ItineraryDefaults {
  inclusions: string;
  exclusions: string;
  terms: string;
  paymentPolicy: string;
}

export interface WhatsAppConfig {
  phoneNumberId: string;
  businessAccountId: string;
  accessTokenMasked: string;
  verifyToken: string;
  webhookUrl: string;
}

export interface Company {
  id: number;
  portalCode?: string;
  name: string;
  email: string;
  phone: string;
  whatsappPhone: string;
  address: string;
  gstNumber: string;
  status: 'active' | 'suspended';
  marketplaceOptIn: boolean;
  marketplaceTier: MarketplaceTier;
  rankOrder: number;
  aiPackageSubscription?: boolean;
  accountExpiryDate?: string;
  autoManageByExpiry?: boolean;
  maxUsers?: number;
  itineraryDefaults: ItineraryDefaults;
  whatsappConfig: WhatsAppConfig;
  createdAt: string;
}

export interface Role {
  id: number;
  companyId: number;
  name: string;
  description: string;
  isSystem?: boolean;
  permissions: PermissionKey[];
}

export interface Employee {
  id: number;
  companyId: number;
  name: string;
  email: string;
  phone: string;
  roleId: number;
  isSuperAdmin?: boolean;
  isActive: boolean;
  createdAt: string;
}

export type LeadStatus = 'new' | 'contacted' | 'quoted' | 'converted' | 'lost';
export type LeadSource = 'whatsapp' | 'website' | 'manual' | 'marketplace';

export interface WhatsAppMessage {
  id: number;
  direction: 'inbound' | 'outbound';
  type: 'text' | 'template' | 'package' | 'invoice';
  body: string;
  templateName?: string;
  packageName?: string;
  timestamp: string;
  deliveryStatus?: 'sent' | 'delivered' | 'read';
}

export interface Lead {
  id: number;
  companyId: number;
  name: string;
  phone: string;
  email?: string;
  destination: string;
  travelDates?: string;
  source: LeadSource;
  status: LeadStatus;
  notes: string;
  followUpDate: string;
  assignedEmployeeId?: number;
  customerId?: number;
  lastInboundAt?: string;
  messages: WhatsAppMessage[];
  createdAt: string;
}

export interface Customer {
  id: number;
  companyId: number;
  name: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  address?: string;
  reference?: string;
  notes?: string;
  leadId?: number;
  createdAt: string;
}

export interface Hotel {
  id: number;
  companyId: number;
  name: string;
  location: string;
  roomType: string;
  vendorPricePerNight: number;
  customerPricePerNight: number;
  maxAdultsPerRoom: number;
  maxChildrenPerRoom: number;
  contactPhone: string;
  isActive: boolean;
}

export interface TransportAgent {
  id: number;
  companyId: number;
  name: string;
  phone: string;
  city: string;
  notes?: string;
  isActive: boolean;
}

export interface Vehicle {
  id: number;
  companyId: number;
  agentId: number;
  vehicleType: string;
  vehicleNumber: string;
  seatCapacity: number;
  vendorPricePerDay: number;
  customerPricePerDay: number;
  isActive: boolean;
}

export type ArtworkVariant = 'ladakh' | 'kashmir' | 'spiti' | 'himachal' | 'kerala' | 'rajasthan';

export interface ItineraryDay {
  dayNumber: number;
  title: string;
  description: string;
  hotelId?: number | null;
  vehicleId?: number | null;
}

export interface ItineraryTemplate {
  id: number;
  name: string; // e.g. Budget, Standard, Luxury
  summary: string;
  days: ItineraryDay[];
}

export interface TourPackage {
  id: number;
  companyId: number;
  name: string;
  destination: string;
  durationDays: number;
  durationNights: number;
  summary: string;
  artwork: ArtworkVariant;
  isPublic: boolean;
  publicPriceAdult: number;
  publicPriceChild: number;
  inclusions: string;
  exclusions: string;
  terms: string;
  paymentPolicy: string;
  templates: ItineraryTemplate[];
  createdAt: string;
}

export interface BookingHotelStay {
  id: number;
  hotelId: number;
  hotelName: string;
  location: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  rooms: number;
  ratePerNight: number;
  totalCost: number;
}

export interface BookingVehicleAssignment {
  id: number;
  vehicleId: number;
  agentId: number;
  agentName: string;
  vehicleType: string;
  startDate: string;
  endDate: string;
  inclusiveDays: number;
  ratePerDay: number;
  totalCost: number;
}

export interface BookingExtraCharge {
  id: number;
  description: string;
  amount: number;
}

export type BookingStatus = 'confirmed' | 'in_progress' | 'completed' | 'cancelled';

export interface Booking {
  id: number;
  companyId: number;
  referenceCode: string;
  customerId: number;
  leadId?: number;
  packageId: number;
  templateId: number;
  packageName: string;
  templateName: string;
  destination: string;
  startDate: string;
  endDate: string;
  adults: number;
  children: number;
  status: BookingStatus;
  notes: string;
  hotelStays: BookingHotelStay[];
  vehicleAssignments: BookingVehicleAssignment[];
  extraCharges: BookingExtraCharge[];
  totalAmount: number;
  createdAt: string;
}

export interface BillLineItem {
  id: number;
  description: string;
  amount: number;
}

export interface EmiInstallment {
  id: number;
  installmentNumber: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: 'pending' | 'partial' | 'paid';
}

export interface CustomerPayment {
  id: number;
  amount: number;
  paidOn: string;
  method: 'UPI' | 'Bank Transfer' | 'Card' | 'Cash';
  reference: string;
  installmentId?: number;
  notes?: string;
}

export interface Bill {
  id: number;
  companyId: number;
  invoiceNumber: string;
  bookingId: number;
  customerId: number;
  lineItems: BillLineItem[];
  subtotal: number;
  discountType: 'none' | 'percent' | 'fixed';
  discountValue: number;
  discountAmount: number;
  finalTotal: number;
  paymentMode: 'full' | 'emi';
  advanceAmount: number;
  installments: EmiInstallment[];
  payments: CustomerPayment[];
  createdAt: string;
}

export type VendorDueType = 'hotel' | 'vehicle' | 'other';

export interface VendorPaymentLog {
  id: number;
  amount: number;
  paidOn: string;
  method: 'Bank Transfer' | 'UPI' | 'Cash' | 'Cheque';
  reference: string;
  notes?: string;
}

export interface VendorPaymentDue {
  id: number;
  companyId: number;
  bookingId: number;
  type: VendorDueType;
  vendorName: string;
  description: string;
  calculationMeta: string;
  amountOwed: number;
  amountPaid: number;
  logs: VendorPaymentLog[];
  createdAt: string;
}

export type BookingRequestStatus = 'open' | 'contacted' | 'converted' | 'closed';

export interface BookingRequest {
  id: number;
  companyId: number;
  packageId: number;
  templateId: number;
  packageName: string;
  templateName: string;
  destination: string;
  travelerEmail: string;
  travelerName: string;
  travelerPhone: string;
  startDate: string;
  adults: number;
  children: number;
  estimatedTotal: number;
  notes: string;
  status: BookingRequestStatus;
  createdAt: string;
}

export interface WebhookLogEntry {
  id: number;
  companyId: number;
  receivedAt: string;
  eventType: 'messages' | 'status' | 'verify';
  senderPhone: string;
  payloadSummary: string;
  rawPayload: string;
  result: 'processed' | 'ignored' | 'error';
}

export interface MarketplaceUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  verified: boolean;
}
