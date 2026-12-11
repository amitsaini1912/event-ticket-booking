import type Database from 'better-sqlite3';
import type { EventInput, EventSearch } from '../validation/schemas';

export interface Event extends EventInput {
  id: number;
}

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Event['category'];
  date_time: string;
  ticket_price: number;
  seats_available: number;
}

const toEvent = (row: EventRow): Event => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  dateTime: row.date_time,
  ticketPrice: row.ticket_price,
  seatsAvailable: row.seats_available,
});

const escapeLike = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);

export class EventRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: number): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row && toEvent(row);
  }

  findByCode(code: string): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as EventRow | undefined;
    return row && toEvent(row);
  }

  /** Upcoming events matching every provided filter, soonest first. */
  search(now: Date, filters: EventSearch = {}): Event[] {
    const where = ['date_time >= @now'];
    const params: Record<string, unknown> = { now: now.toISOString() };

    const like = (column: string, key: 'name' | 'venue') => {
      if (!filters[key]) return;
      where.push(`${column} LIKE @${key} ESCAPE '\\'`);
      params[key] = `%${escapeLike(filters[key]!)}%`;
    };
    like('name', 'name');
    like('venue', 'venue');

    if (filters.category) { where.push('category = @category'); params.category = filters.category; }
    if (filters.from) { where.push('date_time >= @from'); params.from = filters.from; }
    if (filters.to) { where.push('date_time <= @to'); params.to = filters.to; }
    if (filters.minPrice !== undefined) { where.push('ticket_price >= @minPrice'); params.minPrice = filters.minPrice; }
    if (filters.maxPrice !== undefined) { where.push('ticket_price <= @maxPrice'); params.maxPrice = filters.maxPrice; }

    const sql = `SELECT * FROM events WHERE ${where.join(' AND ')} ORDER BY date_time ASC, id ASC`;
    return (this.db.prepare(sql).all(params) as EventRow[]).map(toEvent);
  }

  create(input: EventInput): Event {
    const info = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, date_time, ticket_price, seats_available)
         VALUES (@code, @name, @venue, @category, @dateTime, @ticketPrice, @seatsAvailable)`,
      )
      .run(input);
    return this.findById(Number(info.lastInsertRowid))!;
  }

  update(id: number, event: EventInput): Event {
    this.db
      .prepare(
        `UPDATE events SET code = @code, name = @name, venue = @venue, category = @category,
           date_time = @dateTime, ticket_price = @ticketPrice, seats_available = @seatsAvailable
         WHERE id = @id`,
      )
      .run({ ...event, id });
    return this.findById(id)!;
  }

  /**
   * Atomically takes seats only if enough remain, so concurrent bookings
   * can never push seats_available below zero. Returns false if not enough.
   */
  reserveSeats(id: number, count: number): boolean {
    return (
      this.db
        .prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?')
        .run(count, id, count).changes > 0
    );
  }

  releaseSeats(id: number, count: number): void {
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(count, id);
  }

  delete(id: number): boolean {
    return this.db.prepare('DELETE FROM events WHERE id = ?').run(id).changes > 0;
  }
}
