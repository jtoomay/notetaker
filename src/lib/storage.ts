import { getCurrentUserId } from './auth'
import { supabase } from './supabase'

const NOTE_IMAGES_BUCKET = 'note-images'

export async function uploadNoteImage(file: File): Promise<string> {
  const userId = await getCurrentUserId()
  const extension = file.name.split('.').pop()?.toLowerCase() || 'png'
  const path = `${userId}/${crypto.randomUUID()}.${extension}`

  const { error } = await supabase.storage
    .from(NOTE_IMAGES_BUCKET)
    .upload(path, file, { contentType: file.type || undefined })

  if (error) throw error

  const {
    data: { publicUrl },
  } = supabase.storage.from(NOTE_IMAGES_BUCKET).getPublicUrl(path)

  return publicUrl
}
