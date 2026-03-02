"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Bot, X, MessageSquare } from 'lucide-react';

interface AskAiButtonProps {
  questionContext: string;
}

export function AskAiButton({ questionContext }: AskAiButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{role: 'user'|'ai', content: string}[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const toggleSidebar = () => setIsOpen(!isOpen);

  const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!input.trim() || isLoading) return;

      const userMsg = input;
      setInput('');
      setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
      setIsLoading(true);

      try {
          // Sending the questionContext along with the messages to the backend for context.
          const res = await fetch('/api/chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  messages: [...messages, { role: 'user', content: userMsg }],
                  context: questionContext
              })
          });

          if (!res.ok) throw new Error("Failed to fetch");

          const data = await res.json();
          // The API expects to return a structure like { action: 'chat', reply: '...' }
          setMessages(prev => [...prev, { role: 'ai', content: data.reply || data.message || "عذرًا، لم أتمكن من الإجابة." }]);
      } catch (err) {
          console.error(err);
          setMessages(prev => [...prev, { role: 'ai', content: "An error occurred while fetching the response." }]);
      } finally {
          setIsLoading(false);
      }
  };

  return (
    <>
      <Button
        onClick={toggleSidebar}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50 flex items-center justify-center p-0 hover:scale-105 transition-transform"
        aria-label="Ask AI"
      >
        <Bot size={28} />
      </Button>

      {isOpen && (
        <div className="fixed inset-y-0 right-0 w-80 sm:w-96 bg-background border-l shadow-xl z-50 flex flex-col animate-in slide-in-from-right duration-300">
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="font-semibold flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              Ask AI Assistant
            </h2>
            <Button variant="ghost" size="icon" onClick={toggleSidebar}>
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-4">
             {messages.length === 0 && (
                <div className="text-sm text-muted-foreground text-center mt-10 space-y-2">
                    <MessageSquare className="h-8 w-8 mx-auto opacity-50" />
                    <p>أنا المساعد الذكي، يمكنني شرح تفاصيل هذا الحل أو الإجابة على أي سؤال متعلق به.</p>
                </div>
             )}
             {messages.map((msg, i) => (
               <div key={i} className={`flex flex-col max-w-[85%] ${msg.role === 'user' ? 'self-end ml-auto items-end' : 'self-start mr-auto items-start'}`}>
                  <div className={`p-3 rounded-lg text-sm ${msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-tr-none' : 'bg-muted rounded-tl-none'}`}>
                      {msg.content}
                  </div>
               </div>
             ))}
             {isLoading && (
                 <div className="self-start p-3 bg-muted rounded-lg rounded-tl-none text-sm animate-pulse">
                     Thinking...
                 </div>
             )}
          </div>

          <div className="p-4 border-t">
             <form onSubmit={handleSubmit} className="flex gap-2">
                 <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about this solution..."
                    className="flex-1 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    disabled={isLoading}
                 />
                 <Button type="submit" disabled={isLoading} size="icon">
                     <span className="sr-only">Send</span>
                     <MessageSquare className="h-4 w-4" />
                 </Button>
             </form>
          </div>
        </div>
      )}
    </>
  );
}
