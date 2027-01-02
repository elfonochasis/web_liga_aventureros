import Link from "next/link";
import type { GroupStats, HeroStats } from "@/lib/types";
import { fmtNum } from "@/lib/format";
import { Empty, HeroStatusBadge } from "./ui";
import { Icon } from "@/components/Icon";
import { groupPublicPath, heroPublicPath } from "@/lib/slugs";

function Rank({ i }: { i: number }) {
  const n = i + 1;
  return <td className={`rank ${n <= 3 ? `rank-${n}` : ""}`}>{n === 1 ? <Icon name="crown" size={16} /> : n}</td>;
}

/** Columnas numéricas: visibles si el panel mide 36rem o más; si no, se resumen bajo el nombre. */
const col = "num hidden @xl:table-cell";

export function GroupRankTable({ rows }: { rows: GroupStats[] }) {
  if (!rows.length) return <Empty>Ninguna compañía ha regresado aún de sus misiones.</Empty>;
  return (
    <div className="@container overflow-x-auto">
      <table className="table-rpg">
        <thead>
          <tr>
            <th className="w-10">#</th>
            <th>Compañía</th>
            <th className={col}>Misiones</th>
            <th className={col}>Enemigos</th>
            <th className={col}>Tesoro</th>
            <th className={col}>PX</th>
            <th className={col}>Caídos</th>
            <th className="num">Puntos</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.group_id}>
              <Rank i={i} />
              <td className="min-w-[9rem]">
                <Link href={groupPublicPath(r.group_slug)} className="font-semibold">{r.group_name}</Link>
                {r.motto && <div className="text-sm text-muted">«{r.motto}»</div>}
                <div className="text-sm @xl:hidden">
                  <span className="t-grey">{fmtNum(r.missions)} {r.missions === 1 ? "misión" : "misiones"} · </span>
                  <span className="t-red">{fmtNum(r.enemies_defeated)} enemigos · </span>
                  <span className="t-unique">{fmtNum(r.treasure_gold)} mo · </span>
                  <span className="t-magic">{fmtNum(r.xp_gained)} PX</span>
                  {r.fallen > 0 && <span className="t-red"> · {r.fallen} caídos</span>}
                </div>
              </td>
              <td className={col}>{fmtNum(r.missions)}</td>
              <td className={col}>{fmtNum(r.enemies_defeated)}</td>
              <td className={col}>{fmtNum(r.treasure_gold)}</td>
              <td className={col}>{fmtNum(r.xp_gained)}</td>
              <td className={col}>{r.fallen > 0 ? <span className="t-red">{r.fallen}</span> : "—"}</td>
              <td className="num points">{fmtNum(r.points, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function HeroRankTable({ rows }: { rows: HeroStats[] }) {
  if (!rows.length) return <Empty>Ningún héroe ha inscrito aún su nombre en los anales.</Empty>;
  return (
    <div className="@container overflow-x-auto">
      <table className="table-rpg">
        <thead>
          <tr>
            <th className="w-10">#</th>
            <th>Héroe</th>
            <th className="hidden @3xl:table-cell">Compañía</th>
            <th className={col}>Nv.</th>
            <th className={col}>Enemigos</th>
            <th className={col}>Tesoro</th>
            <th className={col}>PX</th>
            <th className="num">Puntos</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.league_id}-${r.hero_id}`}>
              <Rank i={i} />
              <td className="min-w-[9rem]">
                <Link
                  href={heroPublicPath(r.hero_slug)}
                  className={`font-semibold ${r.status === "caido" ? "t-red" : r.status === "retirado" ? "t-grey" : "t-white"}`}
                >
                  {r.hero_name}
                </Link>
                <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                  <span>{[r.ancestry, r.class].filter(Boolean).join(" · ")}</span>
                  <span className="@xl:hidden">· nv {r.level}</span>
                  {r.status !== "activo" && <HeroStatusBadge status={r.status} />}
                </div>
                <div className="text-sm @3xl:hidden">
                  <Link href={groupPublicPath(r.group_slug)}>{r.group_name}</Link>
                </div>
                <div className="text-sm @xl:hidden">
                  <span className="t-red">{fmtNum(r.enemies_defeated)} enemigos · </span>
                  <span className="t-unique">{fmtNum(r.treasure_gold)} mo · </span>
                  <span className="t-magic">{fmtNum(r.xp_gained)} PX</span>
                </div>
              </td>
              <td className="hidden @3xl:table-cell"><Link href={groupPublicPath(r.group_slug)}>{r.group_name}</Link></td>
              <td className={col}>{r.level}</td>
              <td className={col}>{fmtNum(r.enemies_defeated)}</td>
              <td className={col}>{fmtNum(r.treasure_gold)}</td>
              <td className={col}>{fmtNum(r.xp_gained)}</td>
              <td className="num points">{fmtNum(r.points, 1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
