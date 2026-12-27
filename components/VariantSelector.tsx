'use client'

import { useState } from 'react'
import { useCart } from '@/lib/cart'
import { useVariantImage } from './VariantImageContext'
import { isInStock } from '@/lib/stock'
import SoldOutTag, { ON_OPTION } from './SoldOutTag'

interface Variant {
  id: string
  option1_name: string | null
  option1_value: string | null
  option2_name: string | null
  option2_value: string | null
  price: number
  compare_at_price: number | null
  inventory_quantity: number
  inventory_policy: string
  image_id?: string | null
  variantImageUrl?: string | null
}

interface VariantSelectorProps {
  variants: Variant[]
  hasVariants: boolean
  productId: string
  handle: string
  title: string
  imageUrl: string | null
  tags: string[]
}

export default function VariantSelector({
  variants,
  hasVariants,
  productId,
  handle,
  title,
  imageUrl,
  tags,
}: VariantSelectorProps) {
  const { addItem } = useCart()
  const { setJumpToId } = useVariantImage()
  const [added, setAdded] = useState(false)

  // Collect unique option values in order of first appearance
  const opt1ValuesRaw = [...new Set(variants.map(v => v.option1_value).filter(Boolean))] as string[]
  const opt2ValuesRaw = [...new Set(variants.map(v => v.option2_value).filter(Boolean))] as string[]

  // Put 8x10 before 11x14, Print (Unframed) before Framed Print (Framed)
  const SIZE_ORDER = ['8x10', '11x14']
  const FRAME_ORDER = ['Unframed', 'Framed']
  const opt1Values = [...opt1ValuesRaw].sort((a, b) => {
    const ai = SIZE_ORDER.indexOf(a), bi = SIZE_ORDER.indexOf(b)
    if (ai === -1 && bi === -1) return 0
    if (ai === -1) return 1
    if (bi === -1) return -1
    return ai - bi
  })
  const opt2Values = [...opt2ValuesRaw].sort((a, b) => {
    const ai = FRAME_ORDER.indexOf(a), bi = FRAME_ORDER.indexOf(b)
    if (ai === -1 && bi === -1) return 0
    if (ai === -1) return 1
    if (bi === -1) return -1
    return ai - bi
  })

  // Display labels for option2 values
  const OPT2_LABELS: Record<string, string> = {
    Unframed: 'Print',
    Framed: 'Framed Print',
  }

  const opt1Name = variants[0]?.option1_name ?? 'Option'
  const opt2Name = variants[0]?.option2_name ?? null
  const hasOption2 = opt2Values.length > 0 && !!opt2Name

  // Start on the first one in stock: prints before framed, small before large
  const inOrder = (hasOption2 ? opt2Values : [null]).flatMap(o2 =>
    variants
      .filter(v => !hasOption2 || v.option2_value === o2)
      .sort((a, b) => opt1Values.indexOf(a.option1_value!) - opt1Values.indexOf(b.option1_value!))
  )
  const [selected, setSelected] = useState(inOrder.find(isInStock) ?? inOrder[0] ?? variants[0])

  // Keep the other option if that pair is in stock. If not, switch to one that is.
  function select(field: 'option1_value' | 'option2_value', val: string) {
    const other = field === 'option1_value' ? 'option2_value' : 'option1_value'
    const matches = inOrder.filter(v => v[field] === val && isInStock(v))
    const match = matches.find(v => v[other] === selected[other]) ?? matches[0]
    if (!match) return
    setSelected(match)
    setJumpToId(match.image_id ?? null)
  }

  const price = Number(selected?.price ?? 0)
  const comparePrice = selected?.compare_at_price ? Number(selected.compare_at_price) : null
  const outOfStock = !selected || !isInStock(selected)

  // Build cart variant title: "8x10 / Framed", or just "8x10", or null for default
  const variantTitle = (() => {
    if (!selected || selected.option1_name === 'Title') return null
    const parts = [selected.option1_value, hasOption2 ? selected.option2_value : null]
      .filter(Boolean)
    return parts.length > 0 ? parts.join(' / ') : null
  })()

  function handleAddToCart() {
    if (!selected || outOfStock) return
    addItem({
      variantId: selected.id,
      productId,
      handle,
      title,
      variantTitle,
      price,
      imageUrl: selected.variantImageUrl ?? imageUrl,
      tags,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <div>
      {/* Price */}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: '0.75rem',
          marginBottom: hasVariants ? '1.75rem' : '2rem',
        }}
      >
        <span style={{ fontSize: '1.5rem', fontWeight: 500, letterSpacing: '-0.01em' }}>
          ${price.toFixed(2)}
        </span>
        {comparePrice && comparePrice > price && (
          <span style={{ fontSize: '1rem', opacity: 0.38, textDecoration: 'line-through' }}>
            ${comparePrice.toFixed(2)}
          </span>
        )}
      </div>

      {/* Option 1 (e.g. Size) */}
      {hasVariants && opt1Values.length > 0 && (
        <OptionGroup
          label={opt1Name}
          values={opt1Values}
          selected={selected?.option1_value ?? null}
          isAvailable={val => variants.some(v => v.option1_value === val && isInStock(v))}
          onSelect={val => select('option1_value', val)}
        />
      )}

      {/* Option 2 (e.g. Frame) */}
      {hasVariants && hasOption2 && opt2Name && (
        <OptionGroup
          label={opt2Name}
          values={opt2Values}
          labelMap={OPT2_LABELS}
          selected={selected?.option2_value ?? null}
          isAvailable={val => variants.some(v => v.option2_value === val && isInStock(v))}
          onSelect={val => select('option2_value', val)}
          hint={opt2Values.includes('Framed') ? 'Natural wood frame, ready to hang' : undefined}
        />
      )}

      {/* Add to Cart */}
      <button
        onClick={handleAddToCart}
        disabled={outOfStock}
        style={{
          padding: '0.6rem 1.5rem',
          borderRadius: '0.625rem',
          background: outOfStock
            ? 'var(--muted)'
            : added
            ? 'var(--foreground)'
            : 'var(--accent)',
          color: added && !outOfStock ? 'var(--background)' : 'var(--foreground)',
          fontSize: '0.875rem',
          fontWeight: 600,
          letterSpacing: '0.01em',
          border: outOfStock ? '1.5px solid var(--border)' : added ? 'none' : '1.5px solid var(--accent-border)',
          cursor: outOfStock ? 'not-allowed' : 'pointer',
          transition: 'background 0.2s, color 0.2s',
          fontFamily: 'var(--font-sans)',
        }}
      >
        {outOfStock ? 'Sold out' : added ? 'Added!' : 'Add to Cart'}
      </button>
    </div>
  )
}

function OptionGroup({
  label,
  values,
  labelMap,
  selected,
  isAvailable,
  onSelect,
  hint,
}: {
  label: string
  values: string[]
  labelMap?: Record<string, string>
  selected: string | null
  isAvailable: (val: string) => boolean
  onSelect: (val: string) => void
  hint?: string
}) {
  // When the whole product is sold out, the button below says so once
  const allSoldOut = !values.some(isAvailable)

  return (
    <div style={{ marginBottom: '1.75rem' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: '0.5rem',
          marginBottom: '0.95rem',
        }}
      >
        <p
          style={{
            fontSize: '0.7rem',
            fontWeight: 600,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            opacity: 0.45,
            margin: 0,
          }}
        >
          {label}
        </p>
        {hint && (
          <p style={{ fontSize: '0.75rem', opacity: 0.4, margin: 0 }}>
            {hint}
          </p>
        )}
      </div>
      <div style={{ display: 'flex', gap: '0.875rem 0.625rem', flexWrap: 'wrap' }}>
        {values.map((val) => {
          const isSelected = val === selected
          const available = isAvailable(val)
          return (
            <button
              key={val}
              onClick={() => available && onSelect(val)}
              disabled={!available}
              style={{
                padding: '0.5rem 1.1rem',
                borderRadius: '0.5rem',
                border: isSelected
                  ? '1.5px solid var(--foreground)'
                  : '1.5px solid var(--border)',
                background: isSelected ? 'var(--foreground)' : available ? 'transparent' : 'var(--muted)',
                color: isSelected ? 'var(--background)' : available ? 'var(--foreground)' : 'rgba(26, 26, 26, 0.55)',
                position: 'relative',
                fontSize: '0.875rem',
                fontWeight: 500,
                cursor: available ? 'pointer' : 'not-allowed',
                opacity: isSelected && !available ? 0.55 : 1,
                transition: 'all 0.15s',
                fontFamily: 'var(--font-sans)',
              }}
            >
              {labelMap?.[val] ?? val}
              {!available && !allSoldOut && <SoldOutTag style={ON_OPTION} />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
