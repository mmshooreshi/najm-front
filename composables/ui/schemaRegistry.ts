// composables/ui/schemaRegistry.ts
import { shallowReactive } from 'vue'

type UiForLang = Record<string, any>
type AllUi = Record<string, UiForLang>

// Lazy glob keeps ~410 KB of page JSON schemas out of the main client entry bundle.
const localLoaders = import.meta.glob<{ default: AllUi }>('@/schemas/*-ui.json')
const schemaCache = shallowReactive<Record<string, AllUi>>({})
const inflightLoads = new Map<string, Promise<AllUi>>()

function findLoaderEntry(slug: string): [string, () => Promise<{ default: AllUi }>] | undefined {
  if (!slug) return undefined
  let entry = Object.entries(localLoaders).find(([key]) => key.endsWith(`/${slug}-ui.json`))
  if (!entry) {
    const clean = slug.replace(/[^a-zA-Z0-9-]/g, '')
    entry = Object.entries(localLoaders).find(([key]) => key.endsWith(`/${clean}-ui.json`))
  }
  return entry
}

/**
 * Asynchronously load and cache the local fallback schema for a single slug.
 */
export async function loadLocalSchema(slug: string): Promise<AllUi> {
  if (!slug) return {}
  if (schemaCache[slug]) return schemaCache[slug]

  const pending = inflightLoads.get(slug)
  if (pending) return pending

  const entry = findLoaderEntry(slug)
  if (!entry) return {}

  const promise = entry[1]()
    .then((mod) => {
      const data = (mod?.default ?? {}) as AllUi
      schemaCache[slug] = data
      return data
    })
    .catch(() => ({} as AllUi))
    .finally(() => {
      inflightLoads.delete(slug)
    })

  inflightLoads.set(slug, promise)
  return promise
}

/**
 * Return cached raw schema object for a given slug (populates asynchronously if not yet loaded).
 */
export function getLocalSchema(slug: string): AllUi {
  if (!slug) return {}
  if (!schemaCache[slug] && !inflightLoads.has(slug)) {
    void loadLocalSchema(slug)
  }
  return schemaCache[slug] ?? {}
}

/**
 * Get the UI object for a specific slug and language.
 */
export function getBaseSchemaForSlugAndLang(slug: string, lang: string): UiForLang {
  const all = getLocalSchema(slug)
  const upper = lang ? lang.toUpperCase() : 'FA'
  const lower = lang ? lang.toLowerCase() : 'fa'
  return all[upper] || all[lower] || all['FA'] || all['fa'] || {}
}
