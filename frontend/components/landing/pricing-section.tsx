'use client'

import Link from 'next/link'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'

const plans = [
  {
    name: 'Starter',
    price: '$29',
    period: 'per month',
    description: 'Perfect for individuals and small teams',
    features: [
      'Up to 50 documents/month',
      'Digital signatures',
      'Basic analytics',
      'Email support',
      '2GB storage',
      'Standard templates',
    ],
    cta: 'Start Free Trial',
    highlight: false,
  },
  {
    name: 'Professional',
    price: '$99',
    period: 'per month',
    description: 'For growing businesses and teams',
    features: [
      'Unlimited documents',
      'Digital & advanced signatures',
      'Advanced analytics',
      'Priority email & chat support',
      '100GB storage',
      'Custom templates',
      'Team management',
      'API access',
    ],
    cta: 'Start Free Trial',
    highlight: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: 'contact sales',
    description: 'For large organizations with custom needs',
    features: [
      'Everything in Professional',
      'Custom integrations',
      'Dedicated support',
      'Advanced security',
      'Custom compliance',
      'SLA guarantee',
      'White-label options',
      'Volume discounts',
    ],
    cta: 'Contact Sales',
    highlight: false,
  },
]

export function PricingSection() {
  return (
    <section id="pricing" className="py-24 px-4 sm:px-6 lg:px-8 bg-background">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-lg text-muted-foreground">
            Choose the perfect plan for your business. All plans include a 14-day free trial.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan, idx) => (
            <div
              key={idx}
              className={`rounded-2xl border transition-all duration-300 flex flex-col ${
                plan.highlight
                  ? 'border-primary bg-gradient-to-br from-primary/5 to-accent/5 shadow-xl scale-105 md:scale-100 lg:scale-105'
                  : 'border-border bg-card hover:border-primary/50 hover:shadow-lg'
              }`}
            >
              {/* Badge */}
              {plan.highlight && (
                <div className="px-6 pt-6">
                  <div className="inline-block px-3 py-1 rounded-full bg-primary/20 text-primary text-xs font-semibold">
                    Most Popular
                  </div>
                </div>
              )}

              {/* Plan Details */}
              <div className="px-6 pt-6 pb-8 border-b border-border/50">
                <h3 className="text-2xl font-bold text-foreground mb-2">{plan.name}</h3>
                <p className="text-muted-foreground text-sm mb-6">{plan.description}</p>

                {/* Price */}
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-4xl font-bold text-foreground">{plan.price}</span>
                  <span className="text-muted-foreground text-sm">/{plan.period}</span>
                </div>

                {/* CTA Button */}
                <Link href="/signup">
                  <Button
                    className="w-full"
                    variant={plan.highlight ? 'default' : 'outline'}
                  >
                    {plan.cta}
                  </Button>
                </Link>
              </div>

              {/* Features */}
              <div className="px-6 py-8 flex-1 flex flex-col">
                <ul className="space-y-4 flex-1">
                  {plan.features.map((feature, featureIdx) => (
                    <li key={featureIdx} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      <span className="text-muted-foreground text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div className="mt-20 max-w-3xl mx-auto">
          <h3 className="text-2xl font-bold text-foreground mb-8 text-center">
            Frequently Asked Questions
          </h3>
          <div className="space-y-4">
            {[
              {
                q: 'Can I change plans anytime?',
                a: 'Yes, you can upgrade or downgrade your plan at any time. Changes take effect at the next billing cycle.',
              },
              {
                q: 'What payment methods do you accept?',
                a: 'We accept all major credit cards, wire transfers, and can arrange custom payment terms for Enterprise customers.',
              },
              {
                q: 'Is there a free trial?',
                a: 'Yes, all plans come with a 14-day free trial. No credit card required to get started.',
              },
              {
                q: 'Do you offer discounts for annual billing?',
                a: 'Yes, we offer 15% off for annual plans and higher discounts for Enterprise customers.',
              },
            ].map((faq, idx) => (
              <div key={idx} className="p-6 rounded-lg border border-border bg-card">
                <h4 className="font-semibold text-foreground mb-2">{faq.q}</h4>
                <p className="text-muted-foreground text-sm">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
