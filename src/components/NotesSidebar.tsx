import type { ReactNode } from 'react'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { NotebookPen, Star, Trash2 } from 'lucide-react'
import { useActiveNote } from '../context/ActiveNoteContext'
import { getNoteLabel, useNotes } from '../hooks/useNotes'
import { getCurrentUserId } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Note } from '../types/notes'
import { DeleteNoteDialog } from './DeleteNoteDialog'

function SidebarSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="px-2">
      <h2 className="px-2 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-500">
        {title}
      </h2>
      <ul className="space-y-0.5">{children}</ul>
    </section>
  )
}

function IconTooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="group relative">
      {children}
      <span className="pointer-events-none absolute -top-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded bg-gray-900 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 dark:bg-gray-700">
        {label}
      </span>
    </div>
  )
}

function NoteItem({
  note,
  isActive,
  onSelect,
  onToggleFavorite,
  onDelete,
}: {
  note: Note
  isActive: boolean
  onSelect: () => void
  onToggleFavorite: () => void
  onDelete: () => void
}) {
  const label = getNoteLabel(note)

  return (
    <li className="group/item">
      <div
        className={`flex items-center gap-1 rounded-md pr-1 transition ${
          isActive
            ? 'bg-gray-200 dark:bg-white/10'
            : 'hover:bg-gray-100 dark:hover:bg-white/5'
        }`}
      >
        <button
          type="button"
          onClick={onSelect}
          className={`min-w-0 flex-1 truncate px-2 py-1.5 text-left text-sm ${
            isActive
              ? 'text-gray-900 dark:text-white'
              : 'text-gray-700 dark:text-gray-300'
          }`}
        >
          {label}
        </button>

        {isActive && (
          <div className="flex shrink-0 items-center gap-0.5 pr-1">
            <IconTooltip label={note.favorite ? 'Remove from favorites' : 'Add to favorites'}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onToggleFavorite()
                }}
                aria-label={note.favorite ? 'Remove from favorites' : 'Add to favorites'}
                className="rounded p-1 text-gray-400 transition-colors hover:text-amber-400"
              >
                <Star
                  className={`h-4 w-4 transition-colors ${note.favorite ? 'fill-amber-400 text-amber-400' : ''}`}
                  strokeWidth={1.75}
                />
              </button>
            </IconTooltip>

            <IconTooltip label="Delete Note">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete()
                }}
                aria-label="Delete Note"
                className="rounded p-1 text-gray-400 transition-colors hover:text-red-500"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </IconTooltip>
          </div>
        )}
      </div>
    </li>
  )
}

export function NotesSidebar() {
  const queryClient = useQueryClient()
  const { data: notes = [], isLoading, isError } = useNotes()
  const { activeNoteId, setActiveNoteId, createNewNote, isCreatingNote } = useActiveNote()
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null)

  const favoriteNotes = notes.filter((note) => note.favorite)
  const regularNotes = notes.filter((note) => !note.favorite)

  const toggleFavoriteMutation = useMutation({
    mutationFn: async ({ noteId, favorite }: { noteId: string; favorite: boolean }) => {
      const userId = await getCurrentUserId()
      const { error } = await supabase
        .from('notes')
        .update({ favorite })
        .eq('id', noteId)
        .eq('user_id', userId)
      if (error) throw error
    },
    onSuccess: (_data, variables) => {
      queryClient.setQueryData<Note[]>(['notes'], (current) =>
        current?.map((note) =>
          note.id === variables.noteId ? { ...note, favorite: variables.favorite } : note,
        ),
      )
    },
  })

  const handleToggleFavorite = (note: Note) => {
    toggleFavoriteMutation.mutate({ noteId: note.id, favorite: !note.favorite })
  }

  const renderNote = (note: Note) => (
    <NoteItem
      key={note.id}
      note={note}
      isActive={activeNoteId === note.id}
      onSelect={() => setActiveNoteId(note.id)}
      onToggleFavorite={() => handleToggleFavorite(note)}
      onDelete={() => setNoteToDelete(note)}
    />
  )

  return (
    <>
      <aside className="flex h-full w-full flex-col overflow-hidden border-r border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-[#141414]">
        <div className="shrink-0 p-2">
          <button
            type="button"
            disabled={isCreatingNote}
            onClick={() => void createNewNote()}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 transition hover:bg-gray-100 disabled:opacity-50 dark:text-gray-300 dark:hover:bg-white/5"
          >
            <NotebookPen className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{isCreatingNote ? 'Creating…' : 'New Note'}</span>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-4">
          {isLoading && (
            <p className="px-4 py-2 text-sm text-gray-500 dark:text-gray-500">Loading notes…</p>
          )}

          {isError && (
            <p className="px-4 py-2 text-sm text-red-600 dark:text-red-400">Failed to load notes.</p>
          )}

          {!isLoading && !isError && favoriteNotes.length > 0 && (
            <SidebarSection title="Favorite Notes">
              {favoriteNotes.map(renderNote)}
            </SidebarSection>
          )}

          {!isLoading && !isError && (
            <SidebarSection title="Notes">
              {regularNotes.length > 0 ? (
                regularNotes.map(renderNote)
              ) : (
                <li className="px-2 py-1.5 text-sm text-gray-500 dark:text-gray-500">No notes yet</li>
              )}
            </SidebarSection>
          )}
        </div>
      </aside>

      <DeleteNoteDialog
        note={noteToDelete}
        open={noteToDelete !== null}
        onClose={() => setNoteToDelete(null)}
      />
    </>
  )
}
