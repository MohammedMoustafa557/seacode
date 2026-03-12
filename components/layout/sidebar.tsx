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
  Bot,
  ClipboardCheck,
  Trophy,
  Globe,
  Bell,
  Calendar,
  PlusCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth, type UserRole } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {
  onClose?: () => void;
  user?: any;
}

const navItemsByRole: Record<
    UserRole,
    Array<{ href: string; label: string; icon: any }>
> = {
  student: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/events", label: "Workshops", icon: Calendar }, // 👈 صفحة الورش للطالب
    { href: "/courses", label: "My Courses", icon: BookOpen },
    { href: "/tracks", label: "Explore Tracks", icon: Compass },
    { href: "/roadmap", label: "Roadmap", icon: Map },
    { href: "/tournament", label: "Code Arena", icon: Trophy },
    { href: "/community", label: "Community", icon: Users },
    { href: "/arena/community", label: "Knowledge Hub", icon: Globe },
    { href: "/workspace", label: "Workspace", icon: Code2 },
    { href: "/portfolio", label: "Portfolio", icon: FileText },
    { href: "/settings", label: "Settings", icon: Settings },
  ],
  instructor: [
    { href: "/instructor/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/events", label: "View Events", icon: Calendar }, // 👈 لمشاهدة الورش الحالية
    { href: "/instructor/events", label: "Create Event", icon: PlusCircle }, // 👈 لإنشاء ورشة جديدة
    { href: "/instructor/courses", label: "My Courses", icon: BookOpen },
    { href: "/instructor/tracks", label: "Manage Tracks", icon: Library },
    { href: "/instructor/students", label: "Students", icon: GraduationCap },
    { href: "/instructor/live-sessions", label: "Live Sessions", icon: Video },
    { href: "/tournament", label: "Code Arena", icon: Trophy },
    { href: "/community", label: "Community", icon: Users },
    { href: "/arena/community", label: "Knowledge Hub", icon: Globe },
    { href: "/instructor/grading", label: "Grading Center", icon: ClipboardCheck },
    { href: "/instructor/assignments", label: "Assignments", icon: ClipboardList },
    { href: "/instructor/messages", label: "Messages", icon: MessageSquare },
    { href: "/instructor/settings", label: "Settings", icon: Settings },
    { href: "/portfolio", label: "Portfolio", icon: FileText },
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
    { href: "/admin/notifications", label: "Send Broadcast", icon: Bell },
    { href: "/admin/instructors", label: "Instructors", icon: GraduationCap },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/admin/payments", label: "Payments", icon: CreditCard },
    { href: "/admin/content", label: "Content", icon: FileText },
    { href: "/arena/community", label: "Knowledge Hub", icon: Globe },
    { href: "/admin/settings", label: "Settings", icon: Settings },
    { href: "/tournament", label: "Code Arena", icon: Trophy },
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

export function Sidebar({ className, onClose, user: propUser }: SidebarProps) {
  const pathname = usePathname();
  const { user: authUser, signOut } = useAuth();
  const currentUser = propUser || authUser;
  const role = (currentUser?.role as UserRole) || "student";
  const navItems = navItemsByRole[role] || navItemsByRole["student"];

  const displayAvatar = currentUser?.avatar_url || currentUser?.user_metadata?.avatar_url || currentUser?.user_metadata?.picture || currentUser?.avatar || "";
  const displayName = currentUser?.full_name || currentUser?.user_metadata?.full_name || currentUser?.user_metadata?.name || currentUser?.name || "User";
  const displayEmail = currentUser?.email || "";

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
          <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto scrollbar-thin scrollbar-thumb-sidebar-border">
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
                              ? "bg-sidebar-accent text-sidebar-primary font-medium shadow-sm"
                              : "text-sidebar-foreground/70 hover:text-sidebar-foreground"
                      )}
                      asChild
                      onClick={onClose}
                  >
                    <Link href={item.href}>
                      <item.icon className={cn("h-5 w-5", isActive ? "text-sidebar-primary" : "text-muted-foreground")} />
                      {item.label}
                    </Link>
                  </Button>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="border-t border-sidebar-border p-4 space-y-3">
            <div className="flex items-center gap-3 rounded-lg bg-sidebar-accent/50 p-3 mb-2 border border-sidebar-border/50">
              <Avatar className="h-10 w-10 border border-sidebar-border">
                <AvatarImage src={displayAvatar} className="object-cover" />
                <AvatarFallback className="bg-sidebar-primary/10 text-sidebar-primary font-bold">
                  {displayName.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="overflow-hidden">
                <p className="truncate text-sm font-semibold text-sidebar-foreground">{displayName}</p>
                <p className="truncate text-[10px] text-muted-foreground uppercase tracking-tight">{displayEmail}</p>
              </div>
            </div>

            {levelInfo[role] && (
                <div className="px-1 py-1">
                  <p className="text-[11px] text-sidebar-foreground/60 uppercase font-bold tracking-wider">
                    {levelInfo[role]!.label}
                  </p>
                  <p className="text-sm font-semibold text-sidebar-primary">
                    {levelInfo[role]!.value}
                  </p>
                </div>
            )}

            <Button
                variant="ghost"
                className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-500/10 transition-colors"
                onClick={() => signOut()}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>
  );
}