"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase"; // تأكد انك تستخدم الـ client instance
import { Save, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export function NotesTool() {
    const [content, setContent] = useState("");
    const [saving, setSaving] = useState(false);
    const { toast } = useToast();

    // جلب الملاحظات عند الفتح
    useEffect(() => {
        const fetchNotes = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if(!user) return;

            const { data } = await supabase
                .from("user_notes")
                .select("content")
                .eq("user_id", user.id)
                .single();

            if (data) setContent(data.content || "");
        };
        fetchNotes();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        const { data: { user } } = await supabase.auth.getUser();

        // Upsert (تحديث لو موجود، إنشاء لو جديد)
        if (user) {
            // نبحث هل في نوت موجودة ولا لأ عشان الـ upsert يشتغل صح مع الـ ID
            // للتسهيل هنا سنفترض وجود سجل واحد لكل مستخدم
            const { data: existing } = await supabase.from("user_notes").select('id').eq('user_id', user.id).single();

            const payload = {
                user_id: user.id,
                content: content,
                updated_at: new Date().toISOString()
            };

            if(existing) Object.assign(payload, { id: existing.id });

            await supabase.from("user_notes").upsert(payload);
            toast({ title: "Saved", description: "Your notes are safe." });
        }
        setSaving(false);
    };

    return (
        <div className="h-full flex flex-col bg-yellow-50 dark:bg-zinc-900">
            <div className="p-4 border-b flex justify-between items-center bg-background">
                <h3 className="font-bold">My Scratchpad</h3>
                <button onClick={handleSave} disabled={saving} className="flex items-center text-xs bg-primary text-white px-3 py-1 rounded hover:bg-primary/90">
                    {saving ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Save className="w-3 h-3 mr-1" />}
                    Save
                </button>
            </div>
            <textarea
                className="flex-1 p-6 bg-transparent resize-none focus:outline-none font-mono text-sm leading-relaxed"
                placeholder="Type your ideas here..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
            />
        </div>
    );
}