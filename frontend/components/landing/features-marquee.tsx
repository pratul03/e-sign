'use client'

import { Check } from 'lucide-react'

const features = [
  'Cloud-based signing',
  'Real-time tracking',
  'API integration',
  'Audit trails',
  'Multi-language support',
  'HIPAA compliant',
  'SOC 2 Type II',
  'Mobile friendly',
  'Custom branding',
  'Team collaboration',
]

export function FeaturesMarquee() {
  // Double the features array for seamless loop
  const extendedFeatures = [...features, ...features]

  return (
    <section className="py-16 overflow-hidden bg-card border-y border-border">
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground">Packed with Enterprise Features</h2>
          <p className="text-muted-foreground mt-2">Everything you need for secure document signing</p>
        </div>

        {/* Marquee Container */}
        <div className="relative flex overflow-hidden mask-gradient">
          <div className="flex gap-4 animate-scroll whitespace-nowrap">
            {extendedFeatures.map((feature, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 px-6 py-3 bg-background border border-border rounded-full flex-shrink-0 hover:border-primary transition-colors"
              >
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                <span className="text-sm font-medium text-foreground">{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes scroll {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(calc(-50% - 8px));
          }
        }

        .animate-scroll {
          animation: scroll 30s linear infinite;
        }

        .mask-gradient {
          mask-image: linear-gradient(
            to right,
            rgba(0, 0, 0, 0) 0%,
            rgba(0, 0, 0, 1) 10%,
            rgba(0, 0, 0, 1) 90%,
            rgba(0, 0, 0, 0) 100%
          );
        }
      `}</style>
    </section>
  )
}
