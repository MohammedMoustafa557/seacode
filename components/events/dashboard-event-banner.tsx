import { getUpcomingEvents } from "@/actions/events"
import { createClient } from "@/utils/supabase/server"
// لاحظ إني شلت Sparkles من هنا لأننا هنستخدم اللوجو بتاعك
import { Calendar, Gift } from "lucide-react"
import { RegistrationModal } from "@/components/events/registration-modal"

// 1. ده الكود اللي بيرسم اللوجو بتاعك كأيقونة متجاوبة مع الألوان
const AcademyIcon = ({ className }: { className?: string }) => (
    <svg
        viewBox="0 0 200 200"
        fill="currentColor"
        className={className}
        xmlns="http://www.w3.org/2000/svg"
    >
        {/* القوس الأيسر */}
        <path d="M70,35 c-20,0 -25,25 -30,45 c-3,10 -10,15 -20,20 c10,5 17,10 20,20 c5,20 10,45 30,45 l0,-20 c-12,0 -15,-20 -18,-35 c-1,-5 -2,-8 -10,-10 c8,-2 9,-5 10,-10 c3,-15 6,-35 18,-35 z" />
        {/* القوس الأيمن */}
        <path d="M130,35 c20,0 25,25 30,45 c3,10 10,15 20,20 c-10,5 -17,10 -20,20 c-5,20 -10,45 -30,45 l0,-20 c12,0 15,-20 18,-35 c1,-5 2,-8 10,-10 c-8,-2 -9,-5 -10,-10 c-3,-15 -6,-35 -18,-35 z" />
        {/* الدوامة في المنتصف (تصميم محاكي) */}
        <path d="M100,50 c-27.6,0 -50,22.4 -50,50 c0,27.6 22.4,50 50,50 c16.5,0 31.1,-8 40,-20 c-12,12 -30,15 -45,5 c-18,-12 -22,-38 -8,-55 c14,-17 40,-15 52,2 c2,3 3,7 3,11 c0,-23.7 -19.3,-43 -42,-43 z" />
        <path d="M100,75 c-13.8,0 -25,11.2 -25,25 c0,13.8 11.2,25 25,25 c13.8,0 25,-11.2 25,-25 c0,-4 -1,-8 -3,-11 c-8,12 -25,15 -35,5 c-10,-10 -8,-27 4,-35 c4,-3 9,-4 14,-4 z" />
    </svg>
)

export async function DashboardEventBanner() {
    const upcomingEvents = await getUpcomingEvents()
    const nearestEvent = upcomingEvents[0]

    // 1. لو مفيش ورش قادمة، متخفي البانر
    if (!nearestEvent) return null

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    // 2. لازم يكون مسجل دخول (عشان ده داشبورد)
    if (!user) return null

    // 3. الفحص الذكي: هل الطالب ده سجل في الورشة دي قبل كده؟
    const { data: registration } = await supabase
        .from("event_registrations")
        .select("id")
        .eq("event_id", nearestEvent.id)
        .eq("user_id", user.id)
        .single()

    // لو مسجل، اخفي البانر عشان منزعجوش
    if (registration) return null

    // تظبيط شكل التاريخ
    const date = new Date(nearestEvent.scheduled_at).toLocaleDateString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
    })

    return (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary/20 via-background to-background border border-primary/20 p-6 mb-8 shadow-lg group">
            {/* تأثيرات الإضاءة في الخلفية */}
            <div className="absolute top-0 right-0 -mt-8 -mr-8 w-32 h-32 bg-primary/30 blur-3xl rounded-full pointer-events-none transition-transform group-hover:scale-150 duration-700"></div>
            <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-transparent opacity-50"></div>

            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">

                {/* الجزء اليمين (النص والأيقونة) */}
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
                        {/* 2. هنا استخدمنا اللوجو بتاعك بدل Sparkles بنفس التأثيرات */}
                        <AcademyIcon className="w-6 h-6 text-primary animate-pulse" />
                    </div>
                    <div className="space-y-1">
                        <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                            🔥 ورشة عمل مجانية قريباً!
                        </h3>
                        <p className="text-muted-foreground text-sm max-w-xl leading-relaxed">
                            لا تفوت فرصة الحضور في ورشة <strong className="text-foreground">{nearestEvent.title}</strong>.
                            احجز مقعدك الآن لتصلك <span className="text-primary font-medium">هدية وكود خصم 20%</span> في نهاية البث.
                        </p>
                        <div className="flex items-center gap-4 mt-2">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-primary bg-primary/10 w-fit px-2.5 py-1 rounded-md">
                                <Calendar className="w-3.5 h-3.5" />
                                {date}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs font-medium text-secondary bg-secondary/10 w-fit px-2.5 py-1 rounded-md">
                                <Gift className="w-3.5 h-3.5" />
                                خصم حصري
                            </div>
                        </div>
                    </div>
                </div>

                {/* الجزء الشمال (الزرار) */}
                <div className="shrink-0 w-full md:w-auto">
                    <RegistrationModal
                        event={nearestEvent}
                        buttonText="احجز مقعدك مجاناً"
                        className="w-full md:w-auto h-12 px-8 shadow-lg shadow-primary/20"
                    />
                </div>

            </div>
        </div>
    )
}