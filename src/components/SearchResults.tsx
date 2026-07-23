import { Search, X } from 'lucide-react'
import { useActiveNote } from '../context/ActiveNoteContext'
import { useFolders } from '../hooks/useFolders'
import { getNoteLabel, searchNotes, useNotes } from '../hooks/useNotes'
import { stripHtml } from '../utils/format'
import { formatRelativeShort } from '../utils/format'
import type { Note } from '../types/notes'

function MatchSnippet({ note, query }: { note: Note; query: string }) {
  const text = stripHtml(note.body) || note.subject
  const lowerText = text.toLowerCase()
  const lowerQuery = query.toLowerCase()
  const matchIndex = lowerText.indexOf(lowerQuery)

  if (matchIndex === -1) {
    return <>{text.slice(0, 120) || 'No additional text'}</>
  }

  const contextChars = 50
  const start = Math.max(0, matchIndex - contextChars)
  const end = Math.min(text.length, matchIndex + query.length + contextChars)

  const before = (start > 0 ? '…' : '') + text.slice(start, matchIndex)
  const match = text.slice(matchIndex, matchIndex + query.length)
  const after = text.slice(matchIndex + query.length, end) + (end < text.length ? '…' : '')

  return (
    <>
      {before}
      <mark className="rounded-[3px] bg-accent-800 px-[3px] py-0 text-accent-100">{match}</mark>
      {after}
    </>
  )
}

export function SearchResults() {
  const { searchQuery, setSearchQuery, setActiveNoteId } = useActiveNote()
  const { data: notes = [] } = useNotes()
  const { data: folders = [] } = useFolders()

  const results = searchNotes(notes, searchQuery)
  const folderName = (groupId: string | null) =>
    groupId ? folders.find((f) => f.id === groupId)?.name ?? 'Unfiled' : 'Unfiled'

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-divider px-6 py-4">
        <div className="mx-auto flex max-w-3xl items-center gap-2.5 rounded-md border border-accent bg-surface px-3 py-2.5">
          <Search className="h-[17px] w-[17px] shrink-0 text-accent" strokeWidth={1.75} />
          <input
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes"
            className="w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-neutral-500"
          />
          <span className="shrink-0 text-xs whitespace-nowrap text-neutral-600 dark:text-neutral-500">
            {results.length} result{results.length === 1 ? '' : 's'}
          </span>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="shrink-0 rounded p-1 text-neutral-500 hover:bg-neutral-500/15 hover:text-ink"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <div className="mx-auto flex max-w-3xl flex-col gap-2.5">
          {results.length === 0 && (
            <p className="px-1 text-sm text-neutral-500">
              No notes match “{searchQuery}”.
            </p>
          )}

          {results.map((note) => (
            <button
              key={note.id}
              type="button"
              onClick={() => setActiveNoteId(note.id)}
              className="flex flex-col gap-1.5 rounded-[10px] border border-divider bg-surface px-4 py-3.5 text-left transition hover:border-accent"
            >
              <span className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-ink">
                  {getNoteLabel(note)}
                </span>
                <span className="inline-flex shrink-0 items-center rounded-[6px] border border-accent px-2.5 py-0.5 text-[11px] tracking-wide text-accent">
                  {folderName(note.group_id)}
                </span>
                <span className="shrink-0 text-xs text-neutral-600 dark:text-neutral-600">
                  {formatRelativeShort(note.updated_at)}
                </span>
              </span>
              <span className="text-[13px] leading-normal text-neutral-600 dark:text-neutral-400">
                <MatchSnippet note={note} query={searchQuery} />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
