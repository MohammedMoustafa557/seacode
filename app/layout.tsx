import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter, JetBrains_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { AuthProvider } from "@/contexts/auth-context"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "sonner" // 👈 ضفنا مكتبة Sonner هنا
import { cn } from "@/lib/utils"
import "./globals.css"
import { ModeToggle } from "./mode-toggle"
import { CodeProvider } from "@/components/providers/code-context"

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
        {/* الترتيب الصحيح للـ Providers */}
        <AuthProvider>
            <CodeProvider>
                <ThemeProvider
                    attribute="class"
                    defaultTheme="system"
                    enableSystem
                    disableTransitionOnChange
                >
                    {children}

                    {/* 👇👇 هنا مكان زرار الـ Light/Dark Mode */}
                    <div className="fixed bottom-4 left-4 z-50">
                        <ModeToggle />
                    </div>

                    <Toaster /> {/* بتاع Shadcn الأساسي */}
                    <SonnerToaster position="top-center" richColors /> {/* 👈 ضفنا شاشة عرض Sonner هنا */}
                </ThemeProvider>
            </CodeProvider>
        </AuthProvider>

        <Analytics />
        </body>
        </html>
    )
}