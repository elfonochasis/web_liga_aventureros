import type { ActivityFeedItem } from "@/components/ActivityFeedList";

/**
 * Junta en una sola fila las altas de héroes seguidas del mismo día (3 o más),
 * para que una tanda de fichas nuevas no entierre los informes y las crónicas.
 */
export function groupFeed(items: ActivityFeedItem[], min = 3): ActivityFeedItem[] {
  const out: ActivityFeedItem[] = [];
  for (let i = 0; i < items.length; ) {
    const day = items[i].created_at.slice(0, 10);
    let j = i;
    while (j < items.length && items[j].kind === "hero_created" && items[j].created_at.slice(0, 10) === day) j++;
    const run = items.slice(i, j);
    if (run.length >= min) {
      const names = run.slice(0, 4).map((e) => e.title.replace(/\s+forjad[oa]$/i, ""));
      out.push({
        id: run[0].id,
        kind: "hero_created",
        created_at: run[0].created_at,
        title: `${run.length} héroes forjados`,
        summary: names.join(" · ") + (run.length > 4 ? ` y ${run.length - 4} más` : ""),
        url_path: "/gestas?kind=hero_created",
      });
      i = j;
    } else {
      out.push(items[i]);
      i++;
    }
  }
  return out;
}
