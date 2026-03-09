/**
 * UserProfile Component
 * Shows current logged-in user info with dropdown menu
 */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut, Settings, User, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/lib/stores/authStore'
import { useUserRole } from '@/hooks/use-user-role'

export function UserProfile() {
  const router = useRouter()
  const { logout, loading } = useAuthStore()
  const { user, role } = useUserRole()
  const [isOpen, setIsOpen] = useState(false)

  if (!user) {
    return null
  }

  const handleLogout = async () => {
    try {
      await logout()
      setIsOpen(false)
      router.push('/login')
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      case 'ORG_ADMIN':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'ORG_MANAGER':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
      case 'ORG_MEMBER':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    }
  }

  return (
    <div className="relative">
      {/* Profile Button */}
      <Button
        variant="ghost"
        className="flex items-center gap-2 px-3 py-6 rounded-lg hover:bg-primary/30 dark:hover:bg-accent/40 transition-colors duration-150 cursor-pointer hover:text-black"
        onClick={() => setIsOpen(!isOpen)}
      >
        {/* Avatar - Show profile picture or initials */}
        {user.profilePicture ? (
          <img
            src={user.profilePicture}
            alt={`${user.firstName} ${user.lastName}`}
            className="w-8 h-8 rounded-full object-cover border border-border"
          />
        ) : (
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-semibold">
            {user.firstName[0]}
            {user.lastName[0]}
          </div>
        )}

        {/* User Info */}
        <div className="hidden sm:flex flex-col items-start">
          <p className="text-sm font-semibold">{user.firstName} {user.lastName}</p>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </div>

        {/* Chevron */}
        <ChevronDown
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </Button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-popover border border-border rounded-lg shadow-lg z-50">
          {/* Header - Show profile picture in dropdown too */}
          <div className="px-4 py-3 border-b border-border">
            <div className="flex items-center gap-3 mb-2">
              {user.profilePicture ? (
                <img
                  src={user.profilePicture}
                  alt={`${user.firstName} ${user.lastName}`}
                  className="w-12 h-12 rounded-lg object-cover border border-border"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-primary-foreground text-lg font-bold">
                  {user.firstName[0]}
                  {user.lastName[0]}
                </div>
              )}
              <div>
                <p className="font-semibold">{user.firstName} {user.lastName}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${getRoleColor(role)}`}>
                {role.replace(/_/g, ' ')}
              </span>
            </div>
          </div>

          {/* Menu Items */}
          <div className="py-2">
            <button
              onClick={() => {
                router.push('/dashboard/settings')
                setIsOpen(false)
              }}
              className="w-full px-4 py-2 text-sm text-foreground hover:bg-accent flex items-center gap-2"
            >
              <User className="w-4 h-4" />
              Profile Settings
            </button>

            <hr className="my-2 border-border" />

            <button
              onClick={handleLogout}
              disabled={loading}
              className="w-full px-4 py-2 text-sm text-destructive hover:bg-destructive/10 flex items-center gap-2 disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" />
              {loading ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        </div>
      )}

      {/* Overlay to close dropdown */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  )
}
