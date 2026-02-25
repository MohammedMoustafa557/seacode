"use client";

import { useState, useEffect } from "react";
import Editor from "@monaco-editor/react";
import { Save, ChevronRight, ChevronLeft, ArrowRightFromLine, Code2, Play, Terminal as TerminalIcon, X, Layout, BrainCircuit, CheckCircle2, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/ui/use-toast";
import { useCode } from "@/components/providers/code-context";
import { executeCode } from "@/utils/code-executor";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface RealIDEProps {
    initialCode?: string;
    onSendMessage?: (msg: string) => void;
}

const getBasicCode = (lang: string) => {
    switch (lang) {
        case "python":
            return "# Welcome to Python\nprint('Hello, SeaCode AI!')\n\n# Try writing a simple loop\nfor i in range(5):\n    print(f'Step: {i}')";
        case "javascript":
            return "// Welcome to JavaScript\nconsole.log('Hello, SeaCode AI!');\n\nfunction greet(name) {\n    return `Welcome, ${name}!`;\n}\n\nconsole.log(greet('Student'));";
        case "typescript":
            return "// Welcome to TypeScript\ninterface User {\n    name: string;\n    id: number;\n}\n\nconst user: User = {\n    name: 'Student',\n    id: 1\n};\n\nconsole.log('User info:', user);";
        case "cpp":
            return "#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << \"Hello, SeaCode AI!\" << endl;\n    return 0;\n}";
        case "java":
            return "public class Main {\n    public static void main(String[] args) {\n        System.out.println(\"Hello, SeaCode AI!\");\n    }\n}";
        case "html":
            return "<!DOCTYPE html>\n<html>\n<head>\n    <title>SeaCode Preview</title>\n    <style>\n        body { font-family: sans-serif; text-align: center; background: #f4f4f9; padding-top: 50px; }\n        .card { background: white; padding: 20px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); display: inline-block; }\n        h1 { color: #2563eb; }\n    </style>\n</head>\n<body>\n    <div class='card'>\n        <h1>Hello from SeaCode AI!</h1>\n        <p>Edit this code to see live changes on the right.</p>\n    </div>\n</body>\n</html>";
        case "css":
            return "/* Basic CSS Starter */\nbody {\n    background-color: #1e1e1e;\n    color: white;\n    display: flex;\n    justify-content: center;\n    align-items: center;\n    height: 100vh;\n    margin: 0;\n}";
        default:
            return "// Start coding here...";
    }
};

export function RealIDE({ initialCode, onSendMessage }: RealIDEProps) {
    const { code, setCode, setSelectedText, language, setLanguage } = useCode();

    const [savedCode, setSavedCode] = useState("// My Safe Space\n// Code here won't be lost");
    const [showSidebar, setShowSidebar] = useState(false);
    const [showTerminal, setShowTerminal] = useState(false);
    const [isPreviewMode, setIsPreviewMode] = useState(false);
    const [output, setOutput] = useState("");
    const [isRunning, setIsRunning] = useState(false);
    const [successFeedback, setSuccessFeedback] = useState<string | null>(null); // ✅ حالة رسالة النجاح
    const { toast } = useToast();

    const languages = [
        { label: "JavaScript", value: "javascript" },
        { label: "TypeScript", value: "typescript" },
        { label: "Python", value: "python" },
        { label: "C++", value: "cpp" },
        { label: "Java", value: "java" },
        { label: "HTML", value: "html" },
        { label: "CSS", value: "css" },
    ];

    useEffect(() => {
        if (initialCode && initialCode !== "// No code provided") {
            setCode(initialCode);
            // إذا استلمنا كوداً جديداً، نصفر رسالة النجاح القديمة
            setSuccessFeedback(null);
        }
    }, [initialCode, setCode]);

    useEffect(() => {
        const fetchSaved = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if(!user) return;
            const { data } = await supabase
                .from('user_snippets')
                .select('code')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle();
            if(data) setSavedCode(data.code);
        };
        fetchSaved();
    }, []);

    const handleRunCode = async () => {
        if (language === "html" || language === "css") {
            setIsPreviewMode(!isPreviewMode);
            setShowTerminal(false);
            return;
        }

        setIsPreviewMode(false);
        setIsRunning(true);
        setShowTerminal(true);
        setSuccessFeedback(null); // نصفر رسالة النجاح عند التشغيل الجديد
        setOutput("Running code... 🚀");
        try {
            const result = await executeCode(language, code);
            setOutput(result);
        } catch (error) {
            setOutput("Error executing code.");
        } finally {
            setIsRunning(false);
        }
    };

    function handleEditorMount(editor: any) {
        editor.onDidChangeCursorSelection((e: any) => {
            const selection = editor.getSelection();
            const model = editor.getModel();
            if (model && selection) {
                const selectedContent = model.getValueInRange(selection);
                setSelectedText(selectedContent);
            }
        });
    }

    const saveSnippet = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if(!user) {
            toast({ title: "Error", description: "You must be logged in to save.", variant: "destructive" });
            return;
        }
        const { error } = await supabase
            .from('user_snippets')
            .insert({ user_id: user.id, code: savedCode, title: 'My Workspace' });

        if (!error) {
            toast({ title: "Saved!", description: "Your safe code is stored securely." });
        } else {
            toast({ title: "Error", description: "Could not save snippet.", variant: "destructive" });
        }
    };

    const copyToSafeZone = () => {
        setSavedCode(code);
        toast({ title: "Copied!", description: "Code moved to Safe Zone." });
    };

    return (
        <div className="h-full flex flex-col bg-[#1e1e1e] text-white overflow-hidden rounded-md shadow-2xl border border-[#333]">

            {/* Top Toolbar */}
            <div className="bg-[#2d2d2d] px-4 py-1.5 flex justify-between items-center border-b border-[#111]">
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 bg-black/30 px-2 py-1 rounded border border-white/5">
                        <Code2 className="w-3.5 h-3.5 text-blue-400" />
                        <select
                            value={language}
                            onChange={(e) => {
                                const newLang = e.target.value;
                                setLanguage(newLang);
                                setIsPreviewMode(false);

                                if (!code || code.trim() === "" || code.startsWith("// Welcome") || code.startsWith("# Welcome") || code.startsWith("<!DOCTYPE") || code.startsWith("#include")) {
                                    setCode(getBasicCode(newLang));
                                }
                            }}
                            className="bg-transparent text-[11px] font-medium text-gray-300 outline-none cursor-pointer"
                        >
                            {languages.map((lang) => (
                                <option key={lang.value} value={lang.value} className="bg-[#2d2d2d]">{lang.label}</option>
                            ))}
                        </select>
                    </div>

                    <Button
                        onClick={handleRunCode}
                        disabled={isRunning}
                        className={cn(
                            "h-7 px-4 text-white text-[11px] font-bold rounded flex items-center gap-2 shadow-lg transition-all active:scale-95",
                            isPreviewMode ? "bg-amber-600 hover:bg-amber-700" : "bg-green-600 hover:bg-green-700"
                        )}
                    >
                        {language === 'html' || language === 'css' ? <Layout className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
                        {language === 'html' || language === 'css' ? (isPreviewMode ? "Close Preview" : "Split Preview") : (isRunning ? "Running..." : "Run Code")}
                    </Button>
                </div>

                <span className="text-[10px] text-gray-500 font-mono hidden md:block uppercase tracking-widest">
                    AI-Multi-Env System
                </span>
            </div>

            <div className="flex-1 flex overflow-hidden relative">

                {/* منطقة المحرر الرئيسية */}
                <div className={cn(
                    "flex flex-col border-r border-gray-700 transition-all duration-500 ease-in-out relative",
                    isPreviewMode && (language === "html" || language === "css") ? "w-1/2" : "w-full"
                )}>
                    {/* Header */}
                    <div className="bg-[#252526] px-4 py-2 text-xs flex justify-between items-center border-b border-[#333]">
                        <div className="flex items-center gap-2">
                            <span className="text-gray-400 font-mono">
                                playground.{language === 'python' ? 'py' : language === 'html' ? 'html' : language === 'cpp' ? 'cpp' : 'js'}
                            </span>
                        </div>

                        <Button variant="ghost" size="sm" className="h-6 text-[10px] bg-white/5" onClick={() => setShowSidebar(!showSidebar)}>
                            {showSidebar ? "Close Safe Zone" : "Safe Zone"}
                        </Button>
                    </div>

                    <div className="flex-1 relative">
                        <Editor
                            height="100%"
                            language={language}
                            value={code}
                            onChange={(val) => setCode(val || "")}
                            onMount={handleEditorMount}
                            theme="vs-dark"
                            options={{
                                minimap: { enabled: false },
                                fontSize: 14,
                                automaticLayout: true,
                                scrollBeyondLastLine: false,
                            }}
                        />

                        {/* Terminal */}
                        <AnimatePresence>
                            {showTerminal && (
                                <motion.div
                                    initial={{ y: 200 }}
                                    animate={{ y: 0 }}
                                    exit={{ y: 200 }}
                                    className="absolute bottom-0 left-0 right-0 h-48 bg-[#181818] border-t border-white/10 flex flex-col z-20"
                                >
                                    <div className="flex items-center justify-between px-4 py-1.5 bg-[#252526] text-[10px] uppercase font-bold text-gray-400">
                                        <div className="flex items-center gap-2"><TerminalIcon className="w-3 h-3 text-green-500" /> Output</div>
                                        <div className="flex items-center gap-2">

                                            {/* ✅ زر التحقق من التحدي (Verify Solution) */}
                                            {output && !output.toLowerCase().includes("error") && !output.toLowerCase().includes("failed") && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => {
                                                        if(onSendMessage) onSendMessage(`Here is my terminal output for the challenge:\n\n\`\`\`\n${output}\n\`\`\`\nPlease verify if my solution is correct.`);
                                                    }}
                                                    className="h-6 px-2 text-[9px] bg-green-500/10 border-green-500/50 text-green-400 hover:bg-green-500 hover:text-white transition-all"
                                                >
                                                    <CheckCircle2 className="w-3 h-3 mr-1" /> Verify Solution
                                                </Button>
                                            )}

                                            {/* ✅ زر تحليل الخطأ الذكي */}
                                            {output && (output.toLowerCase().includes("error") || output.toLowerCase().includes("exception") || output.toLowerCase().includes("failed")) && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => {
                                                        if(onSendMessage) onSendMessage(`I got an error in my ${language} code:\n\n${output}\n\nAnalyze and fix it.`);
                                                    }}
                                                    className="h-6 px-2 text-[9px] bg-red-500/10 border-red-500/50 text-red-400 hover:bg-red-500 hover:text-white"
                                                >
                                                    <BrainCircuit className="w-3 h-3 mr-1" /> Analyze Error
                                                </Button>
                                            )}
                                            <button onClick={() => setShowTerminal(false)} className="hover:text-white transition-colors">
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex-1 p-4 font-mono text-sm overflow-auto no-scrollbar select-text bg-black/30">
                                        <pre className={cn(
                                            "mb-2 transition-colors",
                                            output.toLowerCase().includes("error") ? "text-red-400" : "text-green-400"
                                        )}>
                                            {output || "> Ready..."}
                                        </pre>

                                        {/* ✅ عرض رسالة النجاح من الذكاء الاصطناعي داخل الـ Terminal */}
                                        <AnimatePresence>
                                            {initialCode?.includes("Solved Successfully") && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className="mt-4 p-3 bg-green-500/20 border border-green-500/50 rounded-lg flex items-start gap-3 shadow-lg shadow-green-500/10"
                                                >
                                                    <div className="bg-green-500 p-1.5 rounded-full shadow-lg">
                                                        <Trophy className="w-4 h-4 text-white" />
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-green-400 font-bold text-xs uppercase tracking-wider">Challenge Mastered!</span>
                                                        <p className="text-gray-300 text-[11px] leading-relaxed mt-1">
                                                            Your solution is perfect. You've successfully implemented the logic. Ready for the next one?
                                                        </p>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* ✅ وضع العرض المنقسم لـ HTML/CSS */}
                <AnimatePresence>
                    {isPreviewMode && (language === "html" || language === "css") && (
                        <motion.div
                            initial={{ x: "100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "100%" }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="w-1/2 bg-white flex flex-col border-l border-gray-800 z-10"
                        >
                            <div className="bg-[#2d2d2d] p-2 flex justify-between items-center border-b border-gray-700">
                                <span className="text-[10px] text-white uppercase font-bold px-2 tracking-tighter">Live Browser</span>
                                <Button variant="ghost" size="sm" onClick={() => setIsPreviewMode(false)} className="h-6 w-6 p-0 hover:bg-red-500 text-white">
                                    <X className="w-4 h-4" />
                                </Button>
                            </div>
                            <iframe title="preview" className="flex-1 w-full border-none bg-white" srcDoc={code} />
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Safe Zone Sidebar */}
                {showSidebar && (
                    <div className={cn(
                        "flex flex-col border-l border-gray-800 bg-[#1e1e1e] transition-all duration-300 shadow-2xl z-30",
                        isPreviewMode ? "fixed right-0 top-12 bottom-0 w-[30%]" : "w-[40%]"
                    )}>
                        <div className="bg-[#2d2d2d] px-4 py-2 text-xs flex justify-between items-center border-b border-gray-700 h-[37px]">
                            <span className="text-green-400 font-bold flex items-center gap-1">🔒 Safe Zone</span>
                            <div className="flex gap-1">
                                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={copyToSafeZone}><ArrowRightFromLine className="w-3.5 h-3.5" /></Button>
                                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={saveSnippet}><Save className="w-3.5 h-3.5" /></Button>
                                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setShowSidebar(false)}><X className="w-3.5 h-3.5" /></Button>
                            </div>
                        </div>
                        <Editor
                            height="100%"
                            language={language}
                            value={savedCode}
                            onChange={(val) => setSavedCode(val || "")}
                            theme="vs-dark"
                            options={{ minimap: { enabled: false }, fontSize: 13, lineNumbers: "off" }}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}