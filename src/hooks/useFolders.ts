import { useQuery } from '@tanstack/react-query'
import { getCurrentUserId } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Folder } from '../types/folders'

async function fetchFolders(): Promise<Folder[]> {
  const userId = await getCurrentUserId()

  const { data, error } = await supabase
    .from('folders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

export function useFolders() {
  return useQuery({
    queryKey: ['folders'],
    queryFn: fetchFolders,
  })
}
