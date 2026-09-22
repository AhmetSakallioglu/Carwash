'use client'

import React, { useState } from 'react'
import { GalleryItem } from '@/types'
import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react'

export function FleetPhotosSection({ items }: { items: GalleryItem[] }) {
  const photos = (items || []).filter(item => item.is_active && item.image_url)
  const [index, setIndex] = useState<number | null>(null)

  if (photos.length === 0) return null

  const active = index !== null ? photos[index] : null

  return (
    <section id="fleet" className="py-16 sm:py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-brand-cyan/30 text-brand-neon text-xs font-semibold mb-3">
            <Camera className="w-3.5 h-3.5" /> Our Vehicles
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mb-3">
            The Ozer Mobile Setup
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm">
            Photos from our detailing van and daily work across Austin.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {photos.map((photo, photoIndex) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setIndex(photoIndex)}
              className="group relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 text-left cursor-pointer"
            >
              <img
                src={photo.image_url}
                alt={photo.title || 'Ozer Auto Detailing vehicle'}
                className="w-full aspect-4/3 object-cover group-hover:scale-105 transition-transform duration-500"
              />
              {photo.title && photo.title !== 'Our vehicle' && (
                <span className="absolute bottom-0 inset-x-0 px-3 py-2 bg-gradient-to-t from-black/80 to-transparent text-xs font-semibold text-white">
                  {photo.title}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {active && index !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
          onClick={() => setIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl glassmorphism bg-slate-900 border border-slate-700 rounded-3xl p-4 sm:p-5 shadow-2xl"
            onClick={event => event.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-white truncate pr-4">
                {active.title && active.title !== 'Our vehicle' ? active.title : 'Our vehicle'}
              </p>
              <button
                type="button"
                onClick={() => setIndex(null)}
                className="p-1.5 rounded-full bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                aria-label="Close photo"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={active.image_url}
              alt={active.title || 'Ozer Auto Detailing vehicle'}
              className="w-full max-h-[70vh] object-contain rounded-2xl bg-slate-950"
            />
            {photos.length > 1 && (
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIndex((index + photos.length - 1) % photos.length)}
                    className="p-2 rounded-full border border-slate-700 text-white hover:border-brand-cyan cursor-pointer"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIndex((index + 1) % photos.length)}
                    className="p-2 rounded-full border border-slate-700 text-white hover:border-brand-cyan cursor-pointer"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <span className="text-xs text-slate-400">
                  {index + 1} / {photos.length}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
