"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
    PhoneOff, Mic, Video as VideoIcon, Settings,
    ChevronLeft, X, Send, Smile, UserPlus,
    Maximize, Minimize, MinusSquare, LogOut,
    MessageSquare, Users, Ban, Hand, Disc
} from "lucide-react";
import { toast } from "sonner";

// Custom Hooks
import { useMeetingRecorder } from "@/hooks/use-meeting-recorder";

// LiveKit Imports
import {
    ParticipantTile,
    useRoomContext,
    useParticipants,
    Chat,
    TrackToggle,
    useLocalParticipant,
    RoomAudioRenderer,
    useTracks,
    useChat
} from "@livekit/components-react";
import { Track, RoomEvent, RemoteParticipant, Participant } from "livekit-client";

// ------------------------------------------------------------------
// واجهة الميتينج (مجهزة للموبايل + صلاحيات الإنستركتور + لمسات عالمية)
// ------------------------------------------------------------------
export function MeetingInterface({ isInstructor }: { isInstructor: boolean }) {
    const room = useRoomContext();
    const router = useRouter();
    const participants = useParticipants();
    const { localParticipant } = useLocalParticipant();
    const { send } = useChat();
    const { isRecording, startRecording, stopRecording } = useMeetingRecorder();

    // حالة الشريط الجانبي (مخفي افتراضياً على الموبايل، ومفتوح على الديسكتوب)
    const [activeSidebar, setActiveSidebar] = useState<"chat" | "participants" | null>(null);
    const [messageMsg, setMessageMsg] = useState("");
    const [isMaximized, setIsMaximized] = useState(false);
    const [showLeaveModal, setShowLeaveModal] = useState(false);

    // ضبط حالة الشريط الجانبي بناءً على حجم الشاشة عند التحميل
    useEffect(() => {
        if (window.innerWidth >= 1024) {
            setActiveSidebar("chat"); // يفتح الشات تلقائياً على الشاشات الكبيرة
        }
    }, []);

    const tracks = useTracks(
        [
            { source: Track.Source.Camera, withPlaceholder: true },
            { source: Track.Source.ScreenShare, withPlaceholder: false },
        ],
        { onlySubscribed: false }
    );

    const screenShareTrack = tracks.find((t) => t.source === Track.Source.ScreenShare);
    const mainTrack = screenShareTrack || tracks[0];
    const otherTracks = tracks.filter((t) => t !== mainTrack).slice(0, 4);

    const handleDisconnect = () => {
        room.disconnect();
    };

    const handleSendMessage = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (messageMsg.trim()) {
            send(messageMsg);
            setMessageMsg("");
        }
    };

    const handleMinimize = () => {
        router.push("/workspace");
    };

    const toggleSidebar = (view: "chat" | "participants") => {
        setActiveSidebar(prev => prev === view ? null : view);
    };

    // ميزة طرد العضو (للمدرب فقط)
    const handleKick = async (p: Participant) => {
        if (!confirm(`هل أنت متأكد من طرد الطالب ${p.identity} من المحاضرة؟`)) return;

        const toastId = toast.loading("جاري الطرد...");
        try {
            const response = await fetch("/api/livekit/kick", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    room: room.name,
                    identity: p.identity,
                }),
            });

            if (!response.ok) throw new Error("Failed");
            toast.success(`تم طرد ${p.identity} بنجاح`, { id: toastId });
        } catch (err) {
            console.error(err);
            toast.error("حدث خطأ أثناء طرد الطالب", { id: toastId });
        }
    };

    // ميزة رفع اليد (UI Only حالياً للتفاعل)
    const handleRaiseHand = () => {
        toast.success("تم رفع يدك", {
            icon: <Hand className="h-4 w-4 text-yellow-500" />,
            description: "سيقوم المحاضر بالرد عليك قريباً"
        });
    };

    return (
        <div className="flex flex-col h-full w-full bg-[#f4f5f7] dark:bg-zinc-950 p-2 sm:p-5 font-sans overflow-hidden">

            {/* 1. الـ Header العلوي */}
            <header className="flex items-center justify-between bg-white dark:bg-zinc-900 p-2 pr-4 sm:pr-6 rounded-[2rem] shadow-sm mb-4 shrink-0">
                <div className="flex items-center gap-4">
                    <button onClick={handleMinimize} className="p-3 sm:p-4 rounded-full bg-gray-50 dark:bg-zinc-800 hover:bg-gray-100 transition-colors" title="العودة للمنصة">
                        <ChevronLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
                    </button>
                    <div>
                        <h1 className="text-base sm:text-xl font-bold text-gray-900 dark:text-white leading-tight">Live Classroom</h1>
                        <p className="text-xs sm:text-sm text-gray-500 font-medium hidden sm:block">Sea Code Academy</p>
                    </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3">
                    <button
                        onClick={handleMinimize}
                        className="p-3 sm:p-4 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors shadow-sm"
                        title="تصغير الميتنج"
                    >
                        <MinusSquare className="h-5 w-5" />
                    </button>
                </div>
            </header>

            {/* 2. المحتوى الرئيسي */}
            <div className="flex flex-1 gap-4 overflow-hidden relative lg:static">

                {/* =========================================
                    العمود الأيسر (منطقة الفيديوهات)
                    ========================================= */}
                <div className="flex-1 flex flex-col gap-4 overflow-hidden relative">

                    {/* الفيديو الرئيسي */}
                    <div className={`${isMaximized ? "fixed inset-0 z-[100] bg-black flex flex-col p-4" : "flex-1 relative rounded-[2rem] overflow-hidden bg-black shadow-sm group"}`}>

                        {mainTrack ? (
                            <ParticipantTile
                                trackRef={mainTrack}
                                className="w-full h-full object-contain bg-black [&_video]:object-contain [&_.lk-avatar]:hidden [&_.lk-participant-metadata]:hidden [&_.lk-focus-toggle-button]:hidden [&_.lk-connection-quality]:hidden"
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-white/50">
                                <VideoIcon className="h-12 w-12 mb-4 opacity-20" />
                                <span>Waiting for video...</span>
                            </div>
                        )}

                        <button
                            onClick={() => setIsMaximized(!isMaximized)}
                            className="absolute top-4 sm:top-6 right-4 sm:right-6 p-2 sm:p-3 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-md text-white border border-white/20 transition-all z-50"
                        >
                            {isMaximized ? <Minimize className="h-4 w-4 sm:h-5 sm:w-5" /> : <Maximize className="h-4 w-4 sm:h-5 sm:w-5" />}
                        </button>

                        {/* طبقة التحكم العائمة */}
                        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 sm:p-6">

                            {/* الاسم أعلى اليسار */}
                            <div className="flex justify-between items-start">
                                <div className="bg-black/50 backdrop-blur-md px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-white font-medium text-xs sm:text-sm flex items-center gap-2 border border-white/10">
                                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                                    <span className="truncate max-w-[100px] sm:max-w-[200px]">
                                        {mainTrack?.participant?.identity || 'Waiting...'}
                                        {mainTrack?.participant?.sid === localParticipant.sid && " (You)"}
                                    </span>
                                </div>
                            </div>

                            {/* شريط التحكم السفلي (معدل للموبايل) */}
                            <div className="flex justify-center items-center gap-2 sm:gap-4 pointer-events-auto mb-2 flex-wrap">
                                {isInstructor && (
                                    <button
                                        onClick={async () => {
                                            if (isRecording) {
                                                stopRecording();
                                                toast.success("تم إيقاف التسجيل وحفظ الملف بنجاح");
                                            } else {
                                                try {
                                                    await startRecording();
                                                    toast.success("بدأ تسجيل المحاضرة...");
                                                } catch (err) {
                                                    toast.error("حدث خطأ أثناء بدء التسجيل");
                                                }
                                            }
                                        }}
                                        className={`p-3 sm:p-4 rounded-full backdrop-blur-md text-white border transition-all ${isRecording ? "bg-red-500 border-red-500 animate-pulse hover:bg-red-600" : "bg-zinc-800/80 border-white/10 hover:bg-zinc-700"}`}
                                        title={isRecording ? "إيقاف التسجيل" : "بدء التسجيل"}
                                    >
                                        <Disc className="h-5 w-5 sm:h-6 sm:w-6" />
                                    </button>
                                )}

                                <TrackToggle
                                    source={Track.Source.Microphone}
                                    className="p-3 sm:p-4 rounded-full bg-zinc-800/80 hover:bg-zinc-700 backdrop-blur-md text-white border border-white/10 transition-all lk-button-active:!bg-red-500"
                                />
                                <TrackToggle
                                    source={Track.Source.Camera}
                                    className="p-3 sm:p-4 rounded-full bg-zinc-800/80 hover:bg-zinc-700 backdrop-blur-md text-white border border-white/10 transition-all lk-button-active:!bg-red-500"
                                />

                                <button onClick={handleRaiseHand} className="p-3 sm:p-4 rounded-full bg-zinc-800/80 hover:bg-zinc-700 backdrop-blur-md text-white border border-white/10 transition-all" title="رفع اليد">
                                    <Hand className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-500" />
                                </button>

                                <TrackToggle
                                    source={Track.Source.ScreenShare}
                                    className="hidden sm:flex p-3 sm:p-4 rounded-full bg-zinc-800/80 hover:bg-zinc-700 backdrop-blur-md text-white border border-white/10 transition-all lk-button-active:!bg-primary"
                                />

                                <div className="w-px h-8 bg-white/20 mx-1 hidden sm:block"></div>

                                {/* أزرار فتح الشات والأعضاء (مهمة للموبايل) */}
                                <button onClick={() => toggleSidebar("chat")} className={`p-3 sm:p-4 rounded-full backdrop-blur-md border transition-all ${activeSidebar === "chat" ? "bg-primary text-white border-primary" : "bg-zinc-800/80 hover:bg-zinc-700 text-white border-white/10"}`}>
                                    <MessageSquare className="h-5 w-5 sm:h-6 sm:w-6" />
                                </button>
                                <button onClick={() => toggleSidebar("participants")} className={`p-3 sm:p-4 rounded-full backdrop-blur-md border transition-all ${activeSidebar === "participants" ? "bg-primary text-white border-primary" : "bg-zinc-800/80 hover:bg-zinc-700 text-white border-white/10"}`}>
                                    <Users className="h-5 w-5 sm:h-6 sm:w-6" />
                                </button>

                                <button
                                    onClick={() => setShowLeaveModal(true)}
                                    className="p-3 sm:px-6 rounded-full sm:rounded-[1.5rem] bg-red-500 hover:bg-red-600 shadow-lg text-white transition-all transform hover:scale-105 ml-2"
                                    title="مغادرة الجلسة"
                                >
                                    <PhoneOff className="h-5 w-5 sm:h-6 sm:w-6" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* الفيديوهات الصغيرة السفلية */}
                    {!isMaximized && (
                        <div className="h-24 sm:h-40 flex gap-2 sm:gap-4 w-full shrink-0 overflow-x-auto pb-1">
                            {otherTracks.length > 0 ? (
                                otherTracks.map((track) => (
                                    <div key={track.participant.sid + track.source} className="min-w-[120px] sm:min-w-[200px] flex-1 rounded-[1.5rem] sm:rounded-[2rem] overflow-hidden bg-zinc-800 shadow-sm relative border border-border/50">
                                        <ParticipantTile
                                            trackRef={track}
                                            className="w-full h-full object-cover [&_video]:object-cover [&_.lk-avatar]:hidden [&_.lk-participant-metadata]:hidden [&_.lk-focus-toggle-button]:hidden [&_.lk-connection-quality]:hidden"
                                        />
                                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-md px-2 py-1 rounded-full text-white text-[10px] sm:text-xs font-medium whitespace-nowrap truncate max-w-[90%]">
                                            {track.participant.identity} {track.participant.sid === localParticipant.sid && "(You)"}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="flex-1 rounded-[2rem] bg-gray-200/50 dark:bg-zinc-800/30 border border-dashed border-gray-300 dark:border-zinc-700 flex flex-col items-center justify-center text-gray-400 font-medium">
                                    <UserPlus className="h-5 w-5 sm:h-6 sm:w-6 mb-2 opacity-50" />
                                    <span className="text-xs sm:text-sm">Waiting for others</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* =========================================
                    العمود الأيمن (الشات النظيف) - متجاوب مع الموبايل
                    ========================================= */}
                {activeSidebar && !isMaximized && (
                    <div className="absolute inset-y-0 right-0 z-50 w-[85vw] max-w-[360px] lg:static lg:w-[380px] xl:w-[420px] flex flex-col gap-4 shrink-0 h-full bg-background lg:bg-transparent shadow-2xl lg:shadow-none transition-transform duration-300 animate-in slide-in-from-right-8 lg:animate-none">

                        <div className="flex-1 bg-white dark:bg-zinc-900 rounded-[2rem] shadow-sm flex flex-col overflow-hidden h-full border border-border/50 lg:border-none">

                            {/* زر إغلاق للموبايل فقط */}
                            <div className="flex justify-end p-2 lg:hidden">
                                <button onClick={() => setActiveSidebar(null)} className="p-2 rounded-full bg-muted text-muted-foreground hover:bg-destructive hover:text-white transition-colors">
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            {/* Tabs */}
                            <div className="p-3 pt-0 lg:pt-3">
                                <div className="flex bg-gray-50 dark:bg-zinc-800 p-1 rounded-full">
                                    <button
                                        onClick={() => setActiveSidebar('chat')}
                                        className={`flex-1 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${activeSidebar === 'chat' ? 'bg-black text-white dark:bg-white dark:text-black shadow-md' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
                                    >
                                        Room Chat
                                    </button>
                                    <button
                                        onClick={() => setActiveSidebar('participants')}
                                        className={`flex-1 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${activeSidebar === 'participants' ? 'bg-black text-white dark:bg-white dark:text-black shadow-md' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
                                    >
                                        Participants ({participants.length})
                                    </button>
                                </div>
                            </div>

                            {/* Chat Messages / Participants List */}
                            <div className="flex-1 overflow-y-auto px-4 sm:px-5 relative pb-4">
                                {activeSidebar === 'chat' ? (
                                    <div className="h-full [&_.lk-chat-form]:hidden [&_.lk-chat-header]:hidden [&_.lk-chat]:bg-transparent [&_.lk-chat]:border-none text-sm">
                                        <Chat />
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-3">
                                        {participants.map(p => {
                                            const isMe = p.sid === localParticipant.sid;
                                            return (
                                                <div key={p.sid} className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 dark:bg-zinc-800/50 rounded-xl border border-border/50 group hover:border-primary/50 transition-colors">
                                                    <div className="flex items-center gap-3 overflow-hidden">
                                                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary uppercase shrink-0">
                                                            {p.identity?.[0] || '?'}
                                                        </div>
                                                        <div className="flex flex-col truncate">
                                                            <span className="font-semibold text-xs sm:text-sm text-gray-800 dark:text-gray-200 truncate max-w-[120px]">
                                                                {p.identity} {isMe && <span className="text-[10px] text-primary ml-1">(You)</span>}
                                                            </span>
                                                            {p.isSpeaking && <span className="text-[10px] text-green-500 font-medium">Speaking...</span>}
                                                        </div>
                                                    </div>

                                                    {/* زر الطرد للمدرب فقط (لا يطرد نفسه) */}
                                                    {isInstructor && !isMe && (
                                                        <button
                                                            onClick={() => handleKick(p)}
                                                            className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 hover:text-white"
                                                            title="طرد الطالب"
                                                        >
                                                            <Ban className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Custom & Functional Chat Input */}
                            {activeSidebar === 'chat' && (
                                <form onSubmit={handleSendMessage} className="p-3 sm:p-4 border-t border-gray-100 dark:border-zinc-800">
                                    <div className="flex items-center gap-2 sm:gap-3 bg-gray-50 dark:bg-zinc-800 rounded-full p-1.5 sm:p-2 pr-2 sm:pr-3 border border-border/50 focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                                        <input
                                            type="text"
                                            value={messageMsg}
                                            onChange={(e) => setMessageMsg(e.target.value)}
                                            placeholder="Type a message..."
                                            className="flex-1 bg-transparent border-none outline-none px-3 sm:px-4 text-xs sm:text-sm text-gray-800 dark:text-gray-200 placeholder:text-gray-400"
                                        />
                                        <button
                                            type="submit"
                                            disabled={!messageMsg.trim()}
                                            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                                        >
                                            <Send className="h-3 w-3 sm:h-4 sm:w-4 ml-0.5" />
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Modal تأكيد الخروج */}
            {showLeaveModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" dir="rtl">
                    <div className="bg-card border border-border rounded-3xl shadow-2xl p-6 max-w-sm w-full mx-4 text-center">
                        <div className="mx-auto w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
                            <LogOut className="h-8 w-8 text-red-600 dark:text-red-400 rotate-180" />
                        </div>
                        <h2 className="text-xl font-bold text-foreground mb-2">مغادرة المحاضرة؟</h2>
                        <p className="text-muted-foreground mb-8 text-sm">
                            هل أنت متأكد أنك تريد إنهاء الاتصال ومغادرة الغرفة؟
                        </p>
                        <div className="flex gap-3 justify-center">
                            <button
                                onClick={() => setShowLeaveModal(false)}
                                className="px-5 py-3 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors font-medium flex-1"
                            >
                                إلغاء
                            </button>
                            <button
                                onClick={() => { setShowLeaveModal(false); handleDisconnect(); }}
                                className="px-5 py-3 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors font-medium flex-1 shadow-lg shadow-red-600/20"
                            >
                                نعم، خروج
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <RoomAudioRenderer />
        </div>
    );
}

export function RoomEvents({ isInstructor }: { isInstructor: boolean }) {
    const room = useRoomContext();

    useEffect(() => {
        if (!isInstructor) return;

        const handleParticipantConnected = (participant: RemoteParticipant) => {
            toast.info(`${participant.identity} joined the class`, {
                icon: <UserPlus className="h-4 w-4 text-primary" />,
            });
        };

        room.on(RoomEvent.ParticipantConnected, handleParticipantConnected);
        return () => {
            room.off(RoomEvent.ParticipantConnected, handleParticipantConnected);
        };
    }, [room, isInstructor]);

    return null;
}