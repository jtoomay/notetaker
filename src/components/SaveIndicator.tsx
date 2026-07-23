import { Check, Cloud, Loader2 } from 'lucide-react'
import type { SaveStatus } from '../context/ActiveNoteContext'

type SaveIndicatorProps = {
  status: SaveStatus
}

export function SaveIndicator({ status }: SaveIndicatorProps) {
  if (status === 'idle') return null

  return (
    <div className="flex items-center gap-1.5 text-xs text-neutral-600 transition-opacity dark:text-neutral-400">
      {status === 'saving' && (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Saving…</span>
        </>
      )}
      {status === 'saved' && (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-500" />
          <span>Saved to cloud</span>
        </>
      )}
      {status === 'error' && (
        <>
          <Cloud className="h-3.5 w-3.5 text-red-500" />
          <span>Couldn&apos;t save</span>
        </>
      )}
    </div>
  )
}
