'use server'

import { createClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"

// ----------------------------------------------------------------------
// 1. تحديث البروفايل (Profile Update)
// ----------------------------------------------------------------------
export async function updateProfile(formData: FormData) {
  const supabase = await createClient()

  // التأكد من المستخدم
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    console.error("❌ Auth Error in updateProfile:", authError)
    throw new Error("Must be logged in to update profile")
  }

  // تجهيز البيانات
  const updates = {
    id: user.id, // مهم جداً عشان الـ Upsert
    full_name: formData.get('fullName') as string,
    role: formData.get('role') as string,
    bio: formData.get('bio') as string,
    avatar_url: formData.get('avatar') as string,
    github_url: formData.get('github') as string,
    linkedin_url: formData.get('linkedin') as string,
    website_url: formData.get('website') as string,
    email: user.email, // ضمان وجود الايميل
    updated_at: new Date().toISOString(),
  }

  console.log("🔄 Attempting to update profile for:", user.id)

  // استخدام upsert بدلاً من update
  const { error } = await supabase
      .from('profiles')
      .upsert(updates)
      .select()

  if (error) {
    console.error("🔥 Supabase Update Error:", error.message)
    throw new Error(`Failed to update profile: ${error.message}`)
  }

  revalidatePath('/portfolio')
}

// ----------------------------------------------------------------------
// 2. إضافة مشروع جديد (Add Project)
// ----------------------------------------------------------------------
export async function addProject(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    throw new Error("You must be logged in to add a project.")
  }

  // 🔥 خطوة الأمان: التأكد أن المستخدم له بروفايل قبل إضافة المشروع
  const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .single()

  if (!profile) {
    console.log("⚠️ User has no profile! Creating one automatically...")
    await supabase.from('profiles').insert({
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || "Student",
      role: "Student"
    })
  }

  // تجهيز بيانات المشروع
  const newProject = {
    user_id: user.id,
    title: formData.get('title') as string,
    description: formData.get('description') as string,
    // لاحظ: في الفورم الاسم image لكن في الداتابيز image_url
    image_url: formData.get('image') as string || "/placeholder.svg?key=random",
    // تحويل النص إلى مصفوفة
    tags: (formData.get('tags') as string)?.split(',').map(tag => tag.trim()).filter(Boolean) || [],
    github_url: formData.get('github') as string,
    demo_url: formData.get('demo') as string,
    is_featured: formData.get('featured') === 'on',
  }

  const { error } = await supabase
      .from('projects')
      .insert(newProject)

  if (error) {
    console.error("🔥 Error adding project:", error.message)
    throw new Error(`Failed to add project: ${error.message}`)
  }

  revalidatePath('/portfolio')
}

// ----------------------------------------------------------------------
// 3. تعديل مشروع موجود (Update Project) - ✅ جديد
// ----------------------------------------------------------------------
export async function updateProject(formData: FormData) {
  const supabase = await createClient()

  // التحقق من المستخدم
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized");

  const projectId = formData.get("id") as string;

  const updates = {
    title: formData.get("title") as string,
    description: formData.get("description") as string,
    image_url: formData.get("image") as string,
    github_url: formData.get("github") as string,
    demo_url: formData.get("demo") as string,
    is_featured: formData.get("featured") === "on",
    tags: (formData.get("tags") as string)?.split(",").map((t) => t.trim()).filter(Boolean),
    updated_at: new Date().toISOString(),
  };

  // التعديل مع التأكد أن المشروع يخص المستخدم الحالي (RLS هيحميك برضه بس زيادة أمان)
  const { error } = await supabase
      .from("projects")
      .update(updates)
      .eq("id", projectId)
      .eq("user_id", user.id); // أمان إضافي: التأكد أن المستخدم هو صاحب المشروع

  if (error) {
    console.error("🔥 Error updating project:", error.message)
    throw new Error(`Failed to update project: ${error.message}`)
  }

  revalidatePath("/portfolio");
}

// ----------------------------------------------------------------------
// 4. حذف مشروع (Delete Project) - ✅ جديد
// ----------------------------------------------------------------------
export async function deleteProject(projectId: string) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized");

  const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", projectId)
      .eq("user_id", user.id); // أمان إضافي

  if (error) {
    console.error("🔥 Error deleting project:", error.message)
    throw new Error(`Failed to delete project: ${error.message}`)
  }

  revalidatePath("/portfolio");
}