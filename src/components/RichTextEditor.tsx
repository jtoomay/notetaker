import { useEditor, EditorContent } from '@tiptap/react'
import type { EditorView } from '@tiptap/pm/view'
import type { ReactNode } from 'react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Image from '@tiptap/extension-image'
import { useEffect } from 'react'
import {
  Bold,
  Code2,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Underline,
} from 'lucide-react'
import { uploadNoteImage } from '../lib/storage'

function insertUploadedImage(view: EditorView, file: File, pos: number) {
  void uploadNoteImage(file)
    .then((src) => {
      const { schema } = view.state
      const node = schema.nodes.image.create({ src, alt: file.name })
      const tr = view.state.tr.insert(Math.min(pos, view.state.doc.content.size), node)
      view.dispatch(tr)
    })
    .catch((error) => {
      console.error('Failed to upload image', error)
    })
}

type RichTextEditorProps = {
  content: string
  onChange: (html: string) => void
}

export function RichTextEditor({ content, onChange }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Start writing…',
      }),
      Image.configure({
        HTMLAttributes: { class: 'rounded-md' },
      }),
    ],
    content,
    editorProps: {
      attributes: {
        class:
          'max-w-none min-h-[320px] px-3.5 py-4 text-[15px] leading-relaxed text-ink focus:outline-none',
      },
      handlePaste: (view, event) => {
        const file = Array.from(event.clipboardData?.items ?? [])
          .find((item) => item.type.startsWith('image/'))
          ?.getAsFile()

        if (!file) return false

        event.preventDefault()
        insertUploadedImage(view, file, view.state.selection.from)
        return true
      },
      handleDrop: (view, event) => {
        const file = Array.from(event.dataTransfer?.files ?? []).find((f) =>
          f.type.startsWith('image/'),
        )

        if (!file) return false

        event.preventDefault()
        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
        insertUploadedImage(view, file, pos ?? view.state.selection.from)
        return true
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getHTML())
    },
  })

  useEffect(() => {
    if (!editor) return

    const currentHtml = editor.getHTML()
    if (content !== currentHtml) {
      editor.commands.setContent(content, { emitUpdate: false })
    }
  }, [content, editor])

  const setLink = () => {
    if (!editor) return

    if (editor.isActive('link')) {
      editor.chain().focus().unsetLink().run()
      return
    }

    const url = window.prompt('Link URL')
    if (!url) return
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
  }

  if (!editor) {
    return (
      <div className="flex min-h-[360px] items-center rounded-md border border-divider bg-surface px-3 py-2">
        <p className="text-sm text-neutral-500">Loading editor…</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-md border border-divider bg-surface">
      <div className="flex shrink-0 flex-wrap items-center gap-0.5 border-b border-divider px-2 py-1.5">
        <ToolbarButton
          label="Bold"
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="h-4 w-4" strokeWidth={1.75} />
        </ToolbarButton>
        <ToolbarButton
          label="Italic"
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-4 w-4" strokeWidth={1.75} />
        </ToolbarButton>
        <ToolbarButton
          label="Underline"
          active={editor.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <Underline className="h-4 w-4" strokeWidth={1.75} />
        </ToolbarButton>

        <Divider />

        <ToolbarButton
          label="Heading"
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="h-4 w-4" strokeWidth={1.75} />
        </ToolbarButton>
        <ToolbarButton
          label="Bullet list"
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="h-4 w-4" strokeWidth={1.75} />
        </ToolbarButton>
        <ToolbarButton
          label="Numbered list"
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-4 w-4" strokeWidth={1.75} />
        </ToolbarButton>
        <ToolbarButton
          label="Quote"
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-4 w-4" strokeWidth={1.75} />
        </ToolbarButton>

        <Divider />

        <ToolbarButton label="Link" active={editor.isActive('link')} onClick={setLink}>
          <Link2 className="h-4 w-4" strokeWidth={1.75} />
        </ToolbarButton>
        <ToolbarButton
          label="Code"
          active={editor.isActive('code')}
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code2 className="h-4 w-4" strokeWidth={1.75} />
        </ToolbarButton>
      </div>
      <EditorContent editor={editor} className="cursor-text" />
    </div>
  )
}

function Divider() {
  return <span className="mx-1 h-[18px] w-px shrink-0 bg-divider" />
}

function ToolbarButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`grid h-[30px] w-[30px] place-items-center rounded-md transition ${
        active
          ? 'bg-accent/15 text-accent'
          : 'text-neutral-500 hover:bg-neutral-500/10 hover:text-ink'
      }`}
    >
      {children}
    </button>
  )
}
