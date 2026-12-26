// server/api/settings/index.get.ts
import { defineEventHandler } from "h3"

let settingsCache: { data: any; expiresAt: number } | null = null
const SETTINGS_CACHE_TTL_MS = 30_000

export default defineEventHandler(async (event) => {
  if (settingsCache && Date.now() < settingsCache.expiresAt) {
    return settingsCache.data
  }
  const runtimeConfig = useRuntimeConfig()
  const pbUrl = runtimeConfig.public?.pbUrl || process.env.PB_URL || "http://188.212.98.234:8090"
  const token = process.env.PB_SUPERUSER_TOKEN || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJwYmNfMzE0MjYzNTgyMyIsImV4cCI6MTgyOTM4ODUyNywiaWQiOiI2aXUybzcwMnI4OXI0azEiLCJyZWZyZXNoYWJsZSI6dHJ1ZSwidHlwZSI6ImF1dGgifQ.j-9MemXMH1sEkmAom2yodoVnYWs3qYAnFPs-V6zqUI0"

  try {
    const res: any = await $fetch(`${pbUrl}/api/collections/settings/records`, {
      headers: { Authorization: token },
      query: { perPage: 1 },
      timeout: 2500
    }).catch(() => null)

    const item = res?.items?.[0]
    if (item) {
      const result = {
        ok: true,
        settings: {
          siteTitle: item.site_title || "مجتمع تخصصی چاپ و بسته‌بندی نجم",
          siteDescription: item.site_description || "",
          phone: item.phone_number || "۰۲۱ - ۶۶۰۰ ۰۰۰۰",
          mobile: "۰۹۱۲ ۰۰۰ ۰۰۰۰",
          email: item.contact_email || "info@chapenajm.com",
          address: item.address || "تهران، شهرک صنعتی، مجتمع چاپ نجم",
          socialLinks: item.social_links || {},
          footerContent: item.footer_content || {}
        }
      }
      settingsCache = { data: result, expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS }
      return result
    }
  } catch (err) {}

  return {
    ok: true,
    settings: {
      siteTitle: "مجتمع تخصصی چاپ و بسته‌بندی نجم",
      phone: "۰۲۱ - ۶۶۰۰ ۰۰۰۰",
      mobile: "۰۹۱۲ ۰۰۰ ۰۰۰۰",
      email: "info@chapenajm.com",
      address: "تهران، دفتر مرکزی و کارخانه چاپ نجم"
    }
  }
})
