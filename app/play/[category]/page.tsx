import { notFound } from 'next/navigation'
import FreePlay from '@/components/FreePlay'
import { isValidCategory } from '@/lib/validate'

export function generateMetadata({ params }: { params: { category: string } }) {
  const cat = decodeURIComponent(params.category)
  return {
    title: `${cat} — Would You Rather`,
    description: `Endless ${cat} would-you-rather questions with live crowd percentages.`,
  }
}

export default function CategoryPlayPage({ params }: { params: { category: string } }) {
  const cat = decodeURIComponent(params.category)
  if (!isValidCategory(cat)) notFound()
  return <FreePlay category={cat} />
}
