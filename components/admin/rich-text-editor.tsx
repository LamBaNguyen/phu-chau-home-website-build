'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Bold, Heading2, Italic, List, ListOrdered, Quote, Undo } from 'lucide-react'

export function RichTextEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit, Placeholder.configure({ placeholder: 'Viết nội dung tại đây…' })],
    content: value,
    editorProps: { attributes: { 'aria-label': 'Nội dung bài viết', class: 'rich-editor-content' } },
    onUpdate: ({ editor: instance }) => onChange(instance.getHTML()),
  })
  if (!editor) return <div className="rich-editor-loading">Đang mở trình soạn thảo...</div>
  const actions = [
    { label: 'Đậm', icon: Bold, run: () => editor.chain().focus().toggleBold().run(), active: editor.isActive('bold') },
    { label: 'Nghiêng', icon: Italic, run: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive('italic') },
    { label: 'Tiêu đề', icon: Heading2, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor.isActive('heading', { level: 2 }) },
    { label: 'Danh sách', icon: List, run: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive('bulletList') },
    { label: 'Danh sách đánh số', icon: ListOrdered, run: () => editor.chain().focus().toggleOrderedList().run(), active: editor.isActive('orderedList') },
    { label: 'Trích dẫn', icon: Quote, run: () => editor.chain().focus().toggleBlockquote().run(), active: editor.isActive('blockquote') },
    { label: 'Hoàn tác', icon: Undo, run: () => editor.chain().focus().undo().run(), active: false },
  ]
  return <div className="rich-editor"><div className="rich-editor-toolbar" role="toolbar" aria-label="Định dạng nội dung">{actions.map(({ label, icon: Icon, run, active }) => <button type="button" key={label} aria-label={label} aria-pressed={active} className={active ? 'active' : ''} onClick={run}><Icon size={16} /></button>)}</div><EditorContent editor={editor} /></div>
}
