'use client'

import { Plus, MoreVertical, Mail, CheckCircle } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function TeamPage() {
  const teamMembers = [
    {
      id: 1,
      name: 'Alice Johnson',
      email: 'alice@company.com',
      role: 'Admin',
      status: 'Active',
      joined: '2024-01-15',
    },
    {
      id: 2,
      name: 'Bob Smith',
      email: 'bob@company.com',
      role: 'Editor',
      status: 'Active',
      joined: '2024-02-01',
    },
    {
      id: 3,
      name: 'Carol White',
      email: 'carol@company.com',
      role: 'Viewer',
      status: 'Active',
      joined: '2024-02-10',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Team</h1>
          <p className="text-muted-foreground mt-1">Manage team members and permissions</p>
        </div>
        <Button gap-2>
          <Plus className="w-4 h-4" />
          Invite Member
        </Button>
      </div>

      {/* Team Members */}
      <Card className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 font-semibold text-foreground">Name</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Email</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Role</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Joined</th>
                <th className="text-center py-3 px-4 font-semibold text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {teamMembers.map((member) => (
                <tr
                  key={member.id}
                  className="border-b border-border hover:bg-muted/50 transition-colors"
                >
                  <td className="py-4 px-4">
                    <span className="font-medium text-foreground">{member.name}</span>
                  </td>
                  <td className="py-4 px-4 text-muted-foreground">{member.email}</td>
                  <td className="py-4 px-4">
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-secondary/10 text-secondary-foreground">
                      {member.role}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <CheckCircle className="w-4 h-4 text-primary" />
                      {member.status}
                    </div>
                  </td>
                  <td className="py-4 px-4 text-muted-foreground">{member.joined}</td>
                  <td className="py-4 px-4 text-center">
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
