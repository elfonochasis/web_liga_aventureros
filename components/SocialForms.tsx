"use client";

import { useTransition } from "react";
import { addComment, deleteComment, toggleFollowGroup, toggleLike } from "@/app/social/actions";
import { RichEditor } from "@/components/RichEditor";

export function LikeForm({
  targetType,
  targetId,
  path,
  liked,
  count,
}: {
  targetType: string;
  targetId: string;
  path: string;
  liked: boolean;
  count: number;
}) {
  const [pending, start] = useTransition();
  return (
    <form
      action={(fd) => {
        start(async () => {
          await toggleLike(fd);
        });
      }}
    >
      <input type="hidden" name="target_type" value={targetType} />
      <input type="hidden" name="target_id" value={targetId} />
      <input type="hidden" name="path" value={path} />
      <button type="submit" className={`btn btn-sm ${liked ? "btn-blood" : "btn-ghost"}`} disabled={pending}>
        {liked ? "Aplaudido" : "Aplaudir"} · {count}
      </button>
    </form>
  );
}

export function CommentForm({
  targetType,
  targetId,
  path,
}: {
  targetType: string;
  targetId: string;
  path: string;
}) {
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-2"
      action={(fd) => {
        start(async () => {
          await addComment(fd);
        });
      }}
    >
      <input type="hidden" name="target_type" value={targetType} />
      <input type="hidden" name="target_id" value={targetId} />
      <input type="hidden" name="path" value={path} />
      <span className="label">Comentario</span>
      <RichEditor
        name="body"
        maxLength={500}
        compact
        placeholder="Unas palabras desde la taberna…"
      />
      <button type="submit" className="btn btn-sm self-start" disabled={pending}>
        Publicar
      </button>
    </form>
  );
}

export function DeleteCommentForm({ commentId, path }: { commentId: string; path: string }) {
  const [pending, start] = useTransition();
  return (
    <form
      className="mt-1"
      action={(fd) => {
        start(async () => {
          await deleteComment(fd);
        });
      }}
    >
      <input type="hidden" name="comment_id" value={commentId} />
      <input type="hidden" name="path" value={path} />
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>
        Borrar
      </button>
    </form>
  );
}

export function FollowGroupForm({
  groupId,
  path,
  following,
}: {
  groupId: string;
  path: string;
  following: boolean;
}) {
  const [pending, start] = useTransition();
  return (
    <form
      action={(fd) => {
        start(async () => {
          await toggleFollowGroup(fd);
        });
      }}
    >
      <input type="hidden" name="group_id" value={groupId} />
      <input type="hidden" name="path" value={path} />
      <button type="submit" className={`btn btn-sm ${following ? "btn-ghost" : "btn-blood"}`} disabled={pending}>
        {following ? "Dejar de seguir" : "Seguir compañía"}
      </button>
    </form>
  );
}
