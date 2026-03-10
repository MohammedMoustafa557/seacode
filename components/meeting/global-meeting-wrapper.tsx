"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMeetingContext } from "@/contexts/meeting-context";
import { LiveKitRoom, RoomAudioRenderer, TrackToggle } from "@livekit/components-react";
import { Track } from "livekit-client";
import { Maximize2, LogOut, Video } from "lucide-react";
import { toast } from "sonner";
import { MeetingInterface, RoomEvents } from "./meeting-interface"; // الواجهة اللي فصلناها في الخطوة 2

export function GlobalMeetingWrapper() {
    const { activeMeeting, leaveMeeting } = useMeetingContext();
    const pathname = usePathname();
    const router = useRouter();

    // لو مفيش ميتنج شغال، المكون ده مش هيعرض أي حاجة
    if (!activeMeeting) return null;

    const isFullScreen = pathname === `/meeting/${activeMeeting.id}`;

    const handleDisconnect = () => {
        leaveMeeting();
        toast.info("You left the meeting.");
        if (isFullScreen) {
            router.push("/workspace");
        }
    };

    return (
        <LiveKitRoom
            key={activeMeeting.token}
            video={true}
            audio={true}
            token={activeMeeting.token}
            connect={true}
            serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL}
            data-lk-theme="default"
            onDisconnected={handleDisconnect}
        >
            {isFullScreen ? (
                // 🟢 حالة الشاشة الكاملة (أنت داخل صفحة الميتنج)
                // بنستخدم fixed عشان نغطي الشاشة كلها تحت الـ Header
                <div className="fixed inset-0 z-40 bg-background pt-[var(--header-height)] flex flex-col">
                    <RoomEvents isInstructor={activeMeeting.isInstructor} />
                    <MeetingInterface isInstructor={activeMeeting.isInstructor} />
                </div>
            ) : (
                // 🟡 حالة النافذة المصغرة (أنت تتصفح المنصة)
                <div className="fixed bottom-6 right-6 z-[100] w-72 bg-card border border-border rounded-2xl shadow-2xl p-4 animate-in slide-in-from-bottom-5">
                    <div className="flex items-center justify-between mb-4 border-b border-border pb-2">
                        <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
                            <span className="font-semibold text-sm text-card-foreground">Meeting Active</span>
                        </div>
                        {/* زر العودة للميتنج */}
                        <button
                            onClick={() => router.push(`/meeting/${activeMeeting.id}`)}
                            className="p-1.5 bg-primary/10 text-primary rounded-md hover:bg-primary/20 transition-colors"
                            title="Return to Meeting"
                        >
                            <Maximize2 className="w-4 h-4" />
                        </button>
                    </div>

                    {/* أزرار التحكم المصغرة المايك والكاميرا والخروج */}
                    <div className="flex justify-center items-center gap-3">
                        <TrackToggle
                            source={Track.Source.Microphone}
                            className="p-2.5 bg-muted text-muted-foreground hover:text-foreground rounded-full hover:bg-muted/80 transition-colors"
                        />
                        <TrackToggle
                            source={Track.Source.Camera}
                            className="p-2.5 bg-muted text-muted-foreground hover:text-foreground rounded-full hover:bg-muted/80 transition-colors"
                        />
                        <div className="w-px h-6 bg-border mx-1" />
                        <button
                            onClick={handleDisconnect}
                            className="p-2.5 bg-destructive/10 text-destructive rounded-full hover:bg-destructive hover:text-destructive-foreground transition-colors"
                            title="Leave Meeting"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
            <RoomAudioRenderer />
        </LiveKitRoom>
    );
}