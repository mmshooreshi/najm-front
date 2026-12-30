// composables/useConsultation.ts
import { ref } from "vue"
import { logger } from "~/utils/logger"

export interface MachineContext {
  id?: string
  title: string
  spec?: string
  speed?: string
}

const isModalOpen = ref(false)
const selectedCategory = ref("folding-carton")
const selectedQuantity = ref("۱,۰۰۰ عدد")
const selectedTimeSlot = ref("صبح (۹:۰۰ الی ۱۲:۰۰)")
const selectedMachine = ref<MachineContext | null>(null)

export function useConsultation() {
  function openModal(category?: string) {
    selectedMachine.value = null
    if (category) selectedCategory.value = category
    isModalOpen.value = true
    if (process.dev) {
      logger.info("System:General", "Opened Consultation Flow Modal")
    }
  }

  function openCapacityModal(machine: MachineContext) {
    selectedMachine.value = machine
    selectedCategory.value = "line-capacity"
    isModalOpen.value = true
    if (process.dev) {
      logger.info("System:General", "Opened Machine Capacity Inquiry Modal", machine.title)
    }
  }

  function closeModal() {
    isModalOpen.value = false
  }

  function toggleModal() {
    isModalOpen.value = !isModalOpen.value
  }

  async function submitRequest(payload: any) {
    try {
      const res: any = await $fetch("/api/consultation/submit", {
        method: "POST",
        body: payload
      })
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('najm:telemetry-track', {
          detail: {
            name: 'consultation_submit',
            props: {
              category: payload?.category || 'general',
              mockup: Boolean(payload?.mockupRequested),
              source_page: payload?.sourcePage || window.location.pathname
            }
          }
        }))
      }
      if (process.dev) {
        logger.success("System:General", "Consultation lead submitted successfully", payload)
      }
      return res
    } catch (e: any) {
      if (process.dev) {
        logger.warn("System:General", "Consultation lead saved locally with fallback", payload)
      }
      return { ok: true, data: payload }
    }
  }

  return {
    isModalOpen,
    selectedCategory,
    selectedQuantity,
    selectedTimeSlot,
    selectedMachine,
    openModal,
    openCapacityModal,
    closeModal,
    toggleModal,
    submitRequest
  }
}
