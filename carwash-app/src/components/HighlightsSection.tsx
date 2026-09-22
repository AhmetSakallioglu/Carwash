'use client'

import React from 'react'
import { BusinessSettings } from '@/types'
import { getHomepageHighlights } from '@/lib/settings'
import { BadgeCheck, MapPin, Sparkles } from 'lucide-react'

const ICONS = [MapPin, BadgeCheck, Sparkles]

export function HighlightsSection({ settings }: { settings: BusinessSettings }) {
  const items = getHomepageHighlights(settings)
  if (items.length === 0) return null

  return (
    <section id="highlights" className="py-10 sm:py-14 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4">
        {items.map((item, index) => {
          const Icon = ICONS[index % ICONS.length]
          return (
            <article
              key={`${item.title}-${index}`}
              className="glassmorphism rounded-2xl border border-slate-800 p-5 sm:p-6"
            >
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-brand-cyan/30 text-brand-neon flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" />
              </div>
              {item.title ? (
                <h3 className="font-display text-base sm:text-lg font-bold text-white mb-2">
                  {item.title}
                </h3>
              ) : null}
              {item.body ? (
                <p className="text-sm text-slate-400 leading-relaxed">{item.body}</p>
              ) : null}
            </article>
          )
        })}
      </div>
    </section>
  )
}
