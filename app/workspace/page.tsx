"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/layout/app-shell" // ✅ تم إضافة AppShell
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, ArrowRight, Code2, Users, Radio, Sparkles } from "lucide-react"

export default function WorkspacePage() {
    const router = useRouter()
    const [joinCode, setJoinCode] = useState("")

    // دالة إنشاء غرفة جديدة
    const createRoom = () => {
        // توليد كود عشوائي للغرفة (مثلاً room-x9z2)
        const roomId = `room-${Math.random().toString(36).substring(2, 8)}`
        router.push(`/workspace/${roomId}`)
    }

    // دالة الانضمام لغرفة
    const joinRoom = () => {
        if (!joinCode.trim()) return
        router.push(`/workspace/${joinCode}`)
    }

    return (
        <AppShell noPadding>
            <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-[#0d1117] p-4 text-white">

                {/* الخلفية الجمالية */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-blue-500/10 blur-[100px]" />
                    <div className="absolute top-[40%] right-[0%] w-[40%] h-[40%] rounded-full bg-purple-500/10 blur-[100px]" />
                </div>

                <div className="z-10 w-full max-w-4xl grid gap-12 md:grid-cols-2 items-center">

                    {/* الجانب الأيمن: الترحيب */}
                    <div className="space-y-6">
                        <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                            <Code2 className="h-8 w-8 text-white" />
                        </div>

                        <div className="space-y-2">
                            <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">
                                Sea Code <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">Workspace</span>
                            </h1>
                            <p className="text-muted-foreground text-lg leading-relaxed">
                                بيئة تطوير تعاونية متكاملة. اكتب الكود مع فريقك لحظياً، تحدث معهم صوتياً، وشاهد مؤشر الماوس يتحرك وكأنكم في غرفة واحدة.
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex items-center gap-3 bg-white/5 p-3 rounded-lg border border-white/10">
                                <Radio className="h-5 w-5 text-red-500 animate-pulse" />
                                <span className="text-sm font-medium">Live Broadcast</span>
                            </div>
                            <div className="flex items-center gap-3 bg-white/5 p-3 rounded-lg border border-white/10">
                                <Users className="h-5 w-5 text-blue-500" />
                                <span className="text-sm font-medium">Multiplayer</span>
                            </div>
                            <div className="flex items-center gap-3 bg-white/5 p-3 rounded-lg border border-white/10">
                                <Sparkles className="h-5 w-5 text-yellow-500" />
                                <span className="text-sm font-medium">VS Code Engine</span>
                            </div>
                            <div className="flex items-center gap-3 bg-white/5 p-3 rounded-lg border border-white/10">
                                <Code2 className="h-5 w-5 text-green-500" />
                                <span className="text-sm font-medium">Multi-Language</span>
                            </div>
                        </div>
                    </div>

                    {/* الجانب الأيسر: التحكم */}
                    <div className="space-y-6 bg-card/30 backdrop-blur-xl p-8 rounded-2xl border border-white/10 shadow-2xl">

                        <div className="text-center mb-4">
                            <h2 className="text-xl font-semibold">Start Coding</h2>
                            <p className="text-sm text-muted-foreground">Choose how you want to begin</p>
                        </div>

                        <div className="space-y-4">
                            {/* زر إنشاء غرفة */}
                            <Button onClick={createRoom} className="w-full h-14 text-base font-semibold gap-2 bg-blue-600 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25" size="lg">
                                <Plus className="h-5 w-5" /> Create New Space
                            </Button>

                            <div className="relative py-2">
                                <div className="absolute inset-0 flex items-center">
                                    <span className="w-full border-t border-white/10" />
                                </div>
                                <div className="relative flex justify-center text-xs uppercase">
                                    <span className="bg-[#0d1117]/0 px-2 text-muted-foreground bg-[#14181f]">Or join existing</span>
                                </div>
                            </div>

                            {/* حقل الانضمام */}
                            <div className="flex gap-2">
                                <Input
                                    placeholder="Enter Room ID (e.g. room-xh5s)"
                                    value={joinCode}
                                    onChange={(e) => setJoinCode(e.target.value)}
                                    className="h-12 bg-background/50 border-white/10 focus:border-blue-500/50"
                                />
                                <Button onClick={joinRoom} className="h-12 w-12 shrink-0" size="icon" variant="secondary">
                                    <ArrowRight className="h-5 w-5" />
                                </Button>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </AppShell>
    )
}