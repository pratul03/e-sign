'use client'

import { LandingNavbar } from '@/components/landing/navbar'
import { PricingSection } from '@/components/landing/pricing-section'
import { Footer } from '@/components/landing/footer'
import { CTASection } from '@/components/landing/cta-section'

export default function PricingPage() {
  return (
    <main className="min-h-screen">
      <LandingNavbar />
      <div className="pt-16">
        <div className="py-12 px-4 sm:px-6 lg:px-8 text-center border-b border-border">
          <div className="max-w-3xl mx-auto">
            <h1 className="text-5xl sm:text-6xl font-bold text-foreground mb-4">
              Pricing Plans
            </h1>
            <p className="text-xl text-muted-foreground">
              Find the perfect plan for your business needs
            </p>
          </div>
        </div>
        <PricingSection />
        <CTASection />
        <Footer />
      </div>
    </main>
  )
}
