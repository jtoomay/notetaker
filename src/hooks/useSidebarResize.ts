import { useCallback, useEffect, useRef, useState } from 'react'

const STORAGE_KEY = 'notetaker-sidebar-width'
export const SIDEBAR_MIN_WIDTH = 150
export const SIDEBAR_MAX_WIDTH = 500
export const SIDEBAR_DEFAULT_WIDTH = 256

function clampWidth(width: number) {
  return Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, width))
}

function getInitialWidth() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = Number(stored)
      if (!Number.isNaN(parsed)) {
        return clampWidth(parsed)
      }
    }
  } catch {
    // localStorage may be unavailable
  }

  return SIDEBAR_DEFAULT_WIDTH
}

export function useSidebarResize() {
  const [width, setWidth] = useState(getInitialWidth)
  const isDragging = useRef(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(width))
    } catch {
      // localStorage may be unavailable
    }
  }, [width])

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      if (!isDragging.current) return
      setWidth(clampWidth(event.clientX))
    }

    const handleMouseUp = () => {
      if (!isDragging.current) return
      isDragging.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [])

  const startResize = useCallback(() => {
    isDragging.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }, [])

  return { width, startResize }
}
