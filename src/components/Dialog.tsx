import { useEffect, useRef, type ReactNode } from 'react'

type DialogProps = {
  open: boolean
  onClose: () => void
  icon?: ReactNode
  title: string
  children: ReactNode
}

export function Dialog({ open, onClose, icon, title, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose()
      }}
      className="m-auto w-full max-w-md rounded-lg border-0 bg-surface p-0 text-ink shadow-nt-lg backdrop:bg-neutral-900/50"
    >
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-3">
          {icon && (
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-accent-900 text-accent-300">
              {icon}
            </div>
          )}
          <h2 className="text-lg text-ink">{title}</h2>
        </div>
        {children}
      </div>
    </dialog>
  )
}
