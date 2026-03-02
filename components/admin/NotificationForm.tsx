"use client"; // 👈 السطر ده هو الحل، بيعرف Next.js إن الملف ده فيه Hooks وتفاعل

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';

// استخدام المتغيرات البيئية لضمان الأمان
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function AdminEventNotification() {
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [eventData, setEventData] = useState({
        title: '',
        description: '',
        targetGroup: 'all',
    });

    const handleUploadAndSend = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            let imageUrl = "";

            // 1. رفع الصورة لـ Supabase Storage
            if (file) {
                const fileExt = file.name.split('.').pop();
                const fileName = `${Date.now()}.${fileExt}`;
                const { data, error: uploadError } = await supabase.storage
                    .from('event-images')
                    .upload(fileName, file);

                if (uploadError) throw uploadError;

                const { data: publicUrl } = supabase.storage
                    .from('event-images')
                    .getPublicUrl(fileName);

                imageUrl = publicUrl.publicUrl;
            }

            // 2. إرسال البيانات للـ API
            const response = await fetch('/api/notifications/manual-event', {
                method: 'POST',
                body: JSON.stringify({ ...eventData, imageUrl }),
                headers: { 'Content-Type': 'application/json' }
            });

            if (!response.ok) throw new Error('Failed to send notification');

            alert("تم إرسال الإشعار بنجاح لجميع الطلاب! 🔔");
            setFile(null);
            (e.target as HTMLFormElement).reset();

        } catch (error: any) {
            console.error(error);
            alert("حدث خطأ: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto p-8 bg-[#0f172a] rounded-2xl border border-blue-500/20 shadow-xl mt-10">
            <div className="flex flex-col items-center mb-8">
                <div className="bg-blue-500/10 p-4 rounded-full mb-4">
                    <span className="text-4xl">📣</span>
                </div>
                <h2 className="text-2xl font-bold text-white">إرسال تنبيه عام</h2>
                <p className="text-slate-400 text-sm">سيتم إرسال إشعار فوري لجميع المشتركين</p>
            </div>

            <form onSubmit={handleUploadAndSend} className="space-y-5">
                <div className="space-y-2">
                    <label className="text-xs font-semibold text-blue-400 uppercase tracking-wider">صورة الحدث (اختياري)</label>
                    <input
                        type="file"
                        accept="image/*"
                        className="w-full text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600/20 file:text-blue-400 hover:file:bg-blue-600/30 cursor-pointer bg-[#1e293b] rounded-xl p-2"
                        onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-xs font-semibold text-blue-400 uppercase tracking-wider">الفئة المستهدفة</label>
                    <select
                        className="w-full bg-[#1e293b] border border-slate-700 rounded-xl p-4 text-white outline-none focus:border-blue-500 transition-all cursor-pointer"
                        onChange={(e) => setEventData({...eventData, targetGroup: e.target.value})}
                    >
                        <option value="all">جميع الطلاب</option>
                        <option value="pro">طلاب الاشتراك الـ Pro</option>
                        <option value="new">الطلاب الجدد فقط</option>
                    </select>
                </div>

                <input
                    type="text"
                    placeholder="عنوان الإشعار (مثلاً: تحدي الأسبوع بدأ! 🏆)"
                    className="w-full bg-[#1e293b] border border-slate-700 rounded-xl p-4 text-white placeholder:text-slate-500 focus:border-blue-500 outline-none transition-all"
                    onChange={(e) => setEventData({...eventData, title: e.target.value})}
                    required
                />

                <textarea
                    placeholder="وصف تفصيلي للحدث..."
                    className="w-full bg-[#1e293b] border border-slate-700 rounded-xl p-4 text-white h-32 outline-none focus:border-blue-500 resize-none"
                    onChange={(e) => setEventData({...eventData, description: e.target.value})}
                    required
                ></textarea>

                <button
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-900/20 transform active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? 'جارٍ المعالجة...' : 'إرسال الإشعار الآن 🚀'}
                </button>
            </form>
        </div>
    );
}