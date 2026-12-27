'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { type CardVariant } from './AddToCartButton'
import QuickViewModal from './QuickViewModal'

// Tells the browser how wide a card really is, so it downloads a matching image.
// Without this it assumes full screen width and pulls images several times too big,
// which burns through Vercel's image cache read quota. Matches the 2/3/4-column grid.
export const CARD_SIZES = '(max-width: 639px) calc(50vw - 36px), (max-width: 1023px) 30vw, 320px'

interface ProductCardProps {
  handle: string
  title: string
  price: number
  imageUrl: string | null
  imageAlt: string | null
  productId: string
  variants: CardVariant[]
  tags: string[]
  priority?: boolean
  sizes?: string // override when the card sits in a different grid
}

export default function ProductCard({
  handle,
  title,
  price,
  imageUrl,
  imageAlt,
  productId,
  variants,
  tags,
  priority = false,
  sizes = CARD_SIZES,
}: ProductCardProps) {
  // Links here don't prefetch: a grid of cards would request every product page in view
  const href = `/products/${handle}`
  const [quickViewOpen, setQuickViewOpen] = useState(false)

  const imgScale = tags.includes('sticker') && !tags.includes('sticker-pack')
    ? 0.7
    : tags.includes('print') && !tags.includes('mini-print')
    ? 1.12
    : 1

  return (
    <div className="group" style={{ color: 'var(--foreground)' }}>

      <div
        onContextMenu={(e) => e.preventDefault()}
        style={{
          position: 'relative',
          borderRadius: '0.75rem',
          overflow: 'hidden',
          aspectRatio: '1 / 1',
          background: tags.includes('sticker') && !tags.includes('sticker-pack') ? '#ffffff' : 'var(--muted)',
        }}
      >
        <Link
          href={href}
          prefetch={false}
          className="no-underline"
          style={{ position: 'absolute', inset: 0, display: 'block', zIndex: 1 }}
          tabIndex={-1}
          aria-hidden
          onFocus={(e) => e.currentTarget.blur()}
        />

        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={imageAlt ?? title}
            fill
            sizes={sizes}
            priority={priority}
            className="group-hover:scale-105"
            style={{ objectFit: 'cover', transition: 'transform 0.4s ease', transform: `scale(${imgScale})` }}
          />
        ) : (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: 0.3,
              fontSize: '2rem',
              pointerEvents: 'none',
            }}
          >
            🚀
          </div>
        )}

        {variants.length > 0 && variants.every((v) => v.soldOut) && (
          <span
            style={{
              position: 'absolute',
              top: '0.625rem',
              left: '0.625rem',
              zIndex: 1,
              padding: '0.3rem 0.6rem',
              borderRadius: '0.375rem',
              background: 'var(--foreground)',
              color: 'var(--background)',
              fontSize: '0.7rem',
              fontWeight: 600,
              lineHeight: 1,
              pointerEvents: 'none',
            }}
          >
            Sold out
          </span>
        )}

        {/* Quick View button — revealed on hover */}
        {variants.length > 0 && (
          <div
            className="hidden sm:flex opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              alignItems: 'flex-end',
              justifyContent: 'center',
              paddingBottom: '0.75rem',
              pointerEvents: 'none',
            }}
          >
            <button
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setQuickViewOpen(true)
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.375rem',
                padding: '0.45rem 0.9rem',
                borderRadius: '0.625rem',
                pointerEvents: 'auto',
                border: '1px solid rgba(255,255,255,0.4)',
                background: 'rgba(250, 249, 246, 0.9)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                color: 'var(--foreground)',
                fontSize: '0.72rem',
                fontWeight: 600,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                transition: 'background 0.15s, transform 0.15s',
                boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(250, 249, 246, 1)'
                e.currentTarget.style.transform = 'scale(1.03)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(250, 249, 246, 0.9)'
                e.currentTarget.style.transform = 'scale(1)'
              }}
            >
              <EyeIcon />
              Quick view
            </button>
          </div>
        )}
      </div>

      {/* Info */}
      <Link
        href={href}
        prefetch={false}
        className="no-underline block"
        style={{ color: 'var(--foreground)', marginTop: '0.75rem' }}
      >
        <p
          style={{ fontSize: '0.875rem', fontWeight: 500, lineHeight: 1.3, margin: 0 }}
          className="group-hover:opacity-70 transition-opacity"
        >
          {title}
        </p>
        <p style={{ fontSize: '0.875rem', opacity: 0.6, margin: '0.2rem 0 0' }}>
          {variants.length > 1 ? `From $${price.toFixed(2)}` : `$${price.toFixed(2)}`}
        </p>
      </Link>

      <QuickViewModal
        isOpen={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
        handle={handle}
        title={title}
        price={price}
        imageUrl={imageUrl}
        imageAlt={imageAlt}
        productId={productId}
        variants={variants}
        tags={tags}
      />
    </div>
  )
}

function EyeIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="8" cy="8" rx="7" ry="4.5" />
      <circle cx="8" cy="8" r="2" fill="currentColor" stroke="none" />
    </svg>
  )
}
