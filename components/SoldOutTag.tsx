import type { CSSProperties } from 'react'

/** The dark "Sold out" tag on product photos and sold-out options. Pass style to place and size it. */
export default function SoldOutTag({ style }: { style: CSSProperties }) {
  return (
    <span
      style={{
        position: 'absolute',
        zIndex: 1,
        padding: '0.3rem 0.6rem',
        borderRadius: '0.375rem',
        background: 'var(--foreground)',
        color: 'var(--background)',
        fontSize: '0.7rem',
        fontWeight: 600,
        lineHeight: 1,
        letterSpacing: 0,
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
        ...style,
      }}
    >
      Sold out
    </span>
  )
}

/** Sits on the top right corner of an option button. The button needs position: relative. */
export const ON_OPTION: CSSProperties = {
  top: '-0.7rem',
  right: '-0.5rem',
  padding: '0.2rem 0.4rem',
  borderRadius: '0.25rem',
  fontSize: '0.625rem',
}
