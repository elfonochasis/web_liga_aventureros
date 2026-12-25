"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Editor, Extensions, Range } from "@tiptap/core";
import type { SuggestionProps } from "@tiptap/suggestion";
import { useEditor, EditorContent, ReactRenderer } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import Mention from "@tiptap/extension-mention";
import type { MentionItem } from "@/app/api/mentions/route";
import tippy, { type Instance as TippyInstance } from "tippy.js";
import "tippy.js/dist/tippy.css";

type MentionListProps = {
  items: MentionItem[];
  command: (item: MentionItem) => void;
};

type MentionListHandle = {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
};

const MentionList = forwardRef<MentionListHandle, MentionListProps>(function MentionList(
  { items, command },
  ref,
) {
  const [selected, setSelected] = useState(0);

  useEffect(() => setSelected(0), [items]);

  const pick = (index: number) => {
    const item = items[index];
    if (item) command(item);
  };

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (event.key === "ArrowUp") {
        setSelected((i) => (i + items.length - 1) % Math.max(items.length, 1));
        return true;
      }
      if (event.key === "ArrowDown") {
        setSelected((i) => (i + 1) % Math.max(items.length, 1));
        return true;
      }
      if (event.key === "Enter") {
        pick(selected);
        return true;
      }
      return false;
    },
  }));

  if (!items.length) {
    return <div className="mention-suggestions mention-suggestions--empty">Sin coincidencias</div>;
  }

  const kindLabel: Record<MentionItem["kind"], string> = {
    hero: "Héroe",
    group: "Compañía",
    league: "Liga",
  };

  return (
    <div className="mention-suggestions" role="listbox">
      {items.map((item, index) => (
        <button
          key={`${item.kind}-${item.id}`}
          type="button"
          role="option"
          aria-selected={index === selected}
          className={index === selected ? "is-active" : undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => pick(index)}
        >
          <span className="mention-suggestions__label">{item.label}</span>
          <span className="mention-suggestions__kind">{kindLabel[item.kind]}</span>
        </button>
      ))}
    </div>
  );
});

function clientRectOrEmpty(getRect: (() => DOMRect | null) | null | undefined): () => DOMRect {
  return () => getRect?.() ?? new DOMRect();
}

const mentionSuggestion = {
  items: async ({ query }: { query: string }) => {
    const q = query.trim();
    if (q.length < 1) return [] as MentionItem[];
    const res = await fetch(`/api/mentions?q=${encodeURIComponent(q)}`);
    if (!res.ok) return [];
    const json = (await res.json()) as { items?: MentionItem[] };
    return json.items ?? [];
  },
  render: () => {
    let component: InstanceType<typeof ReactRenderer> | null = null;
    let popup: TippyInstance | undefined;

    return {
      onStart: (props: SuggestionProps<MentionItem>) => {
        component = new ReactRenderer(MentionList, {
          props,
          editor: props.editor,
        });
        popup = tippy(document.body, {
          getReferenceClientRect: clientRectOrEmpty(props.clientRect),
          appendTo: () => document.body,
          content: component.element,
          showOnCreate: true,
          interactive: true,
          trigger: "manual",
          placement: "bottom-start",
        });
      },
      onUpdate(props: SuggestionProps<MentionItem>) {
        component?.updateProps(props);
        popup?.setProps({ getReferenceClientRect: clientRectOrEmpty(props.clientRect) });
      },
      onKeyDown(props: { event: KeyboardEvent }) {
        if (props.event.key === "Escape") {
          popup?.hide();
          return true;
        }
        const ref = component?.ref as MentionListHandle | null;
        return ref?.onKeyDown(props) ?? false;
      },
      onExit() {
        popup?.destroy();
        component?.destroy();
      },
    };
  },
  command: ({
    editor,
    range,
    props,
  }: {
    editor: Editor;
    range: Range;
    props: unknown;
  }) => {
    const item = props as unknown as MentionItem;
    editor
      .chain()
      .focus()
      .insertContentAt(range, [
        {
          type: "mention",
          attrs: {
            id: item.id,
            label: item.label,
            href: item.href,
            kind: item.kind,
          },
        },
        { type: "text", text: " " },
      ])
      .run();
  },
};

const MentionWithLink = Mention.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      href: {
        default: null,
        parseHTML: (el) => el.getAttribute("href"),
        renderHTML: (attrs) => (attrs.href ? { href: attrs.href } : {}),
      },
      kind: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-kind"),
        renderHTML: (attrs) => (attrs.kind ? { "data-kind": attrs.kind } : {}),
      },
    };
  },
}).configure({
  HTMLAttributes: { class: "mention" },
  renderText({ node }) {
    const label = node.attrs.label ?? node.attrs.id;
    return `@${label}`;
  },
  renderHTML({ node }) {
    const label = node.attrs.label ?? node.attrs.id;
    const href = node.attrs.href as string | null;
    const base = {
      class: "mention",
      "data-type": "mention",
      "data-id": node.attrs.id,
      "data-label": label,
      ...(node.attrs.kind ? { "data-kind": node.attrs.kind } : {}),
    };
    if (href) return ["a", { ...base, href }, `@${label}`];
    return ["span", base, `@${label}`];
  },
  suggestion: mentionSuggestion as never,
});

export type RichEditorProps = {
  name: string;
  defaultValue?: string;
  placeholder?: string;
  compact?: boolean;
  maxLength?: number;
};

function ToolbarButton({
  active,
  title,
  onClick,
  children,
}: {
  active?: boolean;
  title: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`rich-toolbar__btn${active ? " is-active" : ""}`}
      title={title}
      aria-label={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** Editor enriquecido TipTap; sincroniza HTML en un input oculto para formularios server. */
export function RichEditor({
  name,
  defaultValue = "",
  placeholder = "Escribe aquí…",
  compact = false,
  maxLength,
}: RichEditorProps) {
  const [html, setHtml] = useState(defaultValue);
  const [lengthWarn, setLengthWarn] = useState(false);

  const extensions = useMemo((): Extensions => {
    const base: Extensions = [
      StarterKit.configure({
        heading: compact ? false : { levels: [2, 3] },
        // StarterKit v3 ya trae Link: se desactiva para usar la configuración propia de abajo.
        link: false,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: "noopener noreferrer" },
      }),
      Placeholder.configure({ placeholder }),
      MentionWithLink,
    ];
    if (!compact) {
      base.push(Table.configure({ resizable: true }), TableRow, TableHeader, TableCell);
    }
    return base;
  }, [compact, placeholder]);

  const editor = useEditor({
    extensions,
    content: defaultValue || "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: `rich-editor__surface${compact ? " rich-editor__surface--compact" : ""}`,
        // El <label> que envuelve no nombra un div editable: se le da nombre accesible propio.
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": placeholder,
      },
    },
    onUpdate: ({ editor: ed }) => {
      const next = ed.getHTML();
      const plainLen = ed.getText().length;
      if (maxLength != null && plainLen > maxLength) {
        setLengthWarn(true);
      } else {
        setLengthWarn(false);
      }
      setHtml(next);
    },
  });

  useEffect(() => {
    if (!editor) return;
    setHtml(editor.getHTML());
  }, [editor]);

  const setLink = useCallback(() => {
    if (!editor) return;
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("URL del enlace", prev ?? "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }, [editor]);

  if (!editor) {
    return (
      <div className="rich-editor">
        <div className="rich-editor__surface input" aria-hidden />
        <input type="hidden" name={name} value={defaultValue} />
      </div>
    );
  }

  const hiddenValue = editor.isEmpty ? "" : html;

  return (
    <div className={`rich-editor${compact ? " rich-editor--compact" : ""}`}>
      <div className={`rich-toolbar${compact ? " rich-toolbar--compact" : ""}`} role="toolbar" aria-label="Formato">
        <ToolbarButton
          title="Negrita"
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <strong>B</strong>
        </ToolbarButton>
        <ToolbarButton
          title="Cursiva"
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <em>I</em>
        </ToolbarButton>
        {!compact ? (
          <>
            <ToolbarButton
              title="Título (h2)"
              active={editor.isActive("heading", { level: 2 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            >
              H2
            </ToolbarButton>
            <ToolbarButton
              title="Subtítulo (h3)"
              active={editor.isActive("heading", { level: 3 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            >
              H3
            </ToolbarButton>
          </>
        ) : null}
        <ToolbarButton
          title="Lista con viñetas"
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          •
        </ToolbarButton>
        <ToolbarButton
          title="Lista numerada"
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          1.
        </ToolbarButton>
        <ToolbarButton title="Enlace" active={editor.isActive("link")} onClick={setLink}>
          🔗
        </ToolbarButton>
        {!compact ? (
          <ToolbarButton
            title="Insertar tabla"
            onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
          >
            ⊞
          </ToolbarButton>
        ) : null}
        <span className="rich-toolbar__hint" title="Escribe @ para mencionar héroes, compañías o ligas">
          @
        </span>
      </div>
      <EditorContent editor={editor} />
      {lengthWarn ? (
        <p className="rich-editor__warn" role="status">
          Has superado el límite de {maxLength} caracteres (solo texto).
        </p>
      ) : null}
      <input type="hidden" name={name} value={hiddenValue} />
    </div>
  );
}