"use client"

import {
  FileCode,
  FileType,
  FileJson,
  FileImage,
  File
} from "lucide-react"

interface OpenFile {
  id: string
  name: string
  language: string
  content: string
}

interface WorkspaceFileTreeProps {
  files: OpenFile[]
  onFileSelect: (file: OpenFile) => void
}

export function WorkspaceFileTree({ files, onFileSelect }: WorkspaceFileTreeProps) {
  return (
      <div className="space-y-0.5">
        {files.length === 0 && (
            <p className="px-2 text-xs text-muted-foreground py-2">No files found.</p>
        )}
        {files.map((file) => (
            <button
                key={file.id}
                onClick={() => onFileSelect(file)}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              {/* هنا نستدعي الدالة الجديدة للأيقونات */}
              {getFileIcon(file.name)}
              <span className="text-foreground truncate">{file.name}</span>
            </button>
        ))}
      </div>
  )
}

// دالة تحديد الأيقونة بناءً على امتداد الاسم
function getFileIcon(fileName: string) {
  const extension = fileName.split('.').pop()?.toLowerCase();

  switch (extension) {
    case "js":
    case "jsx":
      return <FileCode className="h-4 w-4 text-yellow-400" />; // JavaScript Yellow
    case "ts":
    case "tsx":
      return <FileCode className="h-4 w-4 text-blue-500" />; // TypeScript Blue
    case "html":
      return <FileType className="h-4 w-4 text-orange-600" />; // HTML Orange
    case "css":
      return <FileType className="h-4 w-4 text-blue-400" />; // CSS Blue
    case "py":
      return <FileCode className="h-4 w-4 text-green-500" />; // Python Green
    case "java":
      return <FileCode className="h-4 w-4 text-red-600" />; // Java Red
    case "cpp":
    case "c":
      return <FileCode className="h-4 w-4 text-purple-600" />; // C++ Purple
    case "php":
      return <FileCode className="h-4 w-4 text-indigo-400" />; // PHP Indigo
    case "json":
      return <FileJson className="h-4 w-4 text-yellow-600" />;
    case "png":
    case "jpg":
    case "jpeg":
    case "svg":
      return <FileImage className="h-4 w-4 text-purple-400" />;
    default:
      return <File className="h-4 w-4 text-muted-foreground" />;
  }
}