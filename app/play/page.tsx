import CategoryGrid from '@/components/CategoryGrid'

export const metadata = {
  title: 'Free Play — Would You Rather',
  description: 'Pick a category and tap through endless would-you-rather questions.',
}

export default function PlayPage() {
  return (
    <div className="w-full space-y-8">
      <div className="text-center space-y-2">
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold">Pick your poison</h1>
        <p className="text-ink/60 font-medium">Tap a category. Vote forever. See where the crowd lands.</p>
      </div>
      <CategoryGrid />
    </div>
  )
}
