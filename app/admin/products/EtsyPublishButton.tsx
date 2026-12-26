'use client'

import { useState, useTransition } from 'react'
import { getEtsyPublishOptions, publishProductToEtsy, unlinkEtsyListing } from '@/app/admin/etsy/actions'

type PublishOptions = Extract<Awaited<ReturnType<typeof getEtsyPublishOptions>>, { ok: true }>

// Etsy's name for this decade ends in the current year (2020_2026 when this was written)
const THIS_DECADE = `2020_${new Date().getFullYear()}`

const WHEN_MADE_OPTIONS = [
  { value: 'made_to_order', label: 'Made to order' },
  { value: THIS_DECADE, label: THIS_DECADE.replace('_', '–') },
  { value: '2010_2019', label: '2010–2019' },
]

export default function EtsyPublishButton({ productId, listingId }: { productId: string; listingId: string | null }) {
  const [isPending, startTransition] = useTransition()
  const [showForm, setShowForm] = useState(false)
  const [message, setMessage] = useState('')
  const [linkedId, setLinkedId] = useState(listingId)
  const [options, setOptions] = useState<PublishOptions | null>(null)

  const [shippingProfileId, setShippingProfileId] = useState('')
  const [returnPolicyId, setReturnPolicyId] = useState('')
  const [processingProfileId, setProcessingProfileId] = useState('')
  const [whenMade, setWhenMade] = useState('made_to_order')
  const [quantity, setQuantity] = useState('1')

  if (linkedId) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        {message && <span style={{ fontSize: '0.75rem', color: '#dc2626', maxWidth: 280 }}>{message}</span>}
        <a
          href={`https://www.etsy.com/listing/${linkedId}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ fontSize: '0.8rem', opacity: 0.5, textDecoration: 'none', color: 'inherit', whiteSpace: 'nowrap' }}
          className="hover:opacity-100"
        >
          On Etsy ↗
        </a>
        <button
          onClick={() => {
            if (!confirm('Unlink this product from Etsy? This only removes the link here. It won\'t delete the listing on Etsy.')) return
            startTransition(async () => {
              const result = await unlinkEtsyListing(productId)
              setMessage(result.ok ? '' : result.error)
              if (result.ok) setLinkedId(null)
            })
          }}
          disabled={isPending}
          title="Unlink from Etsy"
          style={{ fontSize: '0.7rem', opacity: 0.3, background: 'none', border: 'none', cursor: 'pointer', padding: '0 0.1rem', color: 'inherit' }}
          className="hover:opacity-80"
        >
          ×
        </button>
      </div>
    )
  }

  // The choices come from Etsy, so they're only loaded once the form is opened
  function handleToggle() {
    setShowForm(!showForm)
    if (showForm || options) return
    setMessage('')
    startTransition(async () => {
      const result = await getEtsyPublishOptions()
      if (!result.ok) return setMessage(result.error)
      setOptions(result)
      setShippingProfileId(String(result.shippingProfiles[0]?.shipping_profile_id ?? ''))
      setReturnPolicyId(String(result.returnPolicies[0]?.return_policy_id ?? ''))
      setProcessingProfileId(String(result.processingProfiles[0]?.readiness_state_id ?? ''))
      if (!result.shippingProfiles.length) setMessage('Add a shipping profile on Etsy first.')
      else if (!result.processingProfiles.length) setMessage('Add a processing profile on Etsy first.')
    })
  }

  const ready = !isPending && !!shippingProfileId && !!processingProfileId && Number(quantity) >= 1

  function handleSubmit() {
    setMessage('')
    startTransition(async () => {
      const result = await publishProductToEtsy(productId, {
        shipping_profile_id: Number(shippingProfileId),
        readiness_state_id: Number(processingProfileId),
        return_policy_id: returnPolicyId ? Number(returnPolicyId) : undefined,
        when_made: whenMade,
        untracked_quantity: Math.floor(Number(quantity)),
      })
      if (!result.ok) return setMessage(result.error)
      setLinkedId(String(result.listing_id))
      setShowForm(false)
      setMessage(result.warning ?? '')
    })
  }

  const labelStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.775rem' }
  const inputStyle: React.CSSProperties = {
    fontSize: '0.8rem',
    padding: '0.3rem 0.5rem',
    border: '1px solid var(--border)',
    borderRadius: 4,
    background: 'var(--background)',
    color: 'var(--foreground)',
    fontFamily: 'inherit',
    width: '100%',
  }

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={handleToggle}
        style={{
          fontSize: '0.8rem',
          padding: '0.35rem 0.75rem',
          border: '1px dashed var(--border)',
          borderRadius: 4,
          background: 'transparent',
          cursor: 'pointer',
          fontFamily: 'inherit',
          color: 'var(--foreground)',
          whiteSpace: 'nowrap',
        }}
      >
        + Publish to Etsy
      </button>

    {showForm && (
    <div style={{
      position: 'absolute',
      top: 'calc(100% + 8px)',
      right: 0,
      zIndex: 100,
      background: 'var(--background)',
      border: '1px solid var(--border)',
      borderRadius: 6,
      padding: '1rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem',
      width: 320,
      boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
    }}>
      <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 500 }}>Publish to Etsy as draft</p>

      {!options && isPending && <p style={{ margin: 0, fontSize: '0.775rem', opacity: 0.6 }}>Loading your Etsy settings…</p>}

      {options && (
        <>
          <label style={labelStyle}>
            Shipping profile
            <select value={shippingProfileId} onChange={(e) => setShippingProfileId(e.target.value)} style={inputStyle}>
              {options.shippingProfiles.map((p) => (
                <option key={p.shipping_profile_id} value={p.shipping_profile_id}>{p.title}</option>
              ))}
            </select>
          </label>

          <label style={labelStyle}>
            Processing time
            <select value={processingProfileId} onChange={(e) => setProcessingProfileId(e.target.value)} style={inputStyle}>
              {options.processingProfiles.map((p) => (
                <option key={p.readiness_state_id} value={p.readiness_state_id}>
                  {p.readiness_state === 'made_to_order' ? 'Made to order' : 'Ready to ship'}, {p.processing_days_display_label}
                </option>
              ))}
            </select>
          </label>

          {options.returnPolicies.length > 0 && (
            <label style={labelStyle}>
              Return policy
              <select value={returnPolicyId} onChange={(e) => setReturnPolicyId(e.target.value)} style={inputStyle}>
                {options.returnPolicies.map((p) => (
                  <option key={p.return_policy_id} value={p.return_policy_id}>
                    {p.accepts_returns ? 'Accepts returns' : 'No returns'} / {p.accepts_exchanges ? 'accepts exchanges' : 'no exchanges'}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label style={labelStyle}>
            When was it made?
            <select value={whenMade} onChange={(e) => setWhenMade(e.target.value)} style={inputStyle}>
              {WHEN_MADE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>

          <label style={labelStyle}>
            Etsy stock for each option that doesn&apos;t count stock here
            <input type="number" min={1} max={999} value={quantity} onChange={(e) => setQuantity(e.target.value)} style={inputStyle} />
          </label>
        </>
      )}

      {message && (
        <p style={{ margin: 0, fontSize: '0.775rem', color: '#dc2626' }}>{message}</p>
      )}

      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button
          onClick={handleSubmit}
          disabled={!ready}
          style={{
            fontSize: '0.8rem',
            padding: '0.4rem 0.875rem',
            border: '1px solid var(--border)',
            borderRadius: 4,
            background: 'transparent',
            cursor: ready ? 'pointer' : 'not-allowed',
            opacity: ready ? 1 : 0.4,
            fontFamily: 'inherit',
            color: 'var(--foreground)',
          }}
        >
          {isPending && options ? 'Creating…' : 'Create Etsy draft'}
        </button>
        <button
          onClick={() => setShowForm(false)}
          style={{
            fontSize: '0.8rem',
            padding: '0.4rem 0.5rem',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            opacity: 0.4,
            fontFamily: 'inherit',
            color: 'var(--foreground)',
          }}
        >
          Cancel
        </button>
      </div>
    </div>
    )}
    </div>
  )
}
