'use server'

import { createClient } from "@/utils/supabase/server"
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js"
import { revalidatePath } from "next/cache"
import { checkRateLimit, MFA_LIMIT } from "@/lib/rate-limit"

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

  if (existingFactor && existingFactor.status === 'unverified') {
    await adminDeleteFactor(existingFactor.id)
  }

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

// 2. التحقق والتفعيل (Verify) — brute-force protected
export async function verifyMFA(factorId: string, code: string) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const rl = checkRateLimit(`mfa:${user.id}`, MFA_LIMIT.max, MFA_LIMIT.windowMs)
  if (!rl.allowed) {
    const waitMin = Math.ceil((rl.retryAfterMs ?? 0) / 60_000)
    throw new Error(`Too many verification attempts. Try again in ${waitMin} minute${waitMin !== 1 ? "s" : ""}.`)
  }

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

// --- Helper: دالة الحذف ---
async function adminDeleteFactor(factorId: string) {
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

  // @ts-ignore — Supabase SDK type definitions vary across versions; object form is correct
  const { error } = await supabaseAdmin.auth.admin.mfa.deleteFactor({
    id: factorId,
    userId: user.id
  })

  if (error) {
    console.error("Admin delete factor error:", error)
  }
}
