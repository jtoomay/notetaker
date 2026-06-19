import { NotesSidebar } from './NotesSidebar'

type ResizableSidebarProps = {
  width: number
  onResizeStart: () => void
}

export function ResizableSidebar({ width, onResizeStart }: ResizableSidebarProps) {
  return (
    <div
      className="relative flex h-full shrink-0 flex-col overflow-hidden"
      style={{ width }}
    >
      <NotesSidebar />

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        onMouseDown={onResizeStart}
        className="absolute inset-y-0 -right-1 z-10 w-2 cursor-col-resize touch-none hover:bg-blue-500/20 active:bg-blue-500/30"
      />
    </div>
  )
}
