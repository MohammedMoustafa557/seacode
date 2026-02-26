"use client";

import Editor, { OnMount } from "@monaco-editor/react";
import { useRef } from "react";
import { toast } from "sonner";

export function CodeEditor({
  code,
  onChange,
  readOnly = false
}: {
  code: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
}) {
  const editorRef = useRef<any>(null);

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;

    // Prevent Paste if active player (not readOnly)
    if (!readOnly) {
        editor.getContainerDomNode().addEventListener("paste", (e: any) => {
             e.preventDefault();
             e.stopPropagation();
             toast.warning("Paste is disabled in Arena mode!");
        }, true);

        // Prevent Copy
        editor.getContainerDomNode().addEventListener("copy", (e: any) => {
             e.preventDefault();
             e.stopPropagation();
             toast.warning("Copy is disabled!");
        }, true);
    }
  };

  return (
    <div className="h-full w-full border rounded-md overflow-hidden bg-[#1e1e1e] relative shadow-inner">
      <Editor
        height="100%"
        defaultLanguage="javascript"
        theme="vs-dark"
        value={code}
        onChange={(value) => onChange && onChange(value || "")}
        onMount={handleEditorDidMount}
        options={{
          readOnly: readOnly,
          minimap: { enabled: false },
          fontSize: 14,
          scrollBeyondLastLine: false,
          automaticLayout: true,
          contextmenu: !readOnly,
          wordWrap: "on",
          padding: { top: 16 },
          fontFamily: "'Fira Code', 'Menlo', 'Monaco', 'Courier New', monospace",
        }}
      />
      {!readOnly && (
          <div className="absolute bottom-2 right-4 px-2 py-0.5 bg-green-500/20 text-green-500 text-[10px] font-mono rounded pointer-events-none uppercase border border-green-500/30">
              Active Editor
          </div>
      )}
    </div>
  );
}
