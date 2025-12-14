import type React from "react"
import { Waves } from "lucide-react"
import Link from "next/link"

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      {/* Left Panel - Branding */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-primary/20 via-background to-background p-12 lg:flex">
        {/* Decorative ocean waves */}
        <div className="absolute inset-0 opacity-10">
          <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0,50 Q25,30 50,50 T100,50 V100 H0 Z" fill="currentColor" className="text-primary" />
            <path d="M0,60 Q25,40 50,60 T100,60 V100 H0 Z" fill="currentColor" className="text-primary/50" />
            <path d="M0,70 Q25,50 50,70 T100,70 V100 H0 Z" fill="currentColor" className="text-primary/30" />
          </svg>
        </div>

        <div className="relative">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
              <Waves className="h-6 w-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">Sea Code Academy</span>
          </Link>
        </div>

        <div className="relative space-y-6">
          <h1 className="text-4xl font-bold leading-tight text-foreground">
            Dive into the world of <span className="text-primary">clean code</span>
          </h1>
          <p className="text-lg text-muted-foreground">
            Join thousands of developers mastering programming through live learning, hands-on projects, and a
            supportive community.
          </p>

          <div className="flex items-center gap-8 pt-4">
            <div>
              <p className="text-3xl font-bold text-foreground">10K+</p>
              <p className="text-sm text-muted-foreground">Active Students</p>
            </div>
            <div className="h-12 w-px bg-border" />
            <div>
              <p className="text-3xl font-bold text-foreground">50+</p>
              <p className="text-sm text-muted-foreground">Courses</p>
            </div>
            <div className="h-12 w-px bg-border" />
            <div>
              <p className="text-3xl font-bold text-foreground">4.9</p>
              <p className="text-sm text-muted-foreground">Rating</p>
            </div>
          </div>
        </div>

        <div className="relative">
          <p className="text-sm text-muted-foreground">Trusted by developers from top companies worldwide</p>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex w-full items-center justify-center p-8 lg:w-1/2">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  )
}
