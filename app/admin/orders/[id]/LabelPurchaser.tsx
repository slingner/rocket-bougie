'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { PARCEL_TYPES, isEnvelopeType, type Parcel, type DefaultParcel } from '@/lib/parcel'
import { ArrowOutIcon } from '@/components/Icons'

type ShippoRate = {
  object_id: string
  provider: string
  servicelevel: { name: string; token: string }
  amount: string
  currency: string
  estimated_days: number | null
  duration_terms: string | null
}

type PBRate = {
  id: string
  carrier: string
  serviceId: string
  parcelType: string
  carrierAccount: string
  serviceName: string
  totalCharge: number
  currency: string
  estimatedDays: string | null
  estimatedDelivery: string | null
}

type SelectedRate =
  | { source: 'shippo'; rateId: string; amount: number }
  | { source: 'pb'; carrier: string; serviceId: string; parcelType: string; carrierAccount: string; amount: number }
  | null

type Preset = {
  name: string
  lengthIn: number
  widthIn: number
  heightIn: number
  parcelType: string
}

// Form values are kept as strings so fields can be cleared while typing
type ParcelForm = {
  lb: string
  oz: string
  lengthIn: string
  widthIn: string
  heightIn: string
  parcelType: string
}

function toForm(p: Parcel): ParcelForm {
  const totalOz = Math.round(p.weightLb * 16 * 10) / 10
  return {
    lb: String(Math.floor(totalOz / 16)),
    oz: String(Math.round((totalOz % 16) * 10) / 10),
    lengthIn: String(p.lengthIn),
    widthIn: String(p.widthIn),
    heightIn: String(p.heightIn),
    parcelType: p.parcelType,
  }
}

function fromForm(f: ParcelForm): Parcel | null {
  const weightLb = (Number(f.lb || 0) * 16 + Number(f.oz || 0)) / 16
  const dims = [f.lengthIn, f.widthIn, f.heightIn].map(Number)
  if (!(weightLb > 0) || dims.some(n => !(n > 0))) return null
  return { weightLb, lengthIn: dims[0], widthIn: dims[1], heightIn: dims[2], parcelType: f.parcelType }
}

export default function LabelPurchaser({
  orderId,
  existingLabelUrl,
  existingTrackingNumber,
  defaultParcel,
  presets,
}: {
  orderId: string
  existingLabelUrl: string | null
  existingTrackingNumber: string | null
  defaultParcel: DefaultParcel
  presets: Preset[]
}) {
  const router = useRouter()
  const [form, setForm] = useState<ParcelForm>(() => toForm(defaultParcel))
  // The exact package the current rates were quoted for; sent with the purchase
  const [quotedParcel, setQuotedParcel] = useState<Parcel | null>(null)
  const [rebuying, setRebuying] = useState(false)
  const [shippoRates, setShippoRates] = useState<ShippoRate[]>([])
  const [pbRates, setPBRates] = useState<PBRate[]>([])
  const [selected, setSelected] = useState<SelectedRate>(null)
  const [loading, setLoading] = useState(false)
  const [purchasing, setPurchasing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shippoError, setShippoError] = useState<string | null>(null)
  const [pbError, setPBError] = useState<string | null>(null)
  const [purchased, setPurchased] = useState<{ labelUrl: string; trackingNumber: string } | null>(null)

  const isFlat = isEnvelopeType(form.parcelType)

  const labelUrl = purchased?.labelUrl ?? existingLabelUrl
  const trackingNumber = purchased?.trackingNumber ?? existingTrackingNumber
  const alreadyHasLabel = !!labelUrl
  const hasRates = shippoRates.length > 0 || pbRates.length > 0

  function clearRates() {
    setShippoRates([])
    setPBRates([])
    setQuotedParcel(null)
    setSelected(null)
  }

  // Any change to the package invalidates the rates shown
  function updateForm(changes: Partial<ParcelForm>) {
    setForm(f => ({ ...f, ...changes }))
    setError(null)
    clearRates()
  }

  function applyPreset(name: string) {
    const p = presets.find(x => x.name === name)
    if (!p) return
    updateForm({
      lengthIn: String(p.lengthIn),
      widthIn: String(p.widthIn),
      heightIn: String(p.heightIn),
      parcelType: p.parcelType,
    })
  }

  async function fetchRates(carrier: 'pb' | 'shippo' | 'both' = 'both') {
    const parcel = fromForm(form)
    if (!parcel) { setError('Enter a weight and all three dimensions'); return }
    setLoading(true)
    setError(null)
    setShippoError(null)
    setPBError(null)
    clearRates()
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/rates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ carrier, parcel }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Failed to get rates'); return }
      const pb: PBRate[] = data.pbRates ?? []
      const shippo: ShippoRate[] = data.shippoRates ?? []
      setPBRates(pb)
      setShippoRates(shippo)
      setQuotedParcel(parcel)
      setShippoError(data.shippoError ?? null)
      setPBError(data.pbError ?? null)
      // Auto-select cheapest PB rate if available, otherwise cheapest Shippo
      if (pb.length > 0) {
        const r = pb[0]
        setSelected({ source: 'pb', carrier: r.carrier, serviceId: r.serviceId, parcelType: r.parcelType, carrierAccount: r.carrierAccount, amount: r.totalCharge })
      } else if (shippo.length > 0) {
        const r = shippo[0]
        setSelected({ source: 'shippo', rateId: r.object_id, amount: Number(r.amount) })
      }
    } catch {
      setError('Failed to connect to shipping APIs')
    } finally {
      setLoading(false)
    }
  }

  async function buyLabel() {
    if (!selected || !quotedParcel) return
    setPurchasing(true)
    setError(null)
    try {
      let res: Response
      if (selected.source === 'pb') {
        res = await fetch(`/api/admin/orders/${orderId}/purchase-pb`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ carrier: selected.carrier, serviceId: selected.serviceId, parcelType: selected.parcelType, carrierAccount: selected.carrierAccount, parcel: quotedParcel }),
        })
      } else {
        res = await fetch(`/api/admin/orders/${orderId}/purchase`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rateId: selected.rateId }),
        })
      }
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Purchase failed'); return }
      setPurchased({ labelUrl: data.labelUrl, trackingNumber: data.trackingNumber })
      setRebuying(false)
      router.refresh()
    } catch {
      setError('Purchase failed')
    } finally {
      setPurchasing(false)
    }
  }

  function selectPB(rate: PBRate) {
    setSelected({ source: 'pb', carrier: rate.carrier, serviceId: rate.serviceId, parcelType: rate.parcelType, carrierAccount: rate.carrierAccount, amount: rate.totalCharge })
  }

  function selectShippo(rate: ShippoRate) {
    setSelected({ source: 'shippo', rateId: rate.object_id, amount: Number(rate.amount) })
  }

  function isSelectedPB(rate: PBRate) {
    return selected?.source === 'pb' && selected.serviceId === rate.serviceId && selected.carrier === rate.carrier
  }

  function isSelectedShippo(rate: ShippoRate) {
    return selected?.source === 'shippo' && selected.rateId === rate.object_id
  }

  const sectionStyle: React.CSSProperties = {
    background: 'var(--muted)',
    borderRadius: '0.875rem',
    padding: '1.25rem 1.5rem',
  }

  const btnStyle = (variant: 'primary' | 'ghost' = 'primary'): React.CSSProperties => ({
    padding: '0.55rem 1.25rem',
    borderRadius: '0.5rem',
    border: variant === 'ghost' ? '1px solid var(--border)' : 'none',
    background: variant === 'primary' ? 'var(--foreground)' : 'transparent',
    color: variant === 'primary' ? 'var(--background)' : 'var(--foreground)',
    fontSize: '0.875rem',
    fontWeight: 600,
    fontFamily: 'inherit',
    cursor: 'pointer',
  })

  const rateRowStyle = (active: boolean): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem 1rem',
    borderRadius: '0.5rem',
    border: `1px solid ${active ? 'var(--foreground)' : 'var(--border)'}`,
    background: active ? 'var(--background)' : 'transparent',
    cursor: 'pointer',
  })

  const providerLabel = (text: string, bg: string): React.ReactNode => (
    <span style={{
      display: 'inline-block',
      padding: '0.1rem 0.45rem',
      borderRadius: '100px',
      background: bg,
      color: '#fff',
      fontSize: '0.65rem',
      fontWeight: 700,
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
      marginLeft: '0.4rem',
      verticalAlign: 'middle',
    }}>{text}</span>
  )

  const fieldStyle: React.CSSProperties = {
    padding: '0.35rem 0.5rem',
    borderRadius: '0.375rem',
    border: '1px solid var(--border)',
    background: 'var(--background)',
    color: 'var(--foreground)',
    fontSize: '0.8rem',
    fontFamily: 'inherit',
    width: '4.5rem',
  }

  const numberField = (label: string, unit: string, value: string, onChange: (v: string) => void): React.ReactNode => (
    <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
      <span style={{ opacity: 0.6 }}>{label}{label === unit ? '' : ` (${unit})`}</span>
      <input type="number" min="0" step="any" value={value} onChange={e => onChange(e.target.value)} style={fieldStyle} />
    </label>
  )

  const sectionHeading = (label: string): React.ReactNode => (
    <p style={{ margin: '0 0 0.6rem', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', opacity: 0.45 }}>
      {label}
    </p>
  )

  return (
    <section style={{ marginTop: '1.5rem' }}>
      <h2 style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', opacity: 0.4, margin: '0 0 0.75rem' }}>
        Shipping Label
      </h2>

      <div style={sectionStyle}>

        {/* Already has a label */}
        {alreadyHasLabel && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <p style={{ margin: 0, fontWeight: 600, fontSize: '0.9rem' }}>Label purchased</p>
              {trackingNumber && (
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', opacity: 0.6, fontFamily: 'monospace' }}>
                  {trackingNumber}
                </p>
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <a
                href={labelUrl!}
                target="_blank"
                rel="noreferrer"
                style={{ ...btnStyle('primary'), textDecoration: 'none', display: 'inline-block' }}
              >
                Open Label PDF <ArrowOutIcon />
              </a>
              {!purchased && !rebuying && (
                <button style={btnStyle('ghost')} onClick={() => setRebuying(true)}>Buy New Label</button>
              )}
            </div>
          </div>
        )}

        {/* Package editor + rate buttons */}
        {!purchased && (!alreadyHasLabel || rebuying) && (
          <div style={{ marginTop: alreadyHasLabel ? '1.25rem' : 0 }}>
            <div style={{
              background: defaultParcel.usingFallback || defaultParcel.anyUnassigned ? '#fef9c3' : 'var(--background)',
              border: `1px solid ${defaultParcel.usingFallback || defaultParcel.anyUnassigned ? '#fde047' : 'var(--border)'}`,
              borderRadius: '0.5rem',
              padding: '0.75rem 1rem',
              marginBottom: '1rem',
              fontSize: '0.8rem',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
                <p style={{ margin: 0, fontWeight: 600 }}>Package</p>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <select
                    aria-label="Use a saved size"
                    value=""
                    disabled={loading}
                    onChange={e => applyPreset(e.target.value)}
                    style={{ ...fieldStyle, width: 'auto' }}
                  >
                    <option value="">Use a saved size…</option>
                    {presets.map(p => (
                      <option key={p.name} value={p.name}>
                        {p.name} ({p.lengthIn}×{p.widthIn}×{p.heightIn}″)
                      </option>
                    ))}
                  </select>
                  <button type="button" style={{ ...btnStyle('ghost'), padding: '0.35rem 0.75rem', fontSize: '0.75rem' }} disabled={loading} onClick={() => updateForm(toForm(defaultParcel))}>
                    Reset
                  </button>
                </div>
              </div>

              <fieldset disabled={loading} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'flex-end', border: 'none', padding: 0, margin: 0 }}>
                {numberField('lb', 'lb', form.lb, v => updateForm({ lb: v }))}
                {numberField('oz', 'oz', form.oz, v => updateForm({ oz: v }))}
                <span style={{ width: '0.5rem' }} />
                {numberField('Length', 'in', form.lengthIn, v => updateForm({ lengthIn: v }))}
                {numberField('Width', 'in', form.widthIn, v => updateForm({ widthIn: v }))}
                {numberField('Height', 'in', form.heightIn, v => updateForm({ heightIn: v }))}
                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  <span style={{ opacity: 0.6 }}>Type</span>
                  <select value={form.parcelType} onChange={e => updateForm({ parcelType: e.target.value })} style={{ ...fieldStyle, width: 'auto' }}>
                    {PARCEL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </label>
              </fieldset>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', marginTop: '0.75rem' }}>
                {defaultParcel.items.map((item, i) => (
                  <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <span style={{ opacity: 0.6 }}>
                      {item.quantity > 1 ? `×${item.quantity} ` : ''}{item.title}
                    </span>
                    {item.profileName ? (
                      <span style={{ padding: '0.1rem 0.4rem', borderRadius: '100px', background: '#dcfce7', color: '#166534', fontSize: '0.7rem', fontWeight: 600 }}>
                        {item.profileName}
                      </span>
                    ) : (
                      <span style={{ padding: '0.1rem 0.4rem', borderRadius: '100px', background: '#fee2e2', color: '#991b1b', fontSize: '0.7rem', fontWeight: 600 }}>
                        no profile assigned
                      </span>
                    )}
                  </div>
                ))}
              </div>
              {alreadyHasLabel && (
                <p style={{ margin: '0.5rem 0 0', color: '#92400e', fontWeight: 500 }}>
                  The current label stays active, so buying again pays for a second label.
                </p>
              )}
              {defaultParcel.usingFallback && (
                <p style={{ margin: '0.5rem 0 0', color: '#92400e', fontWeight: 500 }}>
                  No shipping profiles on these items, so this starts from a 12×9 envelope at 8 oz. Check the weight and size.
                </p>
              )}
            </div>

            {!hasRates && (
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                {rebuying && (
                  <button style={btnStyle('ghost')} onClick={() => setRebuying(false)} disabled={loading}>Cancel</button>
                )}
                {isFlat ? (
                  <button style={btnStyle()} onClick={() => fetchRates('pb')} disabled={loading}>Get Rates</button>
                ) : (
                  <>
                    <button style={btnStyle('ghost')} onClick={() => fetchRates('pb')} disabled={loading}>PB Only</button>
                    <button style={btnStyle('ghost')} onClick={() => fetchRates('shippo')} disabled={loading}>Shippo Only</button>
                    <button style={btnStyle()} onClick={() => fetchRates('both')} disabled={loading}>Get Both</button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {loading && (
          <p style={{ margin: '0.75rem 0 0', fontSize: '0.875rem', opacity: 0.5 }}>Fetching rates…</p>
        )}

        {/* Rate list */}
        {hasRates && !purchased && (
          <div>
            {/* ── Pitney Bowes ── */}
            <div style={{ marginBottom: '1.25rem' }}>
              {sectionHeading('Pitney Bowes')}
              {pbError && (
                <p style={{ margin: '0 0 0.5rem', fontSize: '0.8rem', color: '#dc2626' }}>Unavailable: {pbError}</p>
              )}
              {pbRates.length === 0 && !pbError && (
                <p style={{ margin: 0, fontSize: '0.8rem', opacity: 0.45 }}>No rates returned.</p>
              )}
              {pbRates.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {pbRates.map(rate => (
                    <label key={rate.id} style={rateRowStyle(isSelectedPB(rate))}>
                      <input
                        type="radio"
                        name="rate"
                        checked={isSelectedPB(rate)}
                        onChange={() => selectPB(rate)}
                        style={{ accentColor: 'var(--foreground)' }}
                      />
                      <div style={{ flex: 1 }}>
                        <p style={{ margin: 0, fontWeight: 500, fontSize: '0.875rem' }}>
                          {rate.carrier} — {rate.serviceName}
                          {providerLabel('PB', '#005eb8')}
                        </p>
                        <p style={{ margin: '0.1rem 0 0', fontSize: '0.75rem', opacity: 0.5 }}>
                          {rate.parcelType}
                          {rate.estimatedDays ? ` · ${rate.estimatedDays} day${rate.estimatedDays === '1' ? '' : 's'}` : ''}
                          {rate.estimatedDelivery ? ` · by ${rate.estimatedDelivery.split('T')[0]}` : ''}
                        </p>
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>${rate.totalCharge.toFixed(2)}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* ── Shippo — hidden for flat/envelope parcel types ── */}
            {quotedParcel && !isEnvelopeType(quotedParcel.parcelType) && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
                  <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
                  <span style={{ fontSize: '0.7rem', opacity: 0.35, letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Shippo</span>
                  <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  {shippoError && (
                    <p style={{ margin: '0 0 0.5rem', fontSize: '0.8rem', color: '#dc2626' }}>Unavailable: {shippoError}</p>
                  )}
                  {shippoRates.length === 0 && !shippoError && (
                    <p style={{ margin: 0, fontSize: '0.8rem', opacity: 0.45 }}>No rates returned.</p>
                  )}
                  {shippoRates.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {shippoRates.map(rate => (
                        <label key={rate.object_id} style={rateRowStyle(isSelectedShippo(rate))}>
                          <input
                            type="radio"
                            name="rate"
                            checked={isSelectedShippo(rate)}
                            onChange={() => selectShippo(rate)}
                            style={{ accentColor: 'var(--foreground)' }}
                          />
                          <div style={{ flex: 1 }}>
                            <p style={{ margin: 0, fontWeight: 500, fontSize: '0.875rem' }}>
                              {rate.provider} — {rate.servicelevel.name}
                            </p>
                            {rate.estimated_days != null && (
                              <p style={{ margin: '0.1rem 0 0', fontSize: '0.75rem', opacity: 0.5 }}>
                                Est. {rate.estimated_days} day{rate.estimated_days !== 1 ? 's' : ''}
                              </p>
                            )}
                          </div>
                          <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>${Number(rate.amount).toFixed(2)}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Purchase button */}
            {selected && (
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button style={btnStyle()} onClick={buyLabel} disabled={purchasing}>
                  {purchasing
                    ? 'Purchasing…'
                    : `Buy via ${selected.source === 'pb' ? 'Pitney Bowes' : 'Shippo'} — $${selected.amount.toFixed(2)}`
                  }
                </button>
                <button style={btnStyle('ghost')} onClick={() => { clearRates(); setRebuying(false) }}>
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}

        {error && (
          <p style={{ margin: '0.75rem 0 0', fontSize: '0.8rem', color: '#dc2626' }}>{error}</p>
        )}
      </div>
    </section>
  )
}
