'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

function eventIncludesImage(event: Event) {
  return event.composedPath().some((target) => target instanceof HTMLImageElement)
}

export function ImageCopyGuard() {
  const pathname = usePathname()

  useEffect(() => {
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return

    function preventImageContextMenu(event: MouseEvent) {
      if (eventIncludesImage(event)) event.preventDefault()
    }

    function preventImageDrag(event: DragEvent) {
      if (eventIncludesImage(event)) event.preventDefault()
    }

    document.addEventListener('contextmenu', preventImageContextMenu, true)
    document.addEventListener('dragstart', preventImageDrag, true)

    return () => {
      document.removeEventListener('contextmenu', preventImageContextMenu, true)
      document.removeEventListener('dragstart', preventImageDrag, true)
    }
  }, [pathname])

  return null
}
