"use client" // ضروري جداً

import type React from "react"
import dynamic from "next/dynamic"
import { Sidebar } from "./sidebar"

// استيراد Topbar ديناميكي
const Topbar = dynamic(() => import("./topbar").then((mod) => mod.Topbar), {
  ssr: false,
  loading: () => <div className="h-16 w-full border-b bg-background" />,
})

// 1. هنا الحل: تعريف الـ Interface عشان يقبل userProfile
interface ShellUIProps {
  children: React.ReactNode
  noPadding?: boolean
  userProfile?: {
    full_name: string | null
    avatar_url: string | null
    email: string | null
  } | null
}

// 2. الدالة بتستقبل userProfile وتمرره
export function ShellUI({ children, noPadding, userProfile }: ShellUIProps) {
  return (
    <div className="min-h-screen bg-background">
      {/* 3. تمرير البيانات للسايدبار */}
      <Sidebar user={userProfile || undefined} />
      
      <div className="pl-64">
        {/* 4. تمرير البيانات للتوب بار */}
        <Topbar user={userProfile || undefined} />
        
        <main className={noPadding ? "" : "p-6"}>{children}</main>
      </div>
    </div>
  )
}