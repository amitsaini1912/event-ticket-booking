import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { EventItem, EventPayload } from '../api/types';
import { CategoryBadge } from '../components/CategoryBadge';
import { EmptyState, Spinner } from '../components/EmptyState';
import { EventForm } from '../components/EventForm';
import { Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatPrice } from '../lib/eventRules';

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null;

export function AdminPage() {
  const notify = useToast();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [seats, setSeats] = useState('50');
  const [busy, setBusy] = useState(false);

  const load = () => api.listEvents().then(setEvents).catch((e) => notify(e.message, 'error'));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const done = (message: string) => {
    notify(message);
    setDialog(null);
    load();
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try { await action(); } catch (err) { notify(err instanceof Error ? err.message : 'Action failed', 'error'); } finally { setBusy(false); }
  };

  const stats = events && [
    { label: 'Upcoming events', value: events.length },
    { label: 'Seats on sale', value: events.reduce((n, e) => n + e.seatsAvailable, 0).toLocaleString('en-IN') },
    { label: 'Sold out', value: events.filter((e) => e.seatsAvailable === 0).length },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-flame">Admin console</p>
          <h1 className="text-4xl leading-none font-extrabold tracking-tight sm:text-6xl">Manage events</h1>
        </div>
        <button className="btn-primary" onClick={() => setDialog({ kind: 'create' })}>+ New event</button>
      </header>

      {stats && (
        <div className="grid grid-cols-3 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-white p-4 shadow-[0_1px_0_var(--color-line)]">
              <p className="text-2xl font-extrabold sm:text-3xl">{s.value}</p>
              <p className="text-xs text-ink-soft">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {events === null ? <Spinner /> : events.length === 0 ? (
        <EmptyState title="No upcoming events">Create the first one.</EmptyState>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_0_var(--color-line)]">
          <ul className="divide-y divide-line/70">
            {events.map((e) => (
              <li key={e.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><CategoryBadge category={e.category} /><span className="font-mono text-[11px] text-ink-soft">{e.code}</span></div>
                  <p className="mt-1 font-extrabold">{e.name}</p>
                  <p className="text-sm text-ink-soft">{e.venue} · {formatDateTime(e.dateTime)}</p>
                </div>
                <div className="flex items-center gap-6 text-sm">
                  <div><p className="font-bold">{formatPrice(e.ticketPrice)}</p><p className="text-xs text-ink-soft">price</p></div>
                  <div><p className={`font-bold ${e.seatsAvailable === 0 ? 'text-flame' : ''}`}>{e.seatsAvailable}</p><p className="text-xs text-ink-soft">seats</p></div>
                </div>
                <div className="flex gap-2">
                  <button className="btn-ghost px-3 py-1.5" onClick={() => setDialog({ kind: 'edit', event: e })}>Edit</button>
                  <button className="btn-ghost px-3 py-1.5" onClick={() => { setSeats('50'); setDialog({ kind: 'seats', event: e }); }}>+ Seats</button>
                  <button className="btn-ghost px-3 py-1.5 text-red-600 hover:border-red-600" onClick={() => setDialog({ kind: 'delete', event: e })}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {dialog?.kind === 'create' && (
        <Modal title="New event" onClose={() => setDialog(null)}>
          <EventForm onCancel={() => setDialog(null)} onSubmit={async (p: EventPayload) => { const e = await api.createEvent(p); done(`Created ${e.name}`); }} />
        </Modal>
      )}
      {dialog?.kind === 'edit' && (
        <Modal title="Edit event" onClose={() => setDialog(null)}>
          <EventForm initial={dialog.event} onCancel={() => setDialog(null)} onSubmit={async (p) => { const e = await api.updateEvent(dialog.event.id, p); done(`Updated ${e.name}`); }} />
        </Modal>
      )}
      {dialog?.kind === 'seats' && (
        <Modal title="Add seats" onClose={() => setDialog(null)}>
          <p className="text-sm text-ink-soft"><strong className="text-ink">{dialog.event.name}</strong> currently has {dialog.event.seatsAvailable} seats.</p>
          <label className="mt-4 block"><span className="label">Seats to add</span><input type="number" min={1} step={1} className="field" value={seats} onChange={(e) => setSeats(e.target.value)} /></label>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setDialog(null)}>Cancel</button>
            <button className="btn-flame" disabled={busy} onClick={() => run(async () => { const e = await api.addSeats(dialog.event.id, Number(seats)); done(`${e.name} now has ${e.seatsAvailable} seats`); })}>Add seats</button>
          </div>
        </Modal>
      )}
      {dialog?.kind === 'delete' && (
        <Modal title="Delete event?" onClose={() => setDialog(null)}>
          <p className="text-sm text-ink-soft"><strong className="text-ink">{dialog.event.name}</strong> and all its bookings will be permanently removed.</p>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setDialog(null)}>Keep it</button>
            <button className="btn-danger" disabled={busy} onClick={() => run(async () => { await api.deleteEvent(dialog.event.id); done('Event deleted'); })}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
