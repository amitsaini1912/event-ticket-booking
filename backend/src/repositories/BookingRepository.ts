import type Database from 'better-sqlite3';
import type { Event } from './EventRepository';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'dateTime' | 'ticketPrice'>;
}

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  status: BookingStatus;
  booked_at: string;
  cancelled_at: string | null;
  e_code: string;
  e_name: string;
  e_venue: string;
  e_category: Event['category'];
  e_date_time: string;
  e_ticket_price: number;
}

const SELECT_WITH_EVENT = `
  SELECT b.*, e.code AS e_code, e.name AS e_name, e.venue AS e_venue, e.category AS e_category,
         e.date_time AS e_date_time, e.ticket_price AS e_ticket_price
  FROM bookings b JOIN events e ON e.id = b.event_id`;

const toBooking = (row: BookingRow): Booking => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  totalPrice: row.total_price,
  status: row.status,
  bookedAt: row.booked_at,
  cancelledAt: row.cancelled_at,
  event: {
    id: row.event_id,
    code: row.e_code,
    name: row.e_name,
    venue: row.e_venue,
    category: row.e_category,
    dateTime: row.e_date_time,
    ticketPrice: row.e_ticket_price,
  },
});

export interface NewBooking {
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
}

export class BookingRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: number): Booking | undefined {
    const row = this.db.prepare(`${SELECT_WITH_EVENT} WHERE b.id = ?`).get(id) as BookingRow | undefined;
    return row && toBooking(row);
  }

  findByUser(userId: number): Booking[] {
    const rows = this.db
      .prepare(`${SELECT_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`)
      .all(userId) as BookingRow[];
    return rows.map(toBooking);
  }

  create(booking: NewBooking): Booking {
    const info = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, status, booked_at)
         VALUES (@userId, @eventId, @tickets, @totalPrice, 'confirmed', @bookedAt)`,
      )
      .run(booking);
    return this.findById(Number(info.lastInsertRowid))!;
  }

  markCancelled(id: number, cancelledAt: string): boolean {
    return (
      this.db
        .prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status = 'confirmed'")
        .run(cancelledAt, id).changes > 0
    );
  }
}
