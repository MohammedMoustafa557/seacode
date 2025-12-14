import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET() {
  try {
    // 1. جلب عدد المستخدمين
    const { count: totalUsers } = await supabase.from("users").select("*", { count: "exact", head: true })
    
    // 2. جلب عدد الطلاب
    const { count: totalStudents } = await supabase
      .from("users")
      .select("*", { count: "exact", head: true })
      .eq("role", "student")

    // 3. جلب عدد المدربين
    const { count: totalInstructors } = await supabase
      .from("users")
      .select("*", { count: "exact", head: true })
      .eq("role", "instructor")

    // 4. جلب عدد الكورسات
    const { count: totalCourses } = await supabase.from("courses").select("*", { count: "exact", head: true })

    // بيانات وهمية للرسم البياني مؤقتاً حتى نجمع بيانات حقيقية كافية
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
    const monthlyRevenue = months.map((month) => ({
      month,
      revenue: Math.floor(Math.random() * 5000) + 1000,
    }))
    
    const enrollmentsByMonth = months.map((month) => ({
      month,
      count: Math.floor(Math.random() * 100) + 10,
    }))

    return NextResponse.json({
      totalUsers: totalUsers || 0,
      totalStudents: totalStudents || 0,
      totalInstructors: totalInstructors || 0,
      totalCourses: totalCourses || 0,
      totalRevenue: 15000, // رقم ثابت مؤقتاً
      monthlyRevenue,
      enrollmentsByMonth,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}