import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { EventItem, SearchFilters } from '../api/types';
import { BookingDialog } from '../components/BookingDialog';
import { EmptyState, Spinner } from '../components/EmptyState';
import { EventCard } from '../components/EventCard';
import { EventFilters } from '../components/EventFilters';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounced } from '../hooks';

const hasFilters = (f: SearchFilters) => Object.values(f).some((v) => v !== undefined && v !== '');

export function EventsPage() {
  const { user } = useAuth();
  const notify = useToast();
  const [filters, setFilters] = useState<SearchFilters>({});
  const debouncedFilters = useDebounced(filters);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<EventItem | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setEvents(hasFilters(debouncedFilters) ? await api.searchEvents(debouncedFilters) : await api.listEvents());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load events');
      setEvents([]);
    }
  }, [debouncedFilters]);

  useEffect(() => {
    load();
  }, [load]);

  const confirmBooking = async (tickets: number) => {
    const booking = await api.book(selected!.id, tickets);
    setSelected(null);
    notify(`Booked ${booking.tickets} ticket(s) for ${booking.event.name}`);
    load();
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-flame">Hey {user?.name.split(' ')[0]} 👋</p>
          <h1 className="text-4xl leading-none font-extrabold tracking-tight sm:text-6xl">What&apos;s on next</h1>
        </div>
        <p className="text-sm text-ink-soft">
          {events ? `${events.length} upcoming event${events.length === 1 ? '' : 's'}` : ' '} ·{' '}
          <Link to="/bookings" className="font-semibold text-ink underline decoration-flame decoration-2 underline-offset-4">your tickets</Link>
        </p>
      </header>

      <EventFilters value={filters} onChange={setFilters} />

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {events === null ? (
        <Spinner />
      ) : events.length === 0 ? (
        <EmptyState title={hasFilters(filters) ? 'No events match your filters' : 'No upcoming events yet'}>
          {hasFilters(filters) ? 'Try widening the date or price range.' : 'Check back soon.'}
        </EmptyState>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelected} />
          ))}
        </div>
      )}

      {selected && <BookingDialog event={selected} onConfirm={confirmBooking} onClose={() => setSelected(null)} />}
    </div>
  );
}
