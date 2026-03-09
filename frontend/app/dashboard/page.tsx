'use client'

import { FileText, Users, CheckCircle, Clock } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ProtectedRoute } from '@/components/protected-route'

function DashboardContent() {
  const stats = [
    { label: 'Documents Signed', value: '24', icon: CheckCircle, color: 'text-primary' },
    { label: 'Pending Documents', value: '3', icon: Clock, color: 'text-accent' },
    { label: 'Team Members', value: '8', icon: Users, color: 'text-secondary' },
    { label: 'Total Documents', value: '128', icon: FileText, color: 'text-primary' },
  ]

  const recentDocuments = [
    {
      name: 'Contract_2024.pdf',
      status: 'Completed',
      date: '2024-02-24',
      signers: 2,
    },
    {
      name: 'Agreement_Q1.pdf',
      status: 'Pending',
      date: '2024-02-23',
      signers: 1,
    },
    {
      name: 'NDA_Final.pdf',
      status: 'Completed',
      date: '2024-02-22',
      signers: 3,
    },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground">Welcome back!</h1>
        <p className="text-muted-foreground">Here's what's happening with your documents today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <Card key={idx} className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                <p className="text-3xl font-bold text-foreground mt-2">{stat.value}</p>
              </div>
              <stat.icon className={`w-8 h-8 ${stat.color}`} />
            </div>
          </Card>
        ))}
      </div>

      {/* Recent Documents */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-foreground">Recent Documents</h2>
          <Button>Upload New</Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 font-semibold text-foreground">Document</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Signers</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Date</th>
              </tr>
            </thead>
            <tbody>
              {recentDocuments.map((doc, idx) => (
                <tr key={idx} className="border-b border-border hover:bg-muted/50 transition-colors">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                      <span className="font-medium text-foreground">{doc.name}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                        doc.status === 'Completed'
                          ? 'bg-primary/10 text-primary'
                          : 'bg-accent/10 text-accent'
                      }`}
                    >
                      {doc.status}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-muted-foreground">{doc.signers}</td>
                  <td className="py-4 px-4 text-muted-foreground">{doc.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  )
}
