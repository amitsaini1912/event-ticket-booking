import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Booking } from '../api/types';
import { CategoryBadge } from '../components/CategoryBadge';
import { EmptyState, Spinner } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { canCancel, formatDateTime, formatPrice } from '../lib/eventRules';

type Tab = 'all' | 'confirmed' | 'cancelled';

export function MyBookingsPage() {
  const notify = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [tab, setTab] = useState<Tab>('all');
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => api.myBookings().then(setBookings).catch((e) => { notify(e.message, 'error'); setBookings([]); });
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const confirmCancel = async () => {
    if (!toCancel) return;
    setBusy(true);
    try {
      await api.cancelBooking(toCancel.id);
      notify(`Booking cancelled — ${toCancel.tickets} seat(s) released`);
      setToCancel(null);
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not cancel', 'error');
    } finally {
      setBusy(false);
    }
  };

  const visible = (bookings ?? []).filter((b) => tab === 'all' || b.status === tab);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl leading-none font-extrabold tracking-tight sm:text-6xl">My bookings</h1>
        <p className="mt-2 text-sm text-ink-soft">Every ticket you&apos;ve booked, newest first.</p>
      </header>

      <div className="flex gap-2" role="tablist">
        {(['all', 'confirmed', 'cancelled'] as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold capitalize ${tab === t ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink'}`}>
            {t}
          </button>
        ))}
      </div>

      {bookings === null ? (
        <Spinner />
      ) : visible.length === 0 ? (
        <EmptyState title="No bookings here yet">
          <Link to="/" className="font-semibold text-flame underline">Browse events</Link>
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {visible.map((b) => {
            const cancellable = canCancel(b);
            return (
              <li key={b.id} className={`animate-rise flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-[0_1px_0_var(--color-line)] sm:flex-row sm:items-center ${b.status === 'cancelled' ? 'opacity-60' : ''}`}>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CategoryBadge category={b.event.category} />
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase ${b.status === 'confirmed' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'}`}>{b.status}</span>
                    <span className="font-mono text-[11px] text-ink-soft">#{String(b.id).padStart(5, '0')}</span>
                  </div>
                  <p className={`mt-2 text-lg font-extrabold ${b.status === 'cancelled' ? 'line-through' : ''}`}>{b.event.name}</p>
                  <p className="text-sm text-ink-soft">{b.event.venue} · {formatDateTime(b.event.dateTime)}</p>
                  <p className="mt-1 text-xs text-ink-soft">Booked {formatDateTime(b.bookedAt)}{b.cancelledAt && ` · Cancelled ${formatDateTime(b.cancelledAt)}`}</p>
                </div>
                <div className="flex items-center justify-between gap-6 border-t border-dashed border-line pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
                  <div className="text-right">
                    <p className="text-xs text-ink-soft">{b.tickets} × {formatPrice(b.event.ticketPrice === 0 ? 0 : b.totalPrice / b.tickets)}</p>
                    <p className="text-2xl font-extrabold">{formatPrice(b.totalPrice)}</p>
                  </div>
                  {cancellable && <button type="button" className="btn-ghost" onClick={() => setToCancel(b)}>Cancel</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {toCancel && (
        <Modal title="Cancel this booking?" onClose={() => setToCancel(null)}>
          <p className="text-sm text-ink-soft">
            {toCancel.tickets} ticket(s) for <strong className="text-ink">{toCancel.event.name}</strong> will be released. This can&apos;t be undone.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setToCancel(null)}>Keep booking</button>
            <button className="btn-danger" disabled={busy} onClick={confirmCancel}>{busy ? 'Cancelling…' : 'Yes, cancel'}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
