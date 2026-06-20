(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.RentalXCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const BLOCKING_BOOKING_STATUSES = ['Awaiting Payment Verification', 'Confirmed', 'Active'];

  function toDate(value) {
    if (value instanceof Date) {
      const copy = new Date(value.getTime());
      return Number.isNaN(copy.getTime()) ? null : copy;
    }
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split('-').map(Number);
      const localDate = new Date(year, month - 1, day);
      return Number.isNaN(localDate.getTime()) ? null : localDate;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }


  function localTodayISO() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function isoDateToUtcDay(value) {
    const text = String(value || '').trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!match) return NaN;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const stamp = Date.UTC(year, month - 1, day);
    const check = new Date(stamp);
    if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return NaN;
    return stamp;
  }

  function startOfToday() {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }

  function calculateRentalDays(pickup, returnDate) {
    const start = toDate(pickup);
    const end = toDate(returnDate);
    if (!start || !end || end <= start) return 0;
    return Math.max(1, Math.ceil((end - start) / DAY_MS));
  }

  function rangesOverlap(startA, endA, startB, endB) {
    const aStart = toDate(startA);
    const aEnd = toDate(endA);
    const bStart = toDate(startB);
    const bEnd = toDate(endB);
    if (!aStart || !aEnd || !bStart || !bEnd) return false;
    return aStart < bEnd && aEnd > bStart;
  }

  function isCarAvailable(carId, pickup, returnDate, bookings, excludeBookingId) {
    return !(bookings || []).some((booking) =>
      booking.carId === carId &&
      booking.id !== excludeBookingId &&
      BLOCKING_BOOKING_STATUSES.includes(booking.bookingStatus) &&
      rangesOverlap(pickup, returnDate, booking.pickupDate, booking.returnDate)
    );
  }

  function normalizePakistanPhone(phone) {
    const cleaned = String(phone || '').replace(/[\s()-]/g, '');
    if (/^03\d{9}$/.test(cleaned)) return `+92${cleaned.slice(1)}`;
    if (/^923\d{9}$/.test(cleaned)) return `+${cleaned}`;
    if (/^\+923\d{9}$/.test(cleaned)) return cleaned;
    return cleaned;
  }

  function isPakistanPhone(phone) {
    return /^\+923\d{9}$/.test(normalizePakistanPhone(phone));
  }

  function isValidCnic(cnic) {
    return /^\d{5}-?\d{7}-?\d$/.test(String(cnic || '').trim());
  }

  function calculateQuote({ dailyRate, pickup, returnDate, deliveryOption, deliveryCharge = 0, taxRate = 0.05 }) {
    const rentalDays = calculateRentalDays(pickup, returnDate);
    const baseAmount = rentalDays * Number(dailyRate || 0);
    const appliedDeliveryCharge = deliveryOption === 'home_delivery' ? Number(deliveryCharge || 0) : 0;
    const taxableAmount = baseAmount + appliedDeliveryCharge;
    const taxAmount = Math.round(taxableAmount * Number(taxRate || 0));
    const totalAmount = baseAmount + appliedDeliveryCharge + taxAmount;
    return { rentalDays, baseAmount, deliveryCharge: appliedDeliveryCharge, taxAmount, totalAmount };
  }

  function generateId(prefix) {
    const time = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `${prefix}-${time}-${random}`;
  }

  function formatCurrency(amount) {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));
  }

  function formatDate(value, includeTime = false) {
    const date = toDate(value);
    if (!date) return '—';
    return new Intl.DateTimeFormat('en-PK', includeTime
      ? { dateStyle: 'medium', timeStyle: 'short' }
      : { dateStyle: 'medium' }).format(date);
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  return {
    BLOCKING_BOOKING_STATUSES,
    calculateRentalDays,
    rangesOverlap,
    isCarAvailable,
    normalizePakistanPhone,
    isPakistanPhone,
    isValidCnic,
    calculateQuote,
    generateId,
    formatCurrency,
    formatDate,
    escapeHtml,
    startOfToday,
    toDate,
    localTodayISO,
    isoDateToUtcDay,
  };
});
