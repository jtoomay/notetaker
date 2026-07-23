import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import type { Theme } from '../utils/theme'

type ThemeToggleProps = {
  theme?: Theme
  onToggle?: () => void
}

export function ThemeToggle({ theme: themeProp, onToggle: onToggleProp }: ThemeToggleProps) {
  const context = useTheme()
  const theme = themeProp ?? context.theme
  const onToggle = onToggleProp ?? context.toggleTheme
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="grid h-[34px] w-[34px] place-items-center rounded-md text-neutral-500 transition hover:bg-neutral-500/10 hover:text-ink"
    >
      {isDark ? <Sun className="h-[17px] w-[17px]" strokeWidth={1.75} /> : <Moon className="h-[17px] w-[17px]" strokeWidth={1.75} />}
    </button>
  )
}
