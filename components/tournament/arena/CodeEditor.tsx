"use client";

import Editor, { OnMount } from "@monaco-editor/react";
import { useRef, useEffect } from "react";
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
    const monacoRef = useRef<any>(null);

    // 🛠️ أهم جزء: تنظيف الـ Editor عند مسح المكون من الشاشة (Unmount)
    // ده اللي بيمنع الـ Runtime Error (offsetNode is null)
    useEffect(() => {
        return () => {
            if (editorRef.current) {
                editorRef.current.dispose(); // إغلاق المحرر بسلام
            }
        };
    }, []);

    const handleEditorDidMount: OnMount = (editor, monaco) => {
        editorRef.current = editor;
        monacoRef.current = monaco;

        // منع اللصق (Paste) للاعب النشط
        if (!readOnly) {
            const container = editor.getContainerDomNode();

            const handlePaste = (e: any) => {
                e.preventDefault();
                e.stopPropagation();
                toast.warning("🚫 Paste is disabled in Arena mode!");
            };

            const handleCopy = (e: any) => {
                e.preventDefault();
                e.stopPropagation();
                toast.warning("🚫 Copy is disabled!");
            };

            container.addEventListener("paste", handlePaste, true);
            container.addEventListener("copy", handleCopy, true);

            // تنظيف الـ Events عند الإغلاق
            editor.onDidDispose(() => {
                container.removeEventListener("paste", handlePaste);
                container.removeEventListener("copy", handleCopy);
            });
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
                    automaticLayout: true, // مهم جداً لاستجابة الحجم
                    contextmenu: !readOnly,
                    wordWrap: "on",
                    padding: { top: 16 },
                    fontFamily: "'Fira Code', 'Menlo', 'Monaco', 'Courier New', monospace",
                    renderValidationDecorations: "on", // تحسين الأداء
                    fixedOverflowWidgets: true, // يمنع تداخل القوائم مع العناصر الأخرى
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