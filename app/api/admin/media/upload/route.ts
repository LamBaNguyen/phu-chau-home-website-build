import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getAdminContext, isSameOrigin } from '@/lib/admin/server'

export const runtime = 'nodejs'
const imageLimit = 5 * 1024 * 1024
const videoLimit = 25 * 1024 * 1024
const allowed = new Map([['image/png', 'png'], ['image/jpeg', 'jpg'], ['image/webp', 'webp'], ['image/avif', 'avif'], ['video/mp4', 'mp4'], ['video/webm', 'webm']])

function validFile(bytes: Buffer, type: string) {
  if (type === 'image/png') return bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  if (type === 'image/jpeg') return bytes.length > 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  if (type === 'image/webp') return bytes.length > 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
  if (type === 'image/avif') return bytes.length > 12 && bytes.toString('ascii', 4, 8) === 'ftyp' && /avif|avis|mif1/.test(bytes.toString('ascii', 8, 16))
  if (type === 'video/mp4') return bytes.length > 12 && bytes.toString('ascii', 4, 8) === 'ftyp'
  if (type === 'video/webm') return bytes.length > 4 && bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
  return false
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 403 })
  const context = await getAdminContext()
  if (!context || context.role === 'editor') return NextResponse.json({ error: 'Không có quyền tải tệp lên.' }, { status: 403 })
  const form = await request.formData().catch(() => null)
  const files = (form?.getAll('files') ?? []).filter((entry): entry is File => entry instanceof File)
  const fallback = form?.get('file')
  if (!files.length && fallback instanceof File) files.push(fallback)
  if (!files.length || files.length > 10) return NextResponse.json({ error: 'Chọn từ 1 đến 10 tệp mỗi lần.' }, { status: 400 })
  const prepared: Array<{ file: File; bytes: Buffer; path: string }> = []
  for (const file of files) {
    const limit = file.type.startsWith('video/') ? videoLimit : imageLimit
    if (file.size <= 0 || file.size > limit || !allowed.has(file.type)) return NextResponse.json({ error: 'Ảnh tối đa 5 MB; video MP4/WebM tối đa 25 MB.' }, { status: 400 })
    const bytes = Buffer.from(await file.arrayBuffer())
    if (!validFile(bytes, file.type)) return NextResponse.json({ error: 'Có tệp không khớp định dạng đã chọn.' }, { status: 400 })
    const extension = allowed.get(file.type)!
    prepared.push({ file, bytes, path: `library/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${extension}` })
  }
  if (prepared.reduce((sum, entry) => sum + entry.file.size, 0) > 50 * 1024 * 1024) return NextResponse.json({ error: 'Tổng dung lượng mỗi lần tải không vượt quá 50 MB.' }, { status: 400 })
  const uploaded: string[] = []
  for (const entry of prepared) {
    const { error } = await context.client.storage.from('phu-chau-media').upload(entry.path, entry.bytes, { contentType: entry.file.type, cacheControl: '31536000', upsert: false })
    if (error) { if (uploaded.length) await context.client.storage.from('phu-chau-media').remove(uploaded); return NextResponse.json({ error: 'Không thể lưu tệp vào thư viện.' }, { status: 503 }) }
    uploaded.push(entry.path)
  }
  const rows = prepared.map(({ file, path }) => ({ file_path: path, file_name: file.name.slice(0, 240), mime_type: file.type, size_bytes: file.size, alt_text: null }))
  const { error: rowError } = await context.client.from('media_assets').insert(rows)
  if (rowError) { await context.client.storage.from('phu-chau-media').remove(uploaded); return NextResponse.json({ error: 'Không thể đăng ký tệp vào thư viện.' }, { status: 503 }) }
  await context.client.from('activity_logs').insert({ actor_id: context.user.id, action: 'upload', entity_type: 'media_assets', details: { count: rows.length, paths: uploaded } })
  return NextResponse.json({ ok: true, count: rows.length, paths: uploaded }, { status: 201 })
}
