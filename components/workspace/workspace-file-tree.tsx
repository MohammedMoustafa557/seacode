"use client"

import { useState } from "react"
import { ChevronRight, ChevronDown, FileCode, FileType, Folder, FolderOpen } from "lucide-react"

interface FileNode {
  name: string
  type: "file" | "folder"
  language?: string
  content?: string
  children?: FileNode[]
}

const fileTree: FileNode[] = [
  {
    name: "src",
    type: "folder",
    children: [
      {
        name: "script.js",
        type: "file",
        language: "javascript",
        content: `// Main JavaScript file
function init() {
  console.log("App initialized");
}

init();`,
      },
      {
        name: "utils.js",
        type: "file",
        language: "javascript",
        content: `// Utility functions
export function formatDate(date) {
  return new Date(date).toLocaleDateString();
}

export function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}`,
      },
    ],
  },
  {
    name: "styles",
    type: "folder",
    children: [
      {
        name: "style.css",
        type: "file",
        language: "css",
        content: `/* Main styles */
body {
  font-family: sans-serif;
  margin: 0;
  padding: 0;
}`,
      },
    ],
  },
  {
    name: "index.html",
    type: "file",
    language: "html",
    content: `<!DOCTYPE html>
<html>
<head>
  <title>My Project</title>
</head>
<body>
  <h1>Hello World</h1>
</body>
</html>`,
  },
  {
    name: "README.md",
    type: "file",
    language: "markdown",
    content: `# My Project

This is a sample project created in Sea Code Workspace.`,
  },
]

interface WorkspaceFileTreeProps {
  onFileSelect: (file: { name: string; language: string; content: string }) => void
}

export function WorkspaceFileTree({ onFileSelect }: WorkspaceFileTreeProps) {
  return (
    <div className="p-2">
      <div className="mb-2 px-2 text-xs font-semibold uppercase text-muted-foreground">Explorer</div>
      <div className="space-y-0.5">
        {fileTree.map((node) => (
          <FileTreeNode key={node.name} node={node} onFileSelect={onFileSelect} depth={0} />
        ))}
      </div>
    </div>
  )
}

function FileTreeNode({
  node,
  onFileSelect,
  depth,
}: {
  node: FileNode
  onFileSelect: (file: { name: string; language: string; content: string }) => void
  depth: number
}) {
  const [isOpen, setIsOpen] = useState(depth === 0)

  const handleClick = () => {
    if (node.type === "folder") {
      setIsOpen(!isOpen)
    } else if (node.content && node.language) {
      onFileSelect({
        name: node.name,
        language: node.language,
        content: node.content,
      })
    }
  }

  const getFileIcon = () => {
    if (node.type === "folder") {
      return isOpen ? <FolderOpen className="h-4 w-4 text-chart-4" /> : <Folder className="h-4 w-4 text-chart-4" />
    }

    switch (node.language) {
      case "javascript":
        return <FileCode className="h-4 w-4 text-chart-4" />
      case "html":
        return <FileType className="h-4 w-4 text-chart-1" />
      case "css":
        return <FileType className="h-4 w-4 text-primary" />
      default:
        return <FileCode className="h-4 w-4 text-muted-foreground" />
    }
  }

  return (
    <div>
      <button
        onClick={handleClick}
        className="flex w-full items-center gap-1 rounded px-2 py-1 text-left text-sm transition-colors hover:bg-secondary"
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {node.type === "folder" && (
          <span className="text-muted-foreground">
            {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </span>
        )}
        {node.type === "file" && <span className="w-3.5" />}
        {getFileIcon()}
        <span className="text-foreground">{node.name}</span>
      </button>
      {node.type === "folder" && isOpen && node.children && (
        <div>
          {node.children.map((child) => (
            <FileTreeNode key={child.name} node={child} onFileSelect={onFileSelect} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  )
}
