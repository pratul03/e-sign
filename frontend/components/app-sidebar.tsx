'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ChevronLeft, LayoutDashboard, FileText, Settings, Users, LogOut, PenTool, ChevronDown, Files, FileCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSidebar } from '@/components/sidebar-context'
import { useAuthStore } from '@/lib/stores/authStore'

export function AppSidebar() {
  const router = useRouter()
  const { isCollapsed, setIsCollapsed } = useSidebar()
  const { logout, loading } = useAuthStore()
  const [isDocSignExpanded, setIsDocSignExpanded] = useState(false)

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', href: '/dashboard' },
    { icon: FileText, label: 'Documents', href: '/dashboard/documents' },
    { icon: FileCheck, label: 'Signed Documents', href: '/dashboard/signed-documents' },
    { icon: Files, label: 'Template Management', href: '/dashboard/template-management' },
    { icon: Users, label: 'Team', href: '/dashboard/team' },
    { icon: Settings, label: 'Settings', href: '/dashboard/settings' },
  ]

  const docSignItems = [
    { label: 'Sign Template', href: '/dashboard/doc-sign/templates', icon: FileText },
    { label: 'Upload & Sign', href: '/dashboard/doc-sign/upload', icon: PenTool },
    { label: 'Signing Requests', href: '/dashboard/doc-sign/requests', icon: FileText },
  ]

  const handleLogout = async () => {
    try {
      await logout()
      router.push('/login')
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <div
      className={`fixed left-0 top-16 h-[calc(100vh-64px)] bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-all duration-300 z-40 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Toggle Button */}
      <div className="flex justify-end p-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hover:bg-sidebar-accent"
        >
          <ChevronLeft
            className={`h-4 w-4 transition-transform ${isCollapsed ? 'rotate-180' : ''}`}
          />
        </Button>
      </div>

      {/* Menu Items */}
      <nav className="space-y-2 px-4">
        {menuItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors cursor-pointer ${
              isCollapsed ? 'justify-center' : ''
            }`}
          >
            <item.icon className="h-5 w-5 flex-shrink-0" />
            {!isCollapsed && <span className="text-sm font-medium">{item.label}</span>}
          </Link>
        ))}

        {/* Doc Sign Section */}
        <div 
          className="mt-6"
          onMouseEnter={() => !isCollapsed && setIsDocSignExpanded(true)}
          onMouseLeave={() => setIsDocSignExpanded(false)}
        >
          <button
            onClick={() => setIsDocSignExpanded(!isDocSignExpanded)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors cursor-pointer ${
              isCollapsed ? 'justify-center' : 'justify-between'
            }`}
          >
            <div className="flex items-center gap-3">
              <PenTool className="h-5 w-5 flex-shrink-0" />
              {!isCollapsed && <span className="text-sm font-medium">Doc Sign</span>}
            </div>
            {!isCollapsed && (
              <ChevronDown
                className={`h-4 w-4 transition-transform flex-shrink-0 ${isDocSignExpanded ? 'rotate-180' : ''}`}
              />
            )}
          </button>

          {/* Doc Sign Sub-Items */}
          {isDocSignExpanded && !isCollapsed && (
            <div className="mt-2 ml-4 border-l border-sidebar-border space-y-1">
              {docSignItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 px-4 py-2 rounded-lg text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors cursor-pointer"
                >
                  <span className="text-xs">{item.label}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* Logout Button */}
      <div className={`absolute bottom-4 left-0 right-0 px-4 ${isCollapsed ? 'text-center' : ''}`}>
        <Button
          onClick={handleLogout}
          disabled={loading}
          variant="outline"
          className={`w-full border-sidebar-border hover:bg-destructive/10 cursor-pointer ${
            isCollapsed ? 'px-0' : ''
          }`}
        >
          <LogOut className="h-4 w-4" />
          {!isCollapsed && <span className="ml-2">{loading ? 'Logging out...' : 'Logout'}</span>}
        </Button>
      </div>
    </div>
  )
}
