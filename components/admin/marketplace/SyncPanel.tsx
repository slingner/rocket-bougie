import Link from 'next/link'

// Shared by the sync boxes on the Etsy and Faire admin pages

export function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginTop: '1rem' }}>
      <p style={{ margin: 0, fontWeight: 500 }}>{title}</p>
      <ul style={list}>{children}</ul>
    </div>
  )
}

export function ProductLink({ id, title }: { id: string; title: string }) {
  return <Link href={`/admin/products/${id}`} style={{ color: 'inherit', fontWeight: 500 }}>{title}</Link>
}

export const panel: React.CSSProperties = {
  border: '1px solid var(--border)', borderRadius: 6, padding: '1rem', marginBottom: '1.5rem', fontSize: '0.85rem',
}

export const list: React.CSSProperties = {
  margin: '0.5rem 0 0.75rem', paddingLeft: '1.1rem', listStyle: 'disc', display: 'grid', gap: '0.4rem',
  maxHeight: 320, overflowY: 'auto',
}

export const button: React.CSSProperties = {
  fontSize: '0.8rem', padding: '0.35rem 0.75rem', border: '1px solid var(--border)', borderRadius: 4,
  background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', color: 'var(--foreground)',
}
