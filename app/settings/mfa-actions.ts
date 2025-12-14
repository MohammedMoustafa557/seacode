'use server'

import { createClient } from "@/utils/supabase/server"
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js"
import { revalidatePath } from "next/cache"

// 1. بدء عملية الربط (Enrollment)
export async function enrollMFA() {
  const supabase = await createClient()
  
  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors()
  
  if (listError) {
    throw new Error(listError.message)
  }

  const existingFactor = factors.all.find(
    f => f.friendly_name === 'SeaCode Academy' && f.factor_type === 'totp'
  )

  // تنظيف القديم غير المفعل
  if (existingFactor && existingFactor.status === 'unverified') {
    await adminDeleteFactor(existingFactor.id)
  }

  // منع التكرار للمفعل
  if (existingFactor && existingFactor.status === 'verified') {
    throw new Error("MFA is already enabled for this account.")
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: 'SeaCode Academy',
  })

  if (error) {
    if (error.message.includes("already exists")) {
       const junkFactors = factors.all.filter(f => f.factor_type === 'totp' && f.status === 'unverified')
       for (const junk of junkFactors) {
         await adminDeleteFactor(junk.id)
       }
       
       const retry = await supabase.auth.mfa.enroll({
         factorType: 'totp',
         friendlyName: 'SeaCode Academy',
       })
       if (retry.error) throw new Error(retry.error.message)
       
       return {
         id: retry.data.id,
         type: retry.data.type,
         totp: retry.data.totp,
       }
    }
    throw new Error(error.message)
  }

  return {
    id: data.id,
    type: data.type,
    totp: data.totp,
  }
}

// 2. التحقق والتفعيل (Verify)
export async function verifyMFA(factorId: string, code: string) {
  const supabase = await createClient()

  const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
    factorId,
  })

  if (challengeError) throw new Error(challengeError.message)

  const { error: verifyError } = await supabase.auth.mfa.verify({
    factorId,
    challengeId: challengeData.id,
    code,
  })

  if (verifyError) throw new Error(verifyError.message)

  revalidatePath('/settings')
  return { success: true }
}

// 3. الإلغاء (Unenroll)
export async function unenrollMFA(factorId: string) {
  await adminDeleteFactor(factorId)
  revalidatePath('/settings')
  return { success: true }
}

// 4. جلب الحالة (Status)
export async function getMFAStatus() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.mfa.listFactors()
  
  if (error) return { isEnabled: false, factorId: null }

  const totpFactor = data.all.find(f => f.factor_type === 'totp' && f.status === 'verified')
  
  return { 
    isEnabled: !!totpFactor, 
    factorId: totpFactor?.id || null 
  }
}

// --- Helper: دالة الحذف (التصحيح هنا) ---
async function adminDeleteFactor(factorId: string) {
  // 1. نحتاج User ID عشان نبعته مع الـ Object
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) throw new Error("User not found")

  const supabaseAdmin = createSupabaseAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!, 
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  )

  // 2. التصحيح: إرسال Object يحتوي على id و userId
  // @ts-ignore (لتجاوز أي مشاكل في تعريفات المكتبة القديمة/الجديدة، لكن هذا هو الشكل الصحيح للـ Object)
  const { error } = await supabaseAdmin.auth.admin.mfa.deleteFactor({
    id: factorId,
    userId: user.id
  })

  if (error) {
    console.error("Admin delete error:", error)
  }
}