'use server'

import { createClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"


export async function updateProfileSettings(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error("User not authenticated")

  const socialLinks = {
    github: formData.get('github'),
    linkedin: formData.get('linkedin'),
    website: formData.get('website'),
  }

  const profileData = {
    id: user.id, // ضروري جداً للـ Upsert
    full_name: `${formData.get('firstName')} ${formData.get('lastName')}`,
    username: formData.get('username'),
    bio: formData.get('bio'),
    country: formData.get('country'),
    social_links: socialLinks,
    updated_at: new Date().toISOString(),
  }

  console.log("Saving profile data:", profileData)

  // نستخدم upsert بدلاً من update
  const { error } = await supabase
    .from('profiles')
    .upsert(profileData) 

  if (error) {
    console.error("Supabase Error:", error)
    throw new Error(error.message)
  }

  revalidatePath('/settings')
}
// دالة تحديث الباسورد (كما هي)
export async function updatePassword(formData: FormData) {
  const supabase = await createClient()
  const password = formData.get('newPassword') as string
  const confirmPassword = formData.get('confirmPassword') as string

  if (password !== confirmPassword) throw new Error("Passwords do not match")
  if (password.length < 6) throw new Error("Password must be at least 6 characters")

  const { error } = await supabase.auth.updateUser({ password })

  if (error) {
    console.error("Password Update Error:", error)
    throw new Error(error.message)
  }

  revalidatePath('/settings')
}