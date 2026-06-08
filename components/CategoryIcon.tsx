'use client'

import { Pepper, Plant, Cpu, Coins, Heart, Pizza, DiceFive } from '@phosphor-icons/react'

/**
 * Category icons. "Funny" keeps the bespoke grinning face (hand-drawn in the
 * inked stroke); the rest use Phosphor's bold weight, which matches that stroke
 * style while being far more polished than emoji.
 */
type Props = { name: string; className?: string }

const PHOSPHOR: Record<string, typeof Heart> = {
  Spicy: Pepper,
  Life: Plant,
  Tech: Cpu,
  Money: Coins,
  Love: Heart,
  Food: Pizza,
  Random: DiceFive,
}

export default function CategoryIcon({ name, className }: Props) {
  if (name === 'Funny') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M8.5 13.2c.8 1.6 2 2.4 3.5 2.4s2.7-.8 3.5-2.4" />
        <circle cx="9" cy="9.5" r="0.6" fill="currentColor" stroke="none" />
        <circle cx="15" cy="9.5" r="0.6" fill="currentColor" stroke="none" />
      </svg>
    )
  }

  const Icon = PHOSPHOR[name] ?? DiceFive
  return <Icon weight="bold" className={className} />
}
