import Image from "next/image"
import { CheckCircle, Target, Heart, Lightbulb } from "lucide-react"

const values = [
  {
    icon: Target,
    title: "Our Mission",
    description:
      "To make high-quality coding education accessible to everyone, everywhere. We believe in learning by doing.",
  },
  {
    icon: Heart,
    title: "Our Values",
    description:
      "We prioritize clean code, community support, and continuous improvement. Your success is our success.",
  },
  {
    icon: Lightbulb,
    title: "Our Approach",
    description:
      "Combining live instruction with AI-powered feedback, we create personalized learning experiences that work.",
  },
]

const highlights = [
  "Founded by industry veterans from Google, Meta, and Amazon",
  "Over 15,000 students have launched their tech careers with us",
  "98% of our graduates land jobs within 6 months",
  "Curriculum updated quarterly to match industry standards",
  "24/7 community support and mentorship programs",
  "Partnerships with 200+ hiring companies worldwide",
]

export function AboutSection() {
  return (
    <section id="about" className="border-t border-border bg-muted/30 py-20 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left - Image and Stats */}
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
              <Image src="/diverse-team-of-developers-collaborating-in-modern.jpg" alt="Sea Code Academy Team" fill className="object-cover" />
            </div>
            {/* Floating Stats Card */}
            <div className="absolute -bottom-6 -right-6 rounded-xl border border-border bg-card p-6 shadow-xl sm:bottom-8 sm:right-8">
              <div className="grid grid-cols-2 gap-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-primary">2019</p>
                  <p className="text-sm text-muted-foreground">Founded</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-primary">45+</p>
                  <p className="text-sm text-muted-foreground">Countries</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-primary">120+</p>
                  <p className="text-sm text-muted-foreground">Instructors</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-primary">15K+</p>
                  <p className="text-sm text-muted-foreground">Graduates</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right - Content */}
          <div className="flex flex-col justify-center">
            <h2 className="text-base font-semibold text-primary">About Us</h2>
            <p className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Empowering the Next Generation of Developers
            </p>
            <p className="mt-4 text-lg text-muted-foreground">
              Sea Code Academy was born from a simple idea: coding education should be engaging, practical, and
              accessible. We combine the structure of traditional education with the flexibility of online learning.
            </p>

            {/* Values */}
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {values.map((value) => (
                <div key={value.title} className="rounded-lg border border-border bg-card p-4">
                  <value.icon className="h-6 w-6 text-primary" />
                  <h3 className="mt-2 font-semibold text-foreground">{value.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{value.description}</p>
                </div>
              ))}
            </div>

            {/* Highlights */}
            <div className="mt-8 space-y-3">
              {highlights.map((highlight) => (
                <div key={highlight} className="flex items-start gap-3">
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <span className="text-muted-foreground">{highlight}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
