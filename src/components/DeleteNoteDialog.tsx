import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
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
    <Dialog
      open={open}
      onClose={handleClose}
      icon={<Trash2 className="h-5 w-5" strokeWidth={1.75} />}
      title={`Delete "${noteTitle}"?`}
    >
      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        This note will be permanently removed. This action can&apos;t be undone. Type the note
        title to confirm.
      </p>

      <input
        type="text"
        value={confirmText}
        onChange={(e) => setConfirmText(e.target.value)}
        placeholder={noteTitle}
        className="w-full rounded-md border border-divider bg-canvas px-3 py-2 text-sm text-ink outline-none placeholder:text-neutral-500 focus:border-accent"
      />

      <div className="mt-2 flex justify-end gap-2">
        <button
          type="button"
          onClick={handleClose}
          className="rounded-md border border-divider px-3.5 py-1.5 text-sm text-ink transition hover:bg-neutral-500/10"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!canDelete || deleteMutation.isPending}
          onClick={() => deleteMutation.mutate(note.id)}
          className="rounded-md border border-accent px-3.5 py-1.5 text-sm text-accent transition hover:bg-accent/12 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </Dialog>
  )
}
