'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type ProductImage = { src: string; alt: string }

type ProductGalleryProps = {
  images: ProductImage[]
  productName: string
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const selectedIndex = images.length ? activeIndex % images.length : 0
  const activeImage = images[selectedIndex]

  if (!activeImage) {
    return <div className="product-gallery product-gallery-empty"><span>PHÚ CHÂU HOME</span></div>
  }

  const showControls = images.length > 1
  const moveImage = (direction: -1 | 1) => {
    setActiveIndex((index) => (index + direction + images.length) % images.length)
  }

  return (
    <div
      className="product-gallery"
      role="region"
      aria-roledescription="carousel"
      aria-label={`Hình ảnh ${productName}`}
      tabIndex={showControls ? 0 : undefined}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') { event.preventDefault(); moveImage(-1) }
        if (event.key === 'ArrowRight') { event.preventDefault(); moveImage(1) }
      }}
    >
      <div className="product-gallery-stage">
        <Image src={activeImage.src} alt={activeImage.alt || productName} fill sizes="(max-width: 760px) 100vw, 55vw" unoptimized priority />
        {showControls && (
          <>
            <button className="product-gallery-arrow product-gallery-arrow-previous" type="button" aria-label="Xem ảnh trước" onClick={() => moveImage(-1)}>
              <ChevronLeft aria-hidden="true" />
            </button>
            <button className="product-gallery-arrow product-gallery-arrow-next" type="button" aria-label="Xem ảnh tiếp theo" onClick={() => moveImage(1)}>
              <ChevronRight aria-hidden="true" />
            </button>
            <span className="product-gallery-count" aria-live="polite">{selectedIndex + 1} / {images.length}</span>
          </>
        )}
      </div>
      {showControls && (
        <div className="product-gallery-thumbnails" role="group" aria-label="Chọn ảnh sản phẩm">
          {images.map((image, index) => (
            <button
              className="product-gallery-thumbnail"
              key={`${image.src}-${index}`}
              type="button"
              aria-label={`Xem ảnh ${index + 1}: ${image.alt || productName}`}
              aria-pressed={index === selectedIndex}
              onClick={() => setActiveIndex(index)}
            >
              <Image src={image.src} alt="" fill sizes="72px" unoptimized />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
