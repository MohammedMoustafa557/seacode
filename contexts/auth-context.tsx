"use client"

import React, { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"

// --- 1. نفس الـ Types الأصلية بتاعتك بالظبط ---
export type UserRole = "student" | "instructor" | "parent" | "admin"

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  avatar?: string
  bio?: string
  
  // Student specific
  level?: string  // رجعتها string زي ما كانت في كودك الأصلي
  xp?: number
  streak?: number
  
  // Instructor specific
  specialty?: string
  rating?: number
  totalStudents?: number
  
  // Parent specific
  linkedStudentIds?: string[]
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string, role?: UserRole) => Promise<void>
  register: (email: string, password: string, name: string, role: UserRole) => Promise<void>
  logout: () => void
  updateUser: (updates: Partial<User>) => Promise<void>
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// --- 2. Auth Provider ---
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  // دالة مساعدة: تحويل بيانات Supabase (snake_case) إلى بيانات التطبيق (camelCase)
  const mapDbUserToContextUser = (dbUser: any, email: string): User => {
    
    // منطق بسيط عشان نحول الـ XP لمستوى (String) زي تصميمك
    let calculatedLevel = "Beginner";
    if (dbUser.xp > 1000) calculatedLevel = "Advanced";
    else if (dbUser.xp > 500) calculatedLevel = "Intermediate";

    return {
      id: dbUser.id,
      name: dbUser.full_name || dbUser.name || "User",
      email: email,
      role: dbUser.role || "student", // لو مفيش دور، بنعتبره طالب عشان الأيقونات تظهر
      avatar: dbUser.avatar_url, 
      bio: dbUser.bio,
      
      // ✅ هنا السر: بنربط أعمدة الداتابيز بمتغيراتك الأصلية
      xp: dbUser.xp || 0,
      streak: dbUser.current_streak || 0, // ربطنا current_streak بـ streak
      level: calculatedLevel, // رجعنا الليفل كنص عشان ميبوظش التصميم
      
      // Instructor fields
      specialty: dbUser.specialty,
    }
  }

  // دالة لجلب البروفايل من جدول profiles
// دالة لجلب البروفايل
  const fetchUserProfile = async (userId: string, email: string) => {
    try {
      
      // 🔥 الإضافة الجديدة: تسجيل الحضور اليومي
      // بنادي الدالة دي في الخلفية عشان تحدث الـ Streak
      await supabase.rpc('handle_daily_login', { user_id: userId })

      // بعدها بنجيب البيانات المحدثة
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
        const mappedUser = mapDbUserToContextUser(data, email)
        setUser(mappedUser)
        return mappedUser
      }
    } catch (error) {
      console.error("Unexpected error:", error)
    }
    return null
  }

  // --- 3. إدارة الجلسة (Session Management) ---
  useEffect(() => {
    const initAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (session?.user) {
        await fetchUserProfile(session.user.id, session.user.email!)
      }
      setIsLoading(false)
    }

    initAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        if (!user || user.id !== session.user.id) {
          await fetchUserProfile(session.user.id, session.user.email!)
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
  }, [])

  // --- 4. الوظائف (Functions) ---

  const login = async (email: string, password: string, role?: UserRole) => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error

      if (data.user) {
        const userProfile = await fetchUserProfile(data.user.id, data.user.email!)
        const actualRole = userProfile?.role || role || "student"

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
        await fetchUserProfile(data.session.user.id, email)
        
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

  const logout = async () => {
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
      
      // تحديثات الـ Gamification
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
        logout,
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