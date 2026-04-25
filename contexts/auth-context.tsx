"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Session, User as SupabaseUser } from "@supabase/supabase-js";

export type UserRole = "admin" | "instructor" | "student" | "parent";

// 1. تعريف شكل بيانات المستخدم
interface User {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  role?: UserRole | string;
  xp?: number;
  // Additional fields used in various components
  name?: string;
  avatar?: string;
  streak?: number;
  level?: string;
  childName?: string;
  linkedStudentIds?: string[];
  user_metadata?: Record<string, unknown>;
}

// 2. تعريف شكل الكونتكست
interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  /** @deprecated Use signOut instead */
  logout?: () => Promise<void>;
  updateUser: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // جلب الجلسة الحالية
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        fetchProfile(session.user);
      } else {
        setIsLoading(false);
      }
    });

    // الاستماع للتغييرات في حالة الدخول/الخروج
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        fetchProfile(session.user);
      } else {
        setUser(null);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // دالة لجلب بيانات البروفايل (الاسم، الصورة، XP)
  const fetchProfile = async (authUser: SupabaseUser) => {
    try {
      const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authUser.id)
          .single();

      if (error) {
        console.error("Error fetching profile:", error);
      }

      setUser({
        id: authUser.id,
        email: authUser.email!,
        full_name: data?.full_name || authUser.user_metadata?.full_name,
        avatar_url: data?.avatar_url || authUser.user_metadata?.avatar_url,
        role: data?.role || "student",
        xp: data?.xp || 0, // ✅ ربط الـ XP من الداتابيز
      });
    } catch (error) {
      console.error("Error in fetchProfile:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    router.push("/login");
  };

  // ✅ 3. تنفيذ دالة التحديث (عشان الواجهة تتحدث لحظياً)
  const updateUser = (updates: Partial<User>) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : null));
  };

  return (
      <AuthContext.Provider value={{ user, session, isLoading, signOut, logout: signOut, updateUser }}>
        {children}
      </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};