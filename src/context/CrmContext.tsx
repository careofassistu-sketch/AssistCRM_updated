import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ALL_PERMISSIONS,
  Bill,
  BillLineItem,
  Booking,
  BookingExtraCharge,
  BookingRequest,
  BookingRequestStatus,
  BookingStatus,
  Company,
  Customer,
  CustomerPayment,
  Employee,
  Hotel,
  ItineraryTemplate,
  Lead,
  LeadSource,
  LeadStatus,
  MarketplaceTier,
  PermissionKey,
  Role,
  TourPackage,
  TransportAgent,
  Vehicle,
  VendorDueType,
  VendorPaymentDue,
  VendorPaymentLog,
  WhatsAppMessage,
} from '../types/crm';
import { createSeedState, CrmStoreState } from '../data/seedData';
import {
  calculateBillTotals,
  calculateBookingFromItinerary,
  generateEmiSchedule,
} from '../utils/calculations';
import { encodeCompanyPortalCode, generateRandomPortalCode } from '../utils/tenantCode';
import {
  DEFAULT_TENANT_POLICY,
  evaluateTenantAccess,
  sanitizeExpiryDate,
  sanitizeMaxUsers,
} from '../utils/tenantPolicy';

const STORAGE_KEY = 'assist_crm_4_travellers_state_v1';

interface CrmContextValue {
  state: CrmStoreState;
  activeCompany: Company;
  activeEmployee: Employee;
  activeRole: Role | undefined;
  userCan: (perm: PermissionKey) => boolean;
  setActiveCompany: (companyId: number) => void;
  setActiveEmployee: (
    employeeId: number,
    fallback?: {
      companyId: number;
      portalCode?: string;
      companyName?: string;
      email: string;
      name: string;
      roleId: number;
      roleName: string;
    }
  ) => void;
  resetDemoData: () => void;
  restoreFromBackup: (backupState: CrmStoreState) => void;

  // Leads & WhatsApp
  createLead: (input: {
    companyId?: number;
    name: string;
    phone: string;
    email?: string;
    destination: string;
    travelDates?: string;
    source: LeadSource;
    notes?: string;
    initialMessage?: string;
  }) => { ok: boolean; error?: string; lead?: Lead };
  updateLead: (
    leadId: number,
    patch: Partial<Pick<Lead, 'status' | 'notes' | 'followUpDate' | 'destination' | 'assignedEmployeeId'>>
  ) => void;
  sendWhatsAppMessage: (
    leadId: number,
    msg: Omit<WhatsAppMessage, 'id' | 'timestamp'>
  ) => void;
  simulateIncomingWebhook: (input: {
    senderName: string;
    senderPhone: string;
    messageText: string;
  }) => void;

  // Customers
  createCustomer: (input: Omit<Customer, 'id' | 'companyId' | 'createdAt'>) => Customer;
  updateCustomer: (customerId: number, patch: Partial<Customer>) => void;

  // Hotels
  saveHotel: (hotel: Omit<Hotel, 'id' | 'companyId'> & { id?: number }) => void;
  toggleHotelActive: (hotelId: number) => void;

  // Transport Agents & Vehicles
  saveTransportAgent: (agent: Omit<TransportAgent, 'id' | 'companyId'> & { id?: number }) => void;
  saveVehicle: (vehicle: Omit<Vehicle, 'id' | 'companyId'> & { id?: number }) => void;
  toggleVehicleActive: (vehicleId: number) => void;

  // Packages & Templates
  savePackage: (pkg: Omit<TourPackage, 'id' | 'companyId' | 'createdAt'> & { id?: number }) => TourPackage;
  saveTemplate: (packageId: number, template: Omit<ItineraryTemplate, 'id'> & { id?: number }) => void;
  deleteTemplate: (packageId: number, templateId: number) => void;

  // Bookings
  createBooking: (input: {
    customerId: number;
    leadId?: number;
    packageId: number;
    templateId: number;
    startDate: string;
    adults: number;
    children: number;
    notes: string;
    extraCharges: BookingExtraCharge[];
  }) => Booking | null;
  updateBooking: (
    bookingId: number,
    patch: {
      startDate: string;
      adults: number;
      children: number;
      status: BookingStatus;
      notes: string;
      extraCharges: BookingExtraCharge[];
      templateId: number;
    }
  ) => void;

  // Billing & Customer Payments
  createBill: (input: {
    bookingId: number;
    lineItems: BillLineItem[];
    discountType: 'none' | 'percent' | 'fixed';
    discountValue: number;
    paymentMode: 'full' | 'emi';
    advanceAmount: number;
    emiCount: number;
    firstDueDate: string;
    intervalMonths: number;
  }) => Bill | null;
  logCustomerPayment: (
    billId: number,
    payment: Omit<CustomerPayment, 'id'>
  ) => { ok: boolean; error?: string };

  // Vendor Payments
  addVendorDue: (input: {
    bookingId: number;
    type: VendorDueType;
    vendorName: string;
    description: string;
    calculationMeta: string;
    amountOwed: number;
  }) => void;
  logVendorPayment: (
    dueId: number,
    log: Omit<VendorPaymentLog, 'id'>
  ) => { ok: boolean; error?: string };

  // Marketplace Booking Requests
  createBookingRequest: (input: Omit<BookingRequest, 'id' | 'status' | 'createdAt'>) => BookingRequest;
  updateBookingRequestStatus: (requestId: number, status: BookingRequestStatus) => void;
  convertBookingRequestToLead: (requestId: number) => Lead | null;

  // Team, Roles, Settings & Super Admin
  saveRole: (role: Omit<Role, 'id' | 'companyId'> & { id?: number }) => void;
  deleteRole: (roleId: number) => { ok: boolean; error?: string };
  saveEmployee: (
    emp: Omit<Employee, 'id' | 'companyId' | 'createdAt'> & { id?: number }
  ) => { ok: boolean; error?: string };
  toggleEmployeeActive: (employeeId: number) => { ok: boolean; error?: string };
  updateCompanySettings: (companyId: number, patch: Partial<Company>) => void;
  createCompany: (input: {
    name: string;
    email: string;
    phone: string;
    whatsappPhone: string;
    address: string;
    gstNumber: string;
    marketplaceOptIn: boolean;
    marketplaceTier: MarketplaceTier;
    rankOrder: number;
    aiPackageSubscription?: boolean;
    accountExpiryDate?: string;
    autoManageByExpiry?: boolean;
    maxUsers?: number;
  }) => { company: Company; adminEmployee: Employee; adminRole: Role };
}

const CrmContext = createContext<CrmContextValue | null>(null);

function nextId(items: { id: number }[]): number {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

function normalizePhone(phone: string): string {
  return phone.replace(/[^\d]/g, '').slice(-10);
}

export const CrmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<CrmStoreState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CrmStoreState;
        if (parsed && Array.isArray(parsed.companies) && parsed.companies.length > 0) {
          const normalizedCompanies = parsed.companies.map((c) => {
            const aiPackageSubscription =
              typeof c.aiPackageSubscription === 'boolean'
                ? c.aiPackageSubscription
                : DEFAULT_TENANT_POLICY.aiPackageSubscription;
            const accountExpiryDate = sanitizeExpiryDate(c.accountExpiryDate);
            const autoManageByExpiry =
              typeof c.autoManageByExpiry === 'boolean'
                ? c.autoManageByExpiry
                : DEFAULT_TENANT_POLICY.autoManageByExpiry;
            const maxUsers = sanitizeMaxUsers(c.maxUsers, DEFAULT_TENANT_POLICY.maxUsers);
            const access = evaluateTenantAccess({
              status: c.status,
              accountExpiryDate,
              autoManageByExpiry,
            });
            return {
              ...c,
              status: access.effectiveStatus,
              aiPackageSubscription,
              accountExpiryDate,
              autoManageByExpiry,
              maxUsers,
            };
          });
          return { ...parsed, companies: normalizedCompanies };
        }
      }
    } catch {
      // Fallback to seed data
    }
    return createSeedState();
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const activeCompany = useMemo(
    () => state.companies.find((c) => c.id === state.activeCompanyId) ?? state.companies[0],
    [state.companies, state.activeCompanyId]
  );

  const activeEmployee = useMemo(
    () =>
      state.employees.find((e) => e.id === state.activeEmployeeId) ??
      state.employees.find((e) => e.companyId === activeCompany.id) ??
      state.employees[0],
    [state.employees, state.activeEmployeeId, activeCompany.id]
  );

  const activeRole = useMemo(
    () => state.roles.find((r) => r.id === activeEmployee?.roleId),
    [state.roles, activeEmployee]
  );

  const userCan = (perm: PermissionKey): boolean => {
    if (!activeEmployee) return false;
    if (activeEmployee.isSuperAdmin) return true;
    return activeRole?.permissions.includes(perm) ?? false;
  };

  const setActiveCompany = (companyId: number) => {
    setState((prev) => {
      const empInCompany =
        prev.employees.find((e) => e.companyId === companyId && e.isActive) ??
        prev.employees.find((e) => e.isSuperAdmin) ??
        prev.employees[0];
      return {
        ...prev,
        activeCompanyId: companyId,
        activeEmployeeId: empInCompany ? empInCompany.id : prev.activeEmployeeId,
      };
    });
  };

  const setActiveEmployee = (
    employeeId: number,
    fallback?: {
      companyId: number;
      portalCode?: string;
      companyName?: string;
      email: string;
      name: string;
      roleId: number;
      roleName: string;
    }
  ) => {
    setState((prev) => {
      const targetCompanyId = fallback?.companyId;
      const hasCompany = targetCompanyId
        ? prev.companies.some((c) => c.id === targetCompanyId)
        : true;
      const nextCompanies: Company[] =
        !hasCompany && fallback
          ? [
              ...prev.companies,
              {
                id: fallback.companyId,
                portalCode: fallback.portalCode || encodeCompanyPortalCode(fallback.companyId),
                name: fallback.companyName || `Agency Portal`,
                email: fallback.email,
                phone: '',
                whatsappPhone: '',
                address: '',
                gstNumber: '',
                status: 'active',
                marketplaceOptIn: false,
                marketplaceTier: 'standard',
                rankOrder: prev.companies.length + 1,
                itineraryDefaults: {
                  inclusions:
                    'Hotel stays with daily breakfast and dinner\nPrivate vehicle with driver\nTolls and parking',
                  exclusions: 'Flights or rail tickets\nPersonal expenses and optional activities',
                  terms: 'Standard check-in 12 PM / check-out 10 AM.',
                  paymentPolicy: '30% advance on booking, 70% before travel.',
                },
                whatsappConfig: {
                  phoneNumberId: '',
                  businessAccountId: '',
                  accessTokenMasked: '',
                  verifyToken: `verify_${fallback.companyId}_2025`,
                  webhookUrl: `https://crm.assist4travellers.in/api/webhooks/whatsapp?company=${fallback.companyId}`,
                },
                createdAt: new Date().toISOString(),
              },
            ]
          : prev.companies;

      const existingEmp =
        prev.employees.find(
          (e) =>
            e.id === employeeId &&
            (targetCompanyId === undefined || e.companyId === targetCompanyId)
        ) ??
        (fallback
          ? prev.employees.find(
              (e) =>
                e.companyId === fallback.companyId &&
                e.email.toLowerCase() === fallback.email.toLowerCase()
            )
          : undefined);

      if (existingEmp) {
        return {
          ...prev,
          companies: nextCompanies,
          activeEmployeeId: existingEmp.id,
          activeCompanyId: existingEmp.companyId,
        };
      }

      if (!fallback) return prev;

      const hasRole = prev.roles.some(
        (r) => r.id === fallback.roleId && r.companyId === fallback.companyId
      );
      const nextRoles = hasRole
        ? prev.roles
        : [
            ...prev.roles,
            {
              id: fallback.roleId,
              companyId: fallback.companyId,
              name: fallback.roleName,
              description: `${fallback.roleName} role`,
              permissions:
                fallback.roleName === 'Agency Admin'
                  ? ALL_PERMISSIONS.map((p) => p.key)
                  : ([
                      'leads.view',
                      'leads.manage',
                      'customers.manage',
                      'bookings.manage',
                      'packages.manage',
                    ] as PermissionKey[]),
            },
          ];

      const hydratedEmp: Employee = {
        id: employeeId,
        companyId: fallback.companyId,
        name: fallback.name,
        email: fallback.email,
        phone: '',
        roleId: fallback.roleId,
        isActive: true,
        createdAt: new Date().toISOString(),
      };

      return {
        ...prev,
        companies: nextCompanies,
        roles: nextRoles,
        employees: [...prev.employees, hydratedEmp],
        activeEmployeeId: hydratedEmp.id,
        activeCompanyId: hydratedEmp.companyId,
      };
    });
  };

  const resetDemoData = () => {
    const fresh = createSeedState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
  };

  const restoreFromBackup = (backupState: CrmStoreState) => {
    setState(backupState);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(backupState));
    } catch {
      // Ignore
    }
  };

  const createLead: CrmContextValue['createLead'] = (input) => {
    const targetCompanyId = input.companyId ?? state.activeCompanyId;
    const norm = normalizePhone(input.phone);
    if (norm.length < 7) {
      return { ok: false, error: 'Please enter a valid phone number.' };
    }
    const duplicate = state.leads.find(
      (l) => l.companyId === targetCompanyId && normalizePhone(l.phone) === norm
    );
    if (duplicate && input.source === 'manual') {
      return {
        ok: false,
        error: `A lead with this phone number already exists (${duplicate.name}).`,
      };
    }

    const nowIso = new Date().toISOString();
    const newLead: Lead = {
      id: nextId(state.leads),
      companyId: targetCompanyId,
      name: input.name.trim(),
      phone: input.phone.trim(),
      email: input.email?.trim() || undefined,
      destination: input.destination.trim() || 'General Enquiry',
      travelDates: input.travelDates?.trim() || undefined,
      source: input.source,
      status: 'new',
      notes: input.notes?.trim() || '',
      followUpDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      assignedEmployeeId: state.activeEmployeeId,
      lastInboundAt: input.source === 'whatsapp' ? nowIso : undefined,
      createdAt: nowIso,
      messages: input.initialMessage
        ? [
            {
              id: 1,
              direction: 'inbound',
              type: 'text',
              body: input.initialMessage.trim(),
              timestamp: nowIso,
            },
          ]
        : [],
    };

    setState((prev) => ({
      ...prev,
      leads: [newLead, ...prev.leads],
    }));
    return { ok: true, lead: newLead };
  };

  const updateLead: CrmContextValue['updateLead'] = (leadId, patch) => {
    setState((prev) => {
      const target = prev.leads.find((l) => l.id === leadId);
      if (!target) return prev;

      let nextCustomers = prev.customers;
      let linkedCustomerId = target.customerId;

      // Stage 13: Automatically create or link a Customer when Lead becomes Converted
      if (patch.status === 'converted' && !linkedCustomerId) {
        const existingCustomer = prev.customers.find(
          (c) =>
            c.companyId === target.companyId &&
            normalizePhone(c.phone) === normalizePhone(target.phone)
        );
        if (existingCustomer) {
          linkedCustomerId = existingCustomer.id;
        } else {
          const createdCustomer: Customer = {
            id: nextId(prev.customers),
            companyId: target.companyId,
            name: target.name,
            phone: target.phone,
            email: target.email,
            reference: `Lead (${target.source})`,
            notes: target.notes,
            leadId: target.id,
            createdAt: new Date().toISOString(),
          };
          linkedCustomerId = createdCustomer.id;
          nextCustomers = [createdCustomer, ...prev.customers];
        }
      }

      return {
        ...prev,
        customers: nextCustomers,
        leads: prev.leads.map((l) =>
          l.id === leadId ? { ...l, ...patch, customerId: linkedCustomerId } : l
        ),
      };
    });
  };

  const sendWhatsAppMessage: CrmContextValue['sendWhatsAppMessage'] = (leadId, msg) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((lead) => {
        if (lead.id !== leadId) return lead;
        const nextMsgId = lead.messages.reduce((m, item) => Math.max(m, item.id), 0) + 1;
        const newMsg: WhatsAppMessage = {
          ...msg,
          id: nextMsgId,
          timestamp: new Date().toISOString(),
          deliveryStatus: msg.direction === 'outbound' ? 'delivered' : undefined,
        };
        return {
          ...lead,
          status: lead.status === 'new' && msg.direction === 'outbound' ? 'contacted' : lead.status,
          lastInboundAt: msg.direction === 'inbound' ? newMsg.timestamp : lead.lastInboundAt,
          messages: [...lead.messages, newMsg],
        };
      }),
    }));
  };

  const simulateIncomingWebhook: CrmContextValue['simulateIncomingWebhook'] = ({
    senderName,
    senderPhone,
    messageText,
  }) => {
    const nowIso = new Date().toISOString();
    const cleanWaId = senderPhone.replace(/[^\d]/g, '');

    const rawPayload = JSON.stringify(
      {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: activeCompany.whatsappConfig.businessAccountId,
            changes: [
              {
                field: 'messages',
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    phone_number_id: activeCompany.whatsappConfig.phoneNumberId,
                  },
                  contacts: [{ profile: { name: senderName }, wa_id: cleanWaId }],
                  messages: [
                    {
                      from: cleanWaId,
                      id: `wamid.SIM${Date.now()}`,
                      timestamp: String(Math.floor(Date.now() / 1000)),
                      type: 'text',
                      text: { body: messageText },
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
      null,
      2
    );

    setState((prev) => {
      const norm = normalizePhone(senderPhone);
      const existingLead = prev.leads.find(
        (l) => l.companyId === prev.activeCompanyId && normalizePhone(l.phone) === norm
      );

      let nextLeads = prev.leads;
      let summary = '';

      if (existingLead) {
        const nextMsgId = existingLead.messages.reduce((m, item) => Math.max(m, item.id), 0) + 1;
        nextLeads = prev.leads.map((l) =>
          l.id === existingLead.id
            ? {
                ...l,
                lastInboundAt: nowIso,
                messages: [
                  ...l.messages,
                  {
                    id: nextMsgId,
                    direction: 'inbound',
                    type: 'text',
                    body: messageText,
                    timestamp: nowIso,
                  },
                ],
              }
            : l
        );
        summary = `Appended inbound WhatsApp message to Lead #${existingLead.id} (${existingLead.name})`;
      } else {
        const newLeadId = nextId(prev.leads);
        const createdLead: Lead = {
          id: newLeadId,
          companyId: prev.activeCompanyId,
          name: senderName.trim() || 'WhatsApp Caller',
          phone: senderPhone.trim(),
          destination: 'WhatsApp Enquiry',
          source: 'whatsapp',
          status: 'new',
          notes: 'Auto-created from Meta WhatsApp Cloud API webhook.',
          followUpDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
          assignedEmployeeId: prev.activeEmployeeId,
          lastInboundAt: nowIso,
          createdAt: nowIso,
          messages: [
            {
              id: 1,
              direction: 'inbound',
              type: 'text',
              body: messageText,
              timestamp: nowIso,
            },
          ],
        };
        nextLeads = [createdLead, ...prev.leads];
        summary = `Auto-created Lead #${newLeadId} (${createdLead.name}) from Meta webhook`;
      }

      const logEntry = {
        id: nextId(prev.webhookLogs),
        companyId: prev.activeCompanyId,
        receivedAt: nowIso,
        eventType: 'messages' as const,
        senderPhone,
        payloadSummary: summary,
        rawPayload,
        result: 'processed' as const,
      };

      return {
        ...prev,
        leads: nextLeads,
        webhookLogs: [logEntry, ...prev.webhookLogs],
      };
    });
  };

  const createCustomer: CrmContextValue['createCustomer'] = (input) => {
    const newCustomer: Customer = {
      ...input,
      id: nextId(state.customers),
      companyId: state.activeCompanyId,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, customers: [newCustomer, ...prev.customers] }));
    return newCustomer;
  };

  const updateCustomer: CrmContextValue['updateCustomer'] = (customerId, patch) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === customerId ? { ...c, ...patch } : c)),
    }));
  };

  const saveHotel: CrmContextValue['saveHotel'] = (input) => {
    setState((prev) => {
      if (input.id) {
        return {
          ...prev,
          hotels: prev.hotels.map((h) => (h.id === input.id ? { ...h, ...input, id: h.id } : h)),
        };
      }
      const created: Hotel = {
        ...input,
        id: nextId(prev.hotels),
        companyId: prev.activeCompanyId,
      };
      return { ...prev, hotels: [created, ...prev.hotels] };
    });
  };

  const toggleHotelActive = (hotelId: number) => {
    setState((prev) => ({
      ...prev,
      hotels: prev.hotels.map((h) => (h.id === hotelId ? { ...h, isActive: !h.isActive } : h)),
    }));
  };

  const saveTransportAgent: CrmContextValue['saveTransportAgent'] = (input) => {
    setState((prev) => {
      if (input.id) {
        return {
          ...prev,
          transportAgents: prev.transportAgents.map((a) =>
            a.id === input.id ? { ...a, ...input, id: a.id } : a
          ),
        };
      }
      const created: TransportAgent = {
        ...input,
        id: nextId(prev.transportAgents),
        companyId: prev.activeCompanyId,
      };
      return { ...prev, transportAgents: [created, ...prev.transportAgents] };
    });
  };

  const saveVehicle: CrmContextValue['saveVehicle'] = (input) => {
    setState((prev) => {
      if (input.id) {
        return {
          ...prev,
          vehicles: prev.vehicles.map((v) =>
            v.id === input.id ? { ...v, ...input, id: v.id } : v
          ),
        };
      }
      const created: Vehicle = {
        ...input,
        id: nextId(prev.vehicles),
        companyId: prev.activeCompanyId,
      };
      return { ...prev, vehicles: [created, ...prev.vehicles] };
    });
  };

  const toggleVehicleActive = (vehicleId: number) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) => (v.id === vehicleId ? { ...v, isActive: !v.isActive } : v)),
    }));
  };

  const savePackage: CrmContextValue['savePackage'] = (input) => {
    if (input.id) {
      const updatedPkg: TourPackage = {
        ...input,
        id: input.id,
        companyId: state.activeCompanyId,
        createdAt: state.packages.find((p) => p.id === input.id)?.createdAt ?? new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        packages: prev.packages.map((p) => (p.id === input.id ? updatedPkg : p)),
      }));
      return updatedPkg;
    }

    const created: TourPackage = {
      ...input,
      id: nextId(state.packages),
      companyId: state.activeCompanyId,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, packages: [created, ...prev.packages] }));
    return created;
  };

  const saveTemplate: CrmContextValue['saveTemplate'] = (packageId, templateInput) => {
    setState((prev) => ({
      ...prev,
      packages: prev.packages.map((pkg) => {
        if (pkg.id !== packageId) return pkg;
        if (templateInput.id) {
          return {
            ...pkg,
            templates: pkg.templates.map((t) =>
              t.id === templateInput.id ? { ...templateInput, id: t.id } : t
            ),
          };
        }
        const newTplId =
          prev.packages
            .flatMap((p) => p.templates)
            .reduce((m, t) => Math.max(m, t.id), 100) + 1;
        return {
          ...pkg,
          templates: [...pkg.templates, { ...templateInput, id: newTplId }],
        };
      }),
    }));
  };

  const deleteTemplate = (packageId: number, templateId: number) => {
    setState((prev) => ({
      ...prev,
      packages: prev.packages.map((pkg) => {
        if (pkg.id !== packageId) return pkg;
        if (pkg.templates.length <= 1) return pkg;
        return { ...pkg, templates: pkg.templates.filter((t) => t.id !== templateId) };
      }),
    }));
  };

  const createBooking: CrmContextValue['createBooking'] = (input) => {
    const pkg = state.packages.find((p) => p.id === input.packageId);
    const tpl = pkg?.templates.find((t) => t.id === input.templateId);
    if (!pkg || !tpl) return null;

    const companyHotels = state.hotels.filter((h) => h.companyId === state.activeCompanyId);
    const companyVehicles = state.vehicles.filter((v) => v.companyId === state.activeCompanyId);
    const companyAgents = state.transportAgents.filter((a) => a.companyId === state.activeCompanyId);

    const calc = calculateBookingFromItinerary({
      template: tpl,
      startDate: input.startDate,
      adults: input.adults,
      children: input.children,
      hotels: companyHotels,
      vehicles: companyVehicles,
      agents: companyAgents,
      extraCharges: input.extraCharges,
    });

    const newBookingId = nextId(state.bookings);
    const prefix = activeCompany.name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 3);
    const nowIso = new Date().toISOString();

    const booking: Booking = {
      id: newBookingId,
      companyId: state.activeCompanyId,
      referenceCode: `${prefix}-2025-${1000 + newBookingId}`,
      customerId: input.customerId,
      leadId: input.leadId,
      packageId: pkg.id,
      templateId: tpl.id,
      packageName: pkg.name,
      templateName: tpl.name,
      destination: pkg.destination,
      startDate: input.startDate,
      endDate: calc.endDate,
      adults: input.adults,
      children: input.children,
      status: 'confirmed',
      notes: input.notes,
      hotelStays: calc.hotelStays,
      vehicleAssignments: calc.vehicleAssignments,
      extraCharges: input.extraCharges,
      totalAmount: calc.totalAmount,
      createdAt: nowIso,
    };

    // Auto-create linked vendor dues for hotels and vehicles (Stage 13)
    let runningDueId = nextId(state.vendorPayments);
    const autoVendorDues: VendorPaymentDue[] = [
      ...calc.hotelStays.map((stay) => ({
        id: runningDueId++,
        companyId: state.activeCompanyId,
        bookingId: newBookingId,
        type: 'hotel' as const,
        vendorName: stay.hotelName,
        description: `${stay.location} (${stay.checkInDate} → ${stay.checkOutDate})`,
        calculationMeta: `${stay.nights} night${stay.nights > 1 ? 's' : ''} × ${stay.rooms} room${stay.rooms > 1 ? 's' : ''} × ₹${stay.ratePerNight.toLocaleString('en-IN')}/night`,
        amountOwed: stay.totalCost,
        amountPaid: 0,
        logs: [],
        createdAt: nowIso,
      })),
      ...calc.vehicleAssignments.map((va) => ({
        id: runningDueId++,
        companyId: state.activeCompanyId,
        bookingId: newBookingId,
        type: 'vehicle' as const,
        vendorName: va.agentName,
        description: `${va.vehicleType} (${va.startDate} → ${va.endDate})`,
        calculationMeta: `${va.inclusiveDays} inclusive day${va.inclusiveDays > 1 ? 's' : ''} × ₹${va.ratePerDay.toLocaleString('en-IN')}/day`,
        amountOwed: va.totalCost,
        amountPaid: 0,
        logs: [],
        createdAt: nowIso,
      })),
    ];

    setState((prev) => ({
      ...prev,
      bookings: [booking, ...prev.bookings],
      vendorPayments: [...autoVendorDues, ...prev.vendorPayments],
    }));

    return booking;
  };

  const updateBooking: CrmContextValue['updateBooking'] = (bookingId, patch) => {
    setState((prev) => {
      const existing = prev.bookings.find((b) => b.id === bookingId);
      if (!existing) return prev;
      const pkg = prev.packages.find((p) => p.id === existing.packageId);
      const tpl =
        pkg?.templates.find((t) => t.id === patch.templateId) ??
        pkg?.templates.find((t) => t.id === existing.templateId);
      if (!pkg || !tpl) return prev;

      const calc = calculateBookingFromItinerary({
        template: tpl,
        startDate: patch.startDate,
        adults: patch.adults,
        children: patch.children,
        hotels: prev.hotels.filter((h) => h.companyId === existing.companyId),
        vehicles: prev.vehicles.filter((v) => v.companyId === existing.companyId),
        agents: prev.transportAgents.filter((a) => a.companyId === existing.companyId),
        extraCharges: patch.extraCharges,
      });

      return {
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                templateId: tpl.id,
                templateName: tpl.name,
                startDate: patch.startDate,
                endDate: calc.endDate,
                adults: patch.adults,
                children: patch.children,
                status: patch.status,
                notes: patch.notes,
                hotelStays: calc.hotelStays,
                vehicleAssignments: calc.vehicleAssignments,
                extraCharges: patch.extraCharges,
                totalAmount: calc.totalAmount,
              }
            : b
        ),
      };
    });
  };

  const createBill: CrmContextValue['createBill'] = (input) => {
    const booking = state.bookings.find((b) => b.id === input.bookingId);
    if (!booking) return null;

    const { subtotal, discountAmount, finalTotal } = calculateBillTotals(
      input.lineItems,
      input.discountType,
      input.discountValue
    );

    const safeAdvance = Math.min(finalTotal, Math.max(0, Math.round(input.advanceAmount || 0)));
    const remaining = Math.max(0, finalTotal - safeAdvance);

    const installments =
      input.paymentMode === 'emi' && remaining > 0
        ? generateEmiSchedule(remaining, input.emiCount, input.firstDueDate, input.intervalMonths)
        : [];

    const nowIso = new Date().toISOString();
    const payments: CustomerPayment[] =
      safeAdvance > 0
        ? [
            {
              id: 1,
              amount: safeAdvance,
              paidOn: nowIso.slice(0, 10),
              method: 'UPI',
              reference: `ADV-${Date.now().toString().slice(-6)}`,
              notes: 'Advance payment logged at billing',
            },
          ]
        : [];

    const newBillId = nextId(state.bills);
    const bill: Bill = {
      id: newBillId,
      companyId: booking.companyId,
      invoiceNumber: `INV-2025-${String(40 + newBillId).padStart(4, '0')}`,
      bookingId: booking.id,
      customerId: booking.customerId,
      lineItems: input.lineItems,
      subtotal,
      discountType: input.discountType,
      discountValue: input.discountValue,
      discountAmount,
      finalTotal,
      paymentMode: input.paymentMode,
      advanceAmount: safeAdvance,
      installments,
      payments,
      createdAt: nowIso,
    };

    setState((prev) => ({ ...prev, bills: [bill, ...prev.bills] }));
    return bill;
  };

  const logCustomerPayment: CrmContextValue['logCustomerPayment'] = (billId, payment) => {
    const bill = state.bills.find((b) => b.id === billId);
    if (!bill) return { ok: false, error: 'Bill not found.' };

    const totalPaid = bill.payments.reduce((s, p) => s + p.amount, 0);
    const outstanding = Math.max(0, bill.finalTotal - totalPaid);
    if (payment.amount <= 0) {
      return { ok: false, error: 'Payment amount must be greater than zero.' };
    }
    if (payment.amount > outstanding) {
      return {
        ok: false,
        error: `Amount exceeds remaining balance of ₹${outstanding.toLocaleString('en-IN')}.`,
      };
    }

    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => {
        if (b.id !== billId) return b;
        const nextPayId = b.payments.reduce((m, p) => Math.max(m, p.id), 0) + 1;
        const newPayment: CustomerPayment = { ...payment, id: nextPayId };

        let remainingToAllocate = payment.amount;
        const updatedInstallments = b.installments.map((inst) => {
          if (payment.installmentId && inst.id !== payment.installmentId) return inst;
          if (!payment.installmentId && remainingToAllocate <= 0) return inst;
          const dueLeft = Math.max(0, inst.amount - inst.paidAmount);
          if (dueLeft <= 0) return inst;
          const applied = Math.min(dueLeft, remainingToAllocate);
          remainingToAllocate -= applied;
          const newPaid = inst.paidAmount + applied;
          return {
            ...inst,
            paidAmount: newPaid,
            status: newPaid >= inst.amount ? ('paid' as const) : ('partial' as const),
          };
        });

        return {
          ...b,
          payments: [...b.payments, newPayment],
          installments: updatedInstallments,
        };
      }),
    }));

    return { ok: true };
  };

  const addVendorDue: CrmContextValue['addVendorDue'] = (input) => {
    setState((prev) => {
      const newDue: VendorPaymentDue = {
        id: nextId(prev.vendorPayments),
        companyId: prev.activeCompanyId,
        bookingId: input.bookingId,
        type: input.type,
        vendorName: input.vendorName.trim(),
        description: input.description.trim(),
        calculationMeta: input.calculationMeta.trim(),
        amountOwed: Math.max(0, Math.round(input.amountOwed)),
        amountPaid: 0,
        logs: [],
        createdAt: new Date().toISOString(),
      };
      return { ...prev, vendorPayments: [newDue, ...prev.vendorPayments] };
    });
  };

  const logVendorPayment: CrmContextValue['logVendorPayment'] = (dueId, log) => {
    const due = state.vendorPayments.find((v) => v.id === dueId);
    if (!due) return { ok: false, error: 'Vendor due record not found.' };
    const remaining = Math.max(0, due.amountOwed - due.amountPaid);

    if (log.amount <= 0) {
      return { ok: false, error: 'Payment amount must be greater than zero.' };
    }
    // Stage 7 strict overpayment prevention
    if (log.amount > remaining) {
      return {
        ok: false,
        error: `Overpayment blocked: maximum payable balance is ₹${remaining.toLocaleString('en-IN')}.`,
      };
    }

    setState((prev) => ({
      ...prev,
      vendorPayments: prev.vendorPayments.map((v) => {
        if (v.id !== dueId) return v;
        const nextLogId = v.logs.reduce((m, l) => Math.max(m, l.id), 0) + 1;
        return {
          ...v,
          amountPaid: v.amountPaid + Math.round(log.amount),
          logs: [...v.logs, { ...log, id: nextLogId, amount: Math.round(log.amount) }],
        };
      }),
    }));
    return { ok: true };
  };

  const createBookingRequest: CrmContextValue['createBookingRequest'] = (input) => {
    const req: BookingRequest = {
      ...input,
      id: nextId(state.bookingRequests),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, bookingRequests: [req, ...prev.bookingRequests] }));
    return req;
  };

  const updateBookingRequestStatus = (requestId: number, status: BookingRequestStatus) => {
    setState((prev) => ({
      ...prev,
      bookingRequests: prev.bookingRequests.map((r) =>
        r.id === requestId ? { ...r, status } : r
      ),
    }));
  };

  const convertBookingRequestToLead: CrmContextValue['convertBookingRequestToLead'] = (
    requestId
  ) => {
    const req = state.bookingRequests.find((r) => r.id === requestId);
    if (!req) return null;

    const result = createLead({
      companyId: req.companyId,
      name: req.travelerName,
      phone: req.travelerPhone,
      email: req.travelerEmail,
      destination: req.destination,
      travelDates: `${req.startDate} (${req.adults}A${req.children ? `, ${req.children}C` : ''})`,
      source: 'marketplace',
      notes: `Converted from Marketplace Booking Request #${req.id} (${req.packageName} — ${req.templateName}). ${req.notes}`,
      initialMessage: `Marketplace booking request for ${req.packageName} (${req.templateName}) starting ${req.startDate} for ${req.adults} adults${req.children ? ` and ${req.children} children` : ''}.`,
    });

    updateBookingRequestStatus(requestId, 'converted');
    return result.lead ?? null;
  };

  const saveRole: CrmContextValue['saveRole'] = (input) => {
    setState((prev) => {
      if (input.id) {
        return {
          ...prev,
          roles: prev.roles.map((r) => (r.id === input.id ? { ...r, ...input, id: r.id } : r)),
        };
      }
      const created: Role = {
        ...input,
        id: nextId(prev.roles),
        companyId: prev.activeCompanyId,
      };
      return { ...prev, roles: [...prev.roles, created] };
    });
  };

  const deleteRole = (roleId: number) => {
    const inUse = state.employees.some((e) => e.roleId === roleId);
    if (inUse) {
      return { ok: false, error: 'Reassign employees off this role before deleting it.' };
    }
    const target = state.roles.find((r) => r.id === roleId);
    if (target?.isSystem) {
      return { ok: false, error: 'System administrator role cannot be deleted.' };
    }
    setState((prev) => ({ ...prev, roles: prev.roles.filter((r) => r.id !== roleId) }));
    return { ok: true };
  };

  const saveEmployee: CrmContextValue['saveEmployee'] = (input) => {
    const company = state.companies.find((c) => c.id === state.activeCompanyId);
    const maxUsers = sanitizeMaxUsers(company?.maxUsers, DEFAULT_TENANT_POLICY.maxUsers);
    const existing = input.id ? state.employees.find((e) => e.id === input.id) : undefined;
    const isActivatingSeat = input.isActive && (!existing || !existing.isActive);

    if (isActivatingSeat) {
      const activeCount = state.employees.filter(
        (e) => e.companyId === state.activeCompanyId && e.isActive
      ).length;
      if (activeCount >= maxUsers) {
        return {
          ok: false,
          error: `User limit reached (${activeCount}/${maxUsers} active users). Contact Super Admin to increase your agency's user limit.`,
        };
      }
    }

    setState((prev) => {
      if (input.id) {
        return {
          ...prev,
          employees: prev.employees.map((e) =>
            e.id === input.id ? { ...e, ...input, id: e.id } : e
          ),
        };
      }
      const created: Employee = {
        ...input,
        id: nextId(prev.employees),
        companyId: prev.activeCompanyId,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, employees: [...prev.employees, created] };
    });
    return { ok: true };
  };

  const toggleEmployeeActive = (employeeId: number) => {
    if (employeeId === state.activeEmployeeId) {
      return { ok: false, error: 'You cannot deactivate your own active session.' };
    }
    const target = state.employees.find((e) => e.id === employeeId);
    if (!target) return { ok: false, error: 'Employee not found.' };

    if (!target.isActive) {
      const company = state.companies.find((c) => c.id === target.companyId);
      const maxUsers = sanitizeMaxUsers(company?.maxUsers, DEFAULT_TENANT_POLICY.maxUsers);
      const activeCount = state.employees.filter(
        (e) => e.companyId === target.companyId && e.isActive
      ).length;
      if (activeCount >= maxUsers) {
        return {
          ok: false,
          error: `User limit reached (${activeCount}/${maxUsers} active users). Deactivate another user or ask Super Admin to increase your limit.`,
        };
      }
    }

    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) =>
        e.id === employeeId ? { ...e, isActive: !e.isActive } : e
      ),
    }));
    return { ok: true };
  };

  const updateCompanySettings = (companyId: number, patch: Partial<Company>) => {
    setState((prev) => ({
      ...prev,
      companies: prev.companies.map((c) => {
        if (c.id !== companyId) return c;
        const merged: Company = {
          ...c,
          ...patch,
          accountExpiryDate:
            patch.accountExpiryDate !== undefined
              ? sanitizeExpiryDate(patch.accountExpiryDate)
              : sanitizeExpiryDate(c.accountExpiryDate),
          maxUsers:
            patch.maxUsers !== undefined
              ? sanitizeMaxUsers(patch.maxUsers, c.maxUsers ?? DEFAULT_TENANT_POLICY.maxUsers)
              : c.maxUsers ?? DEFAULT_TENANT_POLICY.maxUsers,
        };
        const access = evaluateTenantAccess({
          status: merged.status,
          accountExpiryDate: merged.accountExpiryDate,
          autoManageByExpiry: merged.autoManageByExpiry,
        });
        return {
          ...merged,
          status: access.effectiveStatus,
        };
      }),
    }));
  };

  const createCompany: CrmContextValue['createCompany'] = (input) => {
    const newId = nextId(state.companies);
    const newRoleId = nextId(state.roles);
    const newEmpId = nextId(state.employees);
    const nowIso = new Date().toISOString();

    const accountExpiryDate = sanitizeExpiryDate(input.accountExpiryDate);
    const autoManageByExpiry =
      typeof input.autoManageByExpiry === 'boolean'
        ? input.autoManageByExpiry
        : DEFAULT_TENANT_POLICY.autoManageByExpiry;
    const aiPackageSubscription =
      typeof input.aiPackageSubscription === 'boolean'
        ? input.aiPackageSubscription
        : DEFAULT_TENANT_POLICY.aiPackageSubscription;
    const maxUsers = sanitizeMaxUsers(input.maxUsers, DEFAULT_TENANT_POLICY.maxUsers);
    const access = evaluateTenantAccess({
      status: 'active',
      accountExpiryDate,
      autoManageByExpiry,
    });

    const created: Company = {
      id: newId,
      portalCode: generateRandomPortalCode(),
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      whatsappPhone: input.whatsappPhone.replace(/[^\d]/g, ''),
      address: input.address.trim(),
      gstNumber: input.gstNumber.trim(),
      status: access.effectiveStatus,
      marketplaceOptIn: input.marketplaceOptIn,
      marketplaceTier: input.marketplaceTier,
      rankOrder: input.rankOrder,
      aiPackageSubscription,
      accountExpiryDate,
      autoManageByExpiry,
      maxUsers,
      itineraryDefaults: {
        inclusions: 'Hotel stays with daily breakfast and dinner\nPrivate vehicle with driver\nTolls and parking',
        exclusions: 'Flights or rail tickets\nPersonal expenses and optional activities',
        terms: 'Standard check-in 12 PM / check-out 10 AM.',
        paymentPolicy: '30% advance on booking, 70% before travel.',
      },
      whatsappConfig: {
        phoneNumberId: '',
        businessAccountId: '',
        accessTokenMasked: '',
        verifyToken: `verify_${newId}_2025`,
        webhookUrl: `https://crm.assist4travellers.in/api/webhooks/whatsapp?company=${newId}`,
      },
      createdAt: nowIso,
    };

    const adminRole: Role = {
      id: newRoleId,
      companyId: newId,
      name: 'Agency Admin',
      description: `Default administrator role for ${created.name}.`,
      isSystem: true,
      permissions: ALL_PERMISSIONS.map((p) => p.key),
    };

    const adminEmp: Employee = {
      id: newEmpId,
      companyId: newId,
      name: `${created.name} Admin`,
      email: created.email,
      phone: created.phone,
      roleId: newRoleId,
      isActive: true,
      createdAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      companies: [...prev.companies, created],
      roles: [...prev.roles, adminRole],
      employees: [...prev.employees, adminEmp],
    }));
    return { company: created, adminEmployee: adminEmp, adminRole };
  };

  const value: CrmContextValue = {
    state,
    activeCompany,
    activeEmployee,
    activeRole,
    userCan,
    setActiveCompany,
    setActiveEmployee,
    resetDemoData,
    restoreFromBackup,
    createLead,
    updateLead,
    sendWhatsAppMessage,
    simulateIncomingWebhook,
    createCustomer,
    updateCustomer,
    saveHotel,
    toggleHotelActive,
    saveTransportAgent,
    saveVehicle,
    toggleVehicleActive,
    savePackage,
    saveTemplate,
    deleteTemplate,
    createBooking,
    updateBooking,
    createBill,
    logCustomerPayment,
    addVendorDue,
    logVendorPayment,
    createBookingRequest,
    updateBookingRequestStatus,
    convertBookingRequestToLead,
    saveRole,
    deleteRole,
    saveEmployee,
    toggleEmployeeActive,
    updateCompanySettings,
    createCompany,
  };

  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
};

export function useCrm(): CrmContextValue {
  const ctx = useContext(CrmContext);
  if (!ctx) {
    throw new Error('useCrm must be used inside CrmProvider');
  }
  return ctx;
}
