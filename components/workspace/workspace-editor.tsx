"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  Play,
  Save,
  Download,
  Upload,
  Settings,
  Terminal,
  FileCode,
  FolderOpen,
  Plus,
  X,
  Maximize2,
  Copy,
  RotateCcw,
} from "lucide-react"
import { WorkspaceFileTree } from "./workspace-file-tree"
import { WorkspaceConsole } from "./workspace-console"

const defaultCode = `// Welcome to Sea Code Workspace!
// This is your personal coding sandbox.

function greet(name) {
  return \`Hello, \${name}! Welcome to Sea Code Academy.\`;
}

// Try running this code
console.log(greet("Developer"));

// Practice your JavaScript skills here
const numbers = [1, 2, 3, 4, 5];
const doubled = numbers.map(n => n * 2);
console.log("Doubled:", doubled);
`

const htmlTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Project</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="container">
    <h1>Hello, World!</h1>
    <p>Start building your project here.</p>
  </div>
  <script src="script.js"></script>
</body>
</html>
`

const cssTemplate = `* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Inter', sans-serif;
  background: linear-gradient(135deg, #0c1929 0%, #1a3a5c 100%);
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.container {
  text-align: center;
  color: white;
}

h1 {
  font-size: 3rem;
  margin-bottom: 1rem;
  color: #22d3ee;
}

p {
  font-size: 1.25rem;
  opacity: 0.8;
}
`

interface OpenFile {
  id: string
  name: string
  language: string
  content: string
}

export function WorkspaceEditor() {
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([
    { id: "1", name: "script.js", language: "javascript", content: defaultCode },
    { id: "2", name: "index.html", language: "html", content: htmlTemplate },
    { id: "3", name: "style.css", language: "css", content: cssTemplate },
  ])
  const [activeFileId, setActiveFileId] = useState("1")
  const [consoleOutput, setConsoleOutput] = useState<string[]>(["> Ready to run your code..."])
  const [isRunning, setIsRunning] = useState(false)
  const [showFileTree, setShowFileTree] = useState(true)

  const activeFile = openFiles.find((f) => f.id === activeFileId)

  const handleRun = () => {
    setIsRunning(true)
    setConsoleOutput((prev) => [...prev, "> Running code..."])

    setTimeout(() => {
      try {
        const logs: string[] = []
        const mockConsole = {
          log: (...args: unknown[]) => {
            logs.push(args.map((a) => JSON.stringify(a)).join(" "))
          },
        }

        if (activeFile?.language === "javascript") {
          const fn = new Function("console", activeFile.content)
          fn(mockConsole)
          setConsoleOutput((prev) => [...prev, ...logs, "> Execution complete"])
        } else {
          setConsoleOutput((prev) => [...prev, `> Preview updated for ${activeFile?.name}`])
        }
      } catch (error) {
        setConsoleOutput((prev) => [...prev, `Error: ${(error as Error).message}`])
      }
      setIsRunning(false)
    }, 500)
  }

  const handleCloseFile = (id: string) => {
    if (openFiles.length === 1) return
    const newFiles = openFiles.filter((f) => f.id !== id)
    setOpenFiles(newFiles)
    if (activeFileId === id) {
      setActiveFileId(newFiles[0].id)
    }
  }

  const handleCodeChange = (value: string) => {
    setOpenFiles((files) => files.map((f) => (f.id === activeFileId ? { ...f, content: value } : f)))
  }

  const clearConsole = () => {
    setConsoleOutput(["> Console cleared"])
  }

  return (
    <div className="flex h-[calc(100vh-64px)] flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b border-border bg-card/50 px-4 py-2">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setShowFileTree(!showFileTree)} className="h-8 w-8">
            <FolderOpen className="h-4 w-4" />
          </Button>
          <div className="h-4 w-px bg-border" />
          <Button variant="ghost" size="sm" className="gap-2">
            <Plus className="h-4 w-4" />
            New File
          </Button>
          <Button variant="ghost" size="sm" className="gap-2">
            <Upload className="h-4 w-4" />
            Import
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Select defaultValue="javascript">
            <SelectTrigger className="h-8 w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="javascript">JavaScript</SelectItem>
              <SelectItem value="typescript">TypeScript</SelectItem>
              <SelectItem value="html">HTML</SelectItem>
              <SelectItem value="css">CSS</SelectItem>
              <SelectItem value="python">Python</SelectItem>
            </SelectContent>
          </Select>

          <div className="h-4 w-px bg-border" />

          <Button
            onClick={handleRun}
            disabled={isRunning}
            size="sm"
            className="gap-2 bg-chart-3 text-chart-3-foreground hover:bg-chart-3/90"
          >
            <Play className="h-4 w-4" />
            {isRunning ? "Running..." : "Run"}
          </Button>

          <Button variant="outline" size="sm" className="gap-2 bg-transparent">
            <Save className="h-4 w-4" />
            Save
          </Button>

          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Download className="h-4 w-4" />
          </Button>

          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* File Tree Sidebar */}
        {showFileTree && (
          <div className="w-56 border-r border-border bg-card/30">
            <WorkspaceFileTree
              onFileSelect={(file) => {
                const existing = openFiles.find((f) => f.name === file.name)
                if (existing) {
                  setActiveFileId(existing.id)
                } else {
                  const newFile = {
                    id: Date.now().toString(),
                    name: file.name,
                    language: file.language,
                    content: file.content,
                  }
                  setOpenFiles([...openFiles, newFile])
                  setActiveFileId(newFile.id)
                }
              }}
            />
          </div>
        )}

        {/* Editor Area */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* File Tabs */}
          <div className="flex items-center gap-1 border-b border-border bg-background/50 px-2">
            {openFiles.map((file) => (
              <div
                key={file.id}
                className={`group flex cursor-pointer items-center gap-2 border-b-2 px-3 py-2 text-sm transition-colors ${
                  activeFileId === file.id
                    ? "border-primary bg-card/50 text-foreground"
                    : "border-transparent text-muted-foreground hover:bg-card/30 hover:text-foreground"
                }`}
                onClick={() => setActiveFileId(file.id)}
              >
                <FileCode className="h-4 w-4" />
                <span>{file.name}</span>
                {openFiles.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleCloseFile(file.id)
                    }}
                    className="ml-1 rounded p-0.5 opacity-0 transition-opacity hover:bg-secondary group-hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Code Editor */}
          <div className="flex-1 overflow-hidden">
            <div className="relative h-full">
              <div className="absolute right-3 top-3 z-10 flex items-center gap-1">
                <Badge variant="outline" className="text-xs">
                  {activeFile?.language}
                </Badge>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <Maximize2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <textarea
                value={activeFile?.content || ""}
                onChange={(e) => handleCodeChange(e.target.value)}
                className="h-full w-full resize-none bg-[#0d1117] p-4 font-mono text-sm text-foreground focus:outline-none"
                spellCheck={false}
                style={{
                  lineHeight: "1.6",
                  tabSize: 2,
                }}
              />
            </div>
          </div>

          {/* Console Panel */}
          <div className="h-48 border-t border-border bg-card/30">
            <Tabs defaultValue="console" className="h-full flex flex-col">
              <div className="flex items-center justify-between border-b border-border px-2">
                <TabsList className="h-9 bg-transparent">
                  <TabsTrigger value="console" className="gap-2 text-xs">
                    <Terminal className="h-3.5 w-3.5" />
                    Console
                  </TabsTrigger>
                  <TabsTrigger value="output" className="gap-2 text-xs">
                    Output
                  </TabsTrigger>
                  <TabsTrigger value="problems" className="gap-2 text-xs">
                    Problems
                    <Badge variant="secondary" className="h-4 px-1 text-xs">
                      0
                    </Badge>
                  </TabsTrigger>
                </TabsList>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={clearConsole}>
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              </div>
              <TabsContent value="console" className="flex-1 m-0 overflow-hidden">
                <WorkspaceConsole output={consoleOutput} />
              </TabsContent>
              <TabsContent value="output" className="flex-1 m-0 p-3">
                <p className="text-sm text-muted-foreground">No output yet.</p>
              </TabsContent>
              <TabsContent value="problems" className="flex-1 m-0 p-3">
                <p className="text-sm text-muted-foreground">No problems detected.</p>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  )
}
