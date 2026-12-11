import type { EventItem } from '../api/types';
import { bookingState, formatDate, formatPrice } from '../lib/eventRules';
import { CategoryBadge, categoryColor } from './CategoryBadge';

interface Props {
  event: EventItem;
  onBook: (event: EventItem) => void;
  now?: Date;
}

const BUTTON_LABEL = { available: 'Book tickets', 'sold-out': 'Sold out', started: 'Event started' } as const;

/** An event rendered as a ticket: a dated stub, a perforation and the details. */
export function EventCard({ event, onBook, now = new Date() }: Props) {
  const state = bookingState(event, now);
  const lowStock = state === 'available' && event.seatsAvailable <= 10;

  return (
    <article className="animate-rise group flex overflow-hidden rounded-2xl bg-white shadow-[0_1px_0_var(--color-line),0_12px_30px_-18px_rgba(22,18,15,0.35)] transition hover:-translate-y-0.5">
      <div className={`${categoryColor[event.category]} flex w-20 shrink-0 flex-col items-center justify-center text-white sm:w-24`}>
        <span className="text-xs font-semibold uppercase tracking-widest opacity-90">
          {formatDate(event.dateTime, { month: 'short' })}
        </span>
        <span className="text-4xl leading-none font-extrabold">{formatDate(event.dateTime, { day: 'numeric' })}</span>
        <span className="mt-1 text-[11px] opacity-90">{formatDate(event.dateTime, { weekday: 'short' })}</span>
      </div>
      <div className="perforation w-3 shrink-0 bg-white" aria-hidden />

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <CategoryBadge category={event.category} />
          <span className="font-mono text-[11px] text-ink-soft">{event.code}</span>
        </div>

        <div>
          <h3 className="text-lg leading-tight font-extrabold">{event.name}</h3>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-ink-soft">
            <span>{event.venue}</span>
            <span aria-hidden>·</span>
            <span>{formatDate(event.dateTime, { hour: 'numeric', minute: '2-digit' })}</span>
          </p>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-dashed border-line pt-3">
          <div>
            <p className="text-xl font-extrabold">{formatPrice(event.ticketPrice)}</p>
            <p className={`text-xs ${lowStock ? 'font-semibold text-flame' : 'text-ink-soft'}`}>
              {state === 'sold-out'
                ? 'No seats left'
                : lowStock
                  ? `Only ${event.seatsAvailable} seats left`
                  : `${event.seatsAvailable} seats left`}
            </p>
          </div>
          <button
            type="button"
            className={state === 'available' ? 'btn-flame' : 'btn-ghost'}
            disabled={state !== 'available'}
            onClick={() => onBook(event)}
          >
            {BUTTON_LABEL[state]}
          </button>
        </div>
      </div>
    </article>
  );
}
