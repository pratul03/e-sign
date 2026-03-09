'use client'

import { LandingNavbar } from '@/components/landing/navbar'
import { Hero } from '@/components/landing/hero'
import { FeaturesSection } from '@/components/landing/features-section'
import { NavbarShowcase } from '@/components/landing/navbar-showcase'
import { FeaturesMarquee } from '@/components/landing/features-marquee'
import { ReviewsMarquee } from '@/components/landing/reviews-marquee'
import { PricingSection } from '@/components/landing/pricing-section'
import { CTASection } from '@/components/landing/cta-section'
import { Footer } from '@/components/landing/footer'

export default function Home() {
  return (
    <main className="min-h-screen">
      <LandingNavbar />
      <div className="pt-16">
        <Hero />
        <FeaturesSection />
        <NavbarShowcase />
        <FeaturesMarquee />
        <ReviewsMarquee />
        <PricingSection />
        <CTASection />
        <Footer />
      </div>
    </main>
  )
}
