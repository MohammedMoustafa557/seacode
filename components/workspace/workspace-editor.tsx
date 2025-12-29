"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { WorkspaceChat } from "./workspace-chat"
import { MessageSquare } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { WorkspaceVoice } from "./workspace-voice"
import { supabase } from "@/lib/supabase"
import Editor, { loader, OnMount } from "@monaco-editor/react"
import {
  Play, Save, Download, Upload, Settings, Terminal, FileCode, FolderOpen,
  Plus, X, Maximize2, Copy, RotateCcw, Loader2, Pencil, Eye, Globe
} from "lucide-react"
import { WorkspaceFileTree } from "./workspace-file-tree"
import { WorkspaceConsole } from "./workspace-console"
import { toast } from "sonner"

loader.config({ paths: { vs: "https://cdn.jsdelivr.net/npm/monaco-editor@0.43.0/min/vs" } });

const defaultCode = `// Welcome to Sea Code Workspace!
console.log("Hello Developer!");
`

interface OpenFile {
  id: string
  name: string
  language: string
  content: string
}

interface WorkspaceEditorProps {
  roomId: string;
}

export function WorkspaceEditor({ roomId }: WorkspaceEditorProps) {
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([])
  const [activeFileId, setActiveFileId] = useState<string>("")
  const [allFiles, setAllFiles] = useState<OpenFile[]>([])
  const [consoleOutput, setConsoleOutput] = useState<string[]>(["> Ready to run your code..."])
  const [isRunning, setIsRunning] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [showFileTree, setShowFileTree] = useState(true)
  const [isLoadingFiles, setIsLoadingFiles] = useState(true)
  const [webPreviewContent, setWebPreviewContent] = useState<string>("")
  const [activeBottomTab, setActiveBottomTab] = useState("console")
  const [showChat, setShowChat] = useState(false)
  const [currentUser, setCurrentUser] = useState<{ id: string, name: string }>({ id: "", name: "" })

  // ✅ مراجع هامة للتحكم
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const decorationsRef = useRef<string[]>([]);
  // ✅ هذا المتغير يمنع الحلقة المفرغة أثناء الكتابة سوياً
  const isRemoteUpdate = useRef(false);

  const activeFile = openFiles.find((f) => f.id === activeFileId)
  const showChatRef = useRef(showChat);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const name = user.user_metadata?.full_name || user.email?.split('@')[0] || "User";
        setCurrentUser({ id: user.id, name: name });
      }
    };
    getUser();
  }, []);

  // 2. جلب الملفات
// 2. جلب الملفات (معدلة لتوحيد الـ ID)
  const fetchFiles = async () => {
    setIsLoadingFiles(true);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      setConsoleOutput(prev => [...prev, "> Please login to view your files."]);
      setIsLoadingFiles(false);
      return;
    }

    // هنجيب الملفات عادي
    const { data, error } = await supabase
        .from('workspace_files')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

    // ✅ التريكاية هنا:
    // لو مفيش ملفات، هنعمل ملف وهمي بـ ID موحد معتمد على اسم الغرفة
    // بكده أي حد في نفس الغرفة هيكون عنده نفس الـ ID ده
    const sharedScriptId = `shared-script-${roomId}`;

    if (data && data.length > 0) {
      const mappedFiles = data.map(f => ({
        id: f.id,
        name: f.file_name,
        language: f.language,
        content: f.content
      }));
      setAllFiles(mappedFiles);

      // لو عندك ملفات قديمة، افتح أول واحد
      if (openFiles.length === 0) {
        setOpenFiles([mappedFiles[0]]);
        setActiveFileId(mappedFiles[0].id);
      }
    } else {
      // ✅ إنشاء الملف الموحد
      const defaultFile = {
        id: sharedScriptId, // 👈 ده السر! الـ ID بقى موحد للكل
        name: "script.js",
        language: "javascript",
        content: defaultCode
      };

      setOpenFiles([defaultFile]);
      setActiveFileId(sharedScriptId);

      // وتحديث القائمة الجانبية كمان
      setAllFiles([defaultFile]);
    }
    setIsLoadingFiles(false);
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  // ✅ 3. إصلاح الكونسول (هذا الجزء كان مفقوداً)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // نتأكد أن الرسالة قادمة من الـ Iframe الخاص بنا
      if (event.data && event.data.type === 'log') {
        setConsoleOutput(prev => [...prev, `[Web]: ${event.data.message}`]);
      }
      if (event.data && event.data.type === 'error') {
        setConsoleOutput(prev => [...prev, `[Error]: ${event.data.message}`]);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // ✅ 4. منطق التزامن اللحظي (Live Share) المعدل
  useEffect(() => {
    if (!currentUser.id || !roomId) return;

    const channel = supabase.channel(roomId, {
      config: { broadcast: { self: false } }
    });

    channel
        .on('broadcast', { event: 'cursor-move' }, ({ payload }) => {
          if (payload.fileId === activeFileId && editorRef.current && monacoRef.current) {
            const newDecorations = [
              {
                range: new monacoRef.current.Range(payload.lineNumber, payload.column, payload.lineNumber, payload.column),
                options: {
                  className: 'remote-cursor',
                  after: { content: payload.username, inlineClassName: 'remote-cursor-label' }
                }
              }
            ];
            decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, newDecorations);
          }
        })
        .on('broadcast', { event: 'code-change' }, ({ payload }) => {

          // ✅ التعديل: بنقبل التحديث لو الـ ID مطابق، أو لو الملف اسمه script.js
          // ده هيضمن ان لو الـ IDs اختلفت، الاسم يلحقنا
          const isTargetFile = payload.fileId === activeFileId || (payload.fileId.startsWith('shared-script-'));

          if (isTargetFile && editorRef.current) {
            const currentVal = editorRef.current.getValue();
            if (currentVal !== payload.content) {

              isRemoteUpdate.current = true; // منع الـ Loop

              const fullRange = editorRef.current.getModel().getFullModelRange();
              editorRef.current.executeEdits('remote', [{
                range: fullRange,
                text: payload.content,
                forceMoveMarkers: true
              }]);

              isRemoteUpdate.current = false;

              // تحديث الـ State
              setOpenFiles((files) => files.map((f) => (f.id === activeFileId ? { ...f, content: payload.content } : f)));
            }
          }
        })
        .subscribe();

    return () => {
      supabase.removeChannel(channel);
    }
  }, [activeFileId, currentUser.id, roomId]);

  // ✅ 5. ربط أحداث المحرر (Send Events)
  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    // إرسال الماوس
    editor.onDidChangeCursorPosition((e) => {
      if (activeFileId) {
        supabase.channel(roomId).send({
          type: 'broadcast',
          event: 'cursor-move',
          payload: {
            fileId: activeFileId,
            username: currentUser.name,
            lineNumber: e.position.lineNumber,
            column: e.position.column
          }
        });
      }
    });

    // إرسال الكود
    editor.onDidChangeModelContent((e) => {
      // ✅ نتحقق: هل التعديل مني أنا؟ أم قادم من السيرفر؟
      // إذا كان isRemoteUpdate = true، فهذا يعني أننا استقبلنا كود، فلا نرسله مرة أخرى
      if (isRemoteUpdate.current) return;

      const content = editor.getValue();

      // تحديث محلي
      setOpenFiles((files) => files.map((f) => (f.id === activeFileId ? { ...f, content: content } : f)));

      // إرسال للآخرين
      if (activeFileId) {
        supabase.channel(roomId).send({
          type: 'broadcast',
          event: 'code-change',
          payload: {
            fileId: activeFileId,
            content: content
          }
        });
      }
    });
  };

  // --- دوال التشغيل والمساعدات ---

  const generateWebPreview = () => {
    const currentFiles = allFiles.map(f => {
      const openVersion = openFiles.find(op => op.id === f.id);
      return openVersion ? openVersion : f;
    });

    const htmlFile = currentFiles.find(f => f.name.endsWith('.html'))?.content || "<h1>No HTML file found</h1>";
    const cssFile = currentFiles.find(f => f.name.endsWith('.css'))?.content || "";
    const jsFile = currentFiles.find(f => f.name.endsWith('.js'))?.content || "";

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <style>${cssFile}</style>
        </head>
        <body>
          ${htmlFile}
          <script>
            // التقاط الأخطاء وإرسالها للأب
            window.onerror = function(message) { 
                window.parent.postMessage({ type: 'error', message: message }, '*'); 
            };
            // التقاط الكونسول وإرساله للأب
            const originalLog = console.log;
            console.log = function(...args) {
                originalLog.apply(console, args);
                // نحول الأوبجكت لنص عشان نقدر نشوفه
                const safeArgs = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : arg)).join(' ');
                window.parent.postMessage({ type: 'log', message: safeArgs }, '*');
            };
            ${jsFile}
          </script>
        </body>
      </html>
    `;
  };

  // تحديث المعاينة الحية
  useEffect(() => {
    if (activeBottomTab === 'preview') {
      const timer = setTimeout(() => {
        const previewCode = generateWebPreview();
        setWebPreviewContent(previewCode);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [openFiles, activeBottomTab]);


  const handleRun = async () => {
    if (!activeFile) return;
    setIsRunning(true);
    setConsoleOutput((prev) => [...prev, `> Processing ${activeFile.language}...`]);

    // للويب (HTML/JS/CSS)
    if (activeFile.language === "html" || activeFile.language === "css" || activeFile.language === "javascript") {
      const previewCode = generateWebPreview();
      setWebPreviewContent(previewCode);
      setActiveBottomTab("preview");
      setConsoleOutput((prev) => [...prev, "> Preview started... Check logs here."]);
      setIsRunning(false);
      return;
    }

    // لباقي اللغات (Python, C++, etc)
    try {
      const response = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: activeFile.language,
          code: activeFile.content,
        }),
      });
      const data = await response.json();
      const lines = data.output.split("\n");
      setConsoleOutput((prev) => [...prev, ...lines, "> Execution complete"]);
      setActiveBottomTab("console");
    } catch (error) {
      setConsoleOutput((prev) => [...prev, `Error: ${(error as Error).message}`]);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSave = async () => {
    if (!activeFile) return;
    setIsSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setConsoleOutput(prev => [...prev, "Error: Login required."]);
        return;
      }
      const isNewFile = activeFile.id.startsWith("new_") || activeFile.id.length < 10;
      const { data, error } = await supabase
          .from('workspace_files')
          .upsert({
            ...(isNewFile ? {} : { id: activeFile.id }),
            user_id: user.id,
            file_name: activeFile.name,
            language: activeFile.language,
            content: activeFile.content,
            updated_at: new Date().toISOString()
          })
          .select()
          .single();

      if (error) throw error;
      toast.success("Saved!");
      setConsoleOutput(prev => [...prev, `> Saved ${activeFile.name}`]);

      if (data) {
        const savedFile = { id: data.id, name: data.file_name, language: data.language, content: data.content };
        setOpenFiles(prev => prev.map(f => f.id === activeFile.id ? savedFile : f));
        setActiveFileId(data.id);
        fetchFiles();
      }
    } catch (error: any) {
      setConsoleOutput(prev => [...prev, `Error saving: ${error.message}`]);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownload = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = activeFile.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleLanguageChange = (value: string) => {
    if (!activeFile) return;
    setOpenFiles((files) =>
        files.map((f) => (f.id === activeFileId ? { ...f, language: value } : f))
    );
  }

  const handleRename = (newName: string) => {
    if (!activeFile) return;
    setOpenFiles((files) =>
        files.map((f) => (f.id === activeFileId ? { ...f, name: newName } : f))
    );
  }
  const handleNewMessage = () => {
    if (!showChatRef.current) {
      setUnreadMessages(prev => prev + 1)
    }
  }

  const toggleChat = () => {
    if (!showChat) {
      setUnreadMessages(0) // تصفير العداد عند الفتح
    }
    setShowChat(!showChat)
  }

  const handleNewFile = () => {
    const newId = `new_${Date.now()}`;
    const newFile = { id: newId, name: "untitled.js", language: "javascript", content: "" };
    setOpenFiles([...openFiles, newFile]);
    setActiveFileId(newId);
  }

  const handleCloseFile = (id: string) => {
    if (openFiles.length === 1) return
    const newFiles = openFiles.filter((f) => f.id !== id)
    setOpenFiles(newFiles)
    if (activeFileId === id) setActiveFileId(newFiles[0].id)
  }

  const clearConsole = () => setConsoleOutput(["> Console cleared"]);

  return (
      <div className="flex h-[calc(100vh-64px)] flex-col">
        {/* Toolbar */}
        <div className="flex items-center justify-between border-b border-border bg-card/50 px-4 py-2">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setShowFileTree(!showFileTree)} className="h-8 w-8">
              <FolderOpen className="h-4 w-4" />
            </Button>

            {activeFile && (
                <div className="flex items-center bg-background rounded-md border border-input h-8 px-2 w-48">
                  <input
                      type="text"
                      value={activeFile.name}
                      onChange={(e) => handleRename(e.target.value)}
                      className="bg-transparent border-none outline-none text-sm w-full text-foreground placeholder:text-muted-foreground"
                      placeholder="File Name"
                  />
                  <Pencil className="h-3 w-3 text-muted-foreground ml-2" />
                </div>
            )}

            <div className="h-4 w-px bg-border mx-2" />
            <Button variant="ghost" size="sm" className="gap-2" onClick={handleNewFile}>
              <Plus className="h-4 w-4" /> New
            </Button>
            <Button variant="ghost" size="sm" className="gap-2">
              <Upload className="h-4 w-4" /> Import
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Select value={activeFile?.language} onValueChange={handleLanguageChange}>
              <SelectTrigger className="h-8 w-32">
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="javascript">JavaScript</SelectItem>
                <SelectItem value="html">HTML</SelectItem>
                <SelectItem value="css">CSS</SelectItem>
                <SelectItem value="python">Python</SelectItem>
                <SelectItem value="cpp">C++</SelectItem>
                <SelectItem value="java">Java</SelectItem>
              </SelectContent>
            </Select>

            <div className="h-4 w-px bg-border" />

            <Button onClick={handleRun} disabled={isRunning} size="sm" className="gap-2 bg-chart-3 text-chart-3-foreground hover:bg-chart-3/90">
              {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {isRunning ? "Running..." : "Run"}
            </Button>

            <Button onClick={handleSave} disabled={isSaving} variant="outline" size="sm" className="gap-2 bg-transparent">
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save
            </Button>

            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleDownload} title="Download File">
              <Download className="h-4 w-4" />
            </Button>
            <Button
                variant={showChat ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8 relative"
                onClick={toggleChat}
                title="Toggle Chat"
            >
              <MessageSquare className="h-4 w-4" />
              {unreadMessages > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] text-white animate-bounce">
                    {unreadMessages}
                  </span>
              )}
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8"><Settings className="h-4 w-4" /></Button>

            {currentUser.name && (
                <WorkspaceVoice
                    roomId={roomId}
                    username={currentUser.name}
                />
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* File Tree */}
          {showFileTree && (
              <div className="w-56 border-r border-border bg-card/30">
                <div className="p-2">
                  <div className="mb-2 px-2 text-xs font-semibold uppercase text-muted-foreground">Explorer</div>
                  {isLoadingFiles ? (
                      <div className="flex justify-center p-4"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
                  ) : (
                      <WorkspaceFileTree
                          files={allFiles}
                          onFileSelect={(file) => {
                            const existing = openFiles.find((f) => f.id === file.id)
                            if (existing) setActiveFileId(existing.id)
                            else { setOpenFiles([...openFiles, file]); setActiveFileId(file.id); }
                          }}
                      />
                  )}
                </div>
              </div>
          )}

          {/* Editor Area */}
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex items-center gap-1 border-b border-border bg-background/50 px-2 overflow-x-auto h-10">
              {openFiles.map((file) => (
                  <div
                      key={file.id}
                      className={`group flex cursor-pointer items-center gap-2 border-b-2 px-3 py-2 text-sm transition-colors whitespace-nowrap h-full ${
                          activeFileId === file.id
                              ? "border-primary bg-card/50 text-foreground"
                              : "border-transparent text-muted-foreground hover:bg-card/30 hover:text-foreground"
                      }`}
                      onClick={() => setActiveFileId(file.id)}
                  >
                    <FileCode className="h-4 w-4" />
                    <span>{file.name}</span>
                    <button
                        onClick={(e) => { e.stopPropagation(); handleCloseFile(file.id); }}
                        className="ml-1 rounded p-0.5 opacity-0 transition-opacity hover:bg-secondary group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
              ))}
            </div>

            <div className="flex-1 overflow-hidden relative bg-[#1e1e1e]">
              {activeFile ? (
                  <Editor
                      height="100%"
                      theme="vs-dark"
                      language={activeFile.language === "cpp" ? "cpp" : activeFile.language}
                      value={activeFile.content}
                      // 🚫 إزالة onChange من هنا لأننا استخدمنا onDidChangeModelContent في handleEditorMount
                      onMount={handleEditorMount}
                      options={{
                        minimap: { enabled: true },
                        fontSize: 14,
                        automaticLayout: true,
                        tabSize: 2,
                        fontFamily: "'Fira Code', monospace",
                        fontLigatures: true,
                      }}
                  />
              ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">Select a file</div>
              )}
            </div>

            <div className={`border-t border-border bg-card/30 transition-all duration-300 ${activeBottomTab === "preview" ? "h-[50%]" : "h-48"}`}>
              <Tabs value={activeBottomTab} onValueChange={setActiveBottomTab} className="h-full flex flex-col">
                <div className="flex items-center justify-between border-b border-border px-2 min-h-[36px]">
                  <TabsList className="h-8 bg-transparent">
                    <TabsTrigger value="console" className="gap-2 text-xs"><Terminal className="h-3.5 w-3.5" /> Console</TabsTrigger>
                    <TabsTrigger value="preview" className="gap-2 text-xs"><Globe className="h-3.5 w-3.5" /> Web Preview</TabsTrigger>
                    <TabsTrigger value="output" className="gap-2 text-xs">Output</TabsTrigger>
                  </TabsList>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={clearConsole}><RotateCcw className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>

                <TabsContent value="console" className="flex-1 m-0 overflow-hidden">
                  <WorkspaceConsole output={consoleOutput} />
                </TabsContent>

                <TabsContent value="preview" className="flex-1 m-0 p-0 bg-white relative">
                  {webPreviewContent ? (
                      <iframe
                          srcDoc={webPreviewContent}
                          className="w-full h-full border-none"
                          title="Live Preview"
                          sandbox="allow-scripts"
                      />
                  ) : (
                      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                        <Eye className="h-8 w-8 mb-2 opacity-50" />
                        <p>Switch to HTML/CSS/JS file to start preview.</p>
                      </div>
                  )}
                </TabsContent>

                <TabsContent value="output" className="flex-1 m-0 p-3">
                  <p className="text-sm text-muted-foreground">No output yet.</p>
                </TabsContent>
              </Tabs>
            </div>
          </div>

          {/* Chat Sidebar */}
          <div className={`${showChat ? "flex" : "hidden"} border-l border-border`}>
            <WorkspaceChat
                roomId={roomId}
                userId={currentUser.id}
                username={currentUser.name}
                onNewMessage={handleNewMessage} // تمرير دالة التنبيه
            />
          </div>
        </div>
      </div>
  )
}