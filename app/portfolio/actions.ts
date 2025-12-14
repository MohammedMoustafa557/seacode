'use server'

import { createClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"

export async function updateProfile(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    console.error("No user logged in")
    return
  }

  const updates = {
    full_name: formData.get('fullName') as string,
    role: formData.get('role') as string,
    bio: formData.get('bio') as string,

    avatar_url: formData.get('avatar') as string, 
    
    github_url: formData.get('github') as string,
    linkedin_url: formData.get('linkedin') as string,
    website_url: formData.get('website') as string,
    updated_at: new Date().toISOString(),
  }

  console.log("Attempting to update:", updates)

  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', user.id)

  if (error) {
    console.error("Supabase Update Error:", error.message)
    throw new Error(error.message)
  }

  revalidatePath('/portfolio')
}

// دالة addProject زي ما هي ...
export async function addProject(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return

  const newProject = {
    user_id: user.id,
    title: formData.get('title') as string,
    description: formData.get('description') as string,
    image_url: formData.get('image') as string || "/placeholder.svg?key=random",
    tags: (formData.get('tags') as string).split(',').map(tag => tag.trim()),
    github_url: formData.get('github') as string,
    demo_url: formData.get('demo') as string,
    is_featured: formData.get('featured') === 'on',
  }

  await supabase.from('projects').insert(newProject)
  revalidatePath('/portfolio')
}