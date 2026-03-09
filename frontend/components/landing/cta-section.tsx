import Link from 'next/link'
import { Button } from '@/components/ui/button'

export function CTASection() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-primary/5 to-accent/5 border-y border-border">
      <div className="max-w-4xl mx-auto text-center space-y-8">
        <h2 className="text-4xl sm:text-5xl font-bold text-foreground">
          Start signing documents today
        </h2>
        <p className="text-xl text-muted-foreground">
          No credit card required. Get instant access to DocSign's powerful features.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link href="/signup">
            <Button size="lg" className="w-full sm:w-auto">
              Create Free Account
            </Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline" className="w-full sm:w-auto">
              Sign In to Account
            </Button>
          </Link>
        </div>

        <p className="text-sm text-muted-foreground pt-4">
          🔒 Your data is secure. We never sell your information.
        </p>
      </div>
    </section>
  )
}
