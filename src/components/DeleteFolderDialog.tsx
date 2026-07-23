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
    <Dialog open={open} onClose={onClose} title="Delete folder">
      <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
        Delete <span className="font-semibold">&quot;{folder.name}&quot;</span>? Notes inside
        won&apos;t be deleted — they&apos;ll move back to your unfiled notes.
      </p>

      <div className="flex justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={isDeleting}
          onClick={onConfirm}
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isDeleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </Dialog>
  )
}
