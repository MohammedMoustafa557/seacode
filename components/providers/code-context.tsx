"use client";

import React, { createContext, useContext, useState } from 'react';

interface CodeContextType {
    code: string;
    setCode: (code: string) => void;
    language: string;
    setLanguage: (lang: string) => void;
    selectedText: string;
    setSelectedText: (text: string) => void;
}

const CodeContext = createContext<CodeContextType | undefined>(undefined);

export function CodeProvider({ children }: { children: React.ReactNode }) {
    const [code, setCode] = useState(`// Welcome to SeaCode IDE\n// Start coding here...\n\nfunction hello() {\n  console.log("Hello SeaCode!");\n}`);
    const [selectedText, setSelectedText] = useState("");
    const [language, setLanguage] = useState("javascript");

    return (
        <CodeContext.Provider
            value={{
                code,
                setCode,
                language,
                setLanguage,
                selectedText,
                setSelectedText
            }}
        >
            {children}
        </CodeContext.Provider>
    );
}

export function useCode() {
    const context = useContext(CodeContext);
    if (context === undefined) {
        throw new Error('useCode must be used within a CodeProvider');
    }
    return context;
}