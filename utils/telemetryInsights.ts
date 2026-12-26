// utils/telemetryInsights.ts
// Pure, dashboard-only helpers that derive human insights from raw telemetry (no runtime cost for visitors).

/** iPhone logical screen (CSS px, portrait) + DPR → model family. Apple never exposes the model in UA. */
const IPHONE_SCREENS: Array<{ w: number; h: number; dpr: number; model: string }> = [
  { w: 320, h: 568, dpr: 2, model: 'iPhone SE (1st) / 5s' },
  { w: 375, h: 667, dpr: 2, model: 'iPhone 6/7/8 / SE (2nd–3rd)' },
  { w: 414, h: 736, dpr: 3, model: 'iPhone 6/7/8 Plus' },
  { w: 375, h: 812, dpr: 3, model: 'iPhone X / XS / 11 Pro / 12–13 mini' },
  { w: 414, h: 896, dpr: 2, model: 'iPhone XR / 11' },
  { w: 414, h: 896, dpr: 3, model: 'iPhone XS Max / 11 Pro Max' },
  { w: 390, h: 844, dpr: 3, model: 'iPhone 12 / 13 / 14 / 16e' },
  { w: 428, h: 926, dpr: 3, model: 'iPhone 12–13 Pro Max / 14 Plus' },
  { w: 393, h: 852, dpr: 3, model: 'iPhone 14 Pro / 15 / 15 Pro / 16' },
  { w: 430, h: 932, dpr: 3, model: 'iPhone 14 Pro Max / 15 Plus / 15 Pro Max / 16 Plus' },
  { w: 402, h: 874, dpr: 3, model: 'iPhone 16 Pro / 17 / 17 Pro' },
  { w: 420, h: 912, dpr: 3, model: 'iPhone Air' },
  { w: 440, h: 956, dpr: 3, model: 'iPhone 16 Pro Max / 17 Pro Max' }
]

export function guessAppleModel(ua?: string | null, screen?: string | null, dpr?: number | null): string | null {
  if (!ua || !/iphone/i.test(ua) || !screen) return null
  const [a, b] = String(screen).split('x').map((n) => Number(n))
  if (!a || !b) return null
  const w = Math.min(a, b)
  const h = Math.max(a, b)
  const d = Math.round(Number(dpr || 0))
  const hit = IPHONE_SCREENS.find((s) => s.w === w && s.h === h && (!d || s.dpr === d))
  return hit ? hit.model : null
}

/** In-app browser / launcher detection from UA (e.g. opened from Google app, Instagram, Telegram). */
export function detectInAppBrowser(ua?: string | null): string | null {
  if (!ua) return null
  if (/\bGSA\//.test(ua)) return 'اپ گوگل (Google App)'
  if (/Instagram/i.test(ua)) return 'مرورگر داخلی اینستاگرام'
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'مرورگر داخلی فیسبوک'
  if (/Telegram/i.test(ua)) return 'مرورگر داخلی تلگرام'
  if (/Bale/i.test(ua)) return 'مرورگر داخلی بله'
  if (/WhatsApp/i.test(ua)) return 'مرورگر داخلی واتساپ'
  if (/LinkedInApp/i.test(ua)) return 'مرورگر داخلی لینکدین'
  if (/; wv\)/.test(ua)) return 'WebView اندروید'
  return null
}

/** IP geolocated abroad while device clock is Iran → almost certainly VPN / proxy user inside Iran. */
export function detectVpn(region?: string | null, timezone?: string | null): boolean {
  if (!region || !timezone) return false
  const isIranTz = /Asia\/Tehran/i.test(timezone)
  const regionIsIran = /\(IR\)|ایران|Iran/i.test(region)
  const isLocal = /Local|شبکه داخلی/i.test(region)
  return isIranTz && !regionIsIran && !isLocal
}

const CLICK_ID_LABELS: Record<string, string> = {
  gclid: 'Google Ads',
  gbraid: 'Google Ads (iOS)',
  wbraid: 'Google Ads (Web→App)',
  gad_source: 'Google Ads',
  dclid: 'Google Display',
  srsltid: 'Google Shopping/Merchant',
  fbclid: 'Facebook / Instagram',
  igshid: 'Instagram Share',
  msclkid: 'Microsoft Ads',
  ttclid: 'TikTok Ads',
  ysclid: 'Yandex',
  yclid: 'Yandex Ads',
  twclid: 'X / Twitter Ads',
  li_fat_id: 'LinkedIn Ads'
}

export function describeClickIds(attr?: Record<string, any> | null): string[] {
  if (!attr) return []
  const out = new Set<string>()
  for (const k of Object.keys(CLICK_ID_LABELS)) {
    if (attr[k]) out.add(`${CLICK_ID_LABELS[k]} (${k})`)
  }
  return Array.from(out)
}

export function referrerHost(ref?: string | null): string | null {
  if (!ref) return null
  try {
    return new URL(ref).hostname.replace(/^www\./, '')
  } catch {
    return ref.slice(0, 40)
  }
}

export function navTypeLabel(t?: string | null, prerendered?: boolean): string | null {
  if (prerendered) return 'پیش‌بارگذاری‌شده توسط گوگل'
  const map: Record<string, string> = {
    navigate: 'ورود عادی',
    reload: 'رفرش صفحه',
    back_forward: 'دکمه بازگشت',
    prerender: 'پیش‌بارگذاری'
  }
  return t ? map[t] || t : null
}
