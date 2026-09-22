'use client'

import React, { useEffect, useState } from 'react'
import {
  Service,
  VehicleCategory,
  Addon,
  GalleryItem,
  LocationZone,
  BusinessSettings,
  BusinessSchedule,
  GoogleReviewsResponse,
} from '@/types'
import { Navbar } from './Navbar'
import { Hero } from './Hero'
import { ServicesSection } from './ServicesSection'
import { BeforeAfterSlider } from './BeforeAfterSlider'
import { HighlightsSection } from './HighlightsSection'
import { GallerySection } from './GallerySection'
import { FleetPhotosSection } from './FleetPhotosSection'
import { ReviewsSection } from './ReviewsSection'
import { PricingCalculator, SelectedConfiguration } from './PricingCalculator'
import { BookingModal } from './BookingModal'
import { AustinServiceArea, Footer } from './Footer'
import { BackgroundOrbs } from './BackgroundOrbs'
import { ScrollProgressBar } from './ScrollProgressBar'
import { calculateBookingPrice } from '@/lib/utils'
import { getPackageSizeRate } from '@/lib/catalog'

interface LandingPageClientProps {
  services: Service[]
  categories: VehicleCategory[]
  addons: Addon[]
  galleryItems: GalleryItem[]
  homepagePhotos: GalleryItem[]
  locationZones: LocationZone[]
  settings: BusinessSettings
  schedules: BusinessSchedule[]
  googleReviews: GoogleReviewsResponse
}

export function LandingPageClient({
  services,
  categories,
  addons,
  galleryItems,
  homepagePhotos = [],
  locationZones,
  settings,
  schedules,
  googleReviews,
}: LandingPageClientProps) {
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    services.find(s => s.is_featured)?.id || services[0]?.id || ''
  )
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    categories[0]?.id || ''
  )
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([])
  const [isCalculatorHighlighted, setIsCalculatorHighlighted] = useState(false)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalConfig, setModalConfig] = useState<SelectedConfiguration | null>(null)
  const [liveGoogle, setLiveGoogle] = useState(googleReviews)

  useEffect(() => {
    setLiveGoogle(googleReviews)
  }, [googleReviews])

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const response = await fetch('/api/google-reviews', { cache: 'no-store' })
        const data = (await response.json()) as GoogleReviewsResponse
        if (!cancelled && data) setLiveGoogle(data)
      } catch {
        // Keep the server-rendered reviews if a live refresh fails.
      }
    }

    load()
    const timer = window.setInterval(load, 2 * 60 * 1000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  const handleToggleAddon = (addonId: string) => {
    setSelectedAddonIds(prev =>
      prev.includes(addonId) ? prev.filter(id => id !== addonId) : [...prev, addonId]
    )
  }

  const handleSelectServiceFromCard = (service: Service) => {
    setSelectedServiceId(service.id)
    setIsCalculatorHighlighted(true)
    const pricingSection = document.getElementById('pricing')
    if (pricingSection) {
      pricingSection.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleOpenBookingModal = (config: SelectedConfiguration) => {
    setModalConfig(config)
    setIsModalOpen(true)
  }

  const handleNavBookClick = () => {
    const activeService = services.find(s => s.id === selectedServiceId) || services[0]
    const activeCategory = categories.find(c => c.id === selectedCategoryId) || categories[0]
    const activeAddons = addons.filter(a => selectedAddonIds.includes(a.id))

    if (activeService && activeCategory) {
      const addonPrices = activeAddons.map(a => a.price)
      const packageRate = getPackageSizeRate(activeService, activeCategory)

      const totalPrice = calculateBookingPrice(
        packageRate.price,
        addonPrices,
        0,
        activeService.discount_percentage,
        activeService.discount_active
      )

      const originalTotal = calculateBookingPrice(packageRate.price, addonPrices, 0, 0, false)

      const totalDuration =
        packageRate.durationMinutes +
        activeAddons.reduce((acc, a) => acc + a.duration_minutes, 0)

      setModalConfig({
        selectedService: activeService,
        selectedCategory: activeCategory,
        selectedAddons: activeAddons,
        selectedZone: null,
        serviceZip: '',
        totalPrice,
        totalDurationMinutes: totalDuration,
        discountSavings: Math.max(0, originalTotal - totalPrice),
      })
      setIsModalOpen(true)
    }
  }

  return (
    <div className="relative min-h-screen">
      <ScrollProgressBar />
      <BackgroundOrbs />

      <Navbar onOpenBooking={handleNavBookClick} settings={settings} />

      <main>
        <Hero settings={settings} googleRating={liveGoogle.rating} />
        <HighlightsSection settings={settings} />
        <ServicesSection
          services={services}
          categories={categories}
          selectedCategory={categories.find(c => c.id === selectedCategoryId) || categories[0] || null}
          onSelectCategoryId={setSelectedCategoryId}
          onSelectService={handleSelectServiceFromCard}
        />
        {settings.show_before_after && (
          <BeforeAfterSlider
            beforeImageUrl={settings.before_after_before_image_url}
            afterImageUrl={settings.before_after_after_image_url}
          />
        )}
        <FleetPhotosSection items={homepagePhotos} />
        <GallerySection items={galleryItems} businessName={settings.business_name} />
        <ReviewsSection settings={settings} google={liveGoogle} />
        <PricingCalculator
          services={services}
          categories={categories}
          addons={addons}
          locationZones={locationZones}
          selectedServiceId={selectedServiceId}
          selectedCategoryId={selectedCategoryId}
          selectedAddonIds={selectedAddonIds}
          onSelectServiceId={setSelectedServiceId}
          onSelectCategoryId={setSelectedCategoryId}
          onToggleAddonId={handleToggleAddon}
          onReserve={handleOpenBookingModal}
          isHighlighted={isCalculatorHighlighted}
        />
        <AustinServiceArea zones={locationZones} />
      </main>

      <Footer settings={settings} schedules={schedules} />

      <BookingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        configuration={modalConfig}
        locationZones={locationZones}
      />
    </div>
  )
}
