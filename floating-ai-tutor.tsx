"use client";

import { useState } from "react";

interface Message {
    role: "user" | "assistant";
    content: string;
}

export default function FloatingAITutor() {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);

    async function sendMessage() {
        const text = input.trim();
        if (!text || loading) return;

        const updated: Message[] = [...messages, { role: "user", content: text }];
        setMessages(updated);
        setInput("");
        setLoading(true);

        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ messages: updated }),
            });

            const data = await res.json();
            const reply = data.reply || data.action || "No response.";
            setMessages([...updated, { role: "assistant", content: reply }]);
        } catch {
            setMessages([...updated, { role: "assistant", content: "Error connecting to AI. Please try again." }]);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 1000 }}>
            {open && (
                <div style={{
                    width: 340,
                    height: 460,
                    background: "#1e1e2e",
                    borderRadius: 12,
                    display: "flex",
                    flexDirection: "column",
                    overflow: "hidden",
                    boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                    marginBottom: 12,
                }}>
                    <div style={{ padding: "12px 16px", background: "#7c3aed", fontWeight: 600, color: "#fff" }}>
                        SeaCode AI Tutor
                    </div>
                    <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                        {messages.map((m, i) => (
                            <div key={i} style={{
                                alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                                background: m.role === "user" ? "#7c3aed" : "#2e2e3e",
                                color: "#fff",
                                borderRadius: 8,
                                padding: "8px 12px",
                                maxWidth: "80%",
                                fontSize: 13,
                            }}>
                                {m.content}
                            </div>
                        ))}
                        {loading && (
                            <div style={{ alignSelf: "flex-start", color: "#888", fontSize: 13 }}>Thinking...</div>
                        )}
                    </div>
                    <div style={{ display: "flex", borderTop: "1px solid #333" }}>
                        <input
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && sendMessage()}
                            placeholder="Ask anything..."
                            style={{ flex: 1, background: "transparent", border: "none", outline: "none", padding: "10px 12px", color: "#fff", fontSize: 13 }}
                        />
                        <button
                            onClick={sendMessage}
                            disabled={loading}
                            style={{ padding: "0 16px", background: "#7c3aed", color: "#fff", border: "none", cursor: "pointer", fontSize: 18 }}
                        >
                            ↑
                        </button>
                    </div>
                </div>
            )}
            <button
                onClick={() => setOpen(o => !o)}
                style={{
                    width: 52,
                    height: 52,
                    borderRadius: "50%",
                    background: "#7c3aed",
                    border: "none",
                    cursor: "pointer",
                    color: "#fff",
                    fontSize: 24,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 4px 16px rgba(124,58,237,0.5)",
                }}
            >
                {open ? "✕" : "🤖"}
            </button>
        </div>
    );
}
