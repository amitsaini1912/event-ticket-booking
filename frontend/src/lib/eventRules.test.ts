import { bookingState, canCancel, formatPrice } from './eventRules';

const NOW = new Date('2027-01-01T10:00:00.000Z');
const event = (overrides = {}) => ({ dateTime: '2027-02-01T18:00:00.000Z', seatsAvailable: 10, ...overrides });

describe('bookingState', () => {
  it('is "available" for a future event with seats', () => {
    expect(bookingState(event(), NOW)).toBe('available');
  });

  it('is "sold-out" when no seats remain', () => {
    expect(bookingState(event({ seatsAvailable: 0 }), NOW)).toBe('sold-out');
  });

  it('is "started" once the start time is reached, even with seats', () => {
    expect(bookingState(event({ dateTime: NOW.toISOString() }), NOW)).toBe('started');
  });
});

describe('canCancel', () => {
  const booking = (overrides = {}) => ({ status: 'confirmed' as const, event: { dateTime: '2027-02-01T18:00:00.000Z' }, ...overrides });

  it('allows cancelling a confirmed booking before the event', () => {
    expect(canCancel(booking(), NOW)).toBe(true);
  });

  it('does not allow cancelling twice', () => {
    expect(canCancel(booking({ status: 'cancelled' }), NOW)).toBe(false);
  });

  it('does not allow cancelling after the event started', () => {
    expect(canCancel(booking({ event: { dateTime: '2026-12-31T10:00:00.000Z' } }), NOW)).toBe(false);
  });
});

describe('formatPrice', () => {
  it('formats rupees without decimals for whole amounts', () => {
    expect(formatPrice(2499)).toBe('₹2,499');
  });

  it('shows "Free" for zero', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});
