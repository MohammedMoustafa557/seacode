import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase" // تأكد إن المسار صح حسب مكان ملف supabase.ts

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const instructorId = searchParams.get("instructorId")
  const status = searchParams.get("status")

  // 1. نبدأ استعلام أساسي
  let query = supabase
    .from('courses')
    .select('*')
    .order('created_at', { ascending: false })

  // 2. تطبيق الفلاتر لو موجودة (Dynamic Filtering)
  if (instructorId) {
    // لاحظ: في الداتابيز اسمها instructor_id
    query = query.eq('instructor_id', instructorId) 
  }
  
  if (status) {
    query = query.eq('status', status)
  }

  // 3. تنفيذ الاستعلام
  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // 4. (خطوة اختيارية) تحويل الأسماء عشان الفرونت إند ميزعلش
  // لأن الداتابيز بترجع snake_case (created_at) والفرونت عايز camelCase (createdAt)
  const courses = data?.map(course => ({
    ...course,
    instructorId: course.instructor_id,
    createdAt: course.created_at,
    introVideoUrl: course.intro_video_url,
    thumbnailUrl: course.thumbnail_url,
    totalStudents: course.total_students
    // باقي الحقول لو هي نفس الاسم مش محتاج تعديل
  }))

  return NextResponse.json({ courses })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()

    // 1. تجهيز البيانات للداتابيز (Mapping)
    // لازم نحول المفاتيح لـ snake_case زي ما عملنا في SQL
    const courseData = {
      title: body.title,
      description: body.description,
      price: body.price,
      instructor_id: body.instructorId, // تحويل مهم
      thumbnail_url: body.thumbnailUrl,
      intro_video_url: body.introVideoUrl,
      level: body.level,
      category: body.category,
      status: 'draft', // الحالة الافتراضية
    }

    // 2. الإدخال في Supabase
    const { data, error } = await supabase
      .from('courses')
      .insert([courseData])
      .select()
      .single() // عشان يرجع لنا الكورس اللي اتعمل

    if (error) throw error

    // 3. نرجع الكورس الجديد للفرونت (مع تعديل الاسم تاني لو تحب)
    const newCourse = {
        ...data,
        instructorId: data.instructor_id,
        createdAt: data.created_at
    }

    return NextResponse.json({ course: newCourse })

  } catch (error: any) {
    console.error('Create Course Error:', error)
    return NextResponse.json(
      { error: "Failed to create course: " + error.message }, 
      { status: 500 }
    )
  }
}