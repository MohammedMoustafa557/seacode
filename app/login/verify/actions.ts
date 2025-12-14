'use server'

import { createClient } from "@/utils/supabase/server"
import { redirect } from "next/navigation"

export async function verifyMFAAction(code: string) {
  const supabase = await createClient()

  // 1. التأكد من المستخدم الحالي
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return { error: "User not authenticated" }
  }

  // 2. جلب عامل الـ TOTP
  const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors()
  if (factorsError) {
    return { error: factorsError.message }
  }

  const totpFactor = factors.all.find(f => f.factor_type === 'totp' && f.status === 'verified')
  
  if (!totpFactor) {
    return { error: "No verified MFA factor found" }
  }

  // 3. إنشاء التحدي (Challenge)
  const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
    factorId: totpFactor.id
  })

  if (challengeError) {
    return { error: challengeError.message }
  }

  // 4. التحقق من الكود (Verify)
  const { data: verifyData, error: verifyError } = await supabase.auth.mfa.verify({
    factorId: totpFactor.id,
    challengeId: challenge.id,
    code: code
  })

  if (verifyError) {
    return { error: verifyError.message }
  }

  // 5. نجاح! السيرفر سيقوم بتحديث الكوكيز تلقائياً وإعادة التوجيه
  // ملاحظة: في Server Actions، التوجيه يعتبر "نجاح"
  redirect("/dashboard")
}