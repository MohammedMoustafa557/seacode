"use client"

import { useEffect, useState } from "react"
import {
    LiveKitRoom,
    RoomAudioRenderer,
    useLocalParticipant,
    useParticipants,
    ControlBar
} from "@livekit/components-react"
import "@livekit/components-styles"
import { Mic, MicOff, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface WorkspaceVoiceProps {
    roomId: string
    username: string
}

export function WorkspaceVoice({ roomId, username }: WorkspaceVoiceProps) {
    const [token, setToken] = useState("")

    useEffect(() => {
        (async () => {
            try {
                const resp = await fetch(`/api/livekit?room=${roomId}&username=${username}`)
                const data = await resp.json()
                setToken(data.token)
            } catch (e) {
                console.error(e)
            }
        })()
    }, [roomId, username])

    if (!token) return <div className="text-xs text-muted-foreground">Connecting audio...</div>

    return (
        <LiveKitRoom
            video={false}
    audio={true}
    token={token}
    serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL}
    data-lk-theme="default"
    style={{ height: 'auto' }} // لا نريد مساحة للفيديو
>
    <div className="flex items-center gap-2 border-l border-border pl-4 ml-2">
        <VoiceControls />
        <RoomAudioRenderer />
        </div>
        </LiveKitRoom>
)
}

function VoiceControls() {
    const { isMicrophoneEnabled, localParticipant } = useLocalParticipant()
    const participants = useParticipants()

    // عدد المتصلين صوتياً
    const audioParticipantsCount = participants.length

    return (
        <div className="flex items-center gap-3">
        {/* زر المايكروفون */}
        <TooltipProvider>
        <Tooltip>
            <TooltipTrigger asChild>
        <Button
            variant={isMicrophoneEnabled ? "default" : "destructive"}
    size="icon"
    className="h-8 w-8 rounded-full transition-all"
    onClick={() => localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled)}
>
    {isMicrophoneEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
    </Button>
    </TooltipTrigger>
    <TooltipContent>
    <p>{isMicrophoneEnabled ? "Mute Microphone" : "Unmute Microphone"}</p>
    </TooltipContent>
    </Tooltip>
    </TooltipProvider>

    {/* قائمة المتحدثين (مؤشر بسيط) */}
    <div className="flex items-center gap-1">
    <div className="flex -space-x-2">
        {participants.slice(0, 3).map((p) => (
                <div
                    key={p.identity}
            className={`h-6 w-6 rounded-full border-2 border-background flex items-center justify-center text-[10px] font-bold text-white
                        ${p.isSpeaking ? 'bg-green-500 ring-2 ring-green-400' : 'bg-gray-500'}
                    `}
    title={p.identity}
        >
        {p.identity.charAt(0).toUpperCase()}
        </div>
))}
    </div>
    {participants.length > 3 && (
        <span className="text-xs text-muted-foreground">+{participants.length - 3}</span>
    )}
    </div>

    {/* حالة الاتصال */}
    <Badge variant="outline" className="gap-1 bg-green-500/10 text-green-500 border-green-500/20">
    <span className="relative flex h-2 w-2">
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
        </span>
    Voice Connected
    </Badge>
    </div>
)
}