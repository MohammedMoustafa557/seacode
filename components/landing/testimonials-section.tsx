import Image from "next/image"
import { Card, CardContent } from "@/components/ui/card"
import { Star, Quote } from "lucide-react"

const testimonials = [
  {
    name: "Sarah Chen",
    role: "Frontend Developer at Stripe",
    avatar: "/professional-asian-woman-headshot.jpg",
    content:
      "Sea Code Academy transformed my career. The live sessions and AI feedback helped me write cleaner code than I ever thought possible. I landed my dream job within 4 months of graduating!",
    rating: 5,
  },
  {
    name: "Marcus Johnson",
    role: "Full Stack Engineer at Shopify",
    avatar: "/professional-black-man-headshot.png",
    content:
      "The community aspect is what sets this academy apart. I made lifelong friends in my cohort, and we still do weekly coding sessions together. The instructors genuinely care about your success.",
    rating: 5,
  },
  {
    name: "Elena Rodriguez",
    role: "Software Engineer at Google",
    avatar: "/professional-latina-woman-headshot.png",
    content:
      "Coming from a non-tech background, I was nervous about learning to code. The structured roadmap and constant support made the journey smooth. Now I'm at my dream company!",
    rating: 5,
  },
  {
    name: "James Park",
    role: "React Developer at Vercel",
    avatar: "/professional-korean-man-headshot.png",
    content:
      "The clean code principles I learned here have made me stand out in every interview. The gamification kept me motivated, and the portfolio I built got me noticed by recruiters.",
    rating: 5,
  },
]

export function TestimonialsSection() {
  return (
    <section className="py-20 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-base font-semibold text-primary">Student Success Stories</h2>
          <p className="mt-2 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Join Thousands of Successful Graduates
          </p>
          <p className="mt-4 text-pretty text-lg text-muted-foreground">
            Our students have gone on to work at top tech companies around the world.
          </p>
        </div>

        {/* Testimonials Grid */}
        <div className="mt-16 grid gap-6 sm:grid-cols-2">
          {testimonials.map((testimonial) => (
            <Card key={testimonial.name} className="relative overflow-hidden">
              <Quote className="absolute right-4 top-4 h-8 w-8 text-primary/10" />
              <CardContent className="p-6">
                <div className="flex gap-1">
                  {Array.from({ length: testimonial.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-yellow-500 text-yellow-500" />
                  ))}
                </div>
                <p className="mt-4 text-muted-foreground">{testimonial.content}</p>
                <div className="mt-6 flex items-center gap-4">
                  <div className="relative h-12 w-12 overflow-hidden rounded-full">
                    <Image
                      src={testimonial.avatar || "/placeholder.svg"}
                      alt={testimonial.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{testimonial.name}</p>
                    <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Company Logos */}
        <div className="mt-16 border-t border-border pt-12">
          <p className="text-center text-sm text-muted-foreground">Our graduates work at leading tech companies</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-8 opacity-60 grayscale">
            {["Google", "Meta", "Amazon", "Stripe", "Vercel", "Shopify"].map((company) => (
              <div key={company} className="text-lg font-bold text-foreground">
                {company}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
