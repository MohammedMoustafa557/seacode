"use client"

import { createContext, useContext, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"

// تعريف شكل المستخدم
export interface User {
  id: string
  name: string
  email: string
  role: string
  avatar?: string
  user_metadata?: any
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  // دالة مساعدة لتجهيز بيانات المستخدم
  const formatUser = (sessionUser: any, profileData?: any) => {
    return {
      id: sessionUser.id,
      email: sessionUser.email!,
      name: profileData?.full_name || sessionUser.user_metadata?.full_name || "User",
      avatar: profileData?.avatar_url || sessionUser.user_metadata?.avatar_url,
      role: profileData?.role || sessionUser.user_metadata?.role || "student",
      user_metadata: sessionUser.user_metadata
    }
  }

  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        // 1. هات الجلسة الحالية
        const { data: { session } } = await supabase.auth.getSession()
        
        if (session?.user) {
          // 2. هات البروفايل من الداتابيز
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single()
          
          if (mounted) {
            setUser(formatUser(session.user, profile))
          }
        } else {
            if (mounted) setUser(null)
        }
      } catch (error) {
        console.error("Auth Init Error:", error)
      } finally {
        // 🔥 أهم سطر: لازم نوقف التحميل مهما حصل
        if (mounted) setIsLoading(false)
      }
    }

    initAuth()

    // الاستماع للتغييرات (تسجيل دخول/خروج)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
         // تحديث سريع
         const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
         setUser(formatUser(session.user, profile))
         setIsLoading(false)
      } else if (event === 'SIGNED_OUT') {
        setUser(null)
        setIsLoading(false)
        router.push('/login')
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [router])

  const signOut = async () => {
    setIsLoading(true) // وريه لودينج وهو بيخرج
    await supabase.auth.signOut()
    setUser(null)
    router.push("/login")
    setIsLoading(false)
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}