"use client";

import { useState, Dispatch, SetStateAction, useEffect } from "react"; // أضفنا useEffect
import { Play, RotateCcw, Copy, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

interface Language {
  name: string;
  language: string;
  version: string;
  example: string;
}

interface CodeWorkspaceProps {
  code: string;
  setCode: Dispatch<SetStateAction<string>>;
  selectedLanguage: Language;
  onLanguageChange: (langName: string) => void;
  supportedLanguages: Language[];
  onTerminalChange?: (output: string) => void; // إضافة هذا الـ prop للربط مع البوت
}

export function CodeWorkspace({
                                code,
                                setCode,
                                selectedLanguage,
                                onLanguageChange,
                                supportedLanguages,
                                onTerminalChange, // استلام الـ prop
                              }: CodeWorkspaceProps) {
  const [output, setOutput] = useState("");
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // ✅ إضافة useEffect لمزامنة أي تغيير في الـ output مع البوت فوراً
  useEffect(() => {
    if (onTerminalChange) {
      onTerminalChange(output);
    }
  }, [output, onTerminalChange]);

  const handleLanguageChange = (langName: string) => {
    onLanguageChange(langName);
    setOutput("");
  };

  const runCode = async () => {
    setIsLoading(true);

    if (selectedLanguage.language === "html") {
      setOutput(code);
      toast({ title: "HTML rendered successfully" });
      setIsLoading(false);
      return;
    }

    if (selectedLanguage.language === "react-jsx-client") {
      const htmlToRender = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8" />
          <title>React Output</title>
          <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
          <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
          <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
        </head>
        <body>
          <div id="root"></div>
          <script type="text/babel">
            try {
              ${code}
            } catch (e) {
              const root = ReactDOM.createRoot(document.getElementById('root'));
              root.render('<div style="color: red; font-family: monospace; padding: 1rem;"><h2>Runtime Error:</h2><pre>' + e.message + '</pre></div>');
            }
          </script>
        </body>
        </html>
      `;
      setOutput(htmlToRender);
      toast({ title: "React component rendered" });
      setIsLoading(false);
      return;
    }

    setOutput("Executing code...");

    try {
      const response = await fetch("/api/run-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: selectedLanguage.language,
          version: selectedLanguage.version,
          code: code,
        }),
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || "Failed to run code.");
      }

      let executionOutput = "";
      if (result.compile && (result.compile.stderr || result.compile.output)) {
        executionOutput = `Compilation Error:\n${
            result.compile.stderr || result.compile.output
        }`;
        toast({ title: "Compilation Failed", variant: "destructive" });
      }
      else if (result.run.stderr) {
        executionOutput = `Runtime Error:\n${result.run.stderr}`;
        toast({ title: "Runtime Error", variant: "destructive" });
      }
      else {
        executionOutput = result.run.stdout;
        toast({ title: "Code executed successfully" });
      }
      setOutput(executionOutput);
    } catch (error: any) {
      const errorMessage = `Error: ${error.message}`;
      setOutput(errorMessage);
      toast({
        title: "Execution Error",
        description: "Could not connect to the code execution service.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const resetCode = () => {
    setCode(selectedLanguage.example);
    setOutput("");
  };

  const isHtmlMode = selectedLanguage.language === "html";
  const isReactMode = selectedLanguage.language === "react-jsx-client";
  const isIframeMode = isHtmlMode || isReactMode;
  const isError = !isIframeMode && output.toLowerCase().includes("error");

  return (
      <div className="flex h-full flex-col bg-background">
        {/* Editor toolbar */}
        <div className="flex items-center justify-between border-b border-border bg-secondary/50 px-4 py-2">
          <div className="flex items-center gap-2">
            <Select
                value={selectedLanguage.name}
                onValueChange={handleLanguageChange}
            >
              <SelectTrigger className="w-[140px] h-8 text-xs">
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                {supportedLanguages.map((lang: Language) => (
                    <SelectItem
                        key={lang.name}
                        value={lang.name}
                        className="text-xs"
                    >
                      {lang.name}
                    </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={copyCode}>
              {copied ? (
                  <Check className="mr-1 h-4 w-4" />
              ) : (
                  <Copy className="mr-1 h-4 w-4" />
              )}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button variant="ghost" size="sm" onClick={resetCode}>
              <RotateCcw className="mr-1 h-4 w-4" />
              Reset
            </Button>
            <Button size="sm" onClick={runCode} disabled={isLoading}>
              {isLoading ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                  <Play className="mr-1 h-4 w-4" />
              )}
              Run
            </Button>
          </div>
        </div>

        <ResizablePanelGroup direction="vertical" className="flex-1">
          <ResizablePanel defaultSize={70} minSize={20}>
            {/* Code editor area */}
            <div className="h-full overflow-auto">
              <div className="flex min-h-full">
                {/* Line numbers */}
                <div className="select-none border-r border-border bg-muted/30 px-3 py-4 text-right font-mono text-xs text-muted-foreground min-h-full">
                  {code.split("\n").map((_: string, i: number) => (
                      <div key={i}>{i + 1}</div>
                  ))}
                </div>
                {/* Code textarea */}
                <textarea
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="flex-1 resize-none bg-card p-4 font-mono text-sm text-foreground outline-none border-0 focus:ring-0"
                    spellCheck={false}
                />
              </div>
            </div>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={30} minSize={10}>
            {/* Console output */}
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between bg-secondary/50 px-4 py-1 border-b border-border">
              <span className="text-xs font-medium text-muted-foreground">
                Console
              </span>
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => setOutput("")}
                >
                  Clear
                </Button>
              </div>
              <div
                  className={`flex-1 overflow-auto bg-muted/30 font-mono text-sm ${
                      isIframeMode ? "" : "p-4"
                  }`}
              >
                {!output ? (
                    <span className="text-muted-foreground italic select-none p-4 block">
                  // Click "Run" to see the output here...
                </span>
                ) : isIframeMode ? (
                    <iframe
                        srcDoc={output}
                        title="Code Output"
                        sandbox="allow-scripts"
                        className="w-full h-full border-0 bg-white"
                    />
                ) : (
                    <pre
                        className={`whitespace-pre-wrap ${
                            isError ? "text-red-500" : "text-foreground"
                        }`}
                    >
                  {output}
                </pre>
                )}
              </div>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
  );
}