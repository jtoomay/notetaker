import { useState } from 'react'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { Eye, EyeOff, Lock, Mail, NotebookPen } from 'lucide-react'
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
  const [showPassword, setShowPassword] = useState(false)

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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-canvas px-4 text-ink">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-accent-400/30 blur-3xl dark:bg-accent-700/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-accent-300/30 blur-3xl dark:bg-accent-800/25"
      />

      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="relative w-full max-w-sm animate-fade-in rounded-2xl border border-divider bg-surface p-8 shadow-nt-lg">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-100 text-accent-700 dark:bg-accent-900 dark:text-accent-300">
            <NotebookPen className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-semibold text-ink">Note Taker</h1>
          <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
            {mode === 'signin'
              ? 'Welcome back — sign in to pick up where you left off.'
              : 'Create an account to start capturing your thoughts.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm text-neutral-600 dark:text-neutral-300">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-md border border-divider bg-canvas py-2 pl-9 pr-3 text-sm text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-sm text-neutral-600 dark:text-neutral-300">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-divider bg-canvas py-2 pl-9 pr-9 text-sm text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 transition hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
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
            className="w-full rounded-md border border-accent px-4 py-2.5 text-sm font-medium text-accent transition hover:bg-accent/12 disabled:opacity-50"
          >
            {authMutation.isPending
              ? 'Loading...'
              : mode === 'signin'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-neutral-600 dark:text-neutral-400">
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
