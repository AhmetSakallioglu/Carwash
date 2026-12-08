/**
 * Ozer Auto Detailing - Core Utility Helpers
 * Austin, Texas, USA
 */

export const BUSINESS_TIMEZONE = process.env.BUSINESS_TIMEZONE || 'America/Chicago'

export function getZonedDateParts(date = new Date(), timeZone = BUSINESS_TIMEZONE) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const read = (type: string) => parts.find(part => part.type === type)?.value || '0'
  const year = Number(read('year'))
  const month = Number(read('month'))
  const day = Number(read('day'))
  const hour = Number(read('hour'))
  const minute = Number(read('minute'))
  return {
    year,
    month,
    day,
    hour,
    minute,
    dateStr: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    minutes: hour * 60 + minute,
  }
}

export function clockTimeToMinutes(time: string): number {
  const [hoursRaw, minutesRaw] = String(time || '00:00').split(':')
  const hours = Number(hoursRaw)
  const minutes = Number(minutesRaw)
  if (hours === 24) return 24 * 60
  return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0)
}

export function closingMinutesAfterOpen(openMinutes: number, closeTime: string): number {
  let closeMinutes = clockTimeToMinutes(closeTime)
  // 12:00 AM (00:00) after a morning open means midnight at the end of the day, not the start.
  if (closeMinutes <= openMinutes) closeMinutes += 24 * 60
  return closeMinutes
}

export function addCalendarDays(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day + days))
  return utc.toISOString().slice(0, 10)
}

export function getTimeZoneOffsetIso(date: Date, timeZone = BUSINESS_TIMEZONE): string {
  const name =
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'longOffset',
    })
      .formatToParts(date)
      .find(part => part.type === 'timeZoneName')?.value || 'GMT-05:00'
  const match = name.match(/GMT([+-])(\d{1,2})(?::?(\d{2}))?/)
  if (!match) return '-05:00'
  return `${match[1]}${match[2].padStart(2, '0')}:${(match[3] || '00').padStart(2, '0')}`
}

export function buildBusinessIso(
  dateStr: string,
  minutesFromMidnight: number,
  timeZone = BUSINESS_TIMEZONE
): string {
  const extraDays = Math.floor(minutesFromMidnight / (24 * 60))
  const minutes = ((minutesFromMidnight % (24 * 60)) + 24 * 60) % (24 * 60)
  const wallDate = addCalendarDays(dateStr, extraDays)
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0')
  const mins = String(minutes % 60).padStart(2, '0')
  const probe = new Date(`${wallDate}T${hours}:${mins}:00-05:00`)
  return `${wallDate}T${hours}:${mins}:00${getTimeZoneOffsetIso(probe, timeZone)}`
}

/**
 * Format raw string into standard US Phone Number format: (XXX) XXX-XXXX
 */
export function formatUSPhoneNumber(input: string): string {
  const digits = input.replace(/\D/g, '')
  if (digits.length === 0) return ''
  if (digits.length <= 3) return `(${digits}`
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`
}

/**
 * Clean and convert US phone number to E.164 (+1XXXXXXXXXX) for Twilio
 */
export function toE164PhoneNumber(input: string): string {
  const digits = input.replace(/\D/g, '')
  if (digits.length === 10) {
    return `+1${digits}`
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    return `+${digits}`
  }
  return `+1${digits.slice(-10)}`
}

/**
 * Validate that phone number contains exactly 10 valid US digits
 */
export function isValidUSPhone(input: string): boolean {
  const digits = input.replace(/\D/g, '')
  if (digits.length === 10) return true
  if (digits.length === 11 && digits.startsWith('1')) return true
  return false
}

export function isValidEmail(input: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.trim())
}

/** Card is not charged at booking. Fee is collected on-site when the job starts. */
export const PAY_ON_SITE_LABEL = 'Pay on-site at job start'
export const PAY_ON_SITE_DETAIL =
  'No online payment. We collect the fee on-site when we start the job.'

/**
 * Format currency amount into USD format ($XX.XX)
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Format ISO datetime string into human readable Central Time date & time
 * e.g., "Thursday, Sep 17, 2026 at 09:00 AM (CT)"
 */
export function formatDateTimeCT(dateString: string): string {
  try {
    const d = new Date(dateString)
    return new Intl.DateTimeFormat('en-US', {
      timeZone: BUSINESS_TIMEZONE,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(d)
  } catch {
    return dateString
  }
}

/**
 * Format ISO datetime string to 12-hour time (e.g., "09:00 AM")
 */
export function formatTimeOnlyCT(dateString: string): string {
  try {
    const d = new Date(dateString)
    return new Intl.DateTimeFormat('en-US', {
      timeZone: BUSINESS_TIMEZONE,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(d)
  } catch {
    return dateString
  }
}

/**
 * Generate human-readable unique appointment reference code (e.g. OZER-8492)
 */
export function generateAppointmentCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000)
  return `OZER-${num}`
}

/**
 * Format a duration in minutes into a compact human label (e.g. "2h 30m")
 */
export function formatDurationMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes || 0))
  const hours = Math.floor(safe / 60)
  const minutes = safe % 60
  if (hours <= 0) return `${minutes}m`
  if (minutes === 0) return `${hours}h`
  return `${hours}h ${minutes}m`
}

/**
 * Dropdown / summary label for a service area zone
 */
export function formatLocationZoneOption(zone: {
  zone_name: string
  travel_fee: number
  travel_time_minutes: number
}): string {
  const feeLabel =
    zone.travel_fee > 0
      ? `+${formatCurrency(zone.travel_fee)} Travel Fee`
      : '$0 Travel Fee'
  return `${zone.zone_name} — ${feeLabel}`
}

export const OUT_OF_SERVICE_AREA_MESSAGE =
  'We do not currently service this location. Enter a Greater Austin street address with a 5-digit ZIP (e.g. 78701, 78681, 78626) or city such as Georgetown, Round Rock, or Cedar Park.'

const CITY_ZONE_HINTS: Array<{ pattern: RegExp; nameIncludes: string[] }> = [
  {
    pattern: /\b(san\s*marcos|buda|kyle)\b/i,
    nameIncludes: ['san marcos', 'buda', 'kyle', 'outer'],
  },
  {
    pattern: /\b(georgetown|lago\s*vista|lakeway|west\s*lake|westlake|bee\s*cave)\b/i,
    nameIncludes: ['georgetown', 'lago vista', 'west lake', 'lakeway'],
  },
  {
    pattern: /\b(round\s*rock|cedar\s*park|pflugerville|leander|\bdomain\b)\b/i,
    nameIncludes: ['round rock', 'cedar park', 'pflugerville', 'domain'],
  },
  {
    pattern: /\b(downtown|central austin|south austin|east austin)\b/i,
    nameIncludes: ['central austin', 'downtown'],
  },
  {
    pattern: /\baustin\b/i,
    nameIncludes: ['central austin', 'downtown'],
  },
]

const WEST_LAKE_ZIPS = new Set([
  '78626', '78627', '78628', '78633', '78645', '78669',
  '78730', '78732', '78733', '78734', '78735', '78736', '78738', '78746',
])
const ROUND_ROCK_ZIPS = new Set([
  '78613', '78630', '78641', '78646', '78660', '78664', '78665', '78681',
  '78717', '78726', '78727', '78728', '78729', '78750', '78753', '78754', '78758', '78759',
])
const OUTER_RING_ZIPS = new Set([
  '78610', '78619', '78620', '78640', '78644', '78652', '78655', '78656', '78666', '78676',
])

const STREET_FOLLOWER =
  /^(?:n|s|e|w|ne|nw|se|sw|n\.|s\.|e\.|w\.|north|south|east|west|st|st\.|street|ave|ave\.|avenue|rd|rd\.|road|ln|ln\.|lane|dr|dr\.|drive|blvd|blvd\.|boulevard|ct|ct\.|court|pl|pl\.|place|pkwy|parkway|hwy|highway|fm|rr|loop|cir|circle|way|trl|trail|ter|terrace|cv|cove|pass|run|xing|crossing|apt|apartment|unit|ste|suite|#)\b/i

const STREET_WORD =
  /\b(?:st|street|ave|avenue|rd|road|ln|lane|dr|drive|blvd|boulevard|ct|court|pl|place|pkwy|parkway|hwy|highway|fm|rr|loop|cir|circle|way|trl|trail|ter|terrace|cv|cove|pass|run|xing|crossing)\b/i

function isCityOnlyRemainder(rest: string): boolean {
  const cleaned = rest.replace(/^,+\s*/, '').trim()
  if (!cleaned) return true
  if (STREET_WORD.test(cleaned) || STREET_FOLLOWER.test(cleaned)) return false
  return CITY_ZONE_HINTS.some(hint => hint.pattern.test(cleaned))
}

function isLikelyHouseNumber(text: string, index: number, tokenLength: number): boolean {
  const before = text.slice(0, index)
  const after = text.slice(index + tokenLength)
  if (/(?:^|[\s,])(?:apt|apartment|unit|ste|suite|#)\s*$/i.test(before)) return true

  const atSegmentStart = before.trim() === '' || /[,;\n]\s*$/.test(before)
  if (!atSegmentStart) return false

  const rest = after.trim()
  if (!rest) return false
  if (STREET_FOLLOWER.test(rest)) return true
  if (/^[A-Za-z]/.test(rest) && !isCityOnlyRemainder(rest)) return true
  return false
}

/**
 * Extract 5-digit US ZIP codes from free-text address / ZIP input.
 * Leading street numbers such as 11723 in "11723 N FM 620" are ignored.
 */
export function extractZipCodes(input: string): string[] {
  const text = String(input || '').trim()
  if (!text) return []
  if (/^\d{5}(?:-\d{4})?$/.test(text)) return [text.slice(0, 5)]

  const zips: string[] = []
  const seen = new Set<string>()

  for (const match of text.matchAll(/\b(\d{5})(-\d{4})?\b/g)) {
    const zip = match[1]
    const plus4 = match[2]
    const index = match.index ?? 0
    const before = text.slice(0, index)

    if (!plus4 && isLikelyHouseNumber(text, index, match[0].length)) continue
    if (!plus4 && /(?:apt|apartment|unit|ste|suite|#)\s*$/i.test(before)) continue
    if (seen.has(zip)) continue
    seen.add(zip)
    zips.push(zip)
  }

  return zips
}

/**
 * Extract a 5-digit US ZIP from free-text address / ZIP input.
 * Prefers the last ZIP so street numbers at the start are not used.
 */
export function extractZipCode(input: string): string | null {
  const zips = extractZipCodes(input)
  return zips.length ? zips[zips.length - 1] : null
}

type MatchableLocationZone = {
  zone_name: string
  zip_codes?: string[] | null
  is_active?: boolean | null
  sort_order?: number | null
  travel_fee?: number | null
  travel_time_minutes?: number | null
}

function normalizedZoneZips(zone: MatchableLocationZone): string[] {
  const raw = zone.zip_codes as string[] | string | null | undefined
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(/[,\s]+/)
      : []
  return list.map(code => String(code).trim().slice(0, 5)).filter(code => /^\d{5}$/.test(code))
}

function allFiveDigitTokens(input: string): string[] {
  return Array.from(
    new Set([...String(input || '').matchAll(/\b(\d{5})(?:-\d{4})?\b/g)].map(match => match[1]))
  )
}

function findZoneByNameHints<T extends MatchableLocationZone>(zones: T[], keywords: string[]): T | null {
  return (
    zones.find(zone =>
      keywords.some(keyword => zone.zone_name.toLowerCase().includes(keyword))
    ) || null
  )
}

function pickHighestFeeZone<T extends MatchableLocationZone>(zones: T[]): T | null {
  return zones.reduce<T | null>((best, zone) => {
    if (!best) return zone
    const bestFee = Number(best.travel_fee || 0)
    const zoneFee = Number(zone.travel_fee || 0)
    if (zoneFee !== bestFee) return zoneFee > bestFee ? zone : best
    return Number(zone.travel_time_minutes || 0) > Number(best.travel_time_minutes || 0) ? zone : best
  }, null)
}

function greaterAustinFallbackZone<T extends MatchableLocationZone>(zip: string, zones: T[]): T | null {
  if (WEST_LAKE_ZIPS.has(zip)) {
    return findZoneByNameHints(zones, ['west lake', 'lakeway', 'lago vista', 'georgetown'])
  }
  if (ROUND_ROCK_ZIPS.has(zip)) {
    return findZoneByNameHints(zones, ['round rock', 'cedar park', 'pflugerville', 'domain'])
  }
  if (OUTER_RING_ZIPS.has(zip)) {
    return findZoneByNameHints(zones, ['outer', 'kyle', 'buda', 'san marcos'])
  }
  if (zip.startsWith('787')) {
    return findZoneByNameHints(zones, ['central austin', 'downtown']) || zones[0] || null
  }
  if (zip.startsWith('786')) {
    return (
      findZoneByNameHints(zones, ['outer', 'kyle', 'buda', 'san marcos']) ||
      pickHighestFeeZone(zones)
    )
  }
  return null
}

function matchCityZone<T extends MatchableLocationZone>(input: string, zones: T[]): T | null {
  const haystack = String(input || '').toLowerCase()
  for (const hint of CITY_ZONE_HINTS) {
    if (!hint.pattern.test(haystack)) continue
    const hit = findZoneByNameHints(zones, hint.nameIncludes)
    if (hit) return hit
  }
  return null
}

/**
 * Match a street / ZIP / city string to a travel zone.
 * Street numbers are ignored. Admin ZIP lists win when present; otherwise Greater
 * Austin 787xx / 786xx still map to a zone so incomplete ZIP lists do not block bookings.
 */
export function matchLocationZone<T extends MatchableLocationZone>(
  addressOrZip: string,
  zones: T[]
): T | null {
  const active = zones
    .filter(zone => zone.is_active !== false)
    .slice()
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))

  if (active.length === 0) return null

  const listedMatches = allFiveDigitTokens(addressOrZip)
    .map(zip => active.find(zone => normalizedZoneZips(zone).includes(zip)))
    .filter((zone): zone is T => Boolean(zone))

  if (listedMatches.length > 0) {
    return pickHighestFeeZone(listedMatches)
  }

  const zipLike = extractZipCodes(addressOrZip)
  const metroMatches = zipLike
    .map(zip => greaterAustinFallbackZone(zip, active))
    .filter((zone): zone is T => Boolean(zone))

  if (metroMatches.length > 0) {
    return pickHighestFeeZone(metroMatches)
  }

  const trimmed = String(addressOrZip || '').trim()
  if (/^\d{5}(?:-\d{4})?$/.test(trimmed)) return null

  return matchCityZone(addressOrZip, active)
}

/**
 * Combine street + ZIP/city into the stored customer_address string.
 */
export function composeServiceAddress(street: string, zipOrCity: string): string {
  const streetPart = street.trim()
  const locationPart = zipOrCity.trim()
  if (streetPart && locationPart) return `${streetPart}, ${locationPart}`
  return streetPart || locationPart
}

/**
 * True when a promotional discount should be applied to a service package
 */
export function hasActiveDiscount(
  discountPercentage = 0,
  discountActive = false
): boolean {
  return Boolean(discountActive && discountPercentage > 0)
}

/**
 * Calculate discounted base price
 */
export function calculateDiscountedBasePrice(
  basePrice: number,
  discountPercentage = 0,
  discountActive = false
): number {
  if (!hasActiveDiscount(discountPercentage, discountActive)) {
    return basePrice
  }
  const factor = Math.max(0, 1 - discountPercentage / 100)
  return Math.round(basePrice * factor * 100) / 100
}

/**
 * Calculate total price from the selected package-size rate, add-ons,
 * optional travel fee, and promotional discount. No vehicle multipliers.
 */
export function calculateBookingPrice(
  packagePrice: number,
  addonPrices: number[],
  travelFee = 0,
  discountPercentage = 0,
  discountActive = false
): number {
  const effectivePackage = calculateDiscountedBasePrice(packagePrice, discountPercentage, discountActive)
  const addonsTotal = addonPrices.reduce((acc, p) => acc + p, 0)
  return Math.round((effectivePackage + addonsTotal + travelFee) * 100) / 100
}
