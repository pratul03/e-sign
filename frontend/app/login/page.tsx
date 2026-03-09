'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Mail, Lock, ArrowRight, CheckCircle2, Zap, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AuthGuard } from '@/components/auth-guard'
import { useAuth } from '@/components/auth-context-provider'

function LoginPageContent() {
  const router = useRouter()
  const { login, error, isLoading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError('')

    if (!email || !password) {
      setLocalError('Please enter both email and password')
      return
    }

    try {
      console.log('📤 Starting login API call with email:', email)
      await login(email, password)
      console.log('✅ Login successful, user authenticated')
      router.push('/dashboard')
    } catch (err) {
      console.error('❌ Login failed:', err)
      setLocalError(error || 'Login failed. Please try again.')
    }
  }

  const benefits = [
    { icon: Zap, title: 'Lightning Fast', desc: 'Sign documents in seconds' },
    { icon: Shield, title: 'Bank-Grade Security', desc: 'Military-grade encryption' },
  ]

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary via-accent to-primary/80 relative overflow-hidden p-12 flex-col justify-between">
        {/* Decorative Elements */}
        <div className="absolute top-20 right-20 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-10 w-96 h-96 bg-white/5 rounded-full blur-3xl" />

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
            <h2 className="text-4xl font-bold text-white leading-tight">Welcome back to the future of signing</h2>
            <p className="text-white/80 text-lg">Sign documents securely and legally binding with just a few clicks.</p>
          </div>

          {/* Benefits */}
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

        {/* Footer Stats */}
        <div className="relative z-10 grid grid-cols-2 gap-6 pt-12 border-t border-white/20">
          <div>
            <p className="text-3xl font-bold text-white">10M+</p>
            <p className="text-white/70 text-sm">Documents Signed</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-white">98%</p>
            <p className="text-white/70 text-sm">Satisfaction Rate</p>
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="w-full lg:w-1/2 bg-background flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Logo */}
          <Link href="/" className="lg:hidden inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold">
              DS
            </div>
            <span className="font-bold text-xl">DocSign</span>
          </Link>

          {/* Header */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Sign In</h1>
            <p className="text-muted-foreground">Enter your email and password to access your account</p>
          </div>

          {/* Error Message */}
          {(localError || error) && (
            <Alert variant="destructive">
              <AlertDescription>{localError || error}</AlertDescription>
            </Alert>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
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
                  disabled={isLoading}
                  required
                  className="pl-10"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium text-foreground">
                  Password
                </label>
                <Link
                  href="#"
                  className="text-sm text-primary hover:underline font-medium"
                >
                  Forgot?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  required
                  className="pl-10"
                />
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="remember"
                disabled={isLoading}
                className="w-4 h-4 rounded border-border cursor-pointer"
              />
              <label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer">
                Remember me
              </label>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              size="lg"
              className="w-full gap-2"
              disabled={isLoading}
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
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
          <Button variant="outline" size="lg" className="w-full" disabled={isLoading}>
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12.48 10.92v3.28h2.84c.58-1.80 2.38-3.08 4.6-3.08 1.48 0 2.84.56 3.96 1.68l2.85-2.85c-.72-.72-1.36-1.25-2.04-1.65 1.68 1.68 2.72 3.96 2.72 6.56 0 5.6-4.4 9.92-9.92 9.92-5.6 0-9.92-4.4-9.92-9.92 0-2.04.6-3.92 1.68-5.56L.96 4.32c-1.68 2.4-2.64 5.28-2.64 8.4 0 8.4 6.8 15.2 15.2 15.2 8.4 0 15.2-6.8 15.2-15.2 0-8.4-6.8-15.2-15.2-15.2z" />
            </svg>
            Continue with Google
          </Button>

          {/* Footer */}
          <div className="text-center text-sm text-muted-foreground">
            Don't have an account?{' '}
            <Link href="/signup" className="text-primary hover:underline font-medium">
              Sign up for free
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <AuthGuard>
      <LoginPageContent />
    </AuthGuard>
  )
}
