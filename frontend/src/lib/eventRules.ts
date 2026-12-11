/**
 * UI mirrors of the backend business rules, so buttons are disabled
 * before the user even tries. The server remains the source of truth.
 */

export type BookingState = 'available' | 'sold-out' | 'started';

const hasStarted = (dateTime: string, now: Date) => new Date(dateTime).getTime() <= now.getTime();

export function bookingState(event: { dateTime: string; seatsAvailable: number }, now: Date = new Date()): BookingState {
  if (hasStarted(event.dateTime, now)) return 'started';
  if (event.seatsAvailable <= 0) return 'sold-out';
  return 'available';
}

export function canCancel(
  booking: { status: 'confirmed' | 'cancelled'; event: { dateTime: string } },
  now: Date = new Date(),
): boolean {
  return booking.status === 'confirmed' && !hasStarted(booking.event.dateTime, now);
}

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatPrice = (amount: number) => (amount === 0 ? 'Free' : rupees.format(amount));

export const formatDate = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-IN', options).format(new Date(iso));

export const formatDateTime = (iso: string) =>
  formatDate(iso, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** ISO string -> value for <input type="datetime-local"> in the user's timezone. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
