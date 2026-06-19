import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useActiveNote } from '../context/ActiveNoteContext'
import { getNoteLabel } from '../hooks/useNotes'
import { getCurrentUserId } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Note } from '../types/notes'
import { Dialog } from './Dialog'

type DeleteNoteDialogProps = {
  note: Note | null
  open: boolean
  onClose: () => void
}

export function DeleteNoteDialog({ note, open, onClose }: DeleteNoteDialogProps) {
  const queryClient = useQueryClient()
  const { activeNoteId, setActiveNoteId } = useActiveNote()
  const [confirmText, setConfirmText] = useState('')

  const noteTitle = note ? getNoteLabel(note) : ''
  const canDelete = confirmText === noteTitle

  const deleteMutation = useMutation({
    mutationFn: async (noteId: string) => {
      const userId = await getCurrentUserId()
      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', noteId)
        .eq('user_id', userId)
      if (error) throw error
    },
    onSuccess: (_data, noteId) => {
      queryClient.setQueryData<Note[]>(['notes'], (current) =>
        current?.filter((item) => item.id !== noteId),
      )
      if (activeNoteId === noteId) {
        setActiveNoteId(null)
      }
      setConfirmText('')
      onClose()
    },
  })

  const handleClose = () => {
    setConfirmText('')
    onClose()
  }

  if (!note) return null

  return (
    <Dialog open={open} onClose={handleClose} title="Delete note">
      <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
        This action is permanent and cannot be recovered. To confirm, type the note title below.
      </p>

      <p className="mb-2 text-sm font-medium text-gray-900 dark:text-white">
        Type <span className="font-semibold">&quot;{noteTitle}&quot;</span> to confirm:
      </p>

      <input
        type="text"
        value={confirmText}
        onChange={(e) => setConfirmText(e.target.value)}
        placeholder={noteTitle}
        className="mb-4 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
      />

      <div className="flex justify-between gap-3">
        <button
          type="button"
          onClick={handleClose}
          className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!canDelete || deleteMutation.isPending}
          onClick={() => deleteMutation.mutate(note.id)}
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </Dialog>
  )
}
