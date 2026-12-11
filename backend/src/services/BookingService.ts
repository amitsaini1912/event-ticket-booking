import type Database from 'better-sqlite3';
import { AppError } from '../errors/AppError';
import type { Booking, BookingRepository } from '../repositories/BookingRepository';
import type { Event, EventRepository } from '../repositories/EventRepository';
import type { Clock } from '../types';

export class BookingService {
  constructor(
    private readonly db: Database.Database,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  /** Books tickets; seat check, seat update and booking insert happen in one transaction. */
  book(userId: number, eventId: number, tickets: number): Booking {
    return this.db.transaction(() => {
      const event = this.requireEvent(eventId);
      const now = this.clock.now();
      this.assertNotStarted(event, now);

      if (event.seatsAvailable === 0) throw AppError.badRequest('This event is sold out');
      if (tickets > event.seatsAvailable || !this.events.reserveSeats(eventId, tickets)) {
        throw AppError.badRequest(`Only ${event.seatsAvailable} seat(s) available`);
      }

      return this.bookings.create({
        userId,
        eventId,
        tickets,
        totalPrice: roundMoney(event.ticketPrice * tickets),
        bookedAt: now.toISOString(),
      });
    })();
  }

  addSeats(eventId: number, seats: number): Event {
    this.requireEvent(eventId);
    this.events.releaseSeats(eventId, seats);
    return this.events.findById(eventId)!;
  }

  listForUser(userId: number): Booking[] {
    return this.bookings.findByUser(userId);
  }

  /** Cancels a confirmed booking owned by the user and returns its seats. */
  cancel(userId: number, bookingId: number): Booking {
    return this.db.transaction(() => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw AppError.notFound(`Booking ${bookingId} not found`);
      if (booking.userId !== userId) throw AppError.forbidden('You can only cancel your own bookings');
      if (booking.status === 'cancelled') throw AppError.conflict('This booking is already cancelled');

      const now = this.clock.now();
      if (new Date(booking.event.dateTime) <= now) {
        throw AppError.badRequest('The event has already started; this booking can no longer be cancelled');
      }

      this.bookings.markCancelled(bookingId, now.toISOString());
      this.events.releaseSeats(booking.eventId, booking.tickets);
      return this.bookings.findById(bookingId)!;
    })();
  }

  private requireEvent(eventId: number): Event {
    const event = this.events.findById(eventId);
    if (!event) throw AppError.notFound(`Event ${eventId} not found`);
    return event;
  }

  private assertNotStarted(event: Event, now: Date): void {
    if (new Date(event.dateTime) <= now) {
      throw AppError.badRequest('This event has already started and can no longer be booked');
    }
  }
}

/** Avoids floating-point artefacts such as 0.1 * 3 = 0.30000000000000004. */
const roundMoney = (amount: number) => Math.round(amount * 100) / 100;
