import { Lock, Zap, Globe, BarChart3, Users, RefreshCw } from 'lucide-react'

const features = [
  {
    icon: Lock,
    title: 'Bank-Level Security',
    description: 'End-to-end encryption and advanced authentication ensure your documents are always protected.',
  },
  {
    icon: Zap,
    title: 'Lightning Fast',
    description: 'Sign documents in seconds. Our optimized platform delivers exceptional speed.',
  },
  {
    icon: Globe,
    title: 'Globally Compliant',
    description: 'Valid in 190+ countries. Meets all major legal and regulatory requirements worldwide.',
  },
  {
    icon: BarChart3,
    title: 'Real-time Analytics',
    description: 'Track document status, signing progress, and get detailed audit trails.',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    description: 'Manage team members, set permissions, and collaborate seamlessly with your organization.',
  },
  {
    icon: RefreshCw,
    title: 'Easy Integration',
    description: 'RESTful API and webhooks make it simple to integrate DocSign into your workflow.',
  },
]

export function FeaturesSection() {
  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 bg-background">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4">
            Built for Modern Business
          </h2>
          <p className="text-lg text-muted-foreground">
            Everything you need to sign, send, and manage documents with confidence
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, idx) => (
            <div
              key={idx}
              className="group p-8 rounded-xl border border-border bg-card hover:border-primary hover:shadow-lg transition-all duration-300"
            >
              {/* Icon */}
              <div className="mb-6 inline-flex p-3 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>

              {/* Content */}
              <h3 className="text-xl font-semibold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
