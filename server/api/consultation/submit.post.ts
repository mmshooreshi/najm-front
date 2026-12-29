// server/api/consultation/submit.post.ts
import { defineEventHandler, readBody } from "h3"
import { createLead } from "~/server/utils/leadsStore"
import { notifyNewLead } from "~/server/utils/botGateway"

/** Keep only small, string-valued attribution fields so leads can be joined to telemetry safely */
function sanitizeTelemetryLink(body: any) {
  const out: Record<string, any> = {}
  const str = (v: any, max = 80) => (typeof v === "string" && v ? v.slice(0, max) : undefined)
  const sid = str(body?.telemetrySessionId)
  const vid = str(body?.visitorId)
  const fp = str(body?.fingerprint)
  if (sid) out.telemetrySessionId = sid
  if (vid) out.visitorId = vid
  if (fp) out.fingerprint = fp
  const ft = body?.firstTouch
  if (ft && typeof ft === "object" && !Array.isArray(ft)) {
    const clean: Record<string, any> = {}
    for (const [k, v] of Object.entries(ft).slice(0, 40)) {
      if (!/^[a-z_]{1,32}$/.test(k)) continue
      if (typeof v === "string") clean[k] = v.slice(0, 200)
      else if (typeof v === "number" || typeof v === "boolean") clean[k] = v
    }
    out.firstTouch = clean
  }
  return out
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (!body || !body.phone) {
    return { ok: false, error: "شماره تماس الزامی است" }
  }

  const payload = {
    name: body.name || "کاربر سایت",
    company: body.company || "",
    phone: body.phone,
    category: body.category || "هاردباکس لوکس",
    quantity: body.quantity || "هر تعداد",
    dimensions: body.dimensions || "",
    deadline: body.deadline || "",
    attachmentName: body.attachmentName || "",
    timeSlot: body.timeSlot || "صبح (۹:۰۰ الی ۱۲:۰۰)",
    mockupRequested: Boolean(body.mockupRequested),
    description: body.description || "",
    sourcePage: body.sourcePage || body.path || "/",
    referer: body.referer || "ورود مستقیم",
    device: body.device || "Mobile",
    timeOnSite: body.timeOnSite || "۱ دقیقه",
    journey: Array.isArray(body.journey) ? body.journey.join(" ← ") : (body.journey || "صفحه اصلی"),
    productContext: body.productContext || body.category || "جعبه هاردباکس",
    ...sanitizeTelemetryLink(body)
  }

  const savedLead = await createLead(payload)
  try {
    const botResult = await notifyNewLead(savedLead)
    if (!botResult?.ok) {
      console.warn('[consultation/submit] notifyNewLead did not deliver:', JSON.stringify(botResult?.results || []))
    }
  } catch (err) {
    console.error('[consultation/submit] notifyNewLead failed:', err)
  }

  return {
    ok: true,
    message: "درخواست مشاوره با موفقیت ثبت شد",
    data: savedLead
  }
})
