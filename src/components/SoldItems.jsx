import React, { useState } from 'react'
import { Receipt, Search, Trash2, Eye, FileText, Layers } from 'lucide-react'
import BillModal from './BillModal'
import { buildBillFromSales } from '../utils/billUtils'

const SoldItems = ({ soldItems = [], onDeleteSale, onDeleteBill }) => {
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo,   setDateTo]   = useState('')
  const [viewMode, setViewMode] = useState('bills') // 'bills' | 'items'
  const [selectedBill, setSelectedBill] = useState(null)

  const filtered = soldItems.filter(s => {
    const q = search.toLowerCase()
    const d = s.date ? s.date.split('T')[0] : ''
    const matchQ = !q || [s.customerName, s.variant, s.category, s.mobile, s.billId].some(v => (v || '').toLowerCase().includes(q))
    const matchFrom = !dateFrom || d >= dateFrom
    const matchTo   = !dateTo   || d <= dateTo
    return matchQ && matchFrom && matchTo
  }).slice().reverse()

  // Group filtered items by billId for the "All Bills" view
  const groupedBills = []
  const billMap = {}
  filtered.forEach(s => {
    const key = s.billId || `SINGLE-${s.id}`
    if (!billMap[key]) {
      billMap[key] = {
        billKey: key,
        billId: s.billId || `IDH-${s.id}`,
        date: s.date,
        customerName: s.customerName,
        mobile: s.mobile,
        items: [],
        totalQty: 0,
        totalWeight: 0,
        totalAmount: 0,
        saleIds: [],
        sampleRow: s
      }
      groupedBills.push(billMap[key])
    }
    billMap[key].items.push(s)
    billMap[key].totalQty += (parseInt(s.quantity) || 0)
    billMap[key].totalWeight += (parseFloat(s.weight) || 0)
    billMap[key].totalAmount += (parseFloat(s.total) || 0)
    billMap[key].saleIds.push(s.id)
  })

  const totalQuantity = filtered.reduce((s, i) => s + (i.quantity || 0), 0)
  const totalWeight = filtered.reduce((s, i) => s + (parseFloat(i.weight) || 0), 0)

  const handleViewBill = (saleRow) => {
    const bill = buildBillFromSales(saleRow, soldItems)
    setSelectedBill(bill)
  }

  return (
    <div className="animate-fade-in">
      <div className="flex-between mb-16" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 700 }}>விற்பனை வரலாறு &amp; பில்கள்</h2>
          <p className="text-sub">
            {groupedBills.length} பில்கள் ({filtered.length} பொருட்கள்) · 
            மொத்த எண்ணிக்கை: {totalQuantity} pcs · 
            மொத்த எடை: {totalWeight.toFixed(3)}g
          </p>
        </div>

        {/* Toggle between All Bills View & Item-wise View */}
        <div style={{ display: 'flex', gap: 8, background: 'var(--bg)', padding: 4, borderRadius: 10, border: '1px solid var(--border)' }}>
          <button
            type="button"
            className="btn"
            onClick={() => setViewMode('bills')}
            style={{
              padding: '6px 14px',
              fontSize: 12.5,
              fontWeight: 700,
              borderRadius: 8,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: viewMode === 'bills' ? 'var(--primary)' : 'transparent',
              color: viewMode === 'bills' ? '#F0DFA8' : 'var(--text-sub)'
            }}
          >
            <FileText size={14} /> பில்கள் வாரியாக (All Bills)
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setViewMode('items')}
            style={{
              padding: '6px 14px',
              fontSize: 12.5,
              fontWeight: 700,
              borderRadius: 8,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: viewMode === 'items' ? 'var(--primary)' : 'transparent',
              color: viewMode === 'items' ? '#F0DFA8' : 'var(--text-sub)'
            }}
          >
            <Layers size={14} /> பொருள் வாரியாக (Item-wise)
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 20, padding: '14px 20px' }}>
        <div className="flex" style={{ gap: 12, flexWrap: 'wrap' }}>
          <div className="flex" style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '0 12px', flex: 1, minWidth: 200 }}>
            <Search size={14} color="var(--text-sub)" />
            <input
              type="text"
              placeholder="Search customer, item, bill ID, mobile..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ border: 'none', height: 38, background: 'transparent', flex: 1 }}
            />
          </div>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ height: 40, width: 160 }} />
          <input type="date" value={dateTo}   onChange={e => setDateTo(e.target.value)}   style={{ height: 40, width: 160 }} />
          {(search || dateFrom || dateTo) && (
            <button className="btn btn-ghost" onClick={() => { setSearch(''); setDateFrom(''); setDateTo('') }}>Clear</button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {viewMode === 'bills' ? (
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Bill No</th>
                  <th>Customer</th>
                  <th>Items Summary</th>
                  <th style={{ textAlign: 'right' }}>Qty | Wt</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {groupedBills.map((b) => (
                  <tr key={b.billKey}>
                    <td style={{ fontSize: 12, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                      {b.date ? new Date(b.date).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                      IDH-{b.billId.toString().slice(-6)}
                      <div style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 400 }}>{b.billId}</div>
                    </td>
                    <td>
                      <div className="fw-600">{b.customerName || 'Walk-in'}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{b.mobile || ''}</div>
                    </td>
                    <td>
                      <div className="fw-600" style={{ fontSize: 13 }}>
                        {b.items.length} {b.items.length === 1 ? 'பொருள் (Item)' : 'பொருட்கள் (Items)'}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                        {b.items.map(it => it.variant || it.category).slice(0, 3).join(', ')}
                        {b.items.length > 3 ? ` +${b.items.length - 3} more` : ''}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', fontSize: 13, fontWeight: 600 }}>
                      {b.totalQty} pcs | {b.totalWeight.toFixed(3)}g
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                        <button
                          className="btn"
                          style={{
                            padding: '5px 10px',
                            fontSize: 12,
                            fontWeight: 700,
                            background: 'var(--primary)',
                            color: '#F0DFA8',
                            border: 'none',
                            borderRadius: 6,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5
                          }}
                          onClick={() => handleViewBill(b.sampleRow)}
                          title="பில் பார் (View / Print / WhatsApp)"
                        >
                          <Eye size={13} /> பில் பார்
                        </button>
                        <button
                          className="btn btn-danger-ghost"
                          style={{ padding: 5 }}
                          onClick={() => {
                            const msg = b.saleIds.length > 1
                              ? `இந்த பில்லில் உள்ள ${b.saleIds.length} பொருட்களையும் நீக்கி மீண்டும் ஸ்டாக்கில் சேர்க்க வேண்டுமா? (Delete entire bill & restore stock?)`
                              : 'இந்த விற்பனைப் பதிவை நீக்கி மீண்டும் ஸ்டாக்கில் சேர்க்க வேண்டுமா? (Delete this bill & restore stock?)'
                            if (confirm(msg)) {
                              if (onDeleteBill && b.saleIds.length > 1) {
                                onDeleteBill(b.saleIds)
                              } else {
                                onDeleteSale && onDeleteSale(b.saleIds[0])
                              }
                            }
                          }}
                          title="நீக்கு & ஸ்டாக்கில் சேர்"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {groupedBills.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: 48, color: 'var(--text-sub)' }}>
                      <Receipt size={40} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                      <div>No bills found</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th className="hide-mobile">Bill ID</th>
                  <th>Customer</th>
                  <th>Item</th>
                  <th className="hide-mobile">Category</th>
                  <th style={{ textAlign: 'right' }}>Qty | Wt</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, i) => (
                  <tr key={s.id || i}>
                    <td style={{ fontSize: 12, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                      {s.date ? new Date(s.date).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="hide-mobile" style={{ fontSize: 11, color: 'var(--text-sub)' }}>{s.billId || '—'}</td>
                    <td>
                      <div className="fw-600">{s.customerName || 'Walk-in'}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{s.mobile || ''}</div>
                    </td>
                    <td>
                      <div className="fw-600">{s.variant}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{s.detail || ''}</div>
                      <div className="show-mobile" style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: '2px' }}>
                        {s.category}
                      </div>
                    </td>
                    <td className="hide-mobile" style={{ fontSize: 13 }}>{s.category}</td>
                    <td style={{ textAlign: 'right', fontSize: 13 }}>{s.quantity || 0} | {s.weight || 0}g</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                        <button
                          className="btn"
                          style={{
                            padding: '4px 8px',
                            fontSize: 11.5,
                            fontWeight: 700,
                            background: 'var(--primary)',
                            color: '#F0DFA8',
                            border: 'none',
                            borderRadius: 6,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                          onClick={() => handleViewBill(s)}
                          title="பில் பார் (View Bill)"
                        >
                          <Eye size={13} /> Bill
                        </button>
                        <button
                          className="btn btn-danger-ghost"
                          style={{ padding: 4 }}
                          onClick={() => {
                            if (confirm('இந்தப் விற்பனைப் பதிவை நீக்க விரும்புகிறீர்களா? (Delete this sale entry?)')) {
                              onDeleteSale && onDeleteSale(s.id)
                            }
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: 48, color: 'var(--text-sub)' }}>
                      <Receipt size={40} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                      <div>No sales found</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selectedBill && (
        <BillModal
          key={selectedBill.id || 'history-bill'}
          bill={selectedBill}
          onClose={() => setSelectedBill(null)}
        />
      )}
    </div>
  )
}

export default SoldItems
