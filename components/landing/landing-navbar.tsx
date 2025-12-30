"use client"

import Link from "next/link"
// import { useAuth } from "@/hooks/use-auth" // يمكنك استخدام هذا لو الهوك جاهز، لكن سأستخدم الطريقة المباشرة لضمان العمل
import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog"
import { Waves, Menu, Search, LayoutDashboard } from "lucide-react"

const navLinks = [
  { href: "#features", label: "Features" },
  { href: "#courses", label: "Courses" },
  { href: "#about", label: "About" },
  { href: "#pricing", label: "Pricing" },
]

export function LandingNavbar() {
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  // 1. حالة لتخزين المستخدم
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  // 2. التحقق من حالة الدخول عند فتح الصفحة
  useEffect(() => {
    const checkUser = async () => {
      // جلب الجلسة الحالية
      const { data: { session } } = await supabase.auth.getSession()
      setUser(session?.user || null)
      setLoading(false)
    }

    checkUser()

    // الاستماع لأي تغيير في حالة الدخول (تسجيل دخول/خروج)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <Waves className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="hidden text-lg font-bold text-foreground sm:inline-block">Sea Code Academy</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-6 md:flex">
            {navLinks.map((link) => (
                <Link
                    key={link.href}
                    href={link.href}
                    className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                </Link>
            ))}
          </nav>

          {/* Right Side Actions */}
          <div className="flex items-center gap-2">
            {/* Search */}
            <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="hidden sm:flex">
                  <Search className="h-5 w-5" />
                  <span className="sr-only">Search courses</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-xl">
                <DialogTitle className="sr-only">Search Courses</DialogTitle>
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search courses, topics, or instructors..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                        autoFocus
                    />
                  </div>
                  {searchQuery && (
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">Quick results for "{searchQuery}"</p>
                        <div className="space-y-1">
                          {["HTML & CSS Fundamentals", "JavaScript Mastery", "React Development"].map((course) => (
                              <Link
                                  key={course}
                                  href="/courses"
                                  onClick={() => setSearchOpen(false)}
                                  className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted"
                              >
                                <div className="flex h-8 w-8 items-center justify-center rounded bg-primary/10">
                                  <Search className="h-4 w-4 text-primary" />
                                </div>
                                <span className="text-sm">{course}</span>
                              </Link>
                          ))}
                        </div>
                      </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>

            {/* Auth Buttons (Desktop) */}
            {/* هنا التعديل: إظهار الداشبورد لو مسجل، وأزرار التسجيل لو لا */}
            {!loading && (
                <div className="hidden items-center gap-2 sm:flex">
                  {user ? (
                      <Button asChild>
                        <Link href="/dashboard" className="flex items-center gap-2">
                          <LayoutDashboard className="h-4 w-4" />
                          Dashboard
                        </Link>
                      </Button>
                  ) : (
                      <>
                        <Button variant="ghost" asChild>
                          <Link href="/login">Sign in</Link>
                        </Button>
                        <Button asChild>
                          <Link href="/register">Get Started</Link>
                        </Button>
                      </>
                  )}
                </div>
            )}

            {/* Mobile Menu */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80">
                <div className="flex flex-col gap-6 pt-6">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="Search courses..." className="pl-10" />
                  </div>
                  <nav className="flex flex-col gap-4">
                    {navLinks.map((link) => (
                        <Link key={link.href} href={link.href} className="text-lg font-medium text-foreground">
                          {link.label}
                        </Link>
                    ))}
                  </nav>
                  <div className="flex flex-col gap-2 pt-4">
                    {/* Auth Buttons (Mobile) */}
                    {/* نفس المنطق للموبايل */}
                    {!loading && (
                        user ? (
                            <Button asChild className="w-full">
                              <Link href="/dashboard" className="flex items-center gap-2 justify-center">
                                <LayoutDashboard className="h-4 w-4" />
                                Go to Dashboard
                              </Link>
                            </Button>
                        ) : (
                            <>
                              <Button variant="outline" asChild className="w-full bg-transparent">
                                <Link href="/login">Sign in</Link>
                              </Button>
                              <Button asChild className="w-full">
                                <Link href="/register">Get Started</Link>
                              </Button>
                            </>
                        )
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
  )
}