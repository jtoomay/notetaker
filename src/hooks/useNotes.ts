import { useQuery } from '@tanstack/react-query'
import { getCurrentUserId } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Note } from '../types/notes'
import { stripHtml, truncate } from '../utils/format'

async function fetchNotes(): Promise<Note[]> {
  const userId = await getCurrentUserId()

  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export function useNotes() {
  return useQuery({
    queryKey: ['notes'],
    queryFn: fetchNotes,
  })
}

export function getNoteLabel(note: Note): string {
  const subject = note.subject.trim()
  if (subject) return subject

  const body = stripHtml(note.body).trim()
  if (body) return truncate(body, 48)

  return 'Untitled note'
}

export function getNotePreview(note: Note): string {
  const body = stripHtml(note.body).trim()
  return body ? truncate(body, 80) : ''
}

export function searchNotes(notes: Note[], query: string): Note[] {
  const q = query.trim().toLowerCase()
  if (!q) return []

  return notes.filter((note) => {
    const subject = note.subject.toLowerCase()
    const body = stripHtml(note.body).toLowerCase()
    return subject.includes(q) || body.includes(q)
  })
}
