import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowRight, Play, Sparkles, Users, Award, Code } from "lucide-react"

export function HeroSection() {
  return (
      <section className="relative overflow-hidden pb-20 pt-16 sm:pb-32 sm:pt-24">
        {/* Background Gradient (زي ما هو) */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-background to-background" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
        </div>

        {/* Animated Wave Pattern (زي ما هو) */}
        <div className="absolute bottom-0 left-0 right-0 -z-10 h-64 opacity-30">
          <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-full">
            <path
                fill="currentColor"
                className="text-primary/20"
                d="M0,160L48,170.7C96,181,192,203,288,186.7C384,171,480,117,576,117.3C672,117,768,171,864,181.3C960,192,1056,160,1152,149.3C1248,139,1344,149,1392,154.7L1440,160L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
            />
          </svg>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-8">
            {/* Left Content (زي ما هو بالظبط) */}
            <div className="text-center lg:text-left">
              <Badge variant="secondary" className="mb-4 gap-1.5 py-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                New: AI-Powered Code Reviews
              </Badge>

              <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Dive Deep Into
                <span className="mt-1 block text-primary">Clean Code Mastery</span>
              </h1>

              <p className="mx-auto mt-6 max-w-xl text-pretty text-lg text-muted-foreground lg:mx-0">
                Welcome to Sea Code Academy! Join thousands of aspiring developers on an immersive learning journey.
                Master programming through live sessions, hands-on projects, and real-time AI feedback.
              </p>

              <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row lg:justify-start">
                <Button size="lg" asChild className="w-full sm:w-auto">
                  <Link href="/register">
                    Start Learning Free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="w-full gap-2 sm:w-auto bg-transparent">
                  <Play className="h-4 w-4" />
                  Watch Demo
                </Button>
              </div>

              {/* Stats */}
              <div className="mt-12 grid grid-cols-3 gap-4 border-t border-border pt-8">
                <div className="text-center lg:text-left">
                  <div className="flex items-center justify-center gap-1.5 lg:justify-start">
                    <Users className="h-4 w-4 text-primary" />
                    <span className="text-2xl font-bold text-foreground">15K+</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Active Students</p>
                </div>
                <div className="text-center lg:text-left">
                  <div className="flex items-center justify-center gap-1.5 lg:justify-start">
                    <Code className="h-4 w-4 text-primary" />
                    <span className="text-2xl font-bold text-foreground">50+</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Expert Courses</p>
                </div>
                <div className="text-center lg:text-left">
                  <div className="flex items-center justify-center gap-1.5 lg:justify-start">
                    <Award className="h-4 w-4 text-primary" />
                    <span className="text-2xl font-bold text-foreground">98%</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Success Rate</p>
                </div>
              </div>
            </div>

            {/* Right Content - Hero Image/Illustration */}
            <div className="relative hidden lg:block">
              {/* ✨ التعديل الأول هنا:
                ضفت transition و hover effect للكونتينر الرئيسي عشان يدي إحساس بالحياة لما الماوس ييجي عليه
            */}
              <div className="relative mx-auto aspect-square max-w-lg transition-transform duration-500 hover:scale-[1.02] hover:rotate-1">

                {/* ✨ التعديل الثاني (السحر كله هنا):
                  ده div جديد تماماً، وظيفته يعمل التوهج الخلفي.
                  - inset-6: عشان يخرج بره حدود المربع الأصلي.
                  - z-10: عشان يرجع ورا المربع.
                  - blur-3xl: عشان يعمل تأثير الضوء الناعم.
                  - animate-pulse: عشان ينور ويطفي كأنه بيتنفس.
              */}
                <div className="absolute -inset-6 -z-10 rounded-full bg-gradient-to-tr from-purple-600/30 via-primary/30 to-cyan-500/30 blur-3xl animate-pulse md:-inset-10" />

                {/* Code Editor Preview */}
                {/* ✨ تعديل بسيط هنا:
                  غيرت bg-card لـ bg-card/90 عشان يبقى فيه شفافية بسيطة جداً والضوء الخلفي يعدي منه،
                  وضفت backdrop-blur-sm عشان يعزز التأثير الزجاجي.
              */}
                <div className="absolute inset-0 rounded-2xl border border-border bg-card/90 p-4 shadow-2xl backdrop-blur-sm">
                  <div className="flex items-center gap-2 border-b border-border pb-3">
                    <div className="h-3 w-3 rounded-full bg-destructive/80" /> {/* زودت ال opacity شوية */}
                    <div className="h-3 w-3 rounded-full bg-yellow-500/80" />
                    <div className="h-3 w-3 rounded-full bg-green-500/80" />
                    <span className="ml-2 text-xs text-muted-foreground">lesson-1.tsx</span>
                  </div>
                  {/* ... باقي محتوى الكود زي ما هو بالظبط ... */}
                  <div className="mt-4 space-y-2 font-mono text-sm">
                    <div>
                      <span className="text-purple-400">function</span>{" "}
                      <span className="text-cyan-400">greetStudent</span>
                      <span className="text-foreground">(</span>
                      <span className="text-orange-400">name</span>
                      <span className="text-foreground">: </span>
                      <span className="text-green-400">string</span>
                      <span className="text-foreground">) {"{"}</span>
                    </div>
                    <div className="pl-4">
                      <span className="text-purple-400">return</span>{" "}
                      <span className="text-green-400">`Welcome to Sea Code, </span>
                      <span className="text-foreground">{"${"}</span>
                      <span className="text-orange-400">name</span>
                      <span className="text-foreground">{"}"}</span>
                      <span className="text-green-400">!`</span>
                      <span className="text-foreground">;</span>
                    </div>
                    <div>
                      <span className="text-foreground">{"}"}</span>
                    </div>
                    <div className="mt-4">
                      <span className="text-muted-foreground">{"// Your coding journey starts here"}</span>
                    </div>
                    <div>
                      <span className="text-cyan-400">greetStudent</span>
                      <span className="text-foreground">(</span>
                      <span className="text-green-400">"Developer"</span>
                      <span className="text-foreground">);</span>
                    </div>
                  </div>
                </div>

                {/* Floating Elements (زي ما هما مع إضافة أنيميشن بسيط) */}
                <div className="absolute -right-4 top-8 rounded-lg border border-border bg-card/95 p-3 shadow-lg backdrop-blur-md animate-bounce duration-[3000ms]">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500/20">
                      <svg className="h-4 w-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span className="text-sm font-medium">Clean Code: 95%</span>
                  </div>
                </div>

                <div className="absolute -left-4 bottom-16 rounded-lg border border-border bg-card/95 p-3 shadow-lg backdrop-blur-md animate-bounce duration-[4000ms] delay-700">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20">
                      <Sparkles className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Level Up!</p>
                      <p className="text-xs text-muted-foreground">+250 XP earned</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
  )
}