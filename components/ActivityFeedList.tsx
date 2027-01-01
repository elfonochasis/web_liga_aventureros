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
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-muted">
            {ev.kind && kindLabels ? <span className="label">{kindLabels[ev.kind] ?? ev.kind}</span> : null}
            <time dateTime={ev.created_at}>{fmtDate(ev.created_at)}</time>
          </p>
          <Link href={safePath(ev.url_path, fallbackHref)} className="mt-0.5 inline-block text-lg font-semibold">
            {ev.title}
          </Link>
          {ev.summary ? (
            <p className={`mt-1 text-muted ${summaryClamp === 3 ? "line-clamp-3" : "line-clamp-2"}`}>{ev.summary}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
