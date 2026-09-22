import 'server-only'
import nodemailer from 'nodemailer'
import { formatCurrency, formatDurationMinutes, PAY_ON_SITE_DETAIL, PAY_ON_SITE_LABEL } from './utils'

const DEFAULT_FROM_EMAIL = 'ozerautodetailing@gmail.com'

export interface BookingMailContext {
  customerName: string
  customerEmail: string
  customerPhone: string
  customerAddress: string
  appointmentCode: string
  serviceName: string
  vehicleLabel: string
  vehicleDetails: string
  dateTimeFormatted: string
  addonsSummary?: string
  zoneName?: string
  travelFee?: number
  totalDurationMinutes?: number
  discountSavings?: number
  totalPrice: number
  businessName?: string
  businessPhone?: string
}

function brandLabel(context: BookingMailContext): string {
  return context.businessName?.trim() || 'Ozer Auto Detailing'
}

function contactPhone(context: BookingMailContext): string {
  return context.businessPhone?.trim() || '(512) 375 8874'
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function smtpPassword(): string {
  return (process.env.SMTP_PASS || '').trim().replace(/\s+/g, '')
}

function isSmtpConfigured(): boolean {
  const pass = smtpPassword()
  return Boolean(pass) && !/your-gmail|changeme|placeholder/i.test(pass) && pass.length >= 8
}

function smtpAuth() {
  return {
    host: process.env.SMTP_HOST?.trim() || 'smtp.gmail.com',
    user: process.env.SMTP_USER?.trim() || DEFAULT_FROM_EMAIL,
    pass: smtpPassword(),
    from:
      process.env.SMTP_FROM?.trim() ||
      `Ozer Auto Detailing <${process.env.SMTP_USER?.trim() || DEFAULT_FROM_EMAIL}>`,
    notifyTo:
      process.env.SMTP_NOTIFY_TO?.trim() ||
      process.env.SMTP_USER?.trim() ||
      DEFAULT_FROM_EMAIL,
  }
}

function portCandidates(): number[] {
  const preferred = Number(process.env.SMTP_PORT || (process.env.VERCEL ? 465 : 587))
  const fallback = preferred === 465 ? 587 : 465
  return [...new Set([preferred, fallback])]
}

function transportOptions(port: number) {
  const { host, user, pass } = smtpAuth()
  return {
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user, pass },
    connectionTimeout: 12_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    tls: { servername: host, minVersion: 'TLSv1.2' },
  }
}

function detailRows(context: BookingMailContext) {
  const travelFeeAmount = Number(context.travelFee || 0)
  return [
    ['Confirmation code', context.appointmentCode],
    ['Service', context.serviceName],
    ['Vehicle', `${context.vehicleDetails} (${context.vehicleLabel})`],
    ['When', context.dateTimeFormatted],
    ['Address', context.customerAddress],
    ['Zone', context.zoneName || 'Greater Austin'],
    ['Add-ons', context.addonsSummary || 'None'],
    [
      'Travel fee',
      travelFeeAmount > 0 ? formatCurrency(travelFeeAmount) : '$0',
    ],
    context.totalDurationMinutes
      ? ['Duration', formatDurationMinutes(context.totalDurationMinutes)]
      : null,
    context.discountSavings && context.discountSavings > 0
      ? ['Promo savings', formatCurrency(context.discountSavings)]
      : null,
    ['Payment', PAY_ON_SITE_LABEL],
    ['Total (due at job start)', formatCurrency(Number(context.totalPrice))],
  ].filter((row): row is [string, string] => Boolean(row))
}

function htmlTable(rows: Array<[string, string]>): string {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
      ${rows
        .map(
          ([label, value]) => `
        <tr>
          <td style="padding:8px 0;color:#64748b;font-size:13px;width:38%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:8px 0;color:#0f172a;font-size:13px;font-weight:600;">${escapeHtml(value)}</td>
        </tr>`
        )
        .join('')}
    </table>
  `
}

function wrapHtml(title: string, intro: string, context: BookingMailContext, extra = ''): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#0b1220;font-family:Arial,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px;">
      <p style="margin:0 0 8px;color:#0891b2;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;">${escapeHtml(brandLabel(context))}</p>
      <h1 style="margin:0 0 12px;font-size:22px;color:#0f172a;">${escapeHtml(title)}</h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#334155;">${escapeHtml(intro)}</p>
      ${htmlTable(detailRows(context))}
      ${extra}
      <p style="margin:20px 0 0;padding:14px 16px;background:#ecfeff;border:1px solid #a5f3fc;border-radius:12px;font-size:13px;line-height:1.5;color:#134e4a;">
        <strong style="color:#0f766e;">Payment:</strong> ${escapeHtml(PAY_ON_SITE_DETAIL)}
      </p>
      <p style="margin:24px 0 0;font-size:13px;color:#64748b;">Questions? Call or text ${escapeHtml(contactPhone(context))}.</p>
    </div>
  </body>
</html>`
}

function textBody(title: string, intro: string, context: BookingMailContext): string {
  const lines = [
    title,
    '',
    intro,
    '',
    ...detailRows(context).map(([label, value]) => `${label}: ${value}`),
    '',
    `Payment: ${PAY_ON_SITE_DETAIL}`,
    '',
    `Questions? Call or text ${contactPhone(context)}.`,
  ]
  return lines.join('\n')
}

async function sendMail(options: {
  to: string
  subject: string
  html: string
  text: string
  replyTo?: string
}): Promise<{ success: boolean; error?: string }> {
  if (!isSmtpConfigured()) {
    const message = '[Mail] SMTP_PASS is missing — email not sent.'
    console.error(message)
    if (!process.env.VERCEL) {
      console.log(`[Mail DEV MOCK] to=${options.to} subject=${options.subject}\n${options.text}`)
      return { success: true }
    }
    return { success: false, error: 'SMTP_PASS is missing' }
  }

  const { host, from } = smtpAuth()
  let lastError = 'Failed to send email'

  for (const port of portCandidates()) {
    const transporter = nodemailer.createTransport(transportOptions(port))
    try {
      await transporter.sendMail({
        from,
        to: options.to,
        replyTo: options.replyTo,
        subject: options.subject,
        html: options.html,
        text: options.text,
      })
      console.log(`[Mail] Sent via ${host}:${port} to ${options.to}: ${options.subject}`)
      return { success: true }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Failed to send email'
      console.error(`[Mail Error] ${host}:${port} ${options.to}:`, lastError)
    } finally {
      transporter.close()
    }
  }

  return { success: false, error: lastError }
}

export async function sendBookingEmails(
  context: BookingMailContext
): Promise<{ customer: { success: boolean; error?: string }; shop: { success: boolean; error?: string } }> {
  const shopTo = smtpAuth().notifyTo
  const customerSubject = `Booking confirmed — ${context.appointmentCode}`
  const shopSubject = `New booking ${context.appointmentCode} — ${context.customerName}`
  const customerIntro = `Hi ${context.customerName}, your mobile detailing appointment is confirmed. ${PAY_ON_SITE_DETAIL}`
  const shopIntro = `A new appointment was booked on the website. ${PAY_ON_SITE_DETAIL}`

  const customerHtml = wrapHtml(
    'Your appointment is confirmed',
    customerIntro,
    context
  )
  const shopHtml = wrapHtml(
    'New appointment received',
    shopIntro,
    context,
    `<p style="margin:20px 0 0;font-size:13px;color:#334155;"><strong>Customer:</strong> ${escapeHtml(context.customerName)} · ${escapeHtml(context.customerPhone)} · ${escapeHtml(context.customerEmail)}</p>`
  )

  // Sequential: Gmail SMTP is more reliable with one connection at a time from serverless.
  const customer = await sendMail({
    to: context.customerEmail,
    subject: customerSubject,
    html: customerHtml,
    text: textBody('Your appointment is confirmed', customerIntro, context),
    replyTo: shopTo,
  })
  const shop = await sendMail({
    to: shopTo,
    subject: shopSubject,
    html: shopHtml,
    text: [
      textBody('New appointment received', shopIntro, context),
      '',
      `Customer: ${context.customerName}`,
      `Phone: ${context.customerPhone}`,
      `Email: ${context.customerEmail}`,
    ].join('\n'),
    replyTo: context.customerEmail,
  })

  return { customer, shop }
}
