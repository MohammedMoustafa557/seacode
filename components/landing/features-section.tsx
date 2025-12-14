import {
  Monitor,
  Users,
  Zap,
  Award,
  Video,
  Code,
  Brain,
  MessageSquare,
  Globe,
  Rocket,
  Shield,
  Clock,
} from "lucide-react"

const features = [
  {
    icon: Video,
    title: "Live Interactive Sessions",
    description: "Join real-time classes with expert instructors. Ask questions, collaborate, and learn together.",
  },
  {
    icon: Code,
    title: "Hands-On Coding",
    description: "Practice in our integrated IDE with instant feedback. Build real projects from day one.",
  },
  {
    icon: Brain,
    title: "AI-Powered Reviews",
    description: "Get instant code reviews and suggestions from our AI grader. Learn clean code principles.",
  },
  {
    icon: Award,
    title: "Gamified Learning",
    description: "Earn XP, unlock badges, and climb leaderboards. Stay motivated with daily streaks.",
  },
  {
    icon: Users,
    title: "Community & Cohorts",
    description: "Connect with fellow learners, join study groups, and attend offline meetups in your city.",
  },
  {
    icon: Monitor,
    title: "Portfolio Builder",
    description: "Showcase your projects and achievements. Build a professional portfolio as you learn.",
  },
  {
    icon: MessageSquare,
    title: "Live Chat Support",
    description: "Get help when you need it. Chat with instructors and TAs during live sessions.",
  },
  {
    icon: Globe,
    title: "Learn Anywhere",
    description: "Access courses on any device. Download lessons for offline learning.",
  },
  {
    icon: Rocket,
    title: "Career Roadmap",
    description: "Follow structured learning paths from beginner to job-ready developer.",
  },
  {
    icon: Shield,
    title: "Verified Certificates",
    description: "Earn industry-recognized certificates upon course completion.",
  },
  {
    icon: Clock,
    title: "Self-Paced Options",
    description: "Learn at your own pace with recorded sessions and flexible deadlines.",
  },
  {
    icon: Zap,
    title: "Instant Feedback",
    description: "Submit assignments and receive detailed feedback within 24 hours.",
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="border-t border-border bg-muted/30 py-20 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-base font-semibold text-primary">Platform Features</h2>
          <p className="mt-2 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Everything You Need to Succeed
          </p>
          <p className="mt-4 text-pretty text-lg text-muted-foreground">
            Our platform combines the best of live instruction, hands-on practice, and community support to accelerate
            your learning.
          </p>
        </div>

        {/* Features Grid */}
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group relative rounded-xl border border-border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-lg"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-foreground">{feature.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
