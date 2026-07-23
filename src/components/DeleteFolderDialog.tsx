import { Trash2 } from 'lucide-react'
import type { Folder } from '../types/folders'
import { Dialog } from './Dialog'

type DeleteFolderDialogProps = {
  folder: Folder | null
  open: boolean
  onClose: () => void
  onConfirm: () => void
  isDeleting: boolean
}

export function DeleteFolderDialog({
  folder,
  open,
  onClose,
  onConfirm,
  isDeleting,
}: DeleteFolderDialogProps) {
  if (!folder) return null

  return (
    <Dialog
      open={open}
      onClose={onClose}
      icon={<Trash2 className="h-5 w-5" strokeWidth={1.75} />}
      title={`Delete "${folder.name}"?`}
    >
      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        Notes inside won&apos;t be deleted — they&apos;ll move back to your unfiled notes. This
        action can&apos;t be undone.
      </p>

      <div className="mt-2 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-divider px-3.5 py-1.5 text-sm text-ink transition hover:bg-neutral-500/10"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={isDeleting}
          onClick={onConfirm}
          className="rounded-md border border-accent px-3.5 py-1.5 text-sm text-accent transition hover:bg-accent/12 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isDeleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </Dialog>
  )
}
