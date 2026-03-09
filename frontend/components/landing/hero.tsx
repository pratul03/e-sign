import Link from 'next/link'
import { ArrowRight, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function Hero() {
  return (
    <section className="min-h-[90vh] flex flex-col items-center justify-center pt-20 px-4 sm:px-6 lg:px-8 text-center">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Badge */}
        <div className="inline-block">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/50 text-secondary-foreground border border-secondary">
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm font-medium">Trusted by 100,000+ businesses worldwide</span>
          </span>
        </div>

        {/* Heading */}
        <div className="space-y-4">
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-foreground leading-tight">
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Sign Documents Instantly
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Legally binding digital signatures that work everywhere. Fast, secure, and compliant with global standards.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
          <Link href="/signup">
            <Button size="lg" className="gap-2">
              Get Started Free
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline">
              Sign In
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 pt-8 text-sm">
          <div>
            <p className="text-2xl font-bold text-primary">99.9%</p>
            <p className="text-muted-foreground">Uptime</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-primary">2 Seconds</p>
            <p className="text-muted-foreground">Avg. Sign Time</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-primary">256-bit</p>
            <p className="text-muted-foreground">Encryption</p>
          </div>
        </div>
      </div>
    </section>
  )
}
