import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronRight, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { brandLogoUrl, publicImageUrl, siteAssetUrl, type Category, type Product } from '@/lib/catalog'
import { BrandIdentity } from '@/components/storefront/brand-identity'
import { ProductCard } from '@/components/storefront/product-card'
import { SiteHeader } from '@/components/storefront/site-header'
import { BrandLogo } from '@/components/storefront/brand-logo'
import { SiteFooter } from '@/components/storefront/site-footer'
import { InquiryForm } from '@/components/storefront/inquiry-form'
import { mapProductComparisonTypes } from '@/lib/product-comparison'

export const revalidate = 60

type HomeSection = { section_key: string; title: string; description: string | null; sort_order: number; is_active: boolean }
type HomePost = { title: string; slug: string; excerpt: string | null; cover_path: string | null; published_at: string | null }
type HomeProject = { title: string; slug: string; location: string | null; cover_path: string | null }

export default async function HomePage() {
  const supabase = await createClient()
  const now = new Date().toISOString()
  const [sectionResult, categoryResult, productResult, brandResult, postResult, projectResult, settingResult] = await Promise.all([
    supabase.from('home_sections').select('section_key,title,description,sort_order,is_active').eq('is_active', true).order('sort_order'),
    supabase.from('categories').select('id,parent_id,name,slug,description,image_path,sort_order').eq('is_published', true).order('sort_order'),
    supabase.from('products').select('id,name,slug,sku,short_description,main_image_path,price,brand_id,is_featured,is_new_arrival,is_best_selling,brands(name,slug)').eq('is_published', true).or('is_featured.eq.true,is_best_selling.eq.true').order('created_at', { ascending: false }).limit(4),
    supabase.from('brands').select('id,name,slug,logo_path,website').eq('is_published', true).order('name').limit(8),
    supabase.from('posts').select('title,slug,excerpt,cover_path,published_at').eq('status', 'published').or(`published_at.is.null,published_at.lte.${now}`).order('published_at', { ascending: false }).limit(3),
    supabase.from('projects').select('title,slug,location,cover_path').eq('status', 'published').order('completed_at', { ascending: false }).limit(3),
    supabase.from('site_settings').select('setting_key,setting_value').in('setting_key', ['contact']),
  ])

  const sections = sectionResult.data ?? []
  const sectionMap = new Map(sections.map((section) => [section.section_key, section]))
  const hasManagedSections = sections.length > 0
  const enabled = (key: string) => !hasManagedSections || Boolean(sectionMap.get(key))
  const getSection = (key: string, fallbackTitle: string, fallbackDescription: string) => ({
    title: sectionMap.get(key)?.title || fallbackTitle,
    description: sectionMap.get(key)?.description || fallbackDescription,
  })
  const categories = (categoryResult.data ?? []) as Category[]
  const rootCategories = categories.filter((category) => !category.parent_id)
  const products = (productResult.data ?? []) as Product[]
  const { data: productCategoryLinks } = products.length
    ? await supabase.from('product_categories').select('product_id,category_id').in('product_id', products.map((product) => product.id))
    : { data: [] }
  const comparisonTypesByProduct = mapProductComparisonTypes(categories, productCategoryLinks ?? [])
  const brands = brandResult.data ?? []
  const posts = (postResult.data ?? []) as HomePost[]
  const projects = (projectResult.data ?? []) as HomeProject[]
  const contact = (settingResult.data?.[0]?.setting_value ?? {}) as { phone?: string; zalo?: string }
  const hero: { title: string; description: string } = getSection('hero', 'Nhà đẹp bắt đầu từ\nnhững lựa chọn có chất', 'Thiết bị vệ sinh, nhà bếp và nội thất được tuyển chọn cho một cuộc sống hài hòa hơn.')
  const heroImage = siteAssetUrl('phu-chau-hero.png')

  return (
    <>
      <SiteHeader categories={rootCategories} phone={contact.phone} />
      <main>
        {enabled('hero') && <section className="hero-section">
          <Image className="hero-photo" src={heroImage} alt="Phòng tắm hiện đại với bồn tắm độc lập và bề mặt đá tự nhiên" fill priority sizes="100vw" />
          <div className="hero-shade" />
          <div className="shell hero-content">
            <p className="eyebrow eyebrow-light"><span /> PHÚ CHÂU HOME · CHỌN CHẤT LƯỢNG</p>
            <h1>{hero.title.split('\n').map((line, index) => <span key={line}>{line}{index === 0 && <br />}</span>)}</h1>
            <p className="hero-description">{hero.description}</p>
            <div className="hero-actions"><Link href="/san-pham" className="button button-light">Khám phá sản phẩm <ArrowUpRight aria-hidden="true" /></Link><Link href="/lien-he" className="text-link text-link-light">Tư vấn không gian <ArrowRight aria-hidden="true" /></Link></div>
            <div className="hero-note"><span className="hero-note-line" /><span>Tinh tế trong từng lựa chọn</span><ArrowDown aria-hidden="true" /></div>
          </div>
          <span className="hero-index" aria-hidden="true">01 / 04</span>
        </section>}

        <section className="trust-strip shell" aria-label="Cam kết dịch vụ">
          <p><span>01</span> Sản phẩm tuyển chọn</p><p><span>02</span> Tư vấn theo nhu cầu</p><p><span>03</span> Đồng hành sau mua</p>
        </section>

        {enabled('categories') && <section className="section shell category-section">
          <div className="section-heading"><div><p className="eyebrow">BỘ SƯU TẬP KHÔNG GIAN</p><h2>{getSection('categories', 'Khám phá theo không gian', 'Tìm cảm hứng cho từng góc nhỏ trong ngôi nhà.').title}</h2></div><Link className="section-link" href="/san-pham">Xem tất cả danh mục <ArrowRight aria-hidden="true" /></Link></div>
          <p className="section-intro">{getSection('categories', '', 'Tìm cảm hứng cho từng góc nhỏ trong ngôi nhà.').description}</p>
          {rootCategories.length > 0 ? <div className="category-grid">{rootCategories.map((category, index) => {
            const image = publicImageUrl(supabase, category.image_path) || heroImage
            return <Link className={`category-card category-card-${index + 1}`} href={`/danh-muc/${category.slug}`} key={category.id}>
              <Image src={image} alt={category.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw" unoptimized />
              <span className="category-card-shade" /><span className="category-card-content"><small>0{index + 1}</small><strong>{category.name}</strong><span>Khám phá <ArrowUpRight aria-hidden="true" /></span></span>
            </Link>
          })}</div> : <div className="empty-catalog"><span>Danh mục đang được cập nhật</span><p>Đội ngũ Phú Châu Home đang hoàn thiện bộ sưu tập cho bạn.</p></div>}
        </section>}

        {enabled('featured') && <section className="section featured-section"><div className="shell">
          <div className="section-heading"><div><p className="eyebrow">CHỌN LỌC BỞI PHÚ CHÂU</p><h2>{getSection('featured', 'Tuyển chọn nổi bật', 'Những lựa chọn được đội ngũ tuyển chọn cho không gian sống hiện đại.').title}</h2></div><Link className="section-link" href="/san-pham">Khám phá sản phẩm <ArrowRight aria-hidden="true" /></Link></div>
          <p className="section-intro">{getSection('featured', '', 'Những lựa chọn được đội ngũ tuyển chọn cho không gian sống hiện đại.').description}</p>
          {products.length > 0 ? <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} client={supabase} comparisonTypes={comparisonTypesByProduct.get(product.id) ?? []} />)}</div> : <div className="empty-featured"><BrandLogo className="empty-mark" alt="" /><div><strong>Bộ sưu tập đang được tuyển chọn</strong><p>Sản phẩm sẽ xuất hiện tại đây khi được cập nhật trong danh mục.</p></div><Link href="/san-pham">Xem toàn bộ danh mục <ArrowRight aria-hidden="true" /></Link></div>}
        </div></section>}

        <section className="editorial-section shell">
          <div className="editorial-copy"><p className="eyebrow">A HOME THAT FEELS LIKE YOU</p><h2>Mỗi căn nhà<br />có một câu chuyện.</h2><p>Chúng tôi tin những lựa chọn tốt bắt đầu bằng sự lắng nghe. Từ cảm hứng ban đầu đến từng chi tiết hoàn thiện, Phú Châu Home đồng hành để tạo nên một không gian mang dấu ấn riêng của bạn.</p><Link className="button button-dark" href="/gioi-thieu">Về Phú Châu Home <ArrowUpRight aria-hidden="true" /></Link></div>
          <div className="editorial-image"><Image src={heroImage} alt="Chi tiết bề mặt đá và ánh sáng trong không gian phòng tắm" fill sizes="(max-width: 768px) 100vw, 50vw" /><span>01 — KHÔNG GIAN SỐNG</span></div>
        </section>

        {enabled('brands') && brands.length > 0 && <section className="brand-section"><div className="shell"><div className="section-heading"><div><p className="eyebrow">ĐỐI TÁC THƯƠNG HIỆU</p><h2>{getSection('brands', 'Những thương hiệu được tin chọn', 'Khám phá thương hiệu đang có trong danh mục.').title}</h2></div><Link className="section-link" href="/thuong-hieu">Tất cả thương hiệu <ArrowRight aria-hidden="true" /></Link></div><div className="brand-list">{brands.map((brand) => <Link href={`/thuong-hieu/${brand.slug}`} key={brand.id}><BrandIdentity name={brand.name} logoUrl={brandLogoUrl(supabase, brand.logo_path, brand.website)} /><ChevronRight aria-hidden="true" /></Link>)}</div></div></section>}

        {enabled('projects') && projects.length > 0 && <section className="section shell projects-section"><div className="section-heading"><div><p className="eyebrow">DẤU ẤN KHÔNG GIAN</p><h2>{getSection('projects', 'Từ ý tưởng đến tổ ấm', 'Một vài công trình được chia sẻ bởi Phú Châu Home.').title}</h2></div><Link className="section-link" href="/du-an">Xem công trình <ArrowRight aria-hidden="true" /></Link></div><div className="story-grid">{projects.map((project, index) => <Link href={`/du-an/${project.slug}`} key={project.slug} className="story-card">{project.cover_path ? <Image src={publicImageUrl(supabase, project.cover_path)!} alt={project.title} fill sizes="(max-width: 640px) 100vw, 33vw" unoptimized /> : <Image src={heroImage} alt={project.title} fill sizes="(max-width: 640px) 100vw, 33vw" />}<span className="story-shade" /><span className="story-copy"><small>{project.location || `KHÔNG GIAN 0${index + 1}`}</small><strong>{project.title}</strong><span>Khám phá <ArrowUpRight aria-hidden="true" /></span></span></Link>)}</div></section>}

        {enabled('journal') && posts.length > 0 && <section className="section journal-section"><div className="shell"><div className="section-heading"><div><p className="eyebrow">GÓC CẢM HỨNG</p><h2>{getSection('journal', 'Ý tưởng cho ngôi nhà', 'Kiến thức và gợi ý được chia sẻ từ Phú Châu Home.').title}</h2></div><Link className="section-link" href="/cam-hung">Đọc thêm <ArrowRight aria-hidden="true" /></Link></div><div className="article-grid">{posts.map((post) => <Link href={`/cam-hung/${post.slug}`} key={post.slug} className="article-card">{post.cover_path ? <Image src={publicImageUrl(supabase, post.cover_path)!} alt={post.title} width={600} height={400} unoptimized /> : <div className="article-image-empty"><Sparkles aria-hidden="true" /></div>}<div><small>{post.published_at ? new Date(post.published_at).toLocaleDateString('vi-VN') : 'PHÚ CHÂU HOME'}</small><h3>{post.title}</h3><p>{post.excerpt}</p><span>Đọc bài viết <ArrowRight aria-hidden="true" /></span></div></Link>)}</div></div></section>}

        {enabled('contact') && <section className="contact-section"><div className="shell contact-layout"><div className="contact-copy"><p className="eyebrow eyebrow-light">CHÚNG TÔI LUÔN SẴN SÀNG LẮNG NGHE</p><h2>{getSection('contact', 'Cùng bạn chọn đúng', 'Để lại lời nhắn, đội ngũ tư vấn sẽ liên hệ cùng bạn.').title}</h2><p>{getSection('contact', '', 'Để lại lời nhắn, đội ngũ tư vấn sẽ liên hệ cùng bạn.').description}</p><div className="contact-promises"><span><Check aria-hidden="true" /> Tư vấn theo nhu cầu thực tế</span><span><Check aria-hidden="true" /> Không áp lực lựa chọn</span></div>{contact.zalo && <a className="zalo-link" href={contact.zalo} target="_blank" rel="noreferrer">Nhắn tin Zalo <ArrowUpRight aria-hidden="true" /></a>}</div><div className="contact-form-card"><div><small>PHÚ CHÂU HOME</small><h3>Để lại thông tin</h3></div><InquiryForm /></div></div></section>}
      </main>
      <SiteFooter phone={contact.phone} zalo={contact.zalo} />
    </>
  )
}
