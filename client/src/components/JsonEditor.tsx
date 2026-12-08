/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { useEffect, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { json } from "@codemirror/lang-json";
import { EditorState } from "@codemirror/state";
export default function JsonEditor({
  value,
  language = "JSON",
  editable = false,
  onChange,
}: {
  value: string;
  language?: string;
  editable?: boolean;
  onChange?: (v: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    view.current = new EditorView({
      state: EditorState.create({
        doc: value,
        extensions: [
          EditorView.contentAttributes.of({
            "aria-label": editable
              ? "Input JSON editor"
              : "Read-only JSON viewer",
          }),
          basicSetup,
          json(),
          EditorState.readOnly.of(!editable),
          EditorView.editable.of(editable),
          EditorView.lineWrapping,
          EditorView.theme(
            {
              "&": {
                backgroundColor: "var(--surface)",
                color: "var(--ink)",
                fontSize: "var(--text-sm)",
              },
              ".cm-content": {
                fontFamily: "var(--mono-font)",
                padding: "var(--s4)",
              },
              ".cm-gutters": {
                backgroundColor: "var(--surface)",
                color: "var(--ink-2)",
                borderColor: "var(--line)",
              },
              ".cm-activeLine": { backgroundColor: "var(--surface-2)" },
              ".cm-activeLineGutter": { backgroundColor: "var(--surface-2)" },
              ".cm-scroller": { overflow: "auto" },
            },
            { dark: true }
          ),
          EditorView.updateListener.of(u => {
            if (u.docChanged) onChange?.(u.state.doc.toString());
          }),
        ],
      }),
      parent: ref.current,
    });
    return () => view.current?.destroy();
  }, [editable]);
  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value)
      v.dispatch({
        changes: { from: 0, to: v.state.doc.length, insert: value },
      });
  }, [value]);
  return <div ref={ref} />;
}
