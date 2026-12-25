import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function levelName(level: number | null) {
  if (level === null) return 'No added noise'
  return `${level < 0 ? `−${-level}` : level} dB`
}

export function percent(value: number) {
  if (value === 100) return '100'
  return value > 99.95 ? '>99.9' : value.toFixed(1)
}
