"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useRouter, usePathname } from "next/navigation";
import { Loader2, Menu, Bell, User as UserIcon, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { Sidebar } from "@/components/layout/sidebar";
import { GlobalWatcher } from "@/components/layout/global-watcher";

// ✅ استيراد الهوك الخاص بالإشعارات
import { useFCM } from "@/hooks/use-fcm";

export interface AppShellProps {
    children: React.ReactNode;
    user?: any;
    noPadding?: boolean;
}

export function AppShell({ children, user: propUser }: AppShellProps) {
    const { user: authUser, isLoading, signOut } = useAuth();
    const router = useRouter();
    const pathname = usePathname();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isRedirecting, setIsRedirecting] = useState(false);

    // الأولوية للمستخدم اللي مبعوت من الصفحة، ثم مستخدم الـ Auth
    const currentUser = propUser || authUser;

    // ✅ تفعيل إشعارات Firebase Cloud Messaging
    // الهوك ده هيطلب الإذن ويخزن الـ Token في Supabase أوتوماتيك
    useFCM(currentUser?.id);

    useEffect(() => {
        if (!isLoading && !authUser) {
            setIsRedirecting(true);
            router.push("/login");
        }
    }, [authUser, isLoading, router]);

    if (isLoading || isRedirecting) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground animate-pulse">Loading Academy...</p>
                </div>
            </div>
        );
    }

    if (!authUser) return null;

    const avatarUrl = currentUser?.avatar_url || currentUser?.user_metadata?.avatar_url || currentUser?.user_metadata?.picture;
    const displayName = currentUser?.full_name || currentUser?.user_metadata?.full_name || currentUser?.user_metadata?.name || "Student";
    const email = currentUser?.email;

    return (
        <div className="flex min-h-screen flex-col md:flex-row bg-muted/10">
            {/* Mobile Sidebar */}
            <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="md:hidden absolute top-4 left-4 z-50">
                        <Menu className="h-6 w-6" />
                    </Button>
                </SheetTrigger>
                <SheetContent side="left" className="p-0 w-64">
                    <SheetTitle className="sr-only">Mobile Navigation Menu</SheetTitle>
                    <Sidebar onClose={() => setIsSidebarOpen(false)} />
                </SheetContent>
            </Sheet>

            {/* Desktop Sidebar */}
            <div className="hidden md:block w-64 shrink-0 border-r bg-card h-screen sticky top-0 overflow-y-auto">
                <Sidebar user={currentUser} />
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
                <header className="h-16 border-b bg-card flex items-center justify-between px-6 sticky top-0 z-40">
                    <div className="flex items-center gap-4 md:hidden pl-10">
                        <span className="font-semibold text-primary">Sea Code</span>
                    </div>
                    <div className="hidden md:flex items-center text-muted-foreground text-sm">
                        <span className="capitalize">{pathname?.split('/')[1] || 'Dashboard'}</span>
                    </div>
                    <div className="flex items-center gap-4">
                        {/* زر الإشعارات - ممكن نربطه بـ Modal يعرض تاريخ التنبيهات لاحقاً */}
                        <Button variant="ghost" size="icon" className="relative">
                            <Bell className="h-5 w-5" />
                            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-card"></span>
                        </Button>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                                    <Avatar className="h-9 w-9 border">
                                        <AvatarImage src={avatarUrl} alt={displayName} />
                                        <AvatarFallback>{displayName?.slice(0, 2).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-56" align="end">
                                <DropdownMenuLabel>
                                    <div className="flex flex-col space-y-1">
                                        <p className="text-sm font-medium leading-none truncate">{displayName}</p>
                                        <p className="text-xs leading-none text-muted-foreground truncate">{email}</p>
                                    </div>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild className="cursor-pointer">
                                    <Link href="/settings"><UserIcon className="mr-2 h-4 w-4" /> Profile</Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => signOut()} className="text-red-600 cursor-pointer">
                                    <LogOut className="mr-2 h-4 w-4" /> Log out
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>

                {currentUser?.id && <GlobalWatcher userId={currentUser.id} />}

                <main className="flex-1 overflow-y-auto p-6 scroll-smooth">
                    {children}
                </main>
            </div>
        </div>
    );
}

export default AppShell;