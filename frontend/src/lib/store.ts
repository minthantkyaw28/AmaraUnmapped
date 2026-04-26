import { create } from 'zustand'

export type InterfaceMode = 'worker' | 'policymaker'

export interface DateRange { from: string; to: string }

// Null = no animation playing; set to a YM string like '2022-03' to highlight that month on the globe
export type AnimationFrame = { year: number; month: number } | null

interface AppState {
  currentContext: string
  dualDisplacementOn: boolean
  interfaceMode: InterfaceMode
  dateRange: DateRange
  animationFrame: AnimationFrame

  setContext: (id: string) => void
  toggleDualDisplacement: () => void
  setInterfaceMode: (mode: InterfaceMode) => void
  setDateRange: (range: DateRange) => void
  setAnimationFrame: (frame: AnimationFrame) => void
}

export const useStore = create<AppState>((set) => ({
  currentContext: 'ukraine-europe',
  dualDisplacementOn: false,
  interfaceMode: 'policymaker',
  dateRange: { from: '2022-01-01', to: '2024-12-31' },
  animationFrame: null,

  setContext: (id) => set({ currentContext: id }),
  toggleDualDisplacement: () => set((s) => ({ dualDisplacementOn: !s.dualDisplacementOn })),
  setInterfaceMode: (mode) => set({ interfaceMode: mode }),
  setDateRange: (range) => set({ dateRange: range }),
  setAnimationFrame: (frame) => set({ animationFrame: frame }),
}))
