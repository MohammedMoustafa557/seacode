import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter, JetBrains_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { AuthProvider } from "@/contexts/auth-context"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "sonner"
import { cn } from "@/lib/utils"
import "./globals.css"
import { ModeToggle } from "./mode-toggle"
import { CodeProvider } from "@/components/providers/code-context"

// 👇 استيراد الـ Context والـ Wrapper الخاص بالميتنج
import { MeetingProvider } from "@/contexts/meeting-context"
import { GlobalMeetingWrapper } from "@/components/meeting/global-meeting-wrapper"

const inter = Inter({
    subsets: ["latin"],
    variable: "--font-sans"
})

const jetbrainsMono = JetBrains_Mono({
    subsets: ["latin"],
    variable: "--font-mono"
})

export const metadata: Metadata = {
    title: "Sea Code Academy",
    description: "Master programming with live learning, clean code practices, and a thriving community",
    generator: 'v0.app'
}

export const viewport: Viewport = {
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "white" },
        { media: "(prefers-color-scheme: dark)", color: "#0c1929" },
    ],
}

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
        <body
            className={cn(
                "min-h-screen bg-background font-sans antialiased",
                inter.variable,
                jetbrainsMono.variable
            )}
        >
        <AuthProvider>
            <CodeProvider>
                {/* 👇 غلفنا التطبيق بالـ MeetingProvider */}
                <MeetingProvider>
                    <ThemeProvider
                        attribute="class"
                        defaultTheme="system"
                        enableSystem
                        disableTransitionOnChange
                    >
                        {children}

                        {/* 👇 هنا المكون السحري اللي بيعرض الميتنج في الخلفية أو شاشة كاملة */}
                        <GlobalMeetingWrapper />

                        <div className="fixed bottom-4 left-4 z-50">
                            <ModeToggle />
                        </div>

                        <Toaster />
                        <SonnerToaster position="top-center" richColors />
                    </ThemeProvider>
                </MeetingProvider>
            </CodeProvider>
        </AuthProvider>

        <Analytics />
        </body>
        </html>
    )
}