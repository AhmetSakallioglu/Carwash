import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient, isSupabaseConfigured } from '@/lib/supabase/admin'
import {
  MOCK_SERVICES,
  MOCK_ADDONS,
  MOCK_LOCATION_ZONES,
  MOCK_SCHEDULES,
  MOCK_BLACKOUTS,
  MOCK_APPOINTMENTS,
  MOCK_VEHICLE_CATEGORIES,
} from '@/lib/supabase/mock-data'
import { matchLocationZone, clockTimeToMinutes, closingMinutesAfterOpen, getZonedDateParts, buildBusinessIso, addCalendarDays, formatDurationMinutes } from '@/lib/utils'
import { LocationZone, Service, SlotsApiResponse, TimeSlot, VehicleCategory } from '@/types'
import { getPackageSizeRate, hydrateService, hydrateVehicleCategory } from '@/lib/catalog'

function minutesTo12Hour(minutes: number): string {
  const normalized = ((minutes % (24 * 60)) + 24 * 60) % (24 * 60)
  const hours24 = Math.floor(normalized / 60)
  const mins = normalized % 60
  const period = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = hours24 % 12 || 12
  const minsStr = mins.toString().padStart(2, '0')
  return `${hours12.toString().padStart(2, '0')}:${minsStr} ${period}`
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dateStr = searchParams.get('date') // "2026-09-17"
    const serviceId = searchParams.get('serviceId')
    const vehicleCategoryId = searchParams.get('vehicleCategoryId') || searchParams.get('categoryId') || ''
    const zipCode = searchParams.get('zip') || searchParams.get('zipCode') || ''
    const addonIdsParam = searchParams.get('addonIds') || ''
    const addonIds = addonIdsParam ? addonIdsParam.split(',').filter(Boolean) : []

    if (!dateStr) {
      return NextResponse.json<SlotsApiResponse>(
        { success: false, date: '', isOpen: false, message: 'Date parameter is required', totalDurationMinutes: 0, slots: [] },
        { status: 400 }
      )
    }

    // Determine day of week from dateStr (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
    const [year, month, day] = dateStr.split('-').map(Number)
    const targetDate = new Date(year, month - 1, day)
    const dayOfWeek = targetDate.getDay()

    let isOpen = false
    let openTimeStr = '08:00:00'
    let closeTimeStr = '18:00:00'
    let slotInterval = 30
    let totalDuration = 60
    let travelTimeMinutes = 0
    let blackoutList: Array<{ start_datetime: string; end_datetime: string; is_full_day: boolean; title: string }> = []
    let bookedRanges: Array<{ start: number; end: number }> = []

    const isLiveDb = isSupabaseConfigured()

    if (isLiveDb) {
      try {
        const supabase = createAdminClient()

        // 1. Fetch Business Schedule for this day
        const { data: scheduleData, error: schedError } = await supabase
          .from('business_schedules')
          .select('*')
          .eq('day_of_week', dayOfWeek)
          .single()

        if (!schedError && scheduleData) {
          isOpen = scheduleData.is_open
          openTimeStr = scheduleData.open_time
          closeTimeStr = scheduleData.close_time
        } else {
          // Fallback if business_schedules table is empty or not yet created
          const schedule = MOCK_SCHEDULES.find(s => s.day_of_week === dayOfWeek)
          if (schedule) {
            isOpen = schedule.is_open
            openTimeStr = schedule.open_time
            closeTimeStr = schedule.close_time
          }
        }

        // 2. Fetch Business Settings
        const { data: settingsData } = await supabase
          .from('business_settings')
          .select('slot_interval_minutes')
          .limit(1)
          .single()

        if (settingsData?.slot_interval_minutes) {
          slotInterval = settingsData.slot_interval_minutes
        }

        // 3. Fetch package duration for the selected vehicle size
        if (serviceId) {
          const { data: serviceData } = await supabase.from('services').select('*').eq('id', serviceId).single()
          const { data: categoryData } = vehicleCategoryId
            ? await supabase.from('vehicle_categories').select('*').eq('id', vehicleCategoryId).single()
            : { data: null }

          const service = serviceData
            ? hydrateService(serviceData as unknown as Service)
            : MOCK_SERVICES.find(s => s.id === serviceId)
          const category = categoryData
            ? hydrateVehicleCategory(categoryData as unknown as VehicleCategory)
            : MOCK_VEHICLE_CATEGORIES.find(c => c.id === vehicleCategoryId) || MOCK_VEHICLE_CATEGORIES[0]

          if (service) {
            totalDuration = getPackageSizeRate(service, category).durationMinutes
          }
        }

        // 4. Fetch Addons Duration
        if (addonIds.length > 0) {
          const { data: addonsData } = await supabase
            .from('addons')
            .select('duration_minutes')
            .in('id', addonIds)

          if (addonsData && addonsData.length > 0) {
            const addonsMinutes = addonsData.reduce((acc, a) => acc + (a.duration_minutes || 0), 0)
            totalDuration += addonsMinutes
          } else {
            const selectedAddons = MOCK_ADDONS.filter(a => addonIds.includes(a.id))
            const addonsMinutes = selectedAddons.reduce((acc, a) => acc + a.duration_minutes, 0)
            totalDuration += addonsMinutes
          }
        }

        // 5. Resolve travel buffer from ZIP against location_zones.zip_codes
        if (zipCode) {
          let zones: LocationZone[] = MOCK_LOCATION_ZONES
          const { data: zoneRows } = await supabase.from('location_zones').select('*').eq('is_active', true)

          if (zoneRows && zoneRows.length > 0) {
            zones = zoneRows as unknown as LocationZone[]
          }

          const matchedZone = matchLocationZone(zipCode, zones)
          if (matchedZone) {
            travelTimeMinutes = Number(matchedZone.travel_time_minutes || 0)
            totalDuration += travelTimeMinutes
          }
        }

        // 6. Fetch Blackout Dates
        const dayStart = `${dateStr}T00:00:00-06:00`
        const dayEnd = `${addCalendarDays(dateStr, 1)}T06:00:00-05:00`

        const { data: blackouts } = await supabase
          .from('blackout_dates')
          .select('*')
          .lte('start_datetime', dayEnd)
          .gte('end_datetime', dayStart)

        if (blackouts) {
          blackoutList = blackouts
        }

        // 7. Fetch Existing Appointments (excluding cancelled)
        const { data: appointments } = await supabase
          .from('appointments')
          .select('start_time, end_time')
          .neq('status', 'cancelled')
          .gte('start_time', dayStart)
          .lt('start_time', dayEnd)

        if (appointments) {
          appointments.forEach(apt => {
            const startParts = getZonedDateParts(new Date(apt.start_time))
            const endParts = getZonedDateParts(new Date(apt.end_time))
            if (startParts.dateStr !== dateStr && endParts.dateStr !== dateStr) return
            let startMins = startParts.dateStr === dateStr ? startParts.minutes : 0
            let endMins = endParts.dateStr === dateStr ? endParts.minutes : 24 * 60
            if (endMins <= startMins) endMins += 24 * 60
            bookedRanges.push({ start: startMins, end: endMins })
          })
        }
      } catch (err) {
        console.warn('[Supabase Slot Engine fallback to mock]:', err)
        const schedule = MOCK_SCHEDULES.find(s => s.day_of_week === dayOfWeek)
        if (schedule) {
          isOpen = schedule.is_open
          openTimeStr = schedule.open_time
          closeTimeStr = schedule.close_time
        }
      }
    } else {
      // Fallback to Mock Data
      const schedule = MOCK_SCHEDULES.find(s => s.day_of_week === dayOfWeek)
      if (schedule) {
        isOpen = schedule.is_open
        openTimeStr = schedule.open_time
        closeTimeStr = schedule.close_time
      }

      const service = MOCK_SERVICES.find(s => s.id === serviceId)
      const category = MOCK_VEHICLE_CATEGORIES.find(c => c.id === vehicleCategoryId) || MOCK_VEHICLE_CATEGORIES[0]
      if (service) {
        totalDuration = getPackageSizeRate(service, category).durationMinutes
      }

      const selectedAddons = MOCK_ADDONS.filter(a => addonIds.includes(a.id))
      const addonsMinutes = selectedAddons.reduce((acc, a) => acc + a.duration_minutes, 0)
      totalDuration += addonsMinutes

      if (zipCode) {
        const zone = matchLocationZone(zipCode, MOCK_LOCATION_ZONES)
        if (zone) {
          travelTimeMinutes = zone.travel_time_minutes
          totalDuration += travelTimeMinutes
        }
      }

      blackoutList = MOCK_BLACKOUTS.filter(b => {
        return b.start_datetime.startsWith(dateStr) || b.end_datetime.startsWith(dateStr)
      })

      MOCK_APPOINTMENTS.filter(a => a.status !== 'cancelled' && a.start_time.startsWith(dateStr)).forEach(apt => {
        const start = new Date(apt.start_time)
        const end = new Date(apt.end_time)
        const startMins = start.getHours() * 60 + start.getMinutes()
        const duration = Math.round((end.getTime() - start.getTime()) / 60000)
        bookedRanges.push({ start: startMins, end: startMins + duration })
      })
    }

    if (!isOpen) {
      return NextResponse.json<SlotsApiResponse>({
        success: true,
        date: dateStr,
        isOpen: false,
        message: "We're closed on this day.",
        totalDurationMinutes: totalDuration,
        travelTimeMinutes,
        slots: [],
      })
    }

    // Check full-day blackout
    const isFullDayBlackout = blackoutList.some(b => b.is_full_day)
    if (isFullDayBlackout) {
      const blackout = blackoutList.find(b => b.is_full_day)
      return NextResponse.json<SlotsApiResponse>({
        success: true,
        date: dateStr,
        isOpen: false,
        message: `Closed for: ${blackout?.title || 'Scheduled Maintenance / Holiday'}`,
        totalDurationMinutes: totalDuration,
        travelTimeMinutes,
        slots: [],
      })
    }

    const openMinutes = clockTimeToMinutes(openTimeStr)
    const closeMinutes = closingMinutesAfterOpen(openMinutes, closeTimeStr)
    const chicagoNow = getZonedDateParts()
    const isToday = chicagoNow.dateStr === dateStr
    const currentMinsToday = chicagoNow.minutes

    if (totalDuration > closeMinutes - openMinutes) {
      return NextResponse.json<SlotsApiResponse>({
        success: true,
        date: dateStr,
        isOpen: true,
        message: `This service needs ${formatDurationMinutes(totalDuration)}, which is longer than hours on this date. Please pick another package or day.`,
        totalDurationMinutes: totalDuration,
        travelTimeMinutes,
        slots: [],
      })
    }

    const slots: TimeSlot[] = []

    for (let slotStart = openMinutes; slotStart + totalDuration <= closeMinutes; slotStart += slotInterval) {
      const slotEnd = slotStart + totalDuration

      if (isToday && slotStart <= currentMinsToday + 30) {
        continue
      }

      const hasCollision = bookedRanges.some(booking => slotStart < booking.end && slotEnd > booking.start)
      if (hasCollision) continue

      const startIso = buildBusinessIso(dateStr, slotStart)
      const endIso = buildBusinessIso(dateStr, slotEnd)
      const startMs = Date.parse(startIso)
      const endMs = Date.parse(endIso)
      const inBlackout = blackoutList.some(blackout => {
        if (blackout.is_full_day) return true
        const blackoutStart = Date.parse(blackout.start_datetime)
        const blackoutEnd = Date.parse(blackout.end_datetime)
        if (!Number.isFinite(blackoutStart) || !Number.isFinite(blackoutEnd)) return false
        return startMs < blackoutEnd && endMs > blackoutStart
      })
      if (inBlackout) continue

      slots.push({
        time: minutesTo12Hour(slotStart),
        startIso,
        endIso,
        available: true,
      })
    }

    const emptyMessage = isToday
      ? 'No remaining start times today. Please pick another day.'
      : 'No available time slots remaining for this date. Please select another day.'

    return NextResponse.json<SlotsApiResponse>({
      success: true,
      date: dateStr,
      isOpen: true,
      message: slots.length === 0 ? emptyMessage : undefined,
      totalDurationMinutes: totalDuration,
      travelTimeMinutes,
      slots,
    })
  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : 'Error calculating available slots'
    console.error('[API /api/slots Error]:', errorMsg)
    return NextResponse.json<SlotsApiResponse>(
      { success: false, date: '', isOpen: false, message: errorMsg, totalDurationMinutes: 0, slots: [] },
      { status: 500 }
    )
  }
}
