'use client'

import Link from 'next/link'
import { CATEGORIES } from '@/lib/validate'
import { playClick } from '@/lib/sfx'
import CategoryIcon from './CategoryIcon'

// Tone-on-tone: each icon is a deeper shade of its own tile color — colorful
// but harmonious, not a clashing contrast. Labels stay cream for hierarchy.
const META: Record<string, { bg: string; icon: string; label: string; rotate: string }> = {
  Spicy: { bg: 'bg-coral', icon: 'text-[#8A2A1A]', label: 'text-cream', rotate: '-rotate-1' },
  Funny: { bg: 'bg-sun', icon: 'text-coal', label: 'text-coal', rotate: 'rotate-1' },
  Life: { bg: 'bg-mint', icon: 'text-[#125A3D]', label: 'text-cream', rotate: '-rotate-1' },
  Tech: { bg: 'bg-sky', icon: 'text-[#1C4A82]', label: 'text-cream', rotate: 'rotate-1' },
  Money: { bg: 'bg-teal', icon: 'text-[#0B4A45]', label: 'text-cream', rotate: 'rotate-1' },
  Love: { bg: 'bg-rose', icon: 'text-[#8C2E54]', label: 'text-cream', rotate: '-rotate-1' },
  Food: { bg: 'bg-tangerine', icon: 'text-[#8A4512]', label: 'text-cream', rotate: 'rotate-1' },
  Random: { bg: 'bg-grape', icon: 'text-[#352A78]', label: 'text-cream', rotate: '-rotate-1' },
}

export default function CategoryGrid() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
      {CATEGORIES.map((cat) => {
        const m = META[cat] ?? { bg: 'bg-grape', icon: 'text-sun', label: 'text-cream', rotate: 'rotate-1' }
        return (
          <Link
            key={cat}
            href={`/play/${cat}`}
            onPointerDown={() => playClick()}
            className={`press group relative ${m.bg} rounded-4xl border-[3px] border-ink shadow-pop-lg
              p-5 sm:p-6 aspect-[4/3] flex flex-col justify-between hover:-translate-y-1 hover:rotate-0 ${m.rotate} transition-transform`}
          >
            <CategoryIcon name={cat} className={`w-11 h-11 sm:w-12 sm:h-12 ${m.icon}`} />
            <span className={`font-display text-lg sm:text-xl font-extrabold ${m.label}`}>{cat}</span>
          </Link>
        )
      })}
    </div>
  )
}
