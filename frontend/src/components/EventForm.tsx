import { useState, type FormEvent } from 'react';
import { CATEGORIES, type EventItem, type EventPayload } from '../api/types';
import { toLocalInput } from '../lib/eventRules';

interface Props {
  initial?: EventItem;
  onSubmit: (payload: EventPayload) => Promise<void>;
  onCancel: () => void;
}

export function EventForm({ initial, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState({
    code: initial?.code ?? '',
    name: initial?.name ?? '',
    venue: initial?.venue ?? '',
    category: initial?.category ?? 'concert',
    dateTime: initial ? toLocalInput(initial.dateTime) : '',
    ticketPrice: initial ? String(initial.ticketPrice) : '',
    seatsAvailable: initial ? String(initial.seatsAvailable) : '',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        code: form.code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category as EventPayload['category'],
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save event');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <label className="sm:col-span-2"><span className="label">Event name</span><input required className="field" value={form.name} onChange={set('name')} /></label>
      <label><span className="label">Event code</span><input required className="field font-mono uppercase" placeholder="ROCK-2027" value={form.code} onChange={set('code')} /></label>
      <label>
        <span className="label">Category</span>
        <select className="field capitalize" value={form.category} onChange={set('category')}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
      <label className="sm:col-span-2"><span className="label">Venue</span><input required className="field" value={form.venue} onChange={set('venue')} /></label>
      <label className="sm:col-span-2"><span className="label">Date &amp; time</span><input required type="datetime-local" className="field" value={form.dateTime} onChange={set('dateTime')} /></label>
      <label><span className="label">Ticket price (₹)</span><input required type="number" min={0} step="0.01" className="field" value={form.ticketPrice} onChange={set('ticketPrice')} /></label>
      <label><span className="label">Seats available</span><input required type="number" min={0} step={1} className="field" value={form.seatsAvailable} onChange={set('seatsAvailable')} /></label>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{error}</p>}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-flame" disabled={saving}>{saving ? 'Saving…' : initial ? 'Save changes' : 'Create event'}</button>
      </div>
    </form>
  );
}
