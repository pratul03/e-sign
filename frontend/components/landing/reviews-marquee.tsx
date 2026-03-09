'use client'

import { Star } from 'lucide-react'

const reviews = [
  {
    name: 'Sarah Mitchell',
    company: 'TechCorp Inc',
    content: 'DocSign has transformed how we handle contracts. Absolutely game-changing!',
    rating: 5,
  },
  {
    name: 'John Davis',
    company: 'Legal Associates',
    content: 'The best digital signature solution we have ever used. Highly recommended.',
    rating: 5,
  },
  {
    name: 'Emma Wilson',
    company: 'Financial Services Ltd',
    content: 'Seamless integration and excellent customer support. Five stars!',
    rating: 5,
  },
  {
    name: 'Michael Chen',
    company: 'Real Estate Group',
    content: 'Fast, secure, and incredibly easy to use. Worth every penny.',
    rating: 5,
  },
  {
    name: 'Lisa Anderson',
    company: 'Healthcare Solutions',
    content: 'Compliance and security are top-notch. Best investment for our company.',
    rating: 5,
  },
]

export function ReviewsMarquee() {
  const extendedReviews = [...reviews, ...reviews]

  return (
    <section className="py-20 bg-background">
      <div className="space-y-8">
        <div className="text-center max-w-2xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-foreground">Loved by users worldwide</h2>
          <p className="text-muted-foreground mt-3">
            Join thousands of satisfied customers who have streamlined their signing process
          </p>
        </div>

        {/* Marquee Container */}
        <div className="relative flex overflow-hidden mask-gradient-reviews">
          <div className="flex gap-6 animate-scroll-reviews whitespace-nowrap">
            {extendedReviews.map((review, idx) => (
              <div
                key={idx}
                className="bg-card border border-border rounded-xl p-6 flex-shrink-0 w-80 hover:shadow-lg transition-shadow"
              >
                {/* Stars */}
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: review.rating }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4 fill-primary text-primary"
                    />
                  ))}
                </div>

                {/* Content */}
                <p className="text-foreground mb-4 line-clamp-3">{review.content}</p>

                {/* Author */}
                <div>
                  <p className="font-semibold text-foreground text-sm">{review.name}</p>
                  <p className="text-muted-foreground text-xs">{review.company}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes scroll-reviews {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(calc(-50% - 12px));
          }
        }

        .animate-scroll-reviews {
          animation: scroll-reviews 40s linear infinite;
        }

        .mask-gradient-reviews {
          mask-image: linear-gradient(
            to right,
            rgba(0, 0, 0, 0) 0%,
            rgba(0, 0, 0, 1) 10%,
            rgba(0, 0, 0, 1) 90%,
            rgba(0, 0, 0, 0) 100%
          );
        }
      `}</style>
    </section>
  )
}
