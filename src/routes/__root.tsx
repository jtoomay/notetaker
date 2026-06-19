import { createRootRoute, Outlet } from '@tanstack/react-router'

export const Route = createRootRoute({
  component: () => (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <Outlet />
    </div>
  ),
})
