'use client'

import { Fragment, useMemo, useState } from 'react'
import useSWR, { mutate } from 'swr'
import { createClient } from '@/lib/supabase/client'
import { adminModules, adminRecordKey, type AdminField } from '@/lib/admin/modules'
import { RichTextEditor } from '@/components/admin/rich-text-editor'
import { BrandLogo } from '@/components/storefront/brand-logo'
import { siteAssetUrl } from '@/lib/catalog'
import { slugify } from '@/lib/slug'
import { ArrowDownToLine, ArrowUpRight, Boxes, Check, ChevronDown, CircleUserRound, FileText, Filter, History, ImagePlus, LayoutDashboard, LogOut, Menu, Package, Plus, Search, Settings2, ShieldCheck, Trash2, X } from 'lucide-react'

type Session = { authenticated: boolean; canBootstrap?: boolean; needsBootstrap?: boolean; role?: 'owner' | 'admin' | 'editor'; user?: { id: string; email?: string } }
type RecordItem = Record<string, unknown> & { id?: string; setting_key?: string }
const fetcher = async (url: string) => { const response = await fetch(url, { credentials: 'same-origin' }); return response.json() }
const labels: Record<string, { description: string; icon: typeof Boxes }> = {
  products: { description: 'Danh mục sản phẩm và thông tin hiển thị', icon: Package }, categories: { description: 'Cấu trúc danh mục và nhóm sản phẩm', icon: Boxes }, brands: { description: 'Thương hiệu và thông tin đối tác', icon: ShieldCheck }, posts: { description: 'Bài viết, cảm hứng và hướng dẫn', icon: FileText }, pages: { description: 'Trang giới thiệu và chính sách', icon: LayoutDashboard }, banners: { description: 'Banner và liên kết trên trang chủ', icon: ImagePlus }, home_sections: { description: 'Tiêu đề và nội dung các khối trang chủ', icon: LayoutDashboard }, collections: { description: 'Bộ sưu tập sản phẩm', icon: Boxes }, projects: { description: 'Công trình và dự án đã hoàn thiện', icon: FileText }, showrooms: { description: 'Địa điểm, giờ mở cửa và thông tin showroom', icon: LayoutDashboard }, inquiries: { description: 'Yêu cầu tư vấn từ khách hàng', icon: CircleUserRound }, site_settings: { description: 'Thông tin liên hệ và cấu hình website', icon: Settings2 }, media_assets: { description: 'Tệp hình ảnh dùng trên website', icon: ImagePlus }, activity_logs: { description: 'Lịch sử thay đổi nội dung', icon: ShieldCheck },
}

export function AdminWorkspace() {
  const { data: session, isLoading: sessionLoading, mutate: refreshSession } = useSWR<Session>('/api/admin/session', fetcher, { revalidateOnFocus: false })
  const [active, setActive] = useState('dashboard')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<RecordItem | null | undefined>(undefined)
  const [historyTarget, setHistoryTarget] = useState<{ module: string; id: string } | null>(null)
  const [message, setMessage] = useState('')
  const [navOpen, setNavOpen] = useState(false)
  const role = session?.role
  const currentModule = adminModules.find((item) => item.key === active)!
  const moduleData = useSWR(session?.authenticated && !['dashboard', 'team'].includes(active) ? `/api/admin/${active}?q=${encodeURIComponent(search)}` : null, fetcher, { revalidateOnFocus: false })
  const visibleModules = adminModules.filter((item) => role !== 'editor' || !['site_settings', 'activity_logs', 'inquiries'].includes(item.key))
  const totals = moduleData.data?.items?.length ?? 0
  const visibleRecords = useMemo(() => moduleData.data?.items ?? [], [moduleData.data])

  async function finishSignIn(email: string, password: string) {
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      if (error.status === 429) return 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng chờ một chút rồi thử lại.'
      if (error.message.toLowerCase().includes('email not confirmed')) return 'Email chưa được xác nhận. Hãy xác nhận email rồi thử đăng nhập lại.'
      return 'Không thể đăng nhập. Hãy kiểm tra email và mật khẩu.'
    }

    try {
      const response = await fetch('/api/admin/session', { credentials: 'same-origin' })
      const result = await response.json() as Session
      if (result.authenticated) {
        await refreshSession()
        return ''
      }
      if (result.needsBootstrap && result.canBootstrap) {
        const bootstrap = await fetch('/api/admin/bootstrap', { method: 'POST', credentials: 'same-origin' })
        if (!bootstrap.ok) return 'Đăng nhập thành công, nhưng chưa thể kích hoạt quyền quản trị ban đầu.'
        await refreshSession()
        return ''
      }
      await refreshSession()
      return response.status >= 500
        ? 'Đăng nhập thành công, nhưng chưa thể kiểm tra quyền quản trị lúc này.'
        : 'Đăng nhập thành công, nhưng tài khoản này chưa được cấp quyền quản trị. Hãy liên hệ chủ sở hữu website.'
    } catch {
      return 'Đăng nhập thành công, nhưng chưa thể kiểm tra quyền quản trị lúc này.'
    }
  }

  async function signOut() {
    await createClient().auth.signOut()
    await refreshSession()
  }

  if (sessionLoading || !session) return <main className="admin-gate"><BrandLogo className="brand-logo-admin-gate" alt="" /><p>ĐANG MỞ KHÔNG GIAN QUẢN TRỊ</p><div className="admin-loading" aria-label="Đang tải" /></main>
  if (!session.authenticated) return <AdminLogin canBootstrap={Boolean(session.canBootstrap)} onSignIn={finishSignIn} />

  return <main className="admin-layout">
    <aside id="admin-sidebar" aria-label="Điều hướng quản trị" className={`admin-sidebar ${navOpen ? 'is-open' : ''}`}>
      <a className="admin-brand" href="/admin" aria-label="Phú Châu Home - Trang quản trị"><BrandLogo className="brand-logo-admin" alt="" /></a>
      <div className="admin-nav-label">KHÔNG GIAN LÀM VIỆC</div>
      <button type="button" className={`admin-nav-item ${active === 'dashboard' ? 'active' : ''}`} aria-current={active === 'dashboard' ? 'page' : undefined} onClick={() => { setActive('dashboard'); setNavOpen(false); setEditing(undefined) }}><LayoutDashboard size={17} /> Tổng quan</button>
      <div className="admin-nav-label">NỘI DUNG WEBSITE</div>
      <nav className="admin-nav" aria-label="Quản trị nội dung">
        {visibleModules.map((item) => { const Icon = labels[item.key]?.icon ?? FileText; return <button type="button" className={`admin-nav-item ${active === item.key ? 'active' : ''}`} aria-current={active === item.key ? 'page' : undefined} key={item.key} onClick={() => { setActive(item.key); setNavOpen(false); setEditing(undefined) }}><Icon size={17} /><span>{item.title}</span></button> })}
        {role !== 'editor' && <button type="button" className={`admin-nav-item ${active === 'team' ? 'active' : ''}`} aria-current={active === 'team' ? 'page' : undefined} onClick={() => { setActive('team'); setNavOpen(false) }}><CircleUserRound size={17} /><span>Quản trị viên</span></button>}
      </nav>
      <div className="admin-sidebar-bottom"><a href="/" target="_blank" rel="noreferrer">Mở website <ArrowUpRight size={14} /></a><button onClick={signOut}><LogOut size={16} /> Đăng xuất</button></div>
    </aside>
    {navOpen && <button type="button" className="admin-sidebar-backdrop" aria-label="Đóng menu" onClick={() => setNavOpen(false)} />}
    <div className="admin-main">
      <header className="admin-topbar"><button type="button" className="admin-menu-toggle" onClick={() => setNavOpen(!navOpen)} aria-label={navOpen ? 'Đóng menu' : 'Mở menu'} aria-expanded={navOpen} aria-controls="admin-sidebar"><Menu size={20} /></button><div><span className="admin-overline">PHÚ CHÂU HOME <span>/</span> QUẢN TRỊ</span><strong>{active === 'team' ? 'Quản trị viên' : currentModule?.title ?? 'Tổng quan'}</strong></div><div className="admin-user"><span>{session.user?.email?.slice(0, 1).toUpperCase() ?? 'P'}</span><div><strong>{session.user?.email}</strong><small>{role === 'owner' ? 'Chủ sở hữu' : role === 'admin' ? 'Quản trị viên' : 'Biên tập viên'}</small></div><ChevronDown size={14} /></div></header>
      <section className="admin-content">
        {active === 'team' ? <TeamPanel role={role!} /> : active === 'dashboard' ? <DashboardOverview role={role!} onNavigate={setActive} /> : <>
          <div className="admin-page-heading"><div><p className="admin-eyebrow">BẢNG ĐIỀU KHIỂN NỘI DUNG</p><h1>{currentModule.title}</h1><p>{labels[active]?.description}</p></div>{!currentModule.readOnly && <button className="admin-primary" onClick={() => setEditing(null)}><Plus size={16} /> Thêm {currentModule.singular}</button>}</div>
          <div className="admin-stat-row"><div className="admin-stat"><span>BẢN GHI ĐANG HIỂN THỊ</span><strong>{totals.toLocaleString('vi-VN')}</strong><small>Tối đa 100 mục gần nhất</small></div><div className="admin-stat"><span>VAI TRÒ HIỆN TẠI</span><strong className="admin-stat-role">{role === 'owner' ? 'Chủ sở hữu' : role === 'admin' ? 'Quản trị viên' : 'Biên tập viên'}</strong><small>Quyền truy cập được kiểm tra ở máy chủ</small></div><div className="admin-stat"><span>TRẠNG THÁI HỆ THỐNG</span><strong className="admin-stat-live"><i /> Đang kết nối</strong><small>Dữ liệu đồng bộ trực tiếp với Supabase</small></div></div>
          <div className="admin-table-toolbar"><div><strong>Danh sách {currentModule.title.toLowerCase()}</strong><small>{totals} mục trong kết quả hiện tại</small></div><form className="admin-search" onSubmit={(event) => { event.preventDefault(); setSearch(query.trim()) }}><Search size={16} /><label className="sr-only" htmlFor="admin-search">Tìm kiếm nội dung</label><input id="admin-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm trong danh sách" /><button type="submit" aria-label="Tìm kiếm"><Filter size={15} /></button></form></div>
          {message && <div className="admin-alert" role="status">{message}<button onClick={() => setMessage('')} aria-label="Đóng thông báo"><X size={15} /></button></div>}
          {active === 'media_assets' && <MediaUpload onUploaded={() => moduleData.mutate()} />}
          <div className="admin-record-list">
            {moduleData.isLoading ? <div className="admin-empty"><span className="admin-loading" /><p>Đang tải dữ liệu...</p></div> : moduleData.error || moduleData.data?.error ? <div className="admin-empty"><strong>Không thể tải danh sách.</strong><p>{moduleData.data?.error ?? 'Hãy thử tải lại trang.'}</p><button onClick={() => moduleData.mutate()}>Tải lại</button></div> : visibleRecords.length ? visibleRecords.map((record: RecordItem, index: number) => <article className="admin-record" key={adminRecordKey(currentModule, record) || String(index)}><div className={`admin-record-icon ${active === 'media_assets' ? 'admin-media-preview' : ''}`}>{active === 'media_assets' && record.file_path ? String(record.mime_type).startsWith('video/') ? <video src={mediaUrl(String(record.file_path))} controls preload="metadata" aria-label={String(record.file_name ?? 'Video thư viện')} /> : <img src={mediaUrl(String(record.file_path))} alt={String(record.alt_text ?? record.file_name ?? 'Ảnh thư viện')} /> : active === 'products' ? <Package size={19} /> : active === 'media_assets' ? <ImagePlus size={19} /> : active === 'inquiries' ? <CircleUserRound size={19} /> : <FileText size={19} />}</div><div className="admin-record-copy"><strong>{String(record.name ?? record.title ?? record.setting_key ?? record.file_name ?? record.full_name ?? record.section_key ?? record.action ?? 'Nội dung')}</strong><span>{String(record.slug ?? record.email ?? record.file_path ?? record.entity_type ?? record.phone ?? '')}</span><small>{record.status ? `Trạng thái · ${String(record.status)}` : record.is_published !== undefined ? (record.is_published ? 'Đang xuất bản' : 'Bản nháp') : record.is_active !== undefined ? (record.is_active ? 'Đang hoạt động' : 'Đã ẩn') : `Cập nhật · ${formatDate(record.updated_at ?? record.created_at)}`}</small></div><div className="admin-record-actions">{role !== 'editor' && ['products', 'categories', 'brands', 'posts', 'pages', 'banners', 'home_sections', 'collections', 'projects', 'showrooms'].includes(active) && <button aria-label="Xem lịch sử phiên bản" onClick={() => setHistoryTarget({ module: active, id: String(record[currentModule.primaryKey]) })}><History size={16} /></button>}<button aria-label={`Chỉnh sửa ${String(record.name ?? record.title ?? 'mục')}`} onClick={() => setEditing(record)}><Settings2 size={16} /></button>{!currentModule.readOnly && role !== 'editor' && currentModule.deleteRoles?.length !== 0 && <button aria-label="Xóa mục" className="danger" onClick={async () => { if (!window.confirm('Xóa mục này? Hành động này không thể hoàn tác.')) return; const response = await fetch(`/api/admin/${active}`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: adminRecordKey(currentModule, record) }) }); const result = await response.json(); if (!response.ok) setMessage(result.error ?? 'Không thể xóa mục.'); else { setMessage('Đã xóa mục.'); await moduleData.mutate() } }}><Trash2 size={16} /></button>}</div></article>) : <div className="admin-empty"><span className="admin-empty-mark">P</span><strong>Chưa có {currentModule.singular} nào</strong><p>Bắt đầu cập nhật nội dung để hiển thị trên website.</p>{!currentModule.readOnly && <button className="admin-primary" onClick={() => setEditing(null)}><Plus size={15} /> Tạo {currentModule.singular}</button>}</div>}
          </div>
          {visibleRecords.length >= 100 && <p className="admin-pagination-note"><ArrowDownToLine size={15} /> Đang hiển thị 100 mục mới nhất. Hãy dùng ô tìm kiếm để thu hẹp kết quả.</p>}
        </>}
      </section>
    </div>
    {editing !== undefined && active !== 'team' && <RecordEditor key={`${active}-${editing ? adminRecordKey(currentModule, editing) : 'new'}`} moduleKey={active} fields={currentModule.fields} item={editing} primaryKey={currentModule.primaryKey} role={role!} onClose={() => setEditing(undefined)} onSaved={async () => { setEditing(undefined); setMessage('Đã lưu thay đổi.'); await moduleData.mutate() }} />}
    {historyTarget && <VersionHistory moduleKey={historyTarget.module} id={historyTarget.id} onClose={() => setHistoryTarget(null)} onRestored={async () => { setHistoryTarget(null); setMessage('Đã khôi phục nội dung từ phiên bản đã chọn.'); await moduleData.mutate() }} />}
  </main>
}

function DashboardOverview({ role, onNavigate }: { role: string; onNavigate: (moduleKey: string) => void }) {
  const { data, error, isLoading, mutate: refresh } = useSWR<{ counts: Record<string, number>; error?: string }>('/api/admin/overview', fetcher, { revalidateOnFocus: true })
  const cards = [
    { key: 'products', title: 'Sản phẩm', hint: 'Quản lý danh mục hàng hóa', icon: Package },
    { key: 'categories', title: 'Danh mục', hint: 'Sắp xếp cấu trúc sản phẩm', icon: Boxes },
    { key: 'brands', title: 'Thương hiệu', hint: 'Cập nhật đối tác thương hiệu', icon: ShieldCheck },
    { key: 'posts', title: 'Bài viết', hint: 'Tin tức và hướng dẫn', icon: FileText },
    { key: 'media_assets', title: 'Thư viện hình ảnh', hint: 'Tài nguyên hình ảnh và video', icon: ImagePlus },
    ...(role !== 'editor' ? [{ key: 'inquiries', title: 'Yêu cầu tư vấn', hint: 'Theo dõi khách hàng cần hỗ trợ', icon: CircleUserRound }] : []),
  ]

  return <>
    <div className="admin-page-heading"><div><p className="admin-eyebrow">PHÚ CHÂU HOME · ĐIỀU HÀNH</p><h1>Tổng quan</h1><p>Theo dõi và cập nhật nội dung website từ một không gian làm việc.</p></div><button className="admin-primary" onClick={() => onNavigate('products')}><Plus size={16} /> Thêm sản phẩm</button></div>
    {error || data?.error ? <div className="admin-overview-error" role="alert"><span>Không thể tải số liệu tổng quan.</span><button className="admin-secondary" onClick={() => refresh()}>Thử lại</button></div> : null}
    <section className="admin-overview-section" aria-labelledby="overview-content-title"><h2 id="overview-content-title">Nội dung đang quản lý</h2><div className="admin-overview-grid">{cards.map((card) => { const Icon = card.icon; return <button type="button" className="admin-overview-card" key={card.key} onClick={() => onNavigate(card.key)}><span><strong>{card.title}</strong><small>{card.hint}</small><b aria-label={isLoading ? 'Đang tải số lượng' : `${data?.counts?.[card.key] ?? 0} mục`}>{isLoading ? '—' : (data?.counts?.[card.key] ?? 0).toLocaleString('vi-VN')}</b></span><Icon size={19} aria-hidden="true" /></button> })}</div></section>
    <section className="admin-overview-section" aria-labelledby="overview-actions-title"><h2 id="overview-actions-title">Truy cập nhanh</h2><div className="admin-overview-actions"><button className="admin-secondary" onClick={() => onNavigate('banners')}><ImagePlus size={15} /> Cập nhật banner</button><button className="admin-secondary" onClick={() => onNavigate('pages')}><FileText size={15} /> Chỉnh sửa trang nội dung</button>{role !== 'editor' && <button className="admin-secondary" onClick={() => onNavigate('inquiries')}><CircleUserRound size={15} /> Xem yêu cầu tư vấn</button>}</div></section>
  </>
}

function AdminLogin({ canBootstrap, onSignIn }: { canBootstrap: boolean; onSignIn: (email: string, password: string) => Promise<string> }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setFeedback('')
    try {
      if (creating) {
        const response = await fetch('/api/admin/bootstrap-signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })
        const result = await response.json()
        setFeedback(response.ok ? result.message : result.error ?? 'Không thể tạo tài khoản.')
        if (response.ok) setPassword('')
      } else {
        const result = await onSignIn(email, password)
        setFeedback(result)
        if (!result) setPassword('')
      }
    } catch {
      setFeedback('Không thể kết nối đến máy chủ. Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }
  return <main className="admin-login-page"><div className="admin-login-photo" style={{ backgroundImage: `linear-gradient(0deg, rgb(24 69 96 / 82%), rgb(24 69 96 / 10%)), url("${siteAssetUrl('phu-chau-hero.png')}")` }} aria-hidden="true"><div><BrandLogo className="brand-logo-login" alt="" /><h1>Quản trị<br />nội dung website.</h1><span>Không gian điều hành · Nội bộ</span></div></div><section className="admin-login-panel"><div className="admin-login-card"><a href="/" className="admin-login-back">← Trở về website</a><p className="admin-eyebrow">KHÔNG GIAN NỘI BỘ</p><h2>{creating ? 'Thiết lập chủ sở hữu' : 'Chào mừng trở lại'}</h2><p>{creating ? 'Tạo tài khoản bằng email chủ sở hữu đã được cấu hình. Quyền được kích hoạt sau khi xác nhận email.' : 'Đăng nhập để quản lý sản phẩm, câu chuyện và trải nghiệm Phú Châu Home.'}</p><form onSubmit={submit}><label>Email<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>Mật khẩu<input type="password" autoComplete={creating ? 'new-password' : 'current-password'} required minLength={creating ? 12 : 1} value={password} onChange={(event) => setPassword(event.target.value)} /></label><button className="admin-primary" type="submit" disabled={busy}>{busy ? 'Đang xử lý...' : creating ? 'Tạo tài khoản chủ sở hữu' : 'Đăng nhập'}</button></form>{feedback && <p className="admin-login-feedback" role="status" aria-live="polite">{feedback}</p>}{canBootstrap && <button className="admin-text-action" onClick={() => { setCreating(!creating); setFeedback('') }}>{creating ? 'Đã có tài khoản? Đăng nhập' : 'Thiết lập quản trị viên đầu tiên'}</button>}<small className="admin-login-security">Truy cập được bảo vệ bằng xác thực Supabase và phân quyền máy chủ.</small></div></section></main>
}

function RecordEditor({ moduleKey, fields, item, primaryKey, role, onClose, onSaved }: { moduleKey: string; fields: AdminField[]; item: RecordItem | null; primaryKey: string; role: string; onClose: () => void; onSaved: () => Promise<void> }) {
  const [values, setValues] = useState<Record<string, unknown>>(() => Object.fromEntries(fields.map((field) => [field.name, field.name === 'features' ? (Array.isArray(item?.[field.name]) ? (item[field.name] as unknown[]).filter((value: unknown): value is string => typeof value === 'string') : []) : field.kind === 'json' ? JSON.stringify(item?.[field.name] ?? {}, null, 2) : field.kind === 'datetime' && item?.[field.name] ? new Date(String(item[field.name])).toISOString().slice(0, 16) : item?.[field.name] ?? (field.kind === 'boolean' ? false : '')])))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [imageField, setImageField] = useState<AdminField | null>(null)
  const [galleryPickerOpen, setGalleryPickerOpen] = useState(false)
  const [galleryImages, setGalleryImages] = useState<string[]>(() => Array.isArray(item?.gallery_images) ? item.gallery_images.filter((path): path is string => typeof path === 'string') : [])
  const [productTypeId, setProductTypeId] = useState(String(item?.product_type_id ?? ''))
  const [slugAutoFill, setSlugAutoFill] = useState(true)
  const isNewProduct = moduleKey === 'products' && !item
  const slugMaxLength = fields.find((field) => field.name === 'slug')?.maxLength ?? 240
  function update(name: string, value: unknown) {
    if (isNewProduct && name === 'slug') setSlugAutoFill(!String(value ?? '').trim())
    setValues((current) => {
      if (isNewProduct && name === 'name' && slugAutoFill) {
        return { ...current, name: value, slug: slugify(String(value ?? ''), slugMaxLength) }
      }
      return { ...current, [name]: value }
    })
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setSaving(true); setError('')
    const method = item ? 'PATCH' : 'POST'
    const module = adminModules.find((entry) => entry.key === moduleKey)!
    const galleryPayload = moduleKey === 'products' ? { galleryImages } : {}
    const productTypePayload = moduleKey === 'products' ? { productTypeId } : {}
    const body = item ? { id: adminRecordKey(module, item), values, ...galleryPayload, ...productTypePayload } : { values, ...galleryPayload, ...productTypePayload }
    const response = await fetch(`/api/admin/${moduleKey}`, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const result = await response.json(); setSaving(false)
    if (!response.ok) { setError(result.error ?? 'Không thể lưu thay đổi.'); return }
    await onSaved()
  }
  const allowed = role !== 'editor' || !['site_settings', 'activity_logs'].includes(moduleKey)
  return <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="admin-editor-modal" role="dialog" aria-modal="true" aria-labelledby="admin-editor-title"><header><div><p className="admin-eyebrow">{item ? 'CHỈNH SỬA NỘI DUNG' : 'TẠO NỘI DUNG MỚI'}</p><h2 id="admin-editor-title">{item ? 'Cập nhật' : 'Thêm'} {adminModules.find((module) => module.key === moduleKey)?.singular}</h2></div><button type="button" onClick={onClose} aria-label="Đóng"><X size={19} /></button></header><form onSubmit={save}><div className="admin-editor-fields">{moduleKey === 'products' && <ProductTypeField value={productTypeId} onChange={setProductTypeId} />}{fields.map((field) => { const FieldWrapper = field.name === 'features' ? 'div' : 'label'; return <Fragment key={field.name}><FieldWrapper className={`admin-field ${['textarea', 'richtext', 'json'].includes(field.kind) ? 'wide' : ''} ${field.kind === 'boolean' ? 'boolean-field' : ''}`}><span>{field.label}{field.required && <i> *</i>}</span>{field.kind === 'boolean' ? <input type="checkbox" checked={Boolean(values[field.name])} onChange={(event) => update(field.name, event.target.checked)} /> : field.kind === 'richtext' ? <RichTextEditor value={String(values[field.name] ?? '')} onChange={(value) => update(field.name, value)} /> : field.name === 'features' ? <FeatureListField label={field.label} value={Array.isArray(values[field.name]) ? values[field.name] as string[] : []} onChange={(value) => update(field.name, value)} /> : field.kind === 'textarea' || field.kind === 'json' ? <textarea required={field.required} rows={field.kind === 'json' ? 5 : 4} value={String(values[field.name] ?? '')} onChange={(event) => update(field.name, event.target.value)} /> : field.kind === 'select' ? <select value={String(values[field.name] ?? '')} onChange={(event) => update(field.name, event.target.value)}>{field.options?.map((option) => <option value={option} key={option}>{option === 'published' ? 'Đã xuất bản' : option === 'draft' ? 'Bản nháp' : option === 'new' ? 'Mới' : option === 'contacting' ? 'Đang liên hệ' : option === 'consulted' ? 'Đã tư vấn' : option === 'completed' ? 'Hoàn tất' : option}</option>)}</select> : field.kind === 'relation' && field.relationResource ? <RelationField resource={field.relationResource} value={values[field.name]} onChange={(value) => update(field.name, value)} label={field.label} /> : isImagePathField(field.name) ? <ImagePathField value={String(values[field.name] ?? '')} onChange={(value) => update(field.name, value)} onBrowse={() => setImageField(field)} /> : <><input type={field.kind === 'number' ? 'number' : field.kind === 'datetime' ? 'datetime-local' : 'text'} required={field.required} maxLength={field.maxLength} value={String(values[field.name] ?? '')} autoComplete={isNewProduct && field.name === 'slug' ? 'off' : undefined} spellCheck={isNewProduct && field.name === 'slug' ? false : undefined} placeholder={isNewProduct && field.name === 'slug' ? 'Tự động tạo từ tên sản phẩm' : undefined} onChange={(event) => update(field.name, event.target.value)} />{isNewProduct && field.name === 'slug' && <small className="admin-field-hint">Tự động điền từ tên sản phẩm, bạn vẫn có thể chỉnh sửa lại.</small>}</>}</FieldWrapper>{moduleKey === 'products' && field.name === 'main_image_path' && <div className="admin-field wide"><span>Ảnh bổ sung</span><ProductGalleryField value={galleryImages} onChange={setGalleryImages} onBrowse={() => setGalleryPickerOpen(true)} /></div>}</Fragment> })}</div>{imageField && <ImageLibraryDialog onClose={() => setImageField(null)} onSelect={(path) => { update(imageField.name, path); setImageField(null) }} role={role} />}{galleryPickerOpen && <ImageLibraryDialog onClose={() => setGalleryPickerOpen(false)} role={role} multiple initialSelectedPaths={galleryImages} onSelectMultiple={setGalleryImages} />}{error && <p className="admin-form-error" role="alert">{error}</p>}<footer><button type="button" className="admin-secondary" onClick={onClose}>Hủy</button><button className="admin-primary" type="submit" disabled={saving || !allowed}>{saving ? 'Đang lưu...' : <><Check size={16} /> Lưu thay đổi</>}</button></footer></form></section></div>
}

function FeatureListField({ label, value, onChange }: { label: string; value: string[]; onChange: (value: string[]) => void }) {
  return <div className="admin-feature-list">
    <p>Mỗi ô là một điểm nổi bật riêng. Sắp xếp theo thứ tự muốn hiển thị trên website.</p>
    {value.length ? value.map((feature, index) => <div className="admin-feature-row" key={index}>
      <input aria-label={`${label} ${index + 1}`} type="text" maxLength={500} value={feature} onChange={(event) => onChange(value.map((current, itemIndex) => itemIndex === index ? event.target.value : current))} placeholder={`Điểm nổi bật ${index + 1}`} />
      <button type="button" className="admin-secondary" onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Xóa điểm nổi bật ${index + 1}`}><Trash2 size={15} /></button>
    </div>) : <span className="admin-feature-empty">Chưa có điểm nổi bật nào.</span>}
    <button type="button" className="admin-secondary admin-feature-add" onClick={() => onChange([...value, ''])}><Plus size={15} /> Thêm điểm nổi bật</button>
  </div>
}

function RelationField({ resource, value, onChange, label }: { resource: string; value: unknown; onChange: (value: string) => void; label: string }) {
  const { data, isLoading, error } = useSWR<{ items?: Array<{ id: string; label: string }>; error?: string }>(`/api/admin/options?resource=${encodeURIComponent(resource)}`, fetcher, { revalidateOnFocus: false })
  const selectedValue = String(value ?? '')
  const options = data?.items ?? []
  const hasCurrentOption = options.some((option) => option.id === selectedValue)

  return <>
    <select aria-label={label} value={selectedValue} onChange={(event) => onChange(event.target.value)} disabled={isLoading || Boolean(error)}>
      <option value="">{isLoading ? 'Đang tải danh sách...' : '— Chọn mục —'}</option>
      {selectedValue && !hasCurrentOption && <option value={selectedValue}>Đang liên kết: {selectedValue}</option>}
      {options.map((option) => <option value={option.id} key={option.id}>{option.label}</option>)}
    </select>
    {error && <small className="admin-field-hint" role="status">Không tải được danh sách. Hãy thử đóng rồi mở lại biểu mẫu.</small>}
  </>
}

function ProductTypeField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { data, isLoading, error } = useSWR<{ items?: Array<{ id: string; label: string }>; error?: string }>(`/api/admin/options?resource=product_types`, fetcher, { revalidateOnFocus: false })
  const options = data?.items ?? []

  return <label className="admin-field">
    <span>Loại sản phẩm <i>*</i></span>
    <select aria-label="Loại sản phẩm" required value={value} onChange={(event) => onChange(event.target.value)} disabled={isLoading || Boolean(error)}>
      <option value="">{isLoading ? 'Đang tải loại sản phẩm...' : '— Chọn loại sản phẩm —'}</option>
      {options.map((option) => <option value={option.id} key={option.id}>{option.label}</option>)}
    </select>
    <small className="admin-field-hint" role={error || !isLoading && options.length === 0 ? 'status' : undefined}>
      {error ? 'Không tải được danh sách loại sản phẩm. Hãy thử đóng rồi mở lại biểu mẫu.' : !isLoading && options.length === 0 ? 'Chưa có loại sản phẩm. Hãy tạo danh mục con bên dưới một danh mục gốc trước.' : 'Chọn nhóm sản phẩm phù hợp để hiển thị và so sánh chính xác.'}
    </small>
  </label>
}

function isImagePathField(name: string) { return /(?:image|logo|cover|main_image|file)_path$/i.test(name) }

function ProductGalleryField({ value, onChange, onBrowse }: { value: string[]; onChange: (value: string[]) => void; onBrowse: () => void }) {
  return <div className="admin-product-gallery">
    <p>Ảnh đại diện vẫn được giữ riêng. Ảnh bổ sung hiển thị theo thứ tự đã chọn; tối đa 40 ảnh.</p>
    {value.length > 0 && <div className="admin-product-gallery-list">{value.map((path, index) => <div className="admin-product-gallery-item" key={`${path}-${index}`}>
      <img src={mediaUrl(path)} alt={`Ảnh bổ sung ${index + 1}`} />
      <span>Ảnh {index + 1}</span>
      <button type="button" onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Xóa ảnh bổ sung ${index + 1}`}><X size={14} /></button>
    </div>)}</div>}
    <button type="button" className="admin-secondary admin-product-gallery-add" onClick={onBrowse}><ImagePlus size={15} /> Chọn nhiều ảnh</button>
  </div>
}

function ImagePathField({ value, onChange, onBrowse }: { value: string; onChange: (value: string) => void; onBrowse: () => void }) {
  return <div className="admin-image-path"><div><input type="text" value={value} maxLength={1000} onChange={(event) => onChange(event.target.value)} placeholder="Nhập đường dẫn hoặc chọn ảnh" /><button type="button" className="admin-secondary" onClick={onBrowse}><ImagePlus size={15} /> Chọn ảnh</button></div>{value && <img src={mediaUrl(value)} alt="Xem trước ảnh đã chọn" />}</div>
}

function ImageLibraryDialog({ onClose, onSelect, role, multiple = false, initialSelectedPaths = [], onSelectMultiple }: { onClose: () => void; onSelect?: (path: string) => void; role: string; multiple?: boolean; initialSelectedPaths?: string[]; onSelectMultiple?: (paths: string[]) => void }) {
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [selectedPaths, setSelectedPaths] = useState(initialSelectedPaths)
  const { data, isLoading, mutate: refresh } = useSWR<{ items?: RecordItem[]; error?: string }>(`/api/admin/media_assets?q=${encodeURIComponent(query)}`, fetcher, { revalidateOnFocus: false })
  const imageAssets = (data?.items ?? []).filter((asset) => String(asset.mime_type ?? '').startsWith('image/'))

  function chooseImage(path: string) {
    if (multiple) {
      setSelectedPaths((current) => current.includes(path) ? current.filter((item) => item !== path) : [...current, path])
      return
    }
    onSelect?.(path)
  }

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true); setError('')
    try {
      const body = new FormData(); body.append('files', file)
      const response = await fetch('/api/admin/media/upload', { method: 'POST', body })
      const result = await response.json()
      if (!response.ok || !result.paths?.[0]) { setError(result.error ?? 'Không thể tải ảnh lên.'); return }
      const path = String(result.paths[0])
      await refresh()
      if (multiple) setSelectedPaths((current) => current.includes(path) ? current : [...current, path])
      else onSelect?.(path)
    } catch { setError('Không thể kết nối đến máy chủ. Vui lòng thử lại.') } finally { setBusy(false) }
  }

  return <div className="admin-modal-backdrop admin-library-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="admin-editor-modal admin-library-modal" role="dialog" aria-modal="true" aria-labelledby="image-library-title">
      <header><div><p className="admin-eyebrow">THƯ VIỆN PHÚ CHÂU HOME</p><h2 id="image-library-title">{multiple ? 'Chọn ảnh bổ sung' : 'Chọn ảnh đại diện'}</h2></div><button type="button" onClick={onClose} aria-label="Đóng"><X size={19} /></button></header>
      <div className="admin-library-toolbar"><label htmlFor="image-library-search">Tìm ảnh</label><input id="image-library-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên tệp" />{role !== 'editor' && <label className={`admin-secondary admin-library-upload ${busy ? 'is-busy' : ''}`}>{busy ? 'Đang tải...' : <><ImagePlus size={15} /> Tải ảnh mới</>}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={upload} /></label>}</div>
      {error && <p className="admin-form-error" role="alert">{error}</p>}
      <div className="admin-library-grid" aria-live="polite">{isLoading ? <p>Đang tải thư viện...</p> : data?.error ? <p>Không thể tải thư viện ảnh.</p> : imageAssets.length ? imageAssets.map((asset) => {
        const path = String(asset.file_path)
        const selected = selectedPaths.includes(path)
        return <button type="button" className={`admin-library-item ${selected && multiple ? 'is-selected' : ''}`} key={String(asset.id)} aria-pressed={multiple ? selected : undefined} onClick={() => chooseImage(path)}><img src={mediaUrl(path)} alt={String(asset.alt_text ?? asset.file_name ?? 'Ảnh thư viện')} /><span>{selected && multiple ? 'Đã chọn · ' : ''}{String(asset.file_name ?? path)}</span></button>
      }) : <p>Chưa có ảnh phù hợp. Hãy tải ảnh mới hoặc thử từ khóa khác.</p>}</div>
      <footer><button type="button" className="admin-secondary" onClick={onClose}>Đóng</button>{multiple && <button type="button" className="admin-primary" disabled={!selectedPaths.length} onClick={() => { onSelectMultiple?.(selectedPaths); onClose() }}>Thêm {selectedPaths.length} ảnh</button>}</footer>
    </section>
  </div>
}

function MediaUpload({ onUploaded }: { onUploaded: () => void }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState('')
  async function uploadFiles(files: File[]) { if (!files.length) return; setBusy(true); setMessage(''); const body = new FormData(); files.forEach((file) => body.append('files', file)); const response = await fetch('/api/admin/media/upload', { method: 'POST', body }); const result = await response.json(); setMessage(response.ok ? `${result.count} tệp đã được thêm vào thư viện.` : result.error ?? 'Không thể tải tệp lên.'); setBusy(false); if (response.ok) onUploaded() }
  async function upload(event: React.ChangeEvent<HTMLInputElement>) { await uploadFiles(Array.from(event.target.files ?? [])); event.target.value = '' }
  return <div className="admin-upload" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void uploadFiles(Array.from(event.dataTransfer.files)) }}><div><ImagePlus size={18} /><span><strong>Thêm ảnh hoặc video vào thư viện</strong><small>JPG, PNG, WebP, AVIF đến 5 MB · MP4/WebM đến 25 MB · tối đa 10 tệp/lần</small></span></div><label className="admin-secondary">{busy ? 'Đang tải...' : 'Chọn tệp'}<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" disabled={busy} onChange={upload} /></label>{message && <p role="status">{message}</p>}</div>
}

function TeamPanel({ role }: { role: string }) {
  const { data, mutate: refresh } = useSWR('/api/admin/team', fetcher, { revalidateOnFocus: false })
  const [email, setEmail] = useState(''); const [memberRole, setMemberRole] = useState('editor'); const [busy, setBusy] = useState(false); const [message, setMessage] = useState('')
  async function invite(event: React.FormEvent) { event.preventDefault(); setBusy(true); const response = await fetch('/api/admin/team', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, role: memberRole }) }); const result = await response.json(); setMessage(response.ok ? 'Đã gửi lời mời quản trị.' : result.error ?? 'Không thể gửi lời mời.'); if (response.ok) { setEmail(''); await refresh() } setBusy(false) }
  async function updateMember(userId: string, values: Record<string, unknown>) { const response = await fetch('/api/admin/team', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId, ...values }) }); const result = await response.json(); setMessage(response.ok ? 'Đã cập nhật quyền thành viên.' : result.error ?? 'Không thể cập nhật thành viên.'); if (response.ok) await refresh() }
  return <><div className="admin-page-heading"><div><p className="admin-eyebrow">QUYỀN TRUY CẬP</p><h1>Quản trị viên</h1><p>Quản lý người có thể cập nhật nội dung website.</p></div></div><div className="admin-team-layout"><section className="admin-team-card"><h2>Thành viên hiện tại</h2><p>Các quyền được kiểm tra trên máy chủ cho từng yêu cầu.</p>{(data?.items ?? []).map((member: RecordItem) => <div className="admin-team-member" key={String(member.user_id)}><span><CircleUserRound size={19} /></span><div><strong>{String(member.email ?? member.user_id)}</strong><small>{member.is_active ? 'Đang hoạt động' : 'Đã vô hiệu hóa'}</small></div>{role === 'owner' ? <select aria-label={`Vai trò ${String(member.email ?? '')}`} value={String(member.role)} onChange={(event) => updateMember(String(member.user_id), { role: event.target.value })}><option value="owner">Chủ sở hữu</option><option value="admin">Quản trị viên</option><option value="editor">Biên tập viên</option></select> : <b>{String(member.role)}</b>}<button className="admin-member-toggle" onClick={() => updateMember(String(member.user_id), { is_active: !member.is_active })}>{member.is_active ? 'Tắt' : 'Bật'}</button></div>)}{data?.error && <p className="admin-form-error">{data.error}</p>}{!data?.items?.length && !data?.error && <p>Chưa có quản trị viên.</p>}</section><section className="admin-team-card"><h2>Mời thành viên</h2><p>Chỉ email đã được xác thực mới có thể đăng nhập.</p><form onSubmit={invite} className="admin-team-form"><label>Email<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>Vai trò<select value={memberRole} onChange={(event) => setMemberRole(event.target.value)}><option value="editor">Biên tập viên</option>{role === 'owner' && <><option value="admin">Quản trị viên</option><option value="owner">Chủ sở hữu</option></>}</select></label><button className="admin-primary" disabled={busy}><Plus size={15} /> {busy ? 'Đang gửi...' : 'Gửi lời mời'}</button>{message && <p role="status">{message}</p>}</form></section></div></>
}

function mediaUrl(path: string) { return createClient().storage.from('phu-chau-media').getPublicUrl(path).data.publicUrl }
function formatDate(value: unknown) { if (!value) return 'Chưa có ngày cập nhật'; const date = new Date(String(value)); return Number.isNaN(date.getTime()) ? String(value) : `Cập nhật · ${date.toLocaleDateString('vi-VN')}` }

function VersionHistory({ moduleKey, id, onClose, onRestored }: { moduleKey: string; id: string; onClose: () => void; onRestored: () => Promise<void> }) {
  const endpoint = `/api/admin/versions?module=${encodeURIComponent(moduleKey)}&id=${encodeURIComponent(id)}`
  const { data, isLoading, mutate: refresh } = useSWR(endpoint, fetcher, { revalidateOnFocus: false })
  const [busy, setBusy] = useState(false); const [error, setError] = useState('')
  async function restore(versionId: string) {
    if (!window.confirm('Khôi phục nội dung theo phiên bản này? Thao tác hiện tại sẽ được lưu thành một phiên bản mới.')) return
    setBusy(true); setError('')
    const response = await fetch('/api/admin/versions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ module: moduleKey, id, versionId }) })
    const result = await response.json(); setBusy(false)
    if (!response.ok) { setError(result.error ?? 'Không thể khôi phục phiên bản.'); return }
    await onRestored()
  }
  const fields = adminModules.find((module) => module.key === moduleKey)?.fields ?? []
  return <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="admin-editor-modal admin-history-modal" role="dialog" aria-modal="true" aria-labelledby="history-title"><header><div><p className="admin-eyebrow">LỊCH SỬ THAY ĐỔI</p><h2 id="history-title">Phiên bản nội dung</h2></div><button onClick={onClose} aria-label="Đóng"><X size={19} /></button></header><div className="admin-history-list">{isLoading ? <p>Đang tải lịch sử...</p> : data?.error ? <p>{data.error}</p> : data?.items?.length ? data.items.map((version: RecordItem) => { const before = version.details && typeof version.details === 'object' ? (version.details as Record<string, unknown>).before as Record<string, unknown> | undefined : undefined; const after = version.details && typeof version.details === 'object' ? (version.details as Record<string, unknown>).after as Record<string, unknown> | undefined : undefined; const changes = before && after ? fields.filter((field) => JSON.stringify(before[field.name]) !== JSON.stringify(after[field.name])).map((field) => field.label) : []; return <article key={String(version.id)}><div><strong>{version.action === 'restore' ? 'Đã khôi phục phiên bản' : 'Cập nhật nội dung'}</strong><small>{new Date(String(version.created_at)).toLocaleString('vi-VN')}</small>{changes.length > 0 && <span>Thay đổi: {changes.join(', ')}</span>}</div><button className="admin-secondary" disabled={busy || !before} onClick={() => restore(String(version.id))}>{busy ? 'Đang khôi phục...' : 'Khôi phục'}</button></article> }) : <p>Chưa có phiên bản lưu. Các thay đổi tiếp theo sẽ xuất hiện tại đây.</p>}{error && <p className="admin-form-error">{error}</p>}</div><footer><button className="admin-secondary" onClick={() => refresh()}>Tải lại</button><button className="admin-primary" onClick={onClose}>Đóng</button></footer></section></div>
}
