import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Check, Sparkles } from "lucide-react"

const plans = [
  {
    name: "Free",
    description: "Perfect for getting started",
    price: 0,
    period: "forever",
    features: [
      "Access to 5 free courses",
      "Community forum access",
      "Basic code editor",
      "Weekly live Q&A sessions",
      "Email support",
    ],
    cta: "Start Free",
    href: "/register",
  },
  {
    name: "Pro",
    description: "Best for serious learners",
    price: 29,
    period: "month",
    popular: true,
    features: [
      "All 50+ courses included",
      "AI-powered code reviews",
      "Live interactive sessions",
      "Personal learning roadmap",
      "Certificate of completion",
      "Priority support",
      "Offline downloads",
      "Project portfolio builder",
    ],
    cta: "Start Pro Trial",
    href: "/register?plan=pro",
  },
  {
    name: "Team",
    description: "For companies and bootcamps",
    price: 99,
    period: "month",
    features: [
      "Everything in Pro",
      "Up to 25 team members",
      "Admin dashboard",
      "Progress tracking",
      "Custom learning paths",
      "Dedicated account manager",
      "API access",
      "SSO integration",
    ],
    cta: "Contact Sales",
    href: "/contact",
  },
]

export function PricingSection() {
  return (
    <section id="pricing" className="border-t border-border bg-muted/30 py-20 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-base font-semibold text-primary">Pricing</h2>
          <p className="mt-2 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Choose Your Learning Path
          </p>
          <p className="mt-4 text-pretty text-lg text-muted-foreground">
            Start free and upgrade as you grow. All plans include access to our supportive community.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="mx-auto mt-16 grid max-w-5xl gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <Card
              key={plan.name}
              className={`relative flex flex-col ${plan.popular ? "border-primary shadow-lg ring-1 ring-primary" : ""}`}
            >
              {plan.popular && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 gap-1">
                  <Sparkles className="h-3 w-3" />
                  Most Popular
                </Badge>
              )}
              <CardHeader className="pb-4">
                <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
                <p className="text-sm text-muted-foreground">{plan.description}</p>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-foreground">${plan.price}</span>
                  <span className="text-muted-foreground">/{plan.period}</span>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span className="text-sm text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <Button className="w-full" variant={plan.popular ? "default" : "outline"} asChild>
                  <Link href={plan.href}>{plan.cta}</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* FAQ Teaser */}
        <div className="mt-16 text-center">
          <p className="text-muted-foreground">
            Have questions?{" "}
            <Link href="/faq" className="font-medium text-primary hover:underline">
              Check our FAQ
            </Link>{" "}
            or{" "}
            <Link href="/contact" className="font-medium text-primary hover:underline">
              contact us
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}
