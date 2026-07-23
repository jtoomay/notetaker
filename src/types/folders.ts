export type Folder = {
  id: string
  created_at: string
  name: string
  user_id: string
}

export type FolderInsert = Pick<Folder, 'name' | 'user_id'>
