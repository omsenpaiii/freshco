'use client'

import { usePathname } from 'next/navigation'
import HomeNavigation from '@/components/layout/home-navigation'

interface HeaderProps {
  initialCategories: Array<{ id: number; name: string; slug: string }>
  initialProducts: Array<{ id: number; name: string; slug: string; price: number; images: string[] }>
}

export default function Header({ initialProducts }: HeaderProps) {
  const pathname = usePathname()
  const interior = pathname !== '/'
  return (
    <div className={interior ? 'interior-navigation-shell' : undefined}>
      <HomeNavigation initialProducts={initialProducts} interior={interior} />
    </div>
  )
}
