import { createFileRoute, redirect, Outlet, useRouteContext } from '@tanstack/react-router'
import { ActiveNoteProvider, useActiveNote } from '../context/ActiveNoteContext'
import { ResizableSidebar } from '../components/ResizableSidebar'
import { SearchResults } from '../components/SearchResults'
import { Toolbar } from '../components/Toolbar'
import { useSidebarResize } from '../hooks/useSidebarResize'
import { supabase } from '../lib/supabase'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      throw redirect({ to: '/' })
    }

    return { session }
  },
  component: AuthenticatedLayout,
})

function AuthenticatedLayout() {
  const { session } = useRouteContext({ from: '/_authenticated' })
  const { width, startResize } = useSidebarResize()

  return (
    <ActiveNoteProvider userId={session.user.id}>
      <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-canvas text-ink">
        <Toolbar userEmail={session.user.email ?? 'User'} />

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <ResizableSidebar width={width} onResizeStart={startResize} />

          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <MainPane />
          </div>
        </div>
      </div>
    </ActiveNoteProvider>
  )
}

function MainPane() {
  const { searchQuery } = useActiveNote()

  if (searchQuery.trim()) {
    return <SearchResults />
  }

  return <Outlet />
}
