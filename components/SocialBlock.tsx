import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import { Panel } from "@/components/ui";
import { LikeForm, CommentForm, DeleteCommentForm } from "@/components/SocialForms";
import { fmtDate } from "@/lib/format";
import type { SocialTargetType } from "@/lib/social";

/** Likes + comentarios para una entidad pública. */
export async function SocialBlock({
  targetType,
  targetId,
  path,
}: {
  targetType: SocialTargetType;
  targetId: string;
  path: string;
}) {
  const supabase = await createClient();
  const { profile } = await getViewer();

  const [{ count }, { data: myLike }, { data: comments }] = await Promise.all([
    supabase
      .from("social_likes")
      .select("id", { count: "exact", head: true })
      .eq("target_type", targetType)
      .eq("target_id", targetId),
    profile
      ? supabase
          .from("social_likes")
          .select("id")
          .eq("user_id", profile.id)
          .eq("target_type", targetType)
          .eq("target_id", targetId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("social_comments")
      .select("id, body, created_at, user_id, profiles(display_name)")
      .eq("target_type", targetType)
      .eq("target_id", targetId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .limit(50),
  ]);

  const rows = (comments ?? []) as unknown as {
    id: string;
    body: string;
    created_at: string;
    user_id: string;
    profiles: { display_name: string } | null;
  }[];

  return (
    <Panel title="Taberna">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {profile ? (
          <LikeForm
            targetType={targetType}
            targetId={targetId}
            path={path}
            liked={!!myLike}
            count={count ?? 0}
          />
        ) : (
          <p className="text-sm text-muted">
            <Link href="/login">Entra</Link> para aplaudir · {count ?? 0} aplausos
          </p>
        )}
      </div>

      <ul className="mb-4 flex flex-col gap-3">
        {rows.map((c) => (
          <li key={c.id} className="border-b border-stone-light pb-2 last:border-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-heading text-gold-bright">{c.profiles?.display_name ?? "Aventurero"}</span>
              <span className="text-xs text-muted">{fmtDate(c.created_at)}</span>
            </div>
            <p className="text-sm text-bone/90">{c.body}</p>
            {profile && (profile.id === c.user_id || profile.role === "admin") && (
              <DeleteCommentForm commentId={c.id} path={path} />
            )}
          </li>
        ))}
        {rows.length === 0 && <li className="text-sm text-muted">Aún no hay comentarios.</li>}
      </ul>

      {profile ? (
        <CommentForm targetType={targetType} targetId={targetId} path={path} />
      ) : (
        <p className="text-sm text-muted">
          <Link href="/login">Inicia sesión</Link> para dejar un comentario.
        </p>
      )}
    </Panel>
  );
}
