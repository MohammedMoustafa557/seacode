import { HeroSection } from "@/components/landing/hero-section"
import { FeaturesSection } from "@/components/landing/features-section"
// لاحظ: تأكد من مسار الكورسات (هل هو في sections أم landing؟)
import { CoursesSection } from "@/components/landing/courses-section"
import { AboutSection } from "@/components/landing/about-section"
import { TestimonialsSection } from "@/components/landing/testimonials-section"
import { PricingSection } from "@/components/landing/pricing-section"
import { CTASection } from "@/components/landing/cta-section"
import { LandingFooter } from "@/components/landing/landing-footer"
import { LandingNavbar } from "@/components/landing/landing-navbar" // 👈 رجعنا للاستيراد العادي

export default function HomePage() {
    return (
        <div className="min-h-screen bg-background">
            <LandingNavbar />
            <main>
                <HeroSection />
                <FeaturesSection />
                <CoursesSection />
                <AboutSection />
                <TestimonialsSection />
                <PricingSection />
                <CTASection />
            </main>
            <LandingFooter />
        </div>
    )
}