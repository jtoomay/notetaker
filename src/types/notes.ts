export type Note = {
  id: string
  created_at: string
  updated_at: string
  body: string
  subject: string
  user_id: string
  favorite: boolean
  group_id: string | null
}

export type NoteInsert = Pick<Note, 'body' | 'subject' | 'user_id'> &
  Partial<Pick<Note, 'favorite' | 'group_id'>>

export type NoteUpdate = Partial<
  Pick<Note, 'body' | 'subject' | 'favorite' | 'group_id'>
>
