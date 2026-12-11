import { useState } from 'react';
import type { EventItem } from '../api/types';
import { formatDateTime, formatPrice } from '../lib/eventRules';
import { Modal } from './Modal';

interface Props {
  event: EventItem;
  onConfirm: (tickets: number) => Promise<void>;
  onClose: () => void;
}

export function BookingDialog({ event, onConfirm, onClose }: Props) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const max = event.seatsAvailable;
  const clamp = (n: number) => Math.min(max, Math.max(1, Math.floor(n) || 1));

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <div className="rounded-2xl bg-white p-4">
        <p className="text-lg font-extrabold">{event.name}</p>
        <p className="text-sm text-ink-soft">{event.venue} · {formatDateTime(event.dateTime)}</p>
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        <label htmlFor="ticket-count" className="label mb-0">Number of tickets</label>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Decrease tickets" className="btn-ghost h-10 w-10 p-0" disabled={tickets <= 1} onClick={() => setTickets((t) => clamp(t - 1))}>−</button>
          <input
            id="ticket-count"
            type="number"
            min={1}
            max={max}
            value={tickets}
            onChange={(e) => setTickets(clamp(Number(e.target.value)))}
            className="field w-16 text-center text-lg font-bold"
          />
          <button type="button" aria-label="Increase tickets" className="btn-ghost h-10 w-10 p-0" disabled={tickets >= max} onClick={() => setTickets((t) => clamp(t + 1))}>+</button>
        </div>
      </div>
      <p className="mt-2 text-right text-xs text-ink-soft">{max} seats available · {formatPrice(event.ticketPrice)} each</p>

      <div className="mt-5 flex items-center justify-between border-t border-dashed border-line pt-4">
        <span className="text-sm font-semibold text-ink-soft">Total</span>
        <span data-testid="booking-total" className="text-3xl font-extrabold">{formatPrice(event.ticketPrice * tickets)}</span>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <button type="button" className="btn-flame mt-5 w-full py-3 text-base" disabled={submitting} onClick={submit}>
        {submitting ? 'Booking…' : 'Confirm booking'}
      </button>
    </Modal>
  );
}
