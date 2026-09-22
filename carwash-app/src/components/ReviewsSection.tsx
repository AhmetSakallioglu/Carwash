'use client'

import React, { useEffect, useState } from 'react'
import { BusinessSettings, GooglePlacePhoto, GoogleReview, GoogleReviewsResponse } from '@/types'
import { BadgeCheck, Camera, ChevronLeft, ChevronRight, ExternalLink, Quote, Star, X } from 'lucide-react'

interface ReviewsSectionProps {
  settings: BusinessSettings
  google: GoogleReviewsResponse
}

function VerifiedBadges({
  settings,
  rating,
  totalReviews,
}: {
  settings: BusinessSettings
  rating: number | null
  totalReviews: number | null
}) {
  const badges = [
    rating
      ? `${rating.toFixed(1)} Google${totalReviews ? ` · ${totalReviews}+ reviews` : ''}`
      : 'Verified Google reviews',
    'Pay on-site at job start',
    settings.hero_stat_3_label || 'Mobile service',
    settings.hero_stat_4_value || 'Austin, TX',
  ]

  return (
    <section className="py-10 sm:py-12 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-2.5">
        {badges.map(badge => (
          <span
            key={badge}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full glassmorphism border border-slate-800 text-[11px] font-semibold text-slate-200"
          >
            <BadgeCheck className="w-3.5 h-3.5 text-brand-neon" />
            {badge}
          </span>
        ))}
      </div>
    </section>
  )
}

function ReviewStars({ rating }: { rating: number }) {
  const filled = Math.max(0, Math.min(5, Math.round(rating)))
  return (
    <div className="flex items-center gap-0.5 text-amber-400">
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={`w-3.5 h-3.5 ${index < filled ? 'fill-current' : 'text-slate-700'}`}
        />
      ))}
    </div>
  )
}

function ReviewCard({ review }: { review: GoogleReview }) {
  const initials = review.author_name
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <article className="h-full glassmorphism rounded-2xl border border-slate-800 p-5 flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {review.profile_photo_url ? (
          <img
            src={review.profile_photo_url}
            alt={review.author_name}
            className="w-11 h-11 rounded-full object-cover border border-slate-700"
          />
        ) : (
          <div className="w-11 h-11 rounded-full bg-cyan-500/15 text-brand-neon flex items-center justify-center text-xs font-bold">
            {initials}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white truncate">{review.author_name}</p>
          <p className="text-[11px] text-slate-400">{review.relative_time_description}</p>
        </div>
      </div>

      <ReviewStars rating={review.rating} />

      <p className="text-sm text-slate-300 leading-relaxed line-clamp-6 flex-1">
        {review.text || `Rated ${review.rating.toFixed(1)} stars on Google.`}
      </p>
    </article>
  )
}

function GoogleRatingCard({
  rating,
  totalReviews,
  placeUrl,
}: {
  rating: number
  totalReviews: number | null
  placeUrl: string | null
}) {
  const countLabel =
    totalReviews === 1 ? '1 Google review' : totalReviews ? `${totalReviews} Google reviews` : 'Google reviews'

  return (
    <div className="glassmorphism rounded-2xl border border-slate-800 p-8 sm:p-10 text-center">
      <p className="font-display text-6xl sm:text-7xl font-bold text-white">{rating.toFixed(1)}</p>
      <div className="mt-3 flex justify-center">
        <ReviewStars rating={rating} />
      </div>
      <p className="mt-3 text-sm text-slate-400">{countLabel}</p>
      {placeUrl && (
        <a
          href={placeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-neon text-black text-sm font-bold hover:bg-cyan-300 transition"
        >
          Read reviews on Google <ExternalLink className="w-4 h-4" />
        </a>
      )}
    </div>
  )
}

function GooglePhotosGrid({
  photos,
  photosUrl,
  onOpen,
}: {
  photos: GooglePlacePhoto[]
  photosUrl: string | null
  onOpen: (index: number) => void
}) {
  if (photos.length === 0) return null

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="text-sm font-semibold text-white inline-flex items-center gap-2">
          <Camera className="w-4 h-4 text-brand-neon" /> Photos from Google
        </h3>
        {photosUrl && (
          <a
            href={photosUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-brand-neon hover:text-cyan-300 inline-flex items-center gap-1"
          >
            All photos <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
      <div className={`grid gap-3 ${photos.length === 1 ? 'max-w-xl' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {photos.map((photo, index) => (
          <button
            key={`${photo.url}-${index}`}
            type="button"
            onClick={() => onOpen(index)}
            className="group relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 text-left cursor-pointer"
          >
            <img
              src={photo.url}
              alt={photo.author_name ? `Google photo by ${photo.author_name}` : 'Google listing photo'}
              className="w-full aspect-4/3 object-cover group-hover:scale-105 transition-transform duration-500"
            />
            {photo.author_name && (
              <span className="absolute bottom-2 left-2 px-2 py-1 rounded-md bg-black/70 text-[10px] font-semibold text-white">
                {photo.author_name}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

function GooglePhotoLightbox({
  photos,
  index,
  onClose,
  onPrev,
  onNext,
}: {
  photos: GooglePlacePhoto[]
  index: number
  onClose: () => void
  onPrev: () => void
  onNext: () => void
}) {
  const photo = photos[index]
  if (!photo) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl glassmorphism bg-slate-900 border border-slate-700 rounded-3xl p-4 sm:p-5 shadow-2xl"
        onClick={event => event.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-white">
            {photo.author_name ? `Photo by ${photo.author_name}` : 'Google photo'}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close photo"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <img
          src={photo.url}
          alt={photo.author_name ? `Google photo by ${photo.author_name}` : 'Google listing photo'}
          className="w-full max-h-[70vh] object-contain rounded-2xl bg-slate-950"
        />
        <div className="mt-4 flex items-center justify-between">
          {photos.length > 1 ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                className="p-2 rounded-full border border-slate-700 text-white hover:border-brand-cyan cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onNext}
                className="p-2 rounded-full border border-slate-700 text-white hover:border-brand-cyan cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <span />
          )}
          {photo.maps_url && (
            <a
              href={photo.maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-neon"
            >
              View on Google <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

export function ReviewsSection({ settings, google }: ReviewsSectionProps) {
  const reviews = google.reviews || []
  const photos = google.photos || []
  const hasGoogleContent =
    google.enabled &&
    (reviews.length > 0 || photos.length > 0 || google.rating != null || Boolean(google.total_reviews))
  const [index, setIndex] = useState(0)
  const [perView, setPerView] = useState(1)
  const [photoIndex, setPhotoIndex] = useState<number | null>(null)

  useEffect(() => {
    const updatePerView = () => {
      if (window.innerWidth >= 1024) setPerView(3)
      else if (window.innerWidth >= 640) setPerView(2)
      else setPerView(1)
    }

    updatePerView()
    window.addEventListener('resize', updatePerView)
    return () => window.removeEventListener('resize', updatePerView)
  }, [])

  const maxIndex = Math.max(0, reviews.length - perView)

  useEffect(() => {
    setIndex(current => Math.min(current, maxIndex))
  }, [maxIndex])

  useEffect(() => {
    if (reviews.length <= perView) return undefined
    const timer = window.setInterval(() => {
      setIndex(current => (current >= maxIndex ? 0 : current + 1))
    }, 7000)
    return () => window.clearInterval(timer)
  }, [reviews.length, perView, maxIndex])

  if (!hasGoogleContent) {
    return (
      <VerifiedBadges
        settings={settings}
        rating={google.rating}
        totalReviews={google.total_reviews}
      />
    )
  }

  const ratingValue = google.rating ?? 5
  const ratingLabel = ratingValue.toFixed(1)
  const reviewCountLabel = google.total_reviews
    ? ` from ${google.total_reviews} Google review${google.total_reviews === 1 ? '' : 's'}`
    : ''

  return (
    <section id="reviews" className="py-16 sm:py-24 px-4 sm:px-6 scroll-mt-24">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-brand-cyan/30 text-brand-neon text-xs font-semibold mb-3">
              <Quote className="w-3.5 h-3.5" /> Google Reviews
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              5-Star Mobile Detailing in Austin
            </h2>
            <p className="text-slate-400 text-sm mt-2">
              {ratingLabel} average{reviewCountLabel}.
              {reviews.length
                ? ' Showing verified customer feedback from Google.'
                : photos.length
                  ? ' Photos and rating from the Google Business Profile.'
                  : ' Open the listing to read or add a Google review.'}
            </p>
          </div>

          {google.place_url && (
            <a
              href={google.place_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-700 bg-slate-900 text-sm font-semibold text-white hover:border-brand-cyan"
            >
              See on Google <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        <div className="flex flex-col gap-8">
          {reviews.length > 0 ? (
            <div>
              {reviews.length > perView && (
                <div className="flex items-center justify-end gap-2 mb-4">
                  <button
                    type="button"
                    onClick={() => setIndex(current => Math.max(0, current - 1))}
                    className="p-2 rounded-full border border-slate-700 bg-slate-900 text-white hover:border-brand-cyan cursor-pointer"
                    aria-label="Previous reviews"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIndex(current => Math.min(maxIndex, current + 1))}
                    className="p-2 rounded-full border border-slate-700 bg-slate-900 text-white hover:border-brand-cyan cursor-pointer"
                    aria-label="Next reviews"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
              <div className="overflow-hidden">
                <div
                  className="flex transition-transform duration-500 ease-out"
                  style={{ transform: `translateX(-${index * (100 / perView)}%)` }}
                >
                  {reviews.map((review, reviewIndex) => (
                    <div
                      key={`${review.author_name}-${reviewIndex}`}
                      className="px-1.5 shrink-0"
                      style={{ width: `${100 / perView}%` }}
                    >
                      <ReviewCard review={review} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : photos.length === 0 ? (
            <GoogleRatingCard
              rating={ratingValue}
              totalReviews={google.total_reviews}
              placeUrl={google.place_url}
            />
          ) : (
            <div className="glassmorphism rounded-2xl border border-slate-800 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-display text-3xl font-bold text-white">{ratingLabel}</p>
                <div className="mt-1">
                  <ReviewStars rating={ratingValue} />
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {google.total_reviews === 1
                    ? '1 Google review'
                    : google.total_reviews
                      ? `${google.total_reviews} Google reviews`
                      : 'Google rating'}
                </p>
              </div>
              {google.place_url && (
                <a
                  href={google.place_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-brand-neon text-black text-sm font-bold hover:bg-cyan-300"
                >
                  Read reviews on Google <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          )}

          <GooglePhotosGrid
            photos={photos}
            photosUrl={google.photos_url}
            onOpen={setPhotoIndex}
          />
        </div>
      </div>

      {photoIndex !== null && (
        <GooglePhotoLightbox
          photos={photos}
          index={photoIndex}
          onClose={() => setPhotoIndex(null)}
          onPrev={() => setPhotoIndex(current => (current === null ? 0 : (current + photos.length - 1) % photos.length))}
          onNext={() => setPhotoIndex(current => (current === null ? 0 : (current + 1) % photos.length))}
        />
      )}
    </section>
  )
}
