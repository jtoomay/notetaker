import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useActiveNote } from '../context/ActiveNoteContext'
import { useDebounce } from '../hooks/useDebounce'
import { useNotes } from '../hooks/useNotes'
import { getCurrentUserId } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Note, NoteUpdate } from '../types/notes'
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

export function NoteEditor() {
  const queryClient = useQueryClient()
  const { activeNoteId, saveStatus, setSaveStatus } = useActiveNote()
  const { data: notes = [] } = useNotes()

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

  if (!activeNoteId) {
    return (
      <div className="flex h-full items-center justify-center px-6">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Select a note or create a new one to get started.
        </p>
      </div>
    )
  }

  if (!activeNote) {
    return (
      <div className="flex h-full items-center justify-center px-6">
        <p className="text-sm text-gray-500 dark:text-gray-400">Loading note…</p>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-3 dark:border-gray-800">
        <h2 className="text-sm font-medium text-gray-700 dark:text-gray-300">Edit note</h2>
        <div className="flex items-center gap-3">
          <SaveIndicator status={saveStatus} />
          <button
            type="button"
            onClick={performSave}
            disabled={!hasUnsavedChanges || isSaving}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </div>

      <form
        className="flex min-h-0 flex-1 flex-col px-6 py-4"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="mb-4 shrink-0">
          <label htmlFor="subject" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Subject
          </label>
          <input
            id="subject"
            type="text"
            value={form.subject}
            onChange={(e) => updateForm((current) => ({ ...current, subject: e.target.value }))}
            placeholder="Note subject"
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
          />
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <label className="mb-1 block shrink-0 text-sm font-medium text-gray-700 dark:text-gray-300">
            Body
          </label>
          <div className="min-h-0 flex-1">
            <RichTextEditor
              content={form.body}
              onChange={(html) => updateForm((current) => ({ ...current, body: html }))}
            />
          </div>
        </div>
      </form>
    </div>
  )
}
