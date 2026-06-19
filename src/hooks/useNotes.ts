import { useQuery } from '@tanstack/react-query'
import { getCurrentUserId } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Note } from '../types/notes'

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

function stripHtml(html: string): string {
  if (!html.includes('<')) return html

  const doc = new DOMParser().parseFromString(html, 'text/html')
  return doc.body.textContent ?? ''
}

export function getNoteLabel(note: Note): string {
  const subject = note.subject.trim()
  if (subject) return subject

  const body = stripHtml(note.body).trim()
  if (body) return body.length > 48 ? `${body.slice(0, 48)}…` : body

  return 'Untitled note'
}
