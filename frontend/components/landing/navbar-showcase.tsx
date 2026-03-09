'use client'

import { Menu, X, Bell, User, Search } from 'lucide-react'
import { useState } from 'react'

export function NavbarShowcase() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 bg-background">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
            Modern Interface Design
          </h2>
          <p className="text-lg text-muted-foreground">
            Experience our clean, intuitive navigation and UI components
          </p>
        </div>

        {/* Navbar Showcases */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Navbar Style 1: Minimal */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="h-16 bg-background flex items-center justify-between px-6 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded bg-primary"></div>
                <span className="font-semibold text-foreground">DocSign</span>
              </div>
              <nav className="hidden md:flex gap-6 text-sm">
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                  Features
                </a>
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                  Pricing
                </a>
              </nav>
              <div className="flex gap-2">
                <button className="px-3 py-1.5 text-sm rounded border border-border hover:bg-secondary transition-colors">
                  Sign In
                </button>
                <button className="px-3 py-1.5 text-sm rounded bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                  Get Started
                </button>
              </div>
            </div>
            <div className="p-8 bg-secondary/30">
              <p className="text-sm text-muted-foreground">Clean, minimal navbar perfect for SaaS applications</p>
            </div>
          </div>

          {/* Navbar Style 2: Feature-Rich */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="h-16 bg-background flex items-center justify-between px-6 border-b border-border">
              <div className="flex items-center gap-8 flex-1">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-primary"></div>
                  <span className="font-semibold text-foreground">DocSign</span>
                </div>
                <div className="hidden lg:flex gap-1">
                  <a href="#" className="px-3 py-2 rounded text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                    Dashboard
                  </a>
                  <a href="#" className="px-3 py-2 rounded text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                    Documents
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button className="p-2 rounded hover:bg-secondary transition-colors">
                  <Search className="w-5 h-5 text-muted-foreground" />
                </button>
                <button className="p-2 rounded hover:bg-secondary transition-colors relative">
                  <Bell className="w-5 h-5 text-muted-foreground" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full"></span>
                </button>
                <button className="p-2 rounded hover:bg-secondary transition-colors">
                  <User className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
            </div>
            <div className="p-8 bg-secondary/30">
              <p className="text-sm text-muted-foreground">Feature-rich navbar with search and notifications</p>
            </div>
          </div>

          {/* Navbar Style 3: Centered */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="h-16 bg-background flex items-center justify-center px-6 border-b border-border relative">
              <div className="absolute left-6 flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-primary"></div>
                <span className="hidden sm:inline font-semibold text-foreground">DocSign</span>
              </div>
              <nav className="flex gap-8 text-sm">
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                  Features
                </a>
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                  Pricing
                </a>
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                  About
                </a>
              </nav>
              <div className="absolute right-6">
                <button className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:bg-primary/90 transition-colors">
                  Get Started
                </button>
              </div>
            </div>
            <div className="p-8 bg-secondary/30">
              <p className="text-sm text-muted-foreground">Centered navigation for balanced design</p>
            </div>
          </div>

          {/* Navbar Style 4: With Mobile Menu */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="h-16 bg-background flex items-center justify-between px-6 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded bg-primary"></div>
                <span className="font-semibold text-foreground">DocSign</span>
              </div>
              <div className="hidden md:flex gap-4 text-sm">
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                  Products
                </a>
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors">
                  Pricing
                </a>
              </div>
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 rounded hover:bg-secondary transition-colors"
              >
                {isOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>
            {isOpen && (
              <div className="border-t border-border bg-secondary/20 p-4 space-y-2">
                <a href="#" className="block px-4 py-2 rounded hover:bg-secondary transition-colors text-sm">
                  Dashboard
                </a>
                <a href="#" className="block px-4 py-2 rounded hover:bg-secondary transition-colors text-sm">
                  Documents
                </a>
              </div>
            )}
            <div className="p-8 bg-secondary/30">
              <p className="text-sm text-muted-foreground">Responsive navbar with mobile menu toggle</p>
            </div>
          </div>
        </div>

        {/* UI Components Showcase */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Buttons', count: '6 variants' },
            { label: 'Forms', count: '8 styles' },
            { label: 'Cards', count: '5 layouts' },
            { label: 'Modals', count: '3 types' },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-6 rounded-lg border border-border bg-card text-center hover:border-primary/50 transition-colors"
            >
              <h4 className="font-semibold text-foreground mb-1">{item.label}</h4>
              <p className="text-sm text-muted-foreground">{item.count}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
