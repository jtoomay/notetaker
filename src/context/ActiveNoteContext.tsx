import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Note } from '../types/notes'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

type ActiveNoteContextValue = {
  activeNoteId: string | null
  setActiveNoteId: (id: string | null) => void
  createNewNote: () => Promise<void>
  isCreatingNote: boolean
  saveStatus: SaveStatus
  setSaveStatus: (status: SaveStatus) => void
  searchQuery: string
  setSearchQuery: (query: string) => void
}

const ActiveNoteContext = createContext<ActiveNoteContextValue | null>(null)

export function ActiveNoteProvider({
  userId,
  children,
}: {
  userId: string
  children: ReactNode
}) {
  const queryClient = useQueryClient()
  const [activeNoteId, setActiveNoteIdState] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [searchQuery, setSearchQuery] = useState('')

  const setActiveNoteId = useCallback((id: string | null) => {
    setSearchQuery('')
    setActiveNoteIdState(id)
  }, [])

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from('notes')
        .insert({
          subject: '',
          body: '',
          user_id: userId,
          favorite: false,
          group_id: null,
        })
        .select()
        .single()

      if (error) throw error
      return data as Note
    },
    onSuccess: (note) => {
      void queryClient.invalidateQueries({ queryKey: ['notes'] })
      setActiveNoteId(note.id)
      setSaveStatus('saved')
    },
    onError: () => {
      setSaveStatus('error')
    },
  })

  const createNewNote = useCallback(async () => {
    setSaveStatus('idle')
    await createMutation.mutateAsync()
  }, [createMutation])

  return (
    <ActiveNoteContext.Provider
      value={{
        activeNoteId,
        setActiveNoteId,
        createNewNote,
        isCreatingNote: createMutation.isPending,
        saveStatus,
        setSaveStatus,
        searchQuery,
        setSearchQuery,
      }}
    >
      {children}
    </ActiveNoteContext.Provider>
  )
}

export function useActiveNote() {
  const context = useContext(ActiveNoteContext)
  if (!context) {
    throw new Error('useActiveNote must be used within ActiveNoteProvider')
  }
  return context
}
