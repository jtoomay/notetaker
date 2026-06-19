import { createFileRoute } from '@tanstack/react-router'
import { NoteEditor } from '../../components/NoteEditor'
import { useActiveNote } from '../../context/ActiveNoteContext'

export const Route = createFileRoute('/_authenticated/main')({
  component: MainPage,
})

function MainPage() {
  const { activeNoteId } = useActiveNote()

  return (
    <main className="min-h-0 flex-1 overflow-hidden">
      <NoteEditor key={activeNoteId ?? 'empty'} />
    </main>
  )
}
