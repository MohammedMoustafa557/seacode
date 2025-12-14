"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Map,
  Users,
  Code2,
  Settings,
  Waves,
  Shield,
  UserCog,
  BarChart3,
  FileText,
  CreditCard,
  GraduationCap,
  Video,
  MessageSquare,
  ClipboardList,
  Library,
  LogOut,
  Compass,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth, type UserRole } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

// ✅ تحديث الـ Props عشان تقبل onClose (للموبايل) و className
interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {
  onClose?: () => void;
}

// تعريف عناصر القائمة لكل دور
const navItemsByRole: Record<
  UserRole,
  Array<{ href: string; label: string; icon: any }>
> = {
  student: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/courses", label: "My Courses", icon: BookOpen },
    { href: "/tracks", label: "Explore Tracks", icon: Compass },
    { href: "/roadmap", label: "Roadmap", icon: Map },
    { href: "/community", label: "Community", icon: Users },
    { href: "/workspace", label: "Workspace", icon: Code2 },
    { href: "/portfolio", label: "Portfolio", icon: FileText },
    { href: "/settings", label: "Settings", icon: Settings },
  ],
  instructor: [
    { href: "/instructor/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/instructor/courses", label: "My Courses", icon: BookOpen },
    { href: "/instructor/tracks", label: "Manage Tracks", icon: Library },
    { href: "/instructor/students", label: "Students", icon: GraduationCap },
    { href: "/instructor/live-sessions", label: "Live Sessions", icon: Video },
    { href: "/instructor/assignments", label: "Assignments", icon: ClipboardList },
    { href: "/instructor/messages", label: "Messages", icon: MessageSquare },
    { href: "/instructor/settings", label: "Settings", icon: Settings },
  ],
  parent: [
    { href: "/parent/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/parent/progress", label: "Progress Tracking", icon: BarChart3 },
    { href: "/parent/courses", label: "Enrolled Courses", icon: BookOpen },
    { href: "/parent/feedback", label: "Instructor Feedback", icon: MessageSquare },
    { href: "/parent/settings", label: "Settings", icon: Settings },
  ],
  admin: [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/users", label: "User Management", icon: UserCog },
    { href: "/admin/courses", label: "Course Management", icon: BookOpen },
    { href: "/admin/instructors", label: "Instructors", icon: GraduationCap },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/admin/payments", label: "Payments", icon: CreditCard },
    { href: "/admin/content", label: "Content", icon: FileText },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ],
};

const roleTitles: Record<UserRole, string> = {
  student: "Sea Code",
  instructor: "Instructor Portal",
  parent: "Parent Portal",
  admin: "Admin Portal",
};

const levelInfo: Record<UserRole, { label: string; value: string } | null> = {
  student: { label: "Current Level", value: "Junior Developer" },
  instructor: { label: "Role", value: "Senior Instructor" },
  parent: null,
  admin: { label: "Access Level", value: "Full Access" },
};

export function Sidebar({ className, onClose }: SidebarProps) {
  const pathname = usePathname();
  // ✅ استخدام signOut بدلاً من logout والاعتماد على الكونتكست مباشرة
  const { user, signOut } = useAuth();

  // 1. تحديد الدور (مع قيمة افتراضية)
  const role = (user?.role as UserRole) || "student";

  // 2. اختيار القائمة بأمان
  const navItems = navItemsByRole[role] || navItemsByRole["student"];

  // 3. بيانات العرض من الكونتكست مباشرة
  const displayName = user?.name || "User";
  const displayEmail = user?.email || "";
  const displayAvatar = user?.avatar || "";

  return (
    <aside className={cn("flex flex-col h-full bg-sidebar border-r border-sidebar-border", className)}>
      <div className="flex h-full flex-col">
        {/* Header */}
        <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sidebar-primary">
            {role === "admin" ? (
              <Shield className="h-5 w-5 text-sidebar-primary-foreground" />
            ) : (
              <Waves className="h-5 w-5 text-sidebar-primary-foreground" />
            )}
          </div>
          <span className="text-lg font-semibold text-sidebar-foreground">
            {roleTitles[role] || "Sea Code"}
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Button
                key={item.href}
                variant={isActive ? "secondary" : "ghost"}
                className={cn(
                  "w-full justify-start gap-3",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-primary font-medium"
                    : "text-sidebar-foreground/70"
                )}
                asChild
                onClick={onClose} // ✅ إغلاق القائمة عند الضغط (مهم للموبايل)
              >
                <Link href={item.href}>
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              </Button>
            );
          })}
        </nav>

        {/* Footer with User Profile & Logout */}
        <div className="border-t border-sidebar-border p-4 space-y-3">
          
          {/* User Profile Card */}
          <div className="flex items-center gap-3 rounded-lg bg-sidebar-accent/50 p-3 mb-2">
            <Avatar className="h-10 w-10 border border-sidebar-border">
              <AvatarImage 
                src={displayAvatar} 
                className="object-cover"
              />
              <AvatarFallback>
                {displayName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="overflow-hidden">
              <p className="truncate text-sm font-medium text-sidebar-foreground">
                {displayName}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {displayEmail}
              </p>
            </div>
          </div>

          {/* Level Info */}
          {/* ✅ عدلنا الشرط عشان يعرض المعلومات لو موجودة في levelInfo بغض النظر عن الدور */}
          {levelInfo[role] && ( 
            <div className="px-1 py-2">
              <p className="text-xs text-sidebar-foreground/70">
                {levelInfo[role]!.label}: <span className="font-semibold text-sidebar-primary">{levelInfo[role]!.value}</span>
              </p>
            </div>
          )}

          <Button
            variant="ghost"
            className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50"
            onClick={() => signOut()} // ✅ استدعاء signOut
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </div>
    </aside>
  );
}