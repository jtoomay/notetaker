import { useEffect, useRef, useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { supabase } from '../lib/supabase'
import { useActiveNote } from '../context/ActiveNoteContext'
import { ThemeToggle } from './ThemeToggle'

type ToolbarProps = {
  userEmail: string
}

function syncLabel(status: ReturnType<typeof useActiveNote>['saveStatus']) {
  switch (status) {
    case 'saving':
      return 'Saving…'
    case 'error':
      return "Couldn't sync"
    default:
      return 'All notes synced'
  }
}

export function Toolbar({ userEmail }: ToolbarProps) {
  const router = useRouter()
  const { saveStatus } = useActiveNote()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const initial = userEmail.trim().charAt(0).toUpperCase() || '?'

  useEffect(() => {
    if (!menuOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [menuOpen])

  const handleSignOut = async () => {
    setMenuOpen(false)
    await supabase.auth.signOut()
    void router.navigate({ to: '/' })
  }

  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-divider px-5">
      <span className="text-[17px] font-semibold tracking-tight text-ink">
        Note Taker
      </span>
      <span className="h-5 w-px bg-divider" />
      <span
        className={`text-xs ${saveStatus === 'error' ? 'text-red-500' : 'text-neutral-600 dark:text-neutral-500'}`}
      >
        {syncLabel(saveStatus)}
      </span>

      <div className="ml-auto flex items-center gap-1.5">
        <span className="mr-1.5 hidden text-[13px] text-neutral-600 sm:inline dark:text-neutral-400">
          Hi, {userEmail}
        </span>
        <ThemeToggle />

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="User menu"
            aria-expanded={menuOpen}
            className="grid h-8 w-8 place-items-center rounded-full bg-accent-800 text-[13px] font-semibold text-accent-200"
          >
            {initial}
          </button>

          {menuOpen && (
            <div className="absolute right-0 z-10 mt-2 w-48 rounded-md border border-divider bg-surface py-1 shadow-nt-md">
              <p className="border-b border-divider px-4 py-2 text-sm text-neutral-600 sm:hidden dark:text-neutral-400">
                Hi, {userEmail}
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full px-4 py-2 text-left text-sm text-ink hover:bg-neutral-500/10"
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
