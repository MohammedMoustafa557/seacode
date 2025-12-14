"use client"

import { Bell, Flame, Sparkles, Menu } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/contexts/auth-context"
import { useNotifications } from "@/hooks/use-notifications"
import Link from "next/link"
// ✅ إضافة استيراد SheetTitle
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "@/components/ui/sheet" 
import { Sidebar } from "./sidebar"

// تعريف البيانات القادمة من AppShell
interface TopbarProps {
  user?: {
    full_name: string | null
    avatar_url: string | null
    email: string | null
  }
}

export function Topbar({ user }: TopbarProps) {
  const { user: authUser, logout } = useAuth()
  const { unreadCount } = useNotifications(authUser?.id || "")

  const displayName = user?.full_name || authUser?.name || "User"
  const displayAvatar = user?.avatar_url || authUser?.avatar || ""
  const userRole = authUser?.role || "student"

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      
      <div className="flex items-center gap-4">
        {/* Mobile Menu Trigger */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0">
            {/* ✅ الحل: إضافة العنوان والوصف (مخفيين بصرياً لكن موجودين للـ Screen Reader) */}
            <div className="sr-only">
              <SheetTitle>Navigation Menu</SheetTitle>
              <SheetDescription>Main navigation sidebar</SheetDescription>
            </div>
            
            <Sidebar user={user} />
          </SheetContent>
        </Sheet>

        <h1 className="hidden md:block text-lg font-semibold text-foreground">
          Welcome back{displayName ? `, ${displayName.split(" ")[0]}` : ""}!
        </h1>
      </div>

      {/* ... باقي الكود كما هو ... */}
      <div className="flex items-center gap-4">
        {/* ... (نفس محتوى الكود السابق للـ Streak والـ Notifications والـ Dropdown) ... */}
        {userRole === "student" && (
          <>
            <div 
              className="hidden sm:flex items-center gap-2 rounded-full bg-orange-500/10 px-3 py-1.5 border border-orange-500/20"
              title="Current Day Streak"
            >
              <Flame className="h-4 w-4 text-orange-600 fill-orange-600" />
              <span className="text-sm font-bold text-orange-700 dark:text-orange-400">
                {authUser?.streak || 0}
              </span>
            </div>

            <div 
              className="hidden sm:flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 border border-primary/20"
              title="Total Experience Points"
            >
              <Sparkles className="h-4 w-4 text-primary fill-primary" />
              <span className="text-sm font-bold text-primary">
                {(authUser?.xp || 0).toLocaleString()} XP
              </span>
            </div>
          </>
        )}

        <Button variant="ghost" size="icon" className="relative" asChild>
          <Link href={userRole === "admin" ? "/admin/dashboard" : "/settings"}>
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white ring-2 ring-background">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-9 w-9 rounded-full">
              <Avatar className="h-9 w-9 border cursor-pointer hover:opacity-80 transition">
                <AvatarImage 
                  src={displayAvatar} 
                  alt={displayName} 
                  className="object-cover" 
                />
                <AvatarFallback>{getInitials(displayName)}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col space-y-1">
                <span className="font-medium">{displayName}</span>
                <span className="text-xs font-normal text-muted-foreground capitalize">{userRole}</span>
                <span className="text-xs text-muted-foreground truncate">{user?.email || authUser?.email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            
            {userRole === "student" && (
                <div className="sm:hidden px-2 py-2 space-y-2 mb-2 bg-muted/50 rounded-md mx-1">
                   <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1"><Flame className="w-3 h-3 text-orange-500 fill-orange-500"/> Streak</span>
                      <span className="font-bold">{authUser?.streak || 0}</span>
                   </div>
                   <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1"><Sparkles className="w-3 h-3 text-primary fill-primary"/> XP</span>
                      <span className="font-bold">{(authUser?.xp || 0).toLocaleString()}</span>
                   </div>
                </div>
            )}

            <DropdownMenuItem asChild>
              <Link href="/portfolio" className="cursor-pointer">Profile</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/settings" className="cursor-pointer">Settings</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="text-red-600 cursor-pointer focus:text-red-600 focus:bg-red-50">
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}