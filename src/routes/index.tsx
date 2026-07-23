import { useState } from 'react'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { ThemeToggle } from '../components/ThemeToggle'
import { supabase } from '../lib/supabase'

export const Route = createFileRoute('/')({
  beforeLoad: async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (session) {
      throw redirect({ to: '/main' })
    }
  },
  component: LoginPage,
})

function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const authMutation = useMutation({
    mutationFn: async () => {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        return { needsConfirmation: false }
      }

      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) throw error

      if (!data.session) {
        return { needsConfirmation: true }
      }

      return { needsConfirmation: false }
    },
    onSuccess: (result) => {
      if (result.needsConfirmation) {
        return
      }
      void router.navigate({ to: '/main' })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    authMutation.mutate()
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-canvas px-4 text-ink">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm rounded-lg border border-divider bg-surface p-8 shadow-nt-sm">
        <h1 className="mb-6 text-center text-2xl font-semibold text-ink">Note Taker</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm text-neutral-600 dark:text-neutral-300">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-divider bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-sm text-neutral-600 dark:text-neutral-300">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-divider bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          </div>

          {authMutation.error && (
            <p className="text-sm text-red-500">{authMutation.error.message}</p>
          )}

          {authMutation.isSuccess && authMutation.data?.needsConfirmation && (
            <p className="text-sm text-emerald-500">
              Account created. Check your email to confirm, then sign in.
            </p>
          )}

          <button
            type="submit"
            disabled={authMutation.isPending}
            className="w-full rounded-md border border-accent px-4 py-2 text-sm text-accent transition hover:bg-accent/12 disabled:opacity-50"
          >
            {authMutation.isPending
              ? 'Loading...'
              : mode === 'signin'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-neutral-600 dark:text-neutral-400">
          {mode === 'signin' ? "Don't have an account?" : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin')
              authMutation.reset()
            }}
            className="font-medium text-accent hover:underline"
          >
            {mode === 'signin' ? 'Create account' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  )
}
