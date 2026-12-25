// store/adminEditState.ts
import { reactive } from 'vue'

export type LangCode = string
export type PathKey = string

export interface LangRecord {
  original: string
  value: string
  draft?: string
  updatedAt?: string
}

export type ChangeRecord = Record<LangCode, LangRecord>
export type ChangeMap = Record<PathKey, ChangeRecord>

export type VersionType = 'original' | 'draft' | 'saved'
export interface VersionEntry {
  type: VersionType
  value: string
  date: string
}
export type VersionsByLang = Record<LangCode, VersionEntry[]>
export type VersionsMap = Record<PathKey, VersionsByLang>

export interface ChangedFieldDetail {
  path: PathKey
  lang: LangCode
  original: string
  current: string
  hasDraft: boolean
  isChanged: boolean
}

export interface MediaMetadata {
  format?: string
  width?: number
  height?: number
  size?: number
  aspectRatio?: number
  mime?: string
  blob?: Blob
  url?: string
}

export type ContentOriginSource = 'page_cms' | 'pocketbase_collection' | 'layout_shared' | 'hardcoded_ui'

export interface OriginMetadata {
  source: ContentOriginSource
  sourceLabel: string
  collection?: string
  recordId?: string
  field?: string
  slug: string
  path: string
  parentPath?: string
  componentChain?: string[]
  isDynamic: boolean
  isShared: boolean
}

export interface EditTelemetryEntry {
  path: string
  lang: string
  time: string
  preview: string
}

export interface SyncTelemetry {
  localDraftSavedAt: string | null
  serverSyncedAt: string | null
  lastModifiedPath: string | null
  lastModifiedTime: string | null
  source: 'local_storage' | 'server_live' | 'pristine'
  recentEdits: EditTelemetryEntry[]
}

export interface AdminEditState {
  canEdit: boolean
  editMode: boolean
  slug: string
  language: LangCode
  changes: ChangeMap
  allLangUI: Record<LangCode, Record<string, any>>
  clientOverrides: Record<string, Record<string, any>>
  versions: VersionsMap
  lastSavedAt: string | null
  saving: boolean
  lastError: string | null
  inspectorOpen: boolean
  historyOpen: boolean
  paletteOpen: boolean
  minimized: boolean
  autosaveEnabled: boolean
  activeEditingPath: string | null
  isEditingActive: boolean
  unifiedPanelOpen: boolean
  unifiedPanelTab: 'origin' | 'proof' | 'versions'
  highlightedDiffPath: string | null
  originMap: Record<PathKey, OriginMetadata>
  mediaStudioOpen: boolean
  activeMediaPath: string | null
  activeMediaElement: HTMLElement | null
  activeMediaInitialUrl: string
  activeMediaUrl: string
  activeMediaMetadata: MediaMetadata | null
  mediaDrafts: Record<PathKey, { original: string; draft?: string; meta?: MediaMetadata }>
  selectedMediaElement: HTMLElement | null
  selectedMediaPath: string | null
  isMotionPausedGlobally: boolean
  activeMotionElement: HTMLElement | null
  pausedMotionElements: Set<HTMLElement>
  archives: Record<string, Record<PathKey, any[]>>
  allLangUIBySlug: Record<string, Record<LangCode, Record<string, any>>>
  telemetry: SyncTelemetry
}

export const adminEditState = reactive<AdminEditState>({
  canEdit: false,
  editMode: false,
  slug: '',
  language: '',
  changes: {},
  allLangUI: {},
  allLangUIBySlug: {},
  clientOverrides: {},
  versions: {},
  lastSavedAt: null,
  saving: false,
  lastError: null,
  inspectorOpen: false,
  historyOpen: false,
  paletteOpen: false,
  minimized: false,
  autosaveEnabled: false,
  activeEditingPath: null,
  isEditingActive: false,
  unifiedPanelOpen: false,
  unifiedPanelTab: 'origin',
  highlightedDiffPath: null,
  originMap: {},
  mediaStudioOpen: false,
  activeMediaPath: null,
  activeMediaElement: null,
  activeMediaInitialUrl: '',
  activeMediaUrl: '',
  activeMediaMetadata: null,
  mediaDrafts: {},
  selectedMediaElement: null,
  selectedMediaPath: null,
  isMotionPausedGlobally: false,
  activeMotionElement: null,
  pausedMotionElements: new Set(),
  archives: {},
  telemetry: {
    localDraftSavedAt: null,
    serverSyncedAt: null,
    lastModifiedPath: null,
    lastModifiedTime: null,
    source: 'pristine',
    recentEdits: []
  }
})
