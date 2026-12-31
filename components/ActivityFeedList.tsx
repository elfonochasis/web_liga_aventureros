import Link from "next/link";
import { fmtDate, safePath } from "@/lib/format";

export type ActivityFeedItem = {
  id: string;
  title: string;
  summary?: string | null;
  url_path?: string | null;
  created_at: string;
  kind?: string;
};

/** Lista de actividad: título como enlace, no un heading por fila. */
export function ActivityFeedList({
  items,
  kindLabels,
  fallbackHref = "/gestas",
  summaryClamp = 2,
}: {
  items: ActivityFeedItem[];
  kindLabels?: Record<string, string>;
  fallbackHref?: string;
  summaryClamp?: 2 | 3;
}) {
  return (
    <ul className="flex flex-col">
      {items.map((ev) => (
        <li key={ev.id} className="border-b-2 border-stone-light py-3 shadow-[0_1px_0_var(--line)] last:border-0 last:shadow-none">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            {ev.kind && kindLabels ? <span className="label">{kindLabels[ev.kind] ?? ev.kind}</span> : null}
            <Link href={safePath(ev.url_path, fallbackHref)} className="text-lg font-semibold">
              {ev.title}
            </Link>
            <span className="text-sm text-muted">{fmtDate(ev.created_at)}</span>
          </div>
          {ev.summary ? (
            <p className={`mt-1 text-muted ${summaryClamp === 3 ? "line-clamp-3" : "line-clamp-2"}`}>{ev.summary}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
