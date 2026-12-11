import { CATEGORIES, type Category, type SearchFilters } from '../api/types';

interface Props {
  value: SearchFilters;
  onChange: (filters: SearchFilters) => void;
}

/** Date inputs give local calendar days; convert to the start/end of that day in UTC ISO. */
const dayToIso = (day: string, endOfDay: boolean) =>
  day ? new Date(`${day}T${endOfDay ? '23:59:59.999' : '00:00:00'}`).toISOString() : undefined;
const isoToDay = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function EventFilters({ value, onChange }: Props) {
  const set = (patch: SearchFilters) => onChange({ ...value, ...patch });
  const active = Object.values(value).some((v) => v !== undefined && v !== '');

  return (
    <section aria-label="Search and filter events" className="rounded-3xl bg-white p-4 shadow-[0_1px_0_var(--color-line)] sm:p-5">
      <div className="grid gap-3 md:grid-cols-[1.4fr_1fr]">
        <div className="relative">
          <svg className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input aria-label="Search by event name" className="field pl-10" placeholder="Search events…" value={value.name ?? ''} onChange={(e) => set({ name: e.target.value })} />
        </div>
        <input aria-label="Venue" className="field" placeholder="Venue or city" value={value.venue ?? ''} onChange={(e) => set({ venue: e.target.value })} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Category">
        {[undefined, ...CATEGORIES].map((cat) => {
          const selected = value.category === cat;
          return (
            <button
              key={cat ?? 'all'}
              type="button"
              aria-pressed={selected}
              onClick={() => set({ category: cat as Category | undefined })}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold capitalize transition ${selected ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink'}`}
            >
              {cat ?? 'All'}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-[1fr_1fr_1fr_1fr_auto] md:items-end">
        <label><span className="label">From</span><input type="date" className="field" value={isoToDay(value.from)} onChange={(e) => set({ from: dayToIso(e.target.value, false) })} /></label>
        <label><span className="label">To</span><input type="date" className="field" value={isoToDay(value.to)} onChange={(e) => set({ to: dayToIso(e.target.value, true) })} /></label>
        <label><span className="label">Min ₹</span><input type="number" min={0} inputMode="numeric" className="field" placeholder="0" value={value.minPrice ?? ''} onChange={(e) => set({ minPrice: e.target.value })} /></label>
        <label><span className="label">Max ₹</span><input type="number" min={0} inputMode="numeric" className="field" placeholder="Any" value={value.maxPrice ?? ''} onChange={(e) => set({ maxPrice: e.target.value })} /></label>
        <button type="button" className="btn-ghost col-span-2 md:col-span-1" disabled={!active} onClick={() => onChange({})}>Clear</button>
      </div>
    </section>
  );
}
