import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { NotebookPen, StickyNote } from 'lucide-react'
import { useActiveNote } from '../context/ActiveNoteContext'
import { useDebounce } from '../hooks/useDebounce'
import { useFolders } from '../hooks/useFolders'
import { useNotes } from '../hooks/useNotes'
import { getCurrentUserId } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Note, NoteUpdate } from '../types/notes'
import { formatRelativeLong, stripHtml } from '../utils/format'
import { RichTextEditor } from './RichTextEditor'
import { SaveIndicator } from './SaveIndicator'

const AUTOSAVE_DELAY_MS = 5_000

type NoteFormState = {
  subject: string
  body: string
  favorite: boolean
}

function normalizeBody(body: string): string {
  const trimmed = body.trim()
  if (!trimmed || trimmed === '<p></p>') return ''
  return body
}

function toSavePayload(form: NoteFormState): NoteUpdate {
  return {
    subject: form.subject,
    body: normalizeBody(form.body),
    favorite: form.favorite,
  }
}

function noteToForm(note: Note): NoteFormState {
  return {
    subject: note.subject,
    body: note.body ? note.body : '<p></p>',
    favorite: note.favorite,
  }
}

function countWords(html: string): number {
  const text = stripHtml(html).trim()
  if (!text) return 0
  return text.split(/\s+/).length
}

export function NoteEditor() {
  const queryClient = useQueryClient()
  const { activeNoteId, saveStatus, setSaveStatus, createNewNote, isCreatingNote } =
    useActiveNote()
  const { data: notes = [] } = useNotes()
  const { data: folders = [] } = useFolders()

  const activeNote = notes.find((note) => note.id === activeNoteId)

  const [form, setForm] = useState<NoteFormState>({
    subject: '',
    body: '<p></p>',
    favorite: false,
  })
  const [hasUserEdited, setHasUserEdited] = useState(false)

  const lastSavedPayloadRef = useRef('')
  const loadedNoteIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (!activeNote) {
      loadedNoteIdRef.current = null
      return
    }

    if (loadedNoteIdRef.current === activeNote.id) {
      setForm((current) => ({ ...current, favorite: activeNote.favorite }))
      return
    }

    loadedNoteIdRef.current = activeNote.id
    const nextForm = noteToForm(activeNote)
    setForm(nextForm)
    setHasUserEdited(false)
    lastSavedPayloadRef.current = JSON.stringify(toSavePayload(nextForm))
    setSaveStatus('idle')
  }, [activeNote, setSaveStatus])

  const formSnapshot = useMemo(
    () => JSON.stringify(toSavePayload(form)),
    [form.subject, form.body, form.favorite],
  )

  const debouncedSnapshot = useDebounce(formSnapshot, AUTOSAVE_DELAY_MS)
  const hasUnsavedChanges = formSnapshot !== lastSavedPayloadRef.current

  const { mutate: saveNote, isPending: isSaving } = useMutation({
    mutationFn: async ({ noteId, payload }: { noteId: string; payload: NoteUpdate }) => {
      const userId = await getCurrentUserId()
      const { error } = await supabase
        .from('notes')
        .update(payload)
        .eq('id', noteId)
        .eq('user_id', userId)
      if (error) throw error
    },
    onMutate: () => {
      setSaveStatus('saving')
    },
    onSuccess: (_data, variables) => {
      lastSavedPayloadRef.current = JSON.stringify(variables.payload)
      setSaveStatus('saved')

      queryClient.setQueryData<Note[]>(['notes'], (current) =>
        current?.map((note) =>
          note.id === variables.noteId
            ? {
                ...note,
                ...variables.payload,
                updated_at: new Date().toISOString(),
              }
            : note,
        ),
      )
    },
    onError: () => {
      setSaveStatus('error')
    },
  })

  const performSave = useCallback(() => {
    if (!activeNoteId || !hasUnsavedChanges) return

    saveNote({
      noteId: activeNoteId,
      payload: JSON.parse(formSnapshot) as NoteUpdate,
    })
  }, [activeNoteId, formSnapshot, hasUnsavedChanges, saveNote])

  const handleCancel = useCallback(() => {
    if (!activeNote) return
    setForm(noteToForm(activeNote))
    setHasUserEdited(false)
    setSaveStatus('idle')
  }, [activeNote, setSaveStatus])

  useEffect(() => {
    if (!activeNoteId || !hasUserEdited) return
    if (debouncedSnapshot === lastSavedPayloadRef.current) return

    saveNote({
      noteId: activeNoteId,
      payload: JSON.parse(debouncedSnapshot) as NoteUpdate,
    })
  }, [activeNoteId, debouncedSnapshot, hasUserEdited, saveNote])

  useEffect(() => {
    if (saveStatus !== 'saved') return

    const timer = window.setTimeout(() => setSaveStatus('idle'), 3000)
    return () => window.clearTimeout(timer)
  }, [saveStatus, setSaveStatus])

  const updateForm = (updater: (current: NoteFormState) => NoteFormState) => {
    setHasUserEdited(true)
    setSaveStatus('idle')
    setForm(updater)
  }

  if (!activeNoteId || !activeNote) {
    return (
      <div className="grid h-full place-items-center p-10">
        <div className="flex max-w-[340px] flex-col items-center gap-3.5 text-center">
          <div className="grid h-[72px] w-[72px] place-items-center rounded-2xl bg-surface shadow-nt-sm">
            <StickyNote className="h-8 w-8 text-accent-400" strokeWidth={1.5} />
          </div>
          <h2 className="text-xl text-ink">No note selected</h2>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-500">
            Choose a note from the sidebar to start reading, or create a new one to capture a
            thought.
          </p>
          <button
            type="button"
            disabled={isCreatingNote}
            onClick={() => void createNewNote()}
            className="mt-1 flex items-center gap-2 rounded-md border border-accent px-3.5 py-2 text-sm text-accent transition hover:bg-accent/12 disabled:opacity-50"
          >
            <NotebookPen className="h-4 w-4" strokeWidth={1.75} />
            {isCreatingNote ? 'Creating…' : 'New Note'}
          </button>
        </div>
      </div>
    )
  }

  const isNew = !activeNote.subject.trim() && !stripHtml(activeNote.body).trim()
  const folderName = activeNote.group_id
    ? folders.find((f) => f.id === activeNote.group_id)?.name ?? 'Unfiled'
    : 'Unfiled'
  const wordCount = countWords(form.body)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b border-divider px-6 py-3.5">
        <h1 className="text-base font-medium text-ink">{isNew ? 'New note' : 'Edit note'}</h1>
        {!isNew && (
          <span className="text-xs text-neutral-600 dark:text-neutral-600">
            {formatRelativeLong(activeNote.updated_at)}
          </span>
        )}

        <div className="ml-auto flex items-center gap-2.5">
          <SaveIndicator status={saveStatus} />
          <span className="inline-flex items-center rounded-[6px] border border-accent px-2.5 py-0.5 text-[11px] tracking-wide text-accent">
            {folderName}
          </span>
          <button
            type="button"
            onClick={handleCancel}
            disabled={!hasUnsavedChanges}
            className="rounded-md border border-divider px-3 py-1.5 text-sm text-ink transition hover:bg-neutral-500/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={performSave}
            disabled={!hasUnsavedChanges || isSaving}
            className="rounded-md border border-accent px-3 py-1.5 text-sm text-accent transition hover:bg-accent/12 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Save
          </button>
        </div>
      </div>

      <form
        className="min-h-0 flex-1 overflow-y-auto px-6 py-6"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-5">
          <div>
            <label
              htmlFor="subject"
              className="mb-1.5 block text-xs text-neutral-600 dark:text-neutral-400"
            >
              Subject
            </label>
            <input
              id="subject"
              type="text"
              value={form.subject}
              onChange={(e) => updateForm((current) => ({ ...current, subject: e.target.value }))}
              placeholder="Untitled note"
              className="w-full rounded-md border border-divider bg-surface px-2.5 py-2.5 text-lg font-medium text-ink outline-none placeholder:text-neutral-500 focus:border-accent"
            />
          </div>

          <div className="flex min-h-0 flex-col">
            <label className="mb-1.5 block text-xs text-neutral-600 dark:text-neutral-400">
              Body
            </label>
            <RichTextEditor
              content={form.body}
              onChange={(html) => updateForm((current) => ({ ...current, body: html }))}
            />
            <div className="mt-2 flex items-center gap-3 text-xs text-neutral-600 dark:text-neutral-600">
              <span>{wordCount} word{wordCount === 1 ? '' : 's'}</span>
              <span>·</span>
              <span>Markdown supported</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
