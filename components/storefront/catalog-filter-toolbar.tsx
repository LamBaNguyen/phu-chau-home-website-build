'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react'

export type CatalogFilterOption = { slug: string; name: string }
export type CatalogTypeGroup = { label: string | null; options: CatalogFilterOption[] }
export type CatalogActiveFilter = { key: string; label: string; removeHref: string }
export type CatalogFilterAttribute = { id: string; name: string; unit: string | null }

type Props = {
  action: string
  query: string
  sort: string
  brands: CatalogFilterOption[]
  brand: string
  typeGroups: CatalogTypeGroup[]
  typeValue: string
  newChecked: boolean
  featuredChecked: boolean
  attributes: CatalogFilterAttribute[]
  attributeValues: Record<string, string>
  activeFilters: CatalogActiveFilter[]
  clearHref: string
}

const sortOptions = [
  { value: 'recent', label: 'Mới nhất' },
  { value: 'name', label: 'Tên A–Z' },
  { value: 'price', label: 'Giá thấp đến cao' },
  { value: 'price-desc', label: 'Giá cao đến thấp' },
]

export function CatalogFilterToolbar({
  action,
  query,
  sort,
  brands,
  brand,
  typeGroups,
  typeValue,
  newChecked,
  featuredChecked,
  attributes,
  attributeValues,
  activeFilters,
  clearHref,
}: Props) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggleRef.current?.focus()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const closePanel = () => {
    setOpen(false)
    toggleRef.current?.focus()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    for (const element of Array.from(event.currentTarget.elements)) {
      if ((element instanceof HTMLInputElement || element instanceof HTMLSelectElement) && element.name && element.value === '') element.disabled = true
    }
  }

  return (
    <div className="catalog-toolbar" ref={containerRef}>
      <div className="catalog-toolbar-row">
        <button
          ref={toggleRef}
          type="button"
          className="catalog-filter-toggle"
          aria-expanded={open}
          aria-controls="catalog-filter-panel"
          onClick={() => setOpen((value) => !value)}
        >
          <SlidersHorizontal aria-hidden="true" />
          <span>Bộ lọc</span>
          {activeFilters.length > 0 && (
            <>
              <span className="catalog-filter-badge" aria-hidden="true">{activeFilters.length}</span>
              <span className="sr-only">({activeFilters.length} bộ lọc đang áp dụng)</span>
            </>
          )}
          <ChevronDown className="catalog-filter-chevron" aria-hidden="true" />
        </button>
        <form className="catalog-sort-form" action={action} method="get" onSubmit={handleSubmit}>
          {query && <input type="hidden" name="q" value={query} />}
          {brand && <input type="hidden" name="brand" value={brand} />}
          {typeValue && <input type="hidden" name="type" value={typeValue} />}
          {newChecked && <input type="hidden" name="new" value="1" />}
          {featuredChecked && <input type="hidden" name="featured" value="1" />}
          {Object.entries(attributeValues).map(([id, value]) => value ? <input key={id} type="hidden" name={`attr_${id}`} value={value} /> : null)}
          <label>
            Sắp xếp
            <select name="sort" defaultValue={sort} onChange={(event) => event.currentTarget.form?.requestSubmit()}>
              {sortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        </form>
      </div>
      {activeFilters.length > 0 && (
        <ul className="catalog-active-filters" aria-label="Bộ lọc đang áp dụng">
          {activeFilters.map((filter) => (
            <li key={filter.key}>
              <Link className="catalog-filter-chip" href={filter.removeHref} aria-label={`Bỏ lọc ${filter.label}`}>
                {filter.label}
                <X aria-hidden="true" />
              </Link>
            </li>
          ))}
          <li><Link className="catalog-filter-clear" href={clearHref}>Xóa tất cả</Link></li>
        </ul>
      )}
      {open && (
        <div className="catalog-filter-panel" id="catalog-filter-panel" role="region" aria-label="Bộ lọc sản phẩm">
          <div className="catalog-filter-panel-head">
            <strong>Bộ lọc sản phẩm</strong>
            <button type="button" className="catalog-filter-close" onClick={closePanel} aria-label="Đóng bộ lọc">
              <X aria-hidden="true" />
            </button>
          </div>
          <form className="catalog-filter-form" action={action} method="get" onSubmit={handleSubmit}>
            {query && <input type="hidden" name="q" value={query} />}
            {sort !== 'recent' && <input type="hidden" name="sort" value={sort} />}
            <label>
              Thương hiệu
              <select name="brand" defaultValue={brand}>
                <option value="">Tất cả thương hiệu</option>
                {brands.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
              </select>
            </label>
            <label>
              Loại sản phẩm
              <select name="type" defaultValue={typeValue}>
                <option value="">Tất cả loại</option>
                {typeGroups.map((group) => group.label
                  ? <optgroup key={group.label} label={group.label}>{group.options.map((option) => <option key={option.slug} value={option.slug}>{option.name}</option>)}</optgroup>
                  : group.options.map((option) => <option key={option.slug} value={option.slug}>{option.name}</option>))}
              </select>
            </label>
            <label className="catalog-new-filter"><input type="checkbox" name="new" value="1" defaultChecked={newChecked} /> Hàng mới về</label>
            <label className="catalog-new-filter"><input type="checkbox" name="featured" value="1" defaultChecked={featuredChecked} /> Hàng nổi bật</label>
            {attributes.length > 0 && (
              <details className="catalog-attribute-filter">
                <summary>Lọc theo thông số kỹ thuật</summary>
                <div>
                  {attributes.map((attribute) => (
                    <label key={attribute.id}>
                      {attribute.name}{attribute.unit ? ` (${attribute.unit})` : ''}
                      <input type="text" name={`attr_${attribute.id}`} maxLength={80} defaultValue={attributeValues[attribute.id] ?? ''} placeholder="Nhập giá trị chính xác" />
                    </label>
                  ))}
                </div>
              </details>
            )}
            <div className="catalog-filter-actions">
              <button className="button button-dark" type="submit">Áp dụng bộ lọc</button>
              {activeFilters.length > 0 && <Link className="catalog-filter-clear" href={clearHref}>Xóa tất cả</Link>}
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
