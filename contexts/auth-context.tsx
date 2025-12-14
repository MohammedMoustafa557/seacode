"use client"

import React, { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"

// --- 1. Types (محدثة لتتوافق مع AppShell) ---
export type UserRole = "student" | "instructor" | "parent" | "admin"

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  avatar?: string
  bio?: string
  
  // Student specific
  level?: string
  xp?: number
  streak?: number
  
  // Instructor specific
  specialty?: string
  rating?: number
  totalStudents?: number
  
  // Parent specific
  linkedStudentIds?: string[]

  // 🔥 إضافة مهمة: عشان AppShell بيقرأ منها أحياناً
  user_metadata?: any 
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string, role?: UserRole) => Promise<void>
  register: (email: string, password: string, name: string, role: UserRole) => Promise<void>
  signOut: () => Promise<void> // ✅ غيرنا الاسم من logout لـ signOut
  updateUser: (updates: Partial<User>) => Promise<void>
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// --- 2. Auth Provider ---
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  // دالة مساعدة: تحويل بيانات Supabase
  const mapDbUserToContextUser = (dbUser: any, sessionUser?: any): User => {
    
    // منطق تحويل المستوى
    let calculatedLevel = "Beginner";
    if ((dbUser.xp || 0) > 1000) calculatedLevel = "Advanced";
    else if ((dbUser.xp || 0) > 500) calculatedLevel = "Intermediate";

    return {
      id: dbUser.id,
      name: dbUser.full_name || dbUser.name || sessionUser?.user_metadata?.full_name || "User",
      email: sessionUser?.email || "", // نفضل ناخد الإيميل من السيشن
      role: dbUser.role || "student",
      avatar: dbUser.avatar_url || sessionUser?.user_metadata?.avatar_url, 
      bio: dbUser.bio,
      
      xp: dbUser.xp || 0,
      streak: dbUser.current_streak || 0,
      level: calculatedLevel,
      
      specialty: dbUser.specialty,
      
      // ✅ تمرير الميتاداتا للأمان
      user_metadata: sessionUser?.user_metadata || {}
    }
  }

  // دالة لجلب البروفايل
  const fetchUserProfile = async (sessionUser: any) => {
    try {
      const userId = sessionUser.id;

      // 🔥 حماية: محاولة تسجيل الحضور (بدون ما توقف التطبيق لو فشلت)
      try {
        await supabase.rpc('handle_daily_login', { user_id: userId })
      } catch (e) {
        console.warn("Daily login RPC failed (ignore if function missing):", e)
      }

      // جلب البيانات
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single()

      if (error) {
        console.error("Error fetching profile:", error)
        return null
      }

      if (data) {
        const mappedUser = mapDbUserToContextUser(data, sessionUser)
        setUser(mappedUser)
        return mappedUser
      }
    } catch (error) {
      console.error("Unexpected error:", error)
    }
    return null
  }

  // --- 3. إدارة الجلسة ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          await fetchUserProfile(session.user)
        }
      } catch (error) {
        console.error("Auth init error:", error)
      } finally {
        setIsLoading(false)
      }
    }

    initAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        // تحديث البيانات فقط لو المستخدم اتغير أو لسه مش موجود
        if (!user || user.id !== session.user.id) {
          await fetchUserProfile(session.user)
        }
      } else if (event === "SIGNED_OUT") {
        setUser(null)
        setIsLoading(false)
        router.push("/login")
        router.refresh()
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, []) // user dependencies removed to prevent loops

  // --- 4. الوظائف ---

  const login = async (email: string, password: string, role?: UserRole) => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error

      if (data.user) {
        const userProfile = await fetchUserProfile(data.user)
        const actualRole = userProfile?.role || role || "student"

        // التوجيه الذكي
        switch (actualRole) {
          case "admin": router.push("/admin/dashboard"); break;
          case "instructor": router.push("/instructor/dashboard"); break;
          case "parent": router.push("/parent/dashboard"); break;
          default: router.push("/dashboard");
        }
        router.refresh()
      }
    } catch (error: any) {
      console.error("Login failed:", error.message)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (email: string, password: string, name: string, role: UserRole) => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { 
            full_name: name,
            name: name,
            role 
          }
        }
      })

      if (error) throw error

      if (data.session) {
        await fetchUserProfile(data.session.user)
        
        switch (role) {
            case "admin": router.push("/admin/dashboard"); break;
            case "instructor": router.push("/instructor/dashboard"); break;
            case "parent": router.push("/parent/dashboard"); break;
            default: router.push("/dashboard");
        }
        router.refresh()
      }
    } catch (error: any) {
      console.error("Registration failed:", error.message)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  // ✅ غيرنا الاسم هنا لـ signOut عشان يتوافق مع الواجهة
  const signOut = async () => {
    try {
      await supabase.auth.signOut()
      setUser(null)
      router.push("/login")
      router.refresh()
    } catch (error) {
      console.error("Logout error:", error)
    }
  }

  const updateUser = async (updates: Partial<User>) => {
    if (!user) return

    try {
      const dbUpdates: any = {}
      if (updates.name) dbUpdates.full_name = updates.name
      if (updates.bio) dbUpdates.bio = updates.bio
      if (updates.avatar) dbUpdates.avatar_url = updates.avatar
      
      if (updates.xp !== undefined) dbUpdates.xp = updates.xp
      if (updates.streak !== undefined) dbUpdates.current_streak = updates.streak

      const { error } = await supabase
        .from("profiles")
        .update(dbUpdates)
        .eq("id", user.id)

      if (error) throw error

      setUser({ ...user, ...updates })

    } catch (error: any) {
      console.error("Update failed:", error.message)
      throw error
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        signOut, // ✅ التصدير بالاسم الجديد
        updateUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// --- 5. Custom Hook ---
export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}