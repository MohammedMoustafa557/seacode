import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // 1. لو مش عامل لوجين أصلاً، يروح لصفحة الدخول
    if (!user) {
        redirect("/login");
    }

    // 2. هنجيب بيانات المستخدم عشان نعرف الـ Role بتاعه (لو عندك جدول profiles)
    // ⚠️ غير اسم جدول "profiles" واسم عمود "role" بناءً على الداتابيز بتاعتك
    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    // 3. لو هو مش انستركتور (أو أدمن)، نطرده بره الـ Admin ونرجعه للصفحة الرئيسية
    if (profile?.role !== "instructor" && profile?.role !== "admin") {
        redirect("/tournament");
    }

    return <>{children}</>;
}