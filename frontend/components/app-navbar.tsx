'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { UserProfile } from '@/components/user-profile'
import { useAuthStore } from '@/lib/stores/authStore'

export function AppNavbar() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const { isAuthenticated } = useAuthStore()

  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-background border-b border-border flex items-center justify-between px-6 z-50 cursor-pointer">
      {/* Left: Logo */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold">
          DS
        </div>
        <span className="font-bold text-lg hidden sm:inline">DocSign</span>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-4">
        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="rounded-lg cursor-pointer"
        >
          <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>

        {/* User Profile or Login Button */}
        {isAuthenticated ? (
          <UserProfile />
        ) : (
          <Button
            onClick={() => router.push('/login')}
            className="bg-primary hover:bg-primary/90 cursor-pointer"
          >
            Login
          </Button>
        )}
      </div>
    </header>
  )
}
