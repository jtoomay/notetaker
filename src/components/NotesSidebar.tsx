import type { ReactNode } from 'react'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ChevronRight,
  Folder as FolderIcon,
  FolderPlus,
  NotebookPen,
  Star,
  Trash2,
} from 'lucide-react'
import { useActiveNote } from '../context/ActiveNoteContext'
import { getNoteLabel, useNotes } from '../hooks/useNotes'
import { useFolders } from '../hooks/useFolders'
import { getCurrentUserId } from '../lib/auth'
import { supabase } from '../lib/supabase'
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
        className={`px-2 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wide transition-colors ${
          isDragOver ? 'text-blue-500 dark:text-blue-400' : 'text-gray-500 dark:text-gray-500'
        }`}
      >
        {title}
      </h2>
      <ul
        className={`space-y-0.5 rounded-md transition-colors ${
          isDragOver ? 'bg-blue-50 dark:bg-blue-500/10' : ''
        }`}
      >
        {children}
      </ul>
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
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(NOTE_DRAG_TYPE, note.id)
          e.dataTransfer.effectAllowed = 'move'
        }}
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
        isDragOver ? 'bg-blue-100 dark:bg-blue-500/20' : 'hover:bg-gray-100 dark:hover:bg-white/5'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1.5 text-left text-sm text-gray-700 dark:text-gray-300"
      >
        <ChevronRight
          className={`h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform ${isOpen ? 'rotate-90' : ''}`}
          strokeWidth={1.75}
        />
        <FolderIcon className="h-4 w-4 shrink-0 text-gray-400" strokeWidth={1.75} />
        <span className="min-w-0 flex-1 truncate">{folder.name}</span>
        <span className="shrink-0 text-xs text-gray-400">{noteCount}</span>
      </button>

      <IconTooltip label="Delete Folder">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onDelete()
          }}
          aria-label="Delete Folder"
          className="rounded p-1 text-gray-400 opacity-0 transition-colors hover:text-red-500 group-hover/folder:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </IconTooltip>
    </div>
  )
}

export function NotesSidebar() {
  const queryClient = useQueryClient()
  const { data: notes = [], isLoading, isError } = useNotes()
  const { data: folders = [] } = useFolders()
  const { activeNoteId, setActiveNoteId, createNewNote, isCreatingNote } = useActiveNote()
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
      isActive={activeNoteId === note.id}
      onSelect={() => setActiveNoteId(note.id)}
      onToggleFavorite={() => handleToggleFavorite(note)}
      onDelete={() => setNoteToDelete(note)}
    />
  )

  return (
    <>
      <aside className="flex h-full w-full flex-col overflow-hidden border-r border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-[#141414]">
        <div className="shrink-0 space-y-0.5 p-2">
          <button
            type="button"
            disabled={isCreatingNote}
            onClick={() => void createNewNote()}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 transition hover:bg-gray-100 disabled:opacity-50 dark:text-gray-300 dark:hover:bg-white/5"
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
              className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsAddingFolder(true)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
            >
              <FolderPlus className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>New Folder</span>
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-4">
          {isLoading && (
            <p className="px-4 py-2 text-sm text-gray-500 dark:text-gray-500">Loading notes…</p>
          )}

          {isError && (
            <p className="px-4 py-2 text-sm text-red-600 dark:text-red-400">Failed to load notes.</p>
          )}

          {!isLoading && !isError && favoriteNotes.length > 0 && (
            <SidebarSection title="Favorite Notes">{favoriteNotes.map(renderNote)}</SidebarSection>
          )}

          {!isLoading && !isError && folders.length > 0 && (
            <section className="px-2">
              <h2 className="px-2 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-500">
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
                        <ul className="ml-4 space-y-0.5 border-l border-gray-200 pl-1 dark:border-gray-800">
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
