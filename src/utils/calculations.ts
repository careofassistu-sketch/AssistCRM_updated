import {
  BookingExtraCharge,
  BookingHotelStay,
  BookingVehicleAssignment,
  BillLineItem,
  EmiInstallment,
  Hotel,
  ItineraryTemplate,
  TransportAgent,
  Vehicle,
} from '../types/crm';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDateIN(isoDate?: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeIN(isoDate?: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function addDays(isoDate: string, days: number): string {
  const base = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

export function addMonths(isoDate: string, months: number): string {
  const base = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setMonth(base.getMonth() + months);
  return base.toISOString().slice(0, 10);
}

export function defaultStartDatePlusDays(offsetDays = 14): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function isWithin24Hours(isoTimestamp?: string): boolean {
  if (!isoTimestamp) return false;
  const ts = new Date(isoTimestamp).getTime();
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts < 24 * 60 * 60 * 1000;
}

/**
 * Stage 14 Room Capacity Formula:
 * Rooms = max(ceil(adults / maxAdultsPerRoom), children > 0 ? ceil(children / maxChildrenPerRoom) : 0)
 * Always at least 1 room when adults + children > 0.
 */
export function calculateRoomsNeeded(
  adults: number,
  children: number,
  maxAdultsPerRoom: number,
  maxChildrenPerRoom: number
): number {
  const safeAdults = Math.max(0, adults);
  const safeChildren = Math.max(0, children);
  if (safeAdults === 0 && safeChildren === 0) return 1;

  const adultRooms =
    safeAdults > 0 ? Math.ceil(safeAdults / Math.max(1, maxAdultsPerRoom)) : 0;
  const childRooms =
    safeChildren > 0
      ? maxChildrenPerRoom > 0
        ? Math.ceil(safeChildren / maxChildrenPerRoom)
        : Math.ceil(safeChildren / Math.max(1, maxAdultsPerRoom))
      : 0;

  return Math.max(1, adultRooms, childRooms);
}

/**
 * Stage 13 & 14 Booking Auto-Calculator:
 * - Groups consecutive itinerary days with the same hotel into a single BookingHotelStay
 *   Cost = nights × rooms × hotel.customerPricePerNight
 * - Groups consecutive itinerary days with the same vehicle into a single BookingVehicleAssignment
 *   Cost = inclusiveDays × vehicle.customerPricePerDay
 */
export function calculateBookingFromItinerary(params: {
  template: ItineraryTemplate;
  startDate: string;
  adults: number;
  children: number;
  hotels: Hotel[];
  vehicles: Vehicle[];
  agents: TransportAgent[];
  extraCharges?: BookingExtraCharge[];
}): {
  endDate: string;
  hotelStays: BookingHotelStay[];
  vehicleAssignments: BookingVehicleAssignment[];
  hotelSubtotal: number;
  vehicleSubtotal: number;
  extraSubtotal: number;
  totalAmount: number;
} {
  const { template, startDate, adults, children, hotels, vehicles, agents, extraCharges = [] } = params;
  const sortedDays = [...template.days].sort((a, b) => a.dayNumber - b.dayNumber);
  const totalDays = Math.max(1, sortedDays.length);
  const endDate = addDays(startDate, totalDays - 1);

  const hotelStays: BookingHotelStay[] = [];
  const vehicleAssignments: BookingVehicleAssignment[] = [];

  // Group consecutive hotel nights
  let i = 0;
  let stayId = 1;
  while (i < sortedDays.length) {
    const day = sortedDays[i];
    if (!day.hotelId) {
      i++;
      continue;
    }
    const hotel = hotels.find((h) => h.id === day.hotelId);
    if (!hotel) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < sortedDays.length && sortedDays[j + 1].hotelId === day.hotelId) {
      j++;
    }
    const nights = j - i + 1;
    const checkInDate = addDays(startDate, day.dayNumber - 1);
    const checkOutDate = addDays(checkInDate, nights);
    const rooms = calculateRoomsNeeded(
      adults,
      children,
      hotel.maxAdultsPerRoom,
      hotel.maxChildrenPerRoom
    );
    const totalCost = nights * rooms * hotel.customerPricePerNight;

    hotelStays.push({
      id: stayId++,
      hotelId: hotel.id,
      hotelName: hotel.name,
      location: hotel.location,
      checkInDate,
      checkOutDate,
      nights,
      rooms,
      ratePerNight: hotel.customerPricePerNight,
      totalCost,
    });
    i = j + 1;
  }

  // Group consecutive vehicle days (inclusive days)
  let vIdx = 0;
  let assignId = 1;
  while (vIdx < sortedDays.length) {
    const day = sortedDays[vIdx];
    if (!day.vehicleId) {
      vIdx++;
      continue;
    }
    const vehicle = vehicles.find((v) => v.id === day.vehicleId);
    if (!vehicle) {
      vIdx++;
      continue;
    }
    let j = vIdx;
    while (j + 1 < sortedDays.length && sortedDays[j + 1].vehicleId === day.vehicleId) {
      j++;
    }
    const inclusiveDays = j - vIdx + 1;
    const vStartDate = addDays(startDate, day.dayNumber - 1);
    const vEndDate = addDays(startDate, sortedDays[j].dayNumber - 1);
    const agent = agents.find((a) => a.id === vehicle.agentId);
    const totalCost = inclusiveDays * vehicle.customerPricePerDay;

    vehicleAssignments.push({
      id: assignId++,
      vehicleId: vehicle.id,
      agentId: vehicle.agentId,
      agentName: agent?.name ?? 'Transport Partner',
      vehicleType: `${vehicle.vehicleType} (${vehicle.seatCapacity} seater)`,
      startDate: vStartDate,
      endDate: vEndDate,
      inclusiveDays,
      ratePerDay: vehicle.customerPricePerDay,
      totalCost,
    });
    vIdx = j + 1;
  }

  const hotelSubtotal = hotelStays.reduce((sum, s) => sum + s.totalCost, 0);
  const vehicleSubtotal = vehicleAssignments.reduce((sum, v) => sum + v.totalCost, 0);
  const extraSubtotal = extraCharges.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  return {
    endDate,
    hotelStays,
    vehicleAssignments,
    hotelSubtotal,
    vehicleSubtotal,
    extraSubtotal,
    totalAmount: hotelSubtotal + vehicleSubtotal + extraSubtotal,
  };
}

/**
 * Stage 4 Billing Discount Calculator
 */
export function calculateBillTotals(
  lineItems: BillLineItem[],
  discountType: 'none' | 'percent' | 'fixed',
  discountValue: number
): { subtotal: number; discountAmount: number; finalTotal: number } {
  const subtotal = lineItems.reduce((sum, item) => sum + Math.max(0, Number(item.amount) || 0), 0);
  const cleanVal = Math.max(0, Number(discountValue) || 0);
  let discountAmount = 0;

  if (discountType === 'percent') {
    const pct = Math.min(100, cleanVal);
    discountAmount = Math.round((subtotal * pct) / 100);
  } else if (discountType === 'fixed') {
    discountAmount = Math.min(subtotal, Math.round(cleanVal));
  }

  const finalTotal = Math.max(0, subtotal - discountAmount);
  return { subtotal, discountAmount, finalTotal };
}

/**
 * Stage 4 EMI Schedule Generator:
 * Splits remainingBalance evenly across count installments; remainder is absorbed by the last installment.
 */
export function generateEmiSchedule(
  remainingBalance: number,
  count: number,
  firstDueDate: string,
  intervalMonths = 1
): EmiInstallment[] {
  const safeCount = Math.max(1, Math.min(24, Math.floor(count)));
  const safeBalance = Math.max(0, Math.round(remainingBalance));
  if (safeBalance === 0) return [];

  const baseAmount = Math.floor(safeBalance / safeCount);
  const remainder = safeBalance - baseAmount * safeCount;

  return Array.from({ length: safeCount }, (_, idx) => {
    const isLast = idx === safeCount - 1;
    const amount = isLast ? baseAmount + remainder : baseAmount;
    return {
      id: idx + 1,
      installmentNumber: idx + 1,
      dueDate: addMonths(firstDueDate, idx * intervalMonths),
      amount,
      paidAmount: 0,
      status: 'pending',
    };
  });
}

export function getTierPriority(tier: 'standard' | 'featured' | 'premium'): number {
  if (tier === 'premium') return 3;
  if (tier === 'featured') return 2;
  return 1;
}
