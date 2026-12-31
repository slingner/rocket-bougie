// Drawn as SVG because phones turn characters like the ↗ arrow and the heart into emojis.

export function ArrowOutIcon() {
  return (
    <svg width="0.8em" height="0.8em" aria-hidden viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: '-0.05em' }}>
      <path d="M2.5 9.5l7-7M4 2.5h5.5V8" />
    </svg>
  )
}

export function HeartIcon() {
  return (
    <svg width="0.8em" height="0.8em" viewBox="0 0 24 24" fill="currentColor" role="img" aria-label="love" style={{ display: 'inline-block', verticalAlign: '-0.05em' }}>
      <path d="M12 21S2 14.5 2 8.2C2 5.2 4.3 3 7.1 3 9.1 3 10.9 4.1 12 5.8 13.1 4.1 14.9 3 16.9 3 19.7 3 22 5.2 22 8.2 22 14.5 12 21 12 21z" />
    </svg>
  )
}

export function LinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
    </svg>
  )
}
