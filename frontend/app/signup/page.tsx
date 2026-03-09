'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Mail, Lock, User, ArrowRight, CheckCircle2, Users, Zap, Lock as LockIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/lib/stores'

export default function SignupPage() {
  const router = useRouter()
  const { signup, isAuthenticated, error, clearError } = useAuthStore()
  
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [localError, setLocalError] = useState('')

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard')
    }
  }, [isAuthenticated, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError('')
    
    // Validation
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match')
      return
    }

    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters')
      return
    }

    const nameParts = fullName.trim().split(' ')
    const firstName = nameParts[0]
    const lastName = nameParts.slice(1).join(' ') || 'User'

    setIsLoading(true)
    try {
      await signup(email, password, firstName, lastName)
      router.push('/dashboard')
    } catch (err) {
      setLocalError(error || 'Failed to create account')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    clearError()
  }, [])

  const passwordStrength = password.length > 0
    ? password.length < 6 ? 'weak' : password.length < 10 ? 'medium' : 'strong'
    : 'none'

  const benefits = [
    { icon: CheckCircle2, title: 'No Credit Card Required', desc: 'Start for free' },
    { icon: Zap, title: 'Instant Setup', desc: 'Get started in seconds' },
    { icon: Users, title: 'Team Ready', desc: 'Invite your team anytime' },
  ]

  const features = [
    'Free to start, no credit card required',
    'Unlimited document uploads',
    'Standard security & compliance',
  ]

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-accent via-primary to-accent/80 relative overflow-hidden p-12 flex-col justify-between">
        {/* Decorative Elements */}
        <div className="absolute top-32 right-10 w-80 h-80 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-20 w-96 h-96 bg-white/5 rounded-full blur-3xl" />

        {/* Content */}
        <div className="relative z-10 space-y-12">
          {/* Logo */}
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center font-bold text-white text-xl border border-white/30">
              DS
            </div>
            <span className="text-2xl font-bold text-white">DocSign</span>
          </Link>

          {/* Main Heading */}
          <div className="space-y-4 max-w-md">
            <h2 className="text-4xl font-bold text-white leading-tight">Start signing documents today</h2>
            <p className="text-white/80 text-lg">Join thousands of professionals and businesses who trust DocSign for secure digital signatures.</p>
          </div>

          {/* Benefits Grid */}
          <div className="space-y-4">
            {benefits.map((benefit, idx) => {
              const Icon = benefit.icon
              return (
                <div key={idx} className="flex gap-4 items-start">
                  <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-md flex items-center justify-center flex-shrink-0 border border-white/30">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-white font-semibold">{benefit.title}</h4>
                    <p className="text-white/70 text-sm">{benefit.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Footer Testimonial */}
        <div className="relative z-10 pt-12 border-t border-white/20">
          <p className="text-white/80 italic text-sm mb-3">"The easiest platform we've ever used. Our signing process is now 10x faster."</p>
          <p className="text-white font-semibold text-sm">Sarah Johnson, CEO at TechCorp</p>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="w-full lg:w-1/2 bg-background flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Logo */}
          <Link href="/" className="lg:hidden inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold">
              DS
            </div>
            <span className="font-bold text-xl">DocSign</span>
          </Link>

          {/* Header */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Create Account</h1>
            <p className="text-muted-foreground">Sign up and start signing documents securely</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Error Alert */}
            {(localError || error) && (
              <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 text-destructive text-sm">
                {localError || error}
              </div>
            )}
            {/* Full Name Field */}
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium text-foreground">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="name"
                  type="text"
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="pl-10"
                />
              </div>
            </div>

            {/* Email Field */}
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="pl-10"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-foreground">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-10"
                />
              </div>
              {/* Password Strength Indicator */}
              {password && (
                <div className="flex gap-1">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`h-1 flex-1 rounded-full ${
                        passwordStrength === 'weak'
                          ? i === 1
                            ? 'bg-destructive'
                            : 'bg-muted'
                          : passwordStrength === 'medium'
                          ? i <= 2
                            ? 'bg-accent'
                            : 'bg-muted'
                          : 'bg-primary'
                      }`}
                    />
                  ))}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                8+ characters with uppercase, lowercase, and numbers
              </p>
            </div>

            {/* Confirm Password Field */}
            <div className="space-y-2">
              <label htmlFor="confirm-password" className="text-sm font-medium text-foreground">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="pl-10"
                />
              </div>
            </div>

            {/* Terms Agreement */}
            <div className="flex items-start gap-3 pt-2">
              <input
                type="checkbox"
                id="terms"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                required
                className="w-4 h-4 mt-0.5 rounded border-border cursor-pointer"
              />
              <label htmlFor="terms" className="text-sm text-muted-foreground cursor-pointer">
                I agree to the{' '}
                <Link href="#" className="text-primary hover:underline font-medium">
                  Terms of Service
                </Link>
                {' '}and{' '}
                <Link href="#" className="text-primary hover:underline font-medium">
                  Privacy Policy
                </Link>
              </label>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              size="lg"
              className="w-full gap-2 mt-6"
              disabled={isLoading || !agreedToTerms}
            >
              {isLoading ? 'Creating account...' : 'Create Account'}
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-background text-muted-foreground">or</span>
            </div>
          </div>

          {/* OAuth Button */}
          <Button variant="outline" size="lg" className="w-full">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12.48 10.92v3.28h2.84c.58-1.80 2.38-3.08 4.6-3.08 1.48 0 2.84.56 3.96 1.68l2.85-2.85c-.72-.72-1.36-1.25-2.04-1.65 1.68 1.68 2.72 3.96 2.72 6.56 0 5.6-4.4 9.92-9.92 9.92-5.6 0-9.92-4.4-9.92-9.92 0-2.04.6-3.92 1.68-5.56L.96 4.32c-1.68 2.4-2.64 5.28-2.64 8.4 0 8.4 6.8 15.2 15.2 15.2 8.4 0 15.2-6.8 15.2-15.2 0-8.4-6.8-15.2-15.2-15.2z" />
            </svg>
            Sign up with Google
          </Button>

          {/* Footer */}
          <div className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="text-primary hover:underline font-medium">
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
