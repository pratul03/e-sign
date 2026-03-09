'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Moon, Sun, CheckCircle2, Lock, Zap, Users, Shield, FileText } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'

const features = [
  {
    icon: Zap,
    title: 'Lightning Fast',
    description: 'Sign documents in seconds',
  },
  {
    icon: Lock,
    title: 'Bank-Grade Security',
    description: 'Military-grade encryption',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    description: 'Work together seamlessly',
  },
  {
    icon: Shield,
    title: 'Legally Binding',
    description: 'ISO 27001 certified',
  },
]

const pricingTiers = [
  {
    name: 'Starter',
    price: '$29',
    description: 'For individuals',
  },
  {
    name: 'Professional',
    price: '$99',
    description: 'For teams',
    featured: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    description: 'For enterprises',
  },
]

export function LandingNavbar() {
  const { theme, setTheme } = useTheme()
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)

  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-md border-b border-border z-50">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
            DS
          </div>
          <span className="hidden sm:inline">DocSign</span>
        </Link>

        {/* Center: Navigation Links */}
        <nav className="hidden md:flex items-center gap-1">
          {/* Features Dropdown */}
          <div
            className="relative group"
            onMouseEnter={() => setActiveDropdown('features')}
            onMouseLeave={() => setActiveDropdown(null)}
          >
            <button className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-secondary/50">
              Features
            </button>
            
            {/* Dropdown Content */}
            <div className="absolute left-0 mt-0 w-96 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pt-2">
              <div className="bg-background border border-border rounded-xl shadow-lg overflow-hidden">
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    {features.map((feature, idx) => {
                      const Icon = feature.icon
                      return (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer group/item"
                        >
                          <div className="flex gap-3">
                            <Icon className="w-5 h-5 text-primary flex-shrink-0 mt-1" />
                            <div>
                              <h4 className="font-semibold text-sm text-foreground group-hover/item:text-primary transition-colors">
                                {feature.title}
                              </h4>
                              <p className="text-xs text-muted-foreground">
                                {feature.description}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <Link href="#features" className="block">
                    <button className="w-full mt-4 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity">
                      Explore All Features
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Pricing Dropdown */}
          <div
            className="relative group"
            onMouseEnter={() => setActiveDropdown('pricing')}
            onMouseLeave={() => setActiveDropdown(null)}
          >
            <button className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-secondary/50">
              Pricing
            </button>
            
            {/* Dropdown Content */}
            <div className="absolute left-0 mt-0 w-96 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pt-2">
              <div className="bg-background border border-border rounded-xl shadow-lg overflow-hidden">
                <div className="p-6">
                  <div className="grid grid-cols-3 gap-3">
                    {pricingTiers.map((tier, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-lg transition-all cursor-pointer ${
                          tier.featured
                            ? 'bg-primary/10 border-2 border-primary'
                            : 'bg-secondary/50 border border-border hover:border-primary/50'
                        }`}
                      >
                        {tier.featured && (
                          <div className="mb-2">
                            <span className="inline-block px-2 py-1 text-xs font-semibold bg-primary text-primary-foreground rounded">
                              Popular
                            </span>
                          </div>
                        )}
                        <h4 className="font-semibold text-sm text-foreground">{tier.name}</h4>
                        <p className="text-xs text-muted-foreground mb-2">{tier.description}</p>
                        <div className="text-xl font-bold text-primary">{tier.price}</div>
                        {tier.featured && (
                          <div className="mt-3 space-y-1">
                            {[
                              'Unlimited signatures',
                              'Team collaboration',
                              'Priority support',
                            ].map((feature, i) => (
                              <div key={i} className="flex items-center gap-2">
                                <CheckCircle2 className="w-3 h-3 text-primary" />
                                <span className="text-xs text-muted-foreground">{feature}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <Link href="/pricing" className="block">
                    <button className="w-full mt-4 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity">
                      View Full Pricing
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <Link href="#" className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-secondary/50">
            Security
          </Link>
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="rounded-lg"
          >
            <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>

          <div className="hidden sm:flex gap-2">
            <Link href="/login">
              <Button variant="outline">Sign In</Button>
            </Link>
            <Link href="/signup">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
