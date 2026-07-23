import type { ReactNode } from 'react'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ChevronRight,
  Folder as FolderIcon,
  FolderOpen,
  FolderPlus,
  NotebookPen,
  Search,
  Star,
  Trash2,
} from 'lucide-react'
import { useActiveNote } from '../context/ActiveNoteContext'
import { getNoteLabel, getNotePreview, useNotes } from '../hooks/useNotes'
import { useFolders } from '../hooks/useFolders'
import { getCurrentUserId } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { formatRelativeShort } from '../utils/format'
import type { Note } from '../types/notes'
import type { Folder } from '../types/folders'
import { DeleteNoteDialog } from './DeleteNoteDialog'
import { DeleteFolderDialog } from './DeleteFolderDialog'

const NOTE_DRAG_TYPE = 'application/x-note-id'

function SidebarSection({
  title,
  children,
  onDropNote,
}: {
  title: string
  children: ReactNode
  onDropNote?: (noteId: string) => void
}) {
  const [isDragOver, setIsDragOver] = useState(false)

  return (
    <section
      className="px-2"
      onDragOver={
        onDropNote
          ? (e) => {
              if (!e.dataTransfer.types.includes(NOTE_DRAG_TYPE)) return
              e.preventDefault()
              setIsDragOver(true)
            }
          : undefined
      }
      onDragLeave={onDropNote ? () => setIsDragOver(false) : undefined}
      onDrop={
        onDropNote
          ? (e) => {
              e.preventDefault()
              setIsDragOver(false)
              const noteId = e.dataTransfer.getData(NOTE_DRAG_TYPE)
              if (noteId) onDropNote(noteId)
            }
          : undefined
      }
    >
      <h2
        className={`px-2 pb-1.5 pt-3.5 text-[10px] font-medium uppercase tracking-widest transition-colors ${
          isDragOver ? 'text-accent' : 'text-neutral-600 dark:text-neutral-600'
        }`}
      >
        {title}
      </h2>
      <ul
        className={`space-y-0.5 rounded-md transition-colors ${
          isDragOver ? 'bg-accent/10' : ''
        }`}
      >
        {children}
      </ul>
    </section>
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
  const preview = getNotePreview(note)

  return (
    <li className="group/item">
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(NOTE_DRAG_TYPE, note.id)
          e.dataTransfer.effectAllowed = 'move'
        }}
        onClick={onSelect}
        className={`flex cursor-pointer flex-col gap-0.5 rounded-md px-2.5 py-2 transition ${
          isActive
            ? 'bg-accent/12 shadow-[inset_0_0_0_1px_var(--color-accent-600)]'
            : 'hover:bg-neutral-500/10'
        }`}
      >
        <span className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-sm text-ink">{label}</span>
          <span className="shrink-0 text-[11px] text-neutral-600 dark:text-neutral-600">
            {formatRelativeShort(note.updated_at)}
          </span>
        </span>

        <span className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-xs text-neutral-600 dark:text-neutral-500">
            {preview || 'No additional text'}
          </span>
          <span className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover/item:opacity-100">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onToggleFavorite()
              }}
              aria-label={note.favorite ? 'Remove from favorites' : 'Add to favorites'}
              className="rounded p-1 text-neutral-500 hover:bg-neutral-500/15 hover:text-amber-400"
            >
              <Star
                className={`h-3.5 w-3.5 ${note.favorite ? 'fill-amber-400 text-amber-400' : ''}`}
                strokeWidth={1.75}
              />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              aria-label="Delete Note"
              className="rounded p-1 text-neutral-500 hover:bg-neutral-500/15 hover:text-red-500"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </span>
        </span>
      </div>
    </li>
  )
}

function FolderHeader({
  folder,
  noteCount,
  isOpen,
  onToggle,
  onDropNote,
  onDelete,
}: {
  folder: Folder
  noteCount: number
  isOpen: boolean
  onToggle: () => void
  onDropNote: (noteId: string) => void
  onDelete: () => void
}) {
  const [isDragOver, setIsDragOver] = useState(false)

  return (
    <div
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes(NOTE_DRAG_TYPE)) return
        e.preventDefault()
        setIsDragOver(true)
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setIsDragOver(false)
        const noteId = e.dataTransfer.getData(NOTE_DRAG_TYPE)
        if (noteId) onDropNote(noteId)
      }}
      className={`group/folder flex items-center gap-1 rounded-md pr-1 transition ${
        isDragOver ? 'bg-accent/15' : 'hover:bg-neutral-500/10'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex min-w-0 flex-1 items-center gap-1.5 px-2 py-2 text-left text-sm text-ink"
      >
        <ChevronRight
          className={`h-3.5 w-3.5 shrink-0 text-neutral-500 transition-transform ${isOpen ? 'rotate-90' : ''}`}
          strokeWidth={1.75}
        />
        {isOpen ? (
          <FolderOpen className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
        ) : (
          <FolderIcon className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
        )}
        <span className="min-w-0 flex-1 truncate">{folder.name}</span>
        <span className="shrink-0 text-xs text-neutral-600 dark:text-neutral-600">{noteCount}</span>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
        aria-label="Delete Folder"
        className="rounded p-1 text-neutral-500 opacity-0 hover:bg-neutral-500/15 hover:text-red-500 group-hover/folder:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
      </button>
    </div>
  )
}

export function NotesSidebar() {
  const queryClient = useQueryClient()
  const { data: notes = [], isLoading, isError } = useNotes()
  const { data: folders = [] } = useFolders()
  const {
    activeNoteId,
    setActiveNoteId,
    createNewNote,
    isCreatingNote,
    searchQuery,
    setSearchQuery,
  } = useActiveNote()
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null)
  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null)
  const [openFolderIds, setOpenFolderIds] = useState<Set<string>>(new Set())
  const [isAddingFolder, setIsAddingFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')

  const favoriteNotes = notes.filter((note) => note.favorite)
  const unfiledNotes = notes.filter((note) => !note.favorite && !note.group_id)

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

  const moveNoteMutation = useMutation({
    mutationFn: async ({ noteId, groupId }: { noteId: string; groupId: string | null }) => {
      const userId = await getCurrentUserId()
      const { error } = await supabase
        .from('notes')
        .update({ group_id: groupId })
        .eq('id', noteId)
        .eq('user_id', userId)
      if (error) throw error
    },
    onSuccess: (_data, variables) => {
      queryClient.setQueryData<Note[]>(['notes'], (current) =>
        current?.map((note) =>
          note.id === variables.noteId ? { ...note, group_id: variables.groupId } : note,
        ),
      )
    },
  })

  const createFolderMutation = useMutation({
    mutationFn: async (name: string) => {
      const userId = await getCurrentUserId()
      const { data, error } = await supabase
        .from('folders')
        .insert({ name, user_id: userId })
        .select()
        .single()
      if (error) throw error
      return data as Folder
    },
    onSuccess: (folder) => {
      queryClient.setQueryData<Folder[]>(['folders'], (current) => [...(current ?? []), folder])
      setOpenFolderIds((current) => new Set(current).add(folder.id))
      setIsAddingFolder(false)
      setNewFolderName('')
    },
  })

  const deleteFolderMutation = useMutation({
    mutationFn: async (folderId: string) => {
      const userId = await getCurrentUserId()
      const { error } = await supabase
        .from('folders')
        .delete()
        .eq('id', folderId)
        .eq('user_id', userId)
      if (error) throw error
    },
    onSuccess: (_data, folderId) => {
      queryClient.setQueryData<Folder[]>(['folders'], (current) =>
        current?.filter((folder) => folder.id !== folderId),
      )
      queryClient.setQueryData<Note[]>(['notes'], (current) =>
        current?.map((note) => (note.group_id === folderId ? { ...note, group_id: null } : note)),
      )
      setFolderToDelete(null)
    },
  })

  const handleToggleFavorite = (note: Note) => {
    toggleFavoriteMutation.mutate({ noteId: note.id, favorite: !note.favorite })
  }

  const handleCreateFolder = () => {
    const name = newFolderName.trim()
    setIsAddingFolder(false)
    if (!name) {
      setNewFolderName('')
      return
    }
    createFolderMutation.mutate(name)
  }

  const toggleFolderOpen = (folderId: string) => {
    setOpenFolderIds((current) => {
      const next = new Set(current)
      if (next.has(folderId)) {
        next.delete(folderId)
      } else {
        next.add(folderId)
      }
      return next
    })
  }

  const renderNote = (note: Note) => (
    <NoteItem
      key={note.id}
      note={note}
      isActive={activeNoteId === note.id && !searchQuery.trim()}
      onSelect={() => setActiveNoteId(note.id)}
      onToggleFavorite={() => handleToggleFavorite(note)}
      onDelete={() => setNoteToDelete(note)}
    />
  )

  return (
    <>
      <aside className="flex h-full w-full flex-col overflow-hidden border-r border-divider">
        <div className="shrink-0 space-y-1.5 p-3.5 pb-2.5">
          <button
            type="button"
            disabled={isCreatingNote}
            onClick={() => void createNewNote()}
            className="flex w-full items-center justify-start gap-2 rounded-md border border-accent px-2.5 py-1.5 text-sm text-accent transition hover:bg-accent/12 disabled:opacity-50"
          >
            <NotebookPen className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{isCreatingNote ? 'Creating…' : 'New Note'}</span>
          </button>

          {isAddingFolder ? (
            <input
              autoFocus
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateFolder()
                if (e.key === 'Escape') {
                  setIsAddingFolder(false)
                  setNewFolderName('')
                }
              }}
              onBlur={handleCreateFolder}
              placeholder="Folder name"
              className="w-full rounded-md border border-divider bg-surface px-2.5 py-1.5 text-sm text-ink outline-none focus:border-accent"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsAddingFolder(true)}
              className="flex w-full items-center justify-start gap-2 rounded-md border border-divider px-2.5 py-1.5 text-sm text-ink transition hover:bg-neutral-500/10"
            >
              <FolderPlus className="h-4 w-4 shrink-0 text-neutral-500" strokeWidth={1.75} />
              <span>New Folder</span>
            </button>
          )}
        </div>

        <div className="shrink-0 px-3.5 pb-2.5">
          <div className="flex items-center gap-2 rounded-md border border-divider bg-surface px-2.5 py-1.5 focus-within:border-accent">
            <Search className="h-3.5 w-3.5 shrink-0 text-neutral-500" strokeWidth={1.75} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-neutral-500"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-4">
          {isLoading && (
            <p className="px-4 py-2 text-sm text-neutral-500">Loading notes…</p>
          )}

          {isError && (
            <p className="px-4 py-2 text-sm text-red-500">Failed to load notes.</p>
          )}

          {!isLoading && !isError && favoriteNotes.length > 0 && (
            <SidebarSection title="Favorite Notes">{favoriteNotes.map(renderNote)}</SidebarSection>
          )}

          {!isLoading && !isError && folders.length > 0 && (
            <section className="px-2">
              <h2 className="px-2 pb-1.5 pt-3.5 text-[10px] font-medium uppercase tracking-widest text-neutral-600">
                Folders
              </h2>
              <ul className="space-y-0.5">
                {folders.map((folder) => {
                  const folderNotes = notes.filter((note) => note.group_id === folder.id)
                  const isOpen = openFolderIds.has(folder.id)

                  return (
                    <li key={folder.id}>
                      <FolderHeader
                        folder={folder}
                        noteCount={folderNotes.length}
                        isOpen={isOpen}
                        onToggle={() => toggleFolderOpen(folder.id)}
                        onDropNote={(noteId) => moveNoteMutation.mutate({ noteId, groupId: folder.id })}
                        onDelete={() => setFolderToDelete(folder)}
                      />
                      {isOpen && folderNotes.length > 0 && (
                        <ul className="ml-4 space-y-0.5 border-l border-divider pl-1">
                          {folderNotes.map(renderNote)}
                        </ul>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {!isLoading && !isError && (unfiledNotes.length > 0 || notes.length === 0) && (
            <SidebarSection
              title="Notes"
              onDropNote={(noteId) => moveNoteMutation.mutate({ noteId, groupId: null })}
            >
              {unfiledNotes.length > 0 ? (
                unfiledNotes.map(renderNote)
              ) : (
                <li className="px-2.5 py-1.5 text-sm text-neutral-500">No notes yet</li>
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

      <DeleteFolderDialog
        folder={folderToDelete}
        open={folderToDelete !== null}
        onClose={() => setFolderToDelete(null)}
        onConfirm={() => folderToDelete && deleteFolderMutation.mutate(folderToDelete.id)}
        isDeleting={deleteFolderMutation.isPending}
      />
    </>
  )
}
