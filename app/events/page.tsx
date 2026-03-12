import { getUpcomingEvents } from "@/actions/events"
import { EventsGrid } from "@/components/events/events-grid"
import { HeroSection } from "@/components/events/hero-section"
import { Award, BookOpen, Code2, Users } from "lucide-react"

export default async function PublicEventsPage() {
    const upcomingEvents = await getUpcomingEvents()
    const mainInstructor = upcomingEvents[0]?.instructor

    return (
        <div className="min-h-screen bg-background relative overflow-hidden">
            {/* Background decoration */}
            <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-primary/10 to-background/0 -z-10 pointer-events-none" />
            <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/20 rounded-full blur-[100px] -z-10 pointer-events-none" />
            <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-secondary/20 rounded-full blur-[100px] -z-10 pointer-events-none" />

            <HeroSection nearestEvent={upcomingEvents[0]} />

            <main className="container mx-auto px-6 py-12 z-10 relative space-y-32">

                {/* 🎯 الخطوة الثانية: قسم "تعرف على المحاضر" لبناء الثقة (ديناميكي) */}
                {mainInstructor && (
                    <section className="max-w-5xl mx-auto relative group">
                        <div className="absolute -inset-1 rounded-[3rem] bg-gradient-to-r from-primary/30 to-secondary/30 opacity-50 blur-xl transition duration-1000"></div>
                        <div className="relative rounded-[2.5rem] bg-card/80 border border-white/10 glassmorphism p-10 md:p-14 shadow-2xl flex flex-col md:flex-row items-center gap-10">

                            {/* صورة المحاضر */}
                            <div className="relative shrink-0">
                                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-primary to-secondary animate-spin-slow blur-md opacity-70"></div>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={mainInstructor.avatar_url || "/placeholder-user.jpg"}
                                    alt={mainInstructor.full_name}
                                    fetchPriority="high"
                                    loading="eager"
                                    className="relative w-40 h-40 md:w-48 md:h-48 rounded-full border-4 border-background object-cover shadow-2xl"
                                />
                            </div>

                            {/* بيانات المحاضر */}
                            <div className="text-center md:text-right space-y-4 flex-1" dir="rtl">
                                <div className="inline-flex items-center justify-center md:justify-start rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-medium text-primary mb-2" dir="ltr">
                                    <Award className="w-4 h-4 mr-2" />
                                    {(mainInstructor as any).headline || "Sea Code Expert Instructor"}
                                </div>

                                <h2 className="text-3xl md:text-4xl font-bold text-foreground" dir="ltr">
                                    {mainInstructor.full_name}
                                </h2>

                                <p className="text-lg text-muted-foreground leading-relaxed">
                                    {(mainInstructor as any).bio || (
                                        <>
                                            مطور برمجيات محترف بشغف كبير لنقل المعرفة. هدفي في <bdi className="text-primary font-bold tracking-wide">Sea Code Academy</bdi> هو تبسيط المفاهيم البرمجية المعقدة، وتقديم خلاصة خبرتي في سوق العمل بخطوات عملية وتطبيقية، لتضع قدمك بثبات على بداية طريقك المهني.
                                        </>
                                    )}
                                </p>

                                {/* إحصائيات سريعة تبني ثقة */}
                                <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 pt-4">
                                    <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                                        <div className="p-2 rounded-lg bg-primary/10 text-primary"><Users className="w-5 h-5" /></div>
                                        دعم وتوجيه مستمر
                                    </div>
                                    <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                                        <div className="p-2 rounded-lg bg-secondary/10 text-secondary"><Code2 className="w-5 h-5" /></div>
                                        تطبيق عملي 100%
                                    </div>
                                    <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                                        <div className="p-2 rounded-lg bg-green-500/10 text-green-500"><BookOpen className="w-5 h-5" /></div>
                                        محتوى مواكب للسوق
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* قسم الورش القادمة (الـ Grid) */}
                <section>
                    <div className="text-center mb-16 space-y-4">
                        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                            Upcoming <span className="text-primary text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/60">Workshops</span>
                        </h2>
                        <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
                            انضم لجلساتنا التفاعلية المجانية. اتعلم مهارات جديدة، اسأل براحتك، وارفع مستواك في البرمجة.
                        </p>
                    </div>

                    <EventsGrid events={upcomingEvents} />
                </section>

            </main>
        </div>
    )
}