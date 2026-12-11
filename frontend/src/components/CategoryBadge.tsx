import type { Category } from '../api/types';

export const categoryColor: Record<Category, string> = {
  concert: 'bg-concert',
  conference: 'bg-conference',
  sports: 'bg-sports',
  theatre: 'bg-theatre',
};

export function CategoryBadge({ category }: { category: Category }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/60 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
      <span className={`h-1.5 w-1.5 rounded-full ${categoryColor[category]}`} aria-hidden />
      {category}
    </span>
  );
}
