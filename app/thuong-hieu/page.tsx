import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { SiteHeader } from '@/components/storefront/site-header'
import { SiteFooter } from '@/components/storefront/site-footer'
import { brandLogoUrl, publicImageUrl } from '@/lib/catalog'
import { BrandIdentity } from '@/components/storefront/brand-identity'

export const metadata: Metadata = { title: 'Thương hiệu', description: 'Khám phá các thương hiệu được tuyển chọn tại Phú Châu Home.' }

export default async function BrandIndexPage() {
  const supabase = await createClient()
  const [{ data: brands }, { data: categories }, { data: setting }] = await Promise.all([
    supabase.from('brands').select('id,name,slug,logo_path,cover_path,description,country_of_origin,website').eq('is_published', true).order('name'),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).is('parent_id', null).order('sort_order'),
    supabase.from('site_settings').select('setting_value').eq('setting_key', 'contact').maybeSingle(),
  ])
  const phone = (setting?.setting_value as { phone?: string } | undefined)?.phone
  return <><SiteHeader categories={categories ?? []} phone={phone} /><main className="content-index shell"><div className="breadcrumb"><Link href="/">Trang chủ</Link><span>/</span><span>Thương hiệu</span></div><p className="eyebrow">ĐỐI TÁC PHÚ CHÂU HOME</p><h1>Những thương hiệu<br />được tin chọn.</h1><p className="content-index-intro">Thông tin thương hiệu được cập nhật trực tiếp từ đội ngũ Phú Châu Home.</p>{brands?.length ? <div className="brand-directory">{brands.map((brand) => <Link key={brand.id} href={`/thuong-hieu/${brand.slug}`} className="brand-directory-card">{brand.cover_path && <img className="brand-directory-cover" src={publicImageUrl(supabase, brand.cover_path) ?? ''} alt="" />}<BrandIdentity name={brand.name} logoUrl={brandLogoUrl(supabase, brand.logo_path, brand.website)} className="brand-directory-identity" /><span>{brand.country_of_origin || 'Đối tác tuyển chọn'}</span><p>{brand.description || 'Khám phá sản phẩm từ thương hiệu.'}</p></Link>)}</div> : <div className="catalog-empty"><h2>Danh sách thương hiệu đang được cập nhật</h2><p>Thông tin sẽ xuất hiện khi được thêm từ hệ thống quản trị.</p></div>}</main><SiteFooter phone={phone} /></>
}
