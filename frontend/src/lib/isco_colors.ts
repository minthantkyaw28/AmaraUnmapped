// ISCO-08 major group color table — §4 spec

export interface IscoColor {
  major: number
  label: string
  hex: string
  rgb: [number, number, number]
}

export const ISCO_COLORS: IscoColor[] = [
  { major: 1, label: 'Managers',                              hex: '#8B5CF6', rgb: [139, 92, 246] },
  { major: 2, label: 'Professionals',                         hex: '#3B82F6', rgb: [59, 130, 246] },
  { major: 3, label: 'Technicians & Associate Professionals', hex: '#10B981', rgb: [16, 185, 129] },
  { major: 4, label: 'Clerical Support Workers',              hex: '#06B6D4', rgb: [6, 182, 212]  },
  { major: 5, label: 'Services & Sales Workers',              hex: '#F59E0B', rgb: [245, 158, 11] },
  { major: 6, label: 'Skilled Agricultural Workers',          hex: '#84CC16', rgb: [132, 204, 22] },
  { major: 7, label: 'Craft & Trades Workers',                hex: '#F97316', rgb: [249, 115, 22] },
  { major: 8, label: 'Plant & Machine Operators',             hex: '#F43F5E', rgb: [244, 63, 94]  },
  { major: 9, label: 'Elementary Occupations',                hex: '#EF4444', rgb: [239, 68, 68]  },
]

const BY_MAJOR = new Map(ISCO_COLORS.map(c => [c.major, c]))

export function iscoRgb(major: number): [number, number, number] {
  return BY_MAJOR.get(major)?.rgb ?? [180, 180, 180]
}

export function iscoHex(major: number): string {
  return BY_MAJOR.get(major)?.hex ?? '#b4b4b4'
}

// Automation risk color: score 0→1 maps yellow→orange→red
export function automationRgb(score: number): [number, number, number] {
  if (score < 0.5) {
    const t = score / 0.5
    return [245, Math.round(158 + (115 - 158) * t), Math.round(11 * (1 - t))]
  }
  const t = (score - 0.5) / 0.5
  return [Math.round(249 + (239 - 249) * t), Math.round(115 * (1 - t)), 0]
}
