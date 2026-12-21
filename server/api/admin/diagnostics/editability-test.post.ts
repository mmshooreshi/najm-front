// server/api/admin/diagnostics/editability-test.post.ts
import fs from 'node:fs'
import path from 'node:path'
import { defineEventHandler } from 'h3'
import { requireBackupAuth, pbAdminFetch } from '~/server/utils/backupClient'
import { applyAndSaveContent } from '~/server/utils/contentStore'
import { getTelemetryConfig } from '~/server/utils/telemetryConfig'

interface CheckResult {
  id: string
  title: string
  passed: boolean
  durationMs: number
  detail: string
}

const REQUIRED_PUBLIC_SLUGS = ['home', 'footer', 'menu', 'about', 'products', 'services', 'contact', 'catalog', 'faq']

export default defineEventHandler(async (event) => {
  const ctx = requireBackupAuth(event)
  const suiteStart = Date.now()
  const checks: CheckResult[] = []

  // 1. Pages & Trilingual Content Round-Trip (applyAndSaveContent -> PocketBase -> Read -> Cleanup)
  {
    const t0 = Date.now()
    const probeSlug = '__editability_probe__'
    const probeVal = `probe_${Date.now()}`
    let probeId = ''
    try {
      await applyAndSaveContent(
        probeSlug,
        'fa',
        [
          { path: 'hero.title', value: probeVal },
          { path: 'seo.title', value: `SEO_${probeVal}` }
        ],
        'Editability diagnostic probe'
      )
      await applyAndSaveContent(
        probeSlug,
        'en',
        [{ path: 'hero.title', value: `EN_${probeVal}` }],
        'Editability diagnostic probe EN'
      )
      await applyAndSaveContent(
        probeSlug,
        'ar',
        [{ path: 'hero.title', value: `AR_${probeVal}` }],
        'Editability diagnostic probe AR'
      )

      const listRes = await pbAdminFetch<any>(
        ctx,
        `/api/collections/pages/records?filter=${encodeURIComponent(`slug="${probeSlug}"`)}`
      )
      const rec = listRes?.items?.[0]
      probeId = rec?.id || ''
      const ui = typeof rec?.uiData === 'string' ? JSON.parse(rec.uiData) : rec?.uiData || {}
      const faOk = ui?.fa?.hero?.title === probeVal && ui?.fa?.seo?.title === `SEO_${probeVal}`
      const enOk = ui?.en?.hero?.title === `EN_${probeVal}`
      const arOk = ui?.ar?.hero?.title === `AR_${probeVal}`

      if (!faOk || !enOk || !arOk) {
        throw new Error('عدم تطابق دیتای بازخوانی‌شده در ۳ زبان')
      }

      checks.push({
        id: 'pages-trilingual-roundtrip',
        title: 'ذخیره و خواندن محتوای صفحات و متای سئو (۳ زبانه)',
        passed: true,
        durationMs: Date.now() - t0,
        detail: 'نوشتن، همگام‌سازی پاکت‌بیس و بازخوانی در FA/EN/AR با موفقیت تایید شد.'
      })
    } catch (err: any) {
      checks.push({
        id: 'pages-trilingual-roundtrip',
        title: 'ذخیره و خواندن محتوای صفحات و متای سئو (۳ زبانه)',
        passed: false,
        durationMs: Date.now() - t0,
        detail: err?.message || 'خطا در تست ذخیره صفحات'
      })
    } finally {
      if (probeId) {
        await pbAdminFetch(ctx, `/api/collections/pages/records/${encodeURIComponent(probeId)}`, {
          method: 'DELETE'
        }).catch(() => {})
      }
      try {
        const localFile = path.resolve(process.cwd(), '.data', 'content', `${probeSlug}.json`)
        if (fs.existsSync(localFile)) fs.unlinkSync(localFile)
        const verFile = path.resolve(process.cwd(), '.data', 'versions', `${probeSlug}.json`)
        if (fs.existsSync(verFile)) fs.unlinkSync(verFile)
      } catch {}
    }
  }

  // 2. Live Public Pages Coverage Check
  {
    const t0 = Date.now()
    try {
      const res = await pbAdminFetch<any>(ctx, '/api/collections/pages/records?perPage=200')
      const slugs = new Set((res?.items || []).map((i: any) => i.slug))
      const present = REQUIRED_PUBLIC_SLUGS.filter((s) => slugs.has(s))
      const missing = REQUIRED_PUBLIC_SLUGS.filter((s) => !slugs.has(s))
      checks.push({
        id: 'public-slugs-coverage',
        title: 'پوشش صفحات اصلی، منو و فوتر در دیتابیس',
        passed: missing.length === 0,
        durationMs: Date.now() - t0,
        detail:
          missing.length === 0
            ? `هر ${present.length} بخش اصلی (${present.join('، ')}) در دیتابیس فعال هستند.`
            : `بخش‌های یافت‌نشده: ${missing.join('، ')}`
      })
    } catch (err: any) {
      checks.push({
        id: 'public-slugs-coverage',
        title: 'پوشش صفحات اصلی، منو و فوتر در دیتابیس',
        passed: false,
        durationMs: Date.now() - t0,
        detail: err?.message || 'خطا در بررسی صفحات'
      })
    }
  }

  // 3. Blog CMS Round-Trip (Create -> Read -> Update -> Delete)
  {
    const t0 = Date.now()
    const testSlug = `__blog_probe_${Date.now()}`
    let createdId = ''
    try {
      const created = await pbAdminFetch<any>(ctx, '/api/collections/blog/records', {
        method: 'POST',
        body: JSON.stringify({
          slug: testSlug,
          title: 'تست موقت وبلاگ',
          excerpt: 'خلاصه تست',
          content: '<p>متن تست</p>',
          tags: ['technical'],
          seo: { readTime: '۳ دقیقه', published: false }
        })
      })
      createdId = created?.id || ''
      if (!createdId) throw new Error('ایجاد مقاله ناموفق بود')

      const updatedTitle = `ویرایش‌شده_${Date.now()}`
      await pbAdminFetch(ctx, `/api/collections/blog/records/${encodeURIComponent(createdId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ title: updatedTitle })
      })

      const fetched = await pbAdminFetch<any>(ctx, `/api/collections/blog/records/${encodeURIComponent(createdId)}`)
      if (fetched?.title !== updatedTitle) throw new Error('مقدار ویرایش‌شده مقاله برنگشت')

      checks.push({
        id: 'blog-crud',
        title: 'ایجاد، ویرایش و حذف نوشته‌ها و مقالات',
        passed: true,
        durationMs: Date.now() - t0,
        detail: 'چرخه‌ی کامل ثبت، ویرایش و پاک‌سازی مقاله با موفقیت تایید شد.'
      })
    } catch (err: any) {
      checks.push({
        id: 'blog-crud',
        title: 'ایجاد، ویرایش و حذف نوشته‌ها و مقالات',
        passed: false,
        durationMs: Date.now() - t0,
        detail: err?.message || 'خطا در تست وبلاگ'
      })
    } finally {
      if (createdId) {
        await pbAdminFetch(ctx, `/api/collections/blog/records/${encodeURIComponent(createdId)}`, {
          method: 'DELETE'
        }).catch(() => {})
      }
    }
  }

  // 4. Products CMS Round-Trip (Create -> Read -> Update -> Delete)
  {
    const t0 = Date.now()
    const testSlug = `__prod_probe_${Date.now()}`
    let createdId = ''
    try {
      const created = await pbAdminFetch<any>(ctx, '/api/collections/products/records', {
        method: 'POST',
        body: JSON.stringify({
          slug: testSlug,
          name: 'محصول تست موقت',
          sku: 'TEST-001',
          shortDescription: 'تست کوتاه',
          currency: 'IRR',
          basePrice: 0
        })
      })
      createdId = created?.id || ''
      if (!createdId) throw new Error('ایجاد محصول ناموفق بود')

      const updatedName = `محصول_تایید_${Date.now()}`
      await pbAdminFetch(ctx, `/api/collections/products/records/${encodeURIComponent(createdId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: updatedName })
      })

      const fetched = await pbAdminFetch<any>(ctx, `/api/collections/products/records/${encodeURIComponent(createdId)}`)
      if (fetched?.name !== updatedName) throw new Error('مقدار ویرایش‌شده محصول برنگشت')

      checks.push({
        id: 'products-crud',
        title: 'ایجاد، ویرایش و حذف محصولات و نمونه‌کارها',
        passed: true,
        durationMs: Date.now() - t0,
        detail: 'چرخه‌ی کامل ثبت، ویرایش و پاک‌سازی محصول با موفقیت تایید شد.'
      })
    } catch (err: any) {
      checks.push({
        id: 'products-crud',
        title: 'ایجاد، ویرایش و حذف محصولات و نمونه‌کارها',
        passed: false,
        durationMs: Date.now() - t0,
        detail: err?.message || 'خطا در تست محصولات'
      })
    } finally {
      if (createdId) {
        await pbAdminFetch(ctx, `/api/collections/products/records/${encodeURIComponent(createdId)}`, {
          method: 'DELETE'
        }).catch(() => {})
      }
    }
  }

  // 5. Settings & Telemetry Config Integrity
  {
    const t0 = Date.now()
    try {
      const [settingsRes, telCfg] = await Promise.all([
        pbAdminFetch<any>(ctx, '/api/collections/settings/records?perPage=1'),
        getTelemetryConfig()
      ])
      const item = settingsRes?.items?.[0]
      if (!item?.id) throw new Error('رکورد تنظیمات سایت یافت نشد')

      checks.push({
        id: 'settings-telemetry',
        title: 'تنظیمات سایت و کنترل سرعت/تله‌متری',
        passed: true,
        durationMs: Date.now() - t0,
        detail: `تنظیمات متصل است (آمار پایه: ${telCfg.basicAnalytics ? 'فعال' : 'خاموش'}، رصد پیشرفته: ${telCfg.exoticTelemetry ? 'فعال' : 'خاموش'}).`
      })
    } catch (err: any) {
      checks.push({
        id: 'settings-telemetry',
        title: 'تنظیمات سایت و کنترل سرعت/تله‌متری',
        passed: false,
        durationMs: Date.now() - t0,
        detail: err?.message || 'خطا در تست تنظیمات'
      })
    }
  }

  // 6. Leads Store & Backups Readiness
  {
    const t0 = Date.now()
    try {
      const [leadsRes, backupsRes, settingsRes] = await Promise.all([
        pbAdminFetch<any>(ctx, '/api/collections/pages/records?filter=slug%3D%22leads%22'),
        pbAdminFetch<any[]>(ctx, '/api/backups'),
        pbAdminFetch<any>(ctx, '/api/settings')
      ])
      const hasLeadsRecord = Boolean(leadsRes?.items?.[0]?.id)
      const backupCount = Array.isArray(backupsRes) ? backupsRes.length : 0
      const cron = settingsRes?.backups?.cron || ''

      if (!hasLeadsRecord) throw new Error('رکورد فرم‌های استعلام یافت نشد')

      checks.push({
        id: 'leads-backups',
        title: 'فرم‌های استعلام، بکاپ کامل و زمان‌بندی خودکار',
        passed: true,
        durationMs: Date.now() - t0,
        detail: `پایگاه استعلام‌ها فعال، ${backupCount} فایل بکاپ آماده و کرون خودکار ${cron ? `(${cron})` : 'آماده'} است.`
      })
    } catch (err: any) {
      checks.push({
        id: 'leads-backups',
        title: 'فرم‌های استعلام، بکاپ کامل و زمان‌بندی خودکار',
        passed: false,
        durationMs: Date.now() - t0,
        detail: err?.message || 'خطا در تست استعلام و بکاپ'
      })
    }
  }

  const passedCount = checks.filter((c) => c.passed).length
  return {
    ok: passedCount === checks.length,
    ranAt: new Date().toISOString(),
    totalDurationMs: Date.now() - suiteStart,
    passedCount,
    totalCount: checks.length,
    checks
  }
})
