'use client'

type Props = {
  total: number
  current: number
  answered: boolean[]
}

export default function ProgressDots({ total, current, answered }: Props) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap justify-center">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={[
            'h-2.5 rounded-full border-2 border-ink transition-all duration-300',
            i === current ? 'w-7 bg-ink' : 'w-2.5',
            i !== current && answered[i] ? 'bg-coral' : '',
            i !== current && !answered[i] ? 'bg-paper' : '',
          ].join(' ')}
        />
      ))}
    </div>
  )
}
