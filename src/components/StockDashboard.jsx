import React, { useState } from 'react'
import { Trash2, Search, Filter, RotateCcw, Calendar } from 'lucide-react'
import { MASTER_DATA } from '../data/masterData'
import { isWholesaleProduct, getItemTotalWeight } from '../utils/productUtils'

const getLocalDateStr = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('sv-SE')
}

const StockDashboard = ({ products = [], onDelete, onClearAllStock, role = 'admin' }) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedSubcategory, setSelectedSubcategory] = useState('')
  const [selectedVariant, setSelectedVariant] = useState('')
  const [selectedDetail, setSelectedDetail] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const availableProducts = products.filter(p => (parseFloat(p.weight) || 0) > 0 && (parseInt(p.quantity) || 0) > 0)

  // 1. Category Options (across all stock)
  const categories = [...new Set(availableProducts.map(p => p.category).filter(Boolean))].sort()

  // 2. Subcategory Options (filtered by selected Category)
  const subcategorySource = selectedCategory 
    ? availableProducts.filter(p => p.category === selectedCategory) 
    : availableProducts
  const subcategories = [...new Set(subcategorySource.map(p => p.subcategory).filter(Boolean))].sort()

  // 3. Variant / Model Options (filtered by selected Category & Subcategory)
  const variantSource = availableProducts.filter(p => {
    const matchCat = selectedCategory ? p.category === selectedCategory : true
    const matchSub = selectedSubcategory ? p.subcategory === selectedSubcategory : true
    return matchCat && matchSub
  })

  const getFlatMasterVariants = (cat) => {
    if (!cat || !MASTER_DATA[cat]) return []
    const catData = MASTER_DATA[cat]
    const list = []
    Object.values(catData).forEach(val => {
      if (Array.isArray(val)) {
        val.forEach(v => { if (typeof v === 'string') list.push(v) })
      } else if (typeof val === 'string') {
        list.push(val)
      }
    })
    return list
  }

  const masterVariantsForCat = getFlatMasterVariants(selectedCategory)
  const stockVariants = variantSource.map(p => p.variant).filter(v => v && typeof v === 'string')
  const variants = [...new Set([...stockVariants, ...masterVariantsForCat])].sort()

  // 4. Detail Options (filtered by selected Category, Subcategory, & Variant)
  const detailSource = availableProducts.filter(p => {
    const matchCat = selectedCategory ? p.category === selectedCategory : true
    const matchSub = selectedSubcategory ? p.subcategory === selectedSubcategory : true
    const matchVar = selectedVariant ? p.variant === selectedVariant : true
    return matchCat && matchSub && matchVar
  })
  const detailsList = [...new Set(detailSource.map(p => p.detail).filter(d => d && typeof d === 'string' && !d.includes('#')))].sort()

  // Clean, cascading change handlers
  const handleCategoryChange = (cat) => {
    setSelectedCategory(cat)
    setSelectedSubcategory('')
    setSelectedVariant('')
    setSelectedDetail('')
  }

  const handleSubcategoryChange = (sub) => {
    setSelectedSubcategory(sub)
    setSelectedVariant('')
    setSelectedDetail('')
  }

  const handleVariantChange = (varName) => {
    setSelectedVariant(varName)
    setSelectedDetail('')
  }

  const handleClearFilters = () => {
    setSearchQuery('')
    setSelectedCategory('')
    setSelectedSubcategory('')
    setSelectedVariant('')
    setSelectedDetail('')
    setDateFrom('')
    setDateTo('')
  }

  const handleTodayFilter = () => {
    const today = new Date().toLocaleDateString('sv-SE')
    setDateFrom(today)
    setDateTo(today)
  }

  const hasActiveFilters = searchQuery || selectedCategory || selectedSubcategory || selectedVariant || selectedDetail || dateFrom || dateTo

  // Filter products based on search query and selected filters
  const filteredProducts = availableProducts.filter(p => {
    const matchesCategory = selectedCategory ? p.category === selectedCategory : true
    const matchesSubcategory = selectedSubcategory ? p.subcategory === selectedSubcategory : true
    const matchesVariant = selectedVariant ? p.variant === selectedVariant : true
    const matchesDetail = selectedDetail ? p.detail === selectedDetail : true

    const itemDate = getLocalDateStr(p.createdAt)
    const matchesDateFrom = dateFrom ? (itemDate && itemDate >= dateFrom) : true
    const matchesDateTo = dateTo ? (itemDate && itemDate <= dateTo) : true
    
    const term = searchQuery.toLowerCase().trim()
    const matchesSearch = term ? (
      (p.category || '').toLowerCase().includes(term) ||
      (p.subcategory || '').toLowerCase().includes(term) ||
      (p.variant || '').toLowerCase().includes(term) ||
      (p.detail || '').toLowerCase().includes(term)
    ) : true

    return matchesCategory && matchesSubcategory && matchesVariant && matchesDetail && matchesDateFrom && matchesDateTo && matchesSearch
  })

  // Calculations for stats card
  const totalWeight = filteredProducts.reduce((s, p) => s + getItemTotalWeight(p), 0)
  const totalQuantity = filteredProducts.reduce((s, p) => s + (p.quantity || 0), 0)

  return (
    <div className="animate-fade-in">
      <div className="flex-between mb-16" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0 }}>இருப்பு விவரங்கள் (Stock List)</h1>
          <p className="text-sub" style={{ marginTop: '4px' }}>
            Live Stock · {filteredProducts.length} பதிவுகள் · மொத்த எண்ணிக்கை {totalQuantity} pcs · மொத்த எடை {totalWeight.toFixed(3)}g
          </p>
        </div>
        {hasActiveFilters && (
          <button 
            className="btn btn-ghost" 
            onClick={handleClearFilters}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-sub)' }}
          >
            <RotateCcw size={14} /> வடிகட்டிகளை நீக்கு (Clear Filters)
          </button>
        )}
      </div>

      {/* Search and Filter Card */}
      <div className="card mb-16" style={{ padding: '16px' }}>
        <div className="search-filter-belt" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          <div className="search-input-wrap" style={{ flex: '1 1 220px', minWidth: '180px' }}>
            <span className="search-icon">
              <Search size={16} />
            </span>
            <input
              type="text"
              placeholder="தேடுங்கள் (Search)..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="filter-select-wrap" style={{ flex: '1 1 150px', minWidth: '130px' }}>
            <span className="filter-icon">
              <Filter size={16} />
            </span>
            <select
              value={selectedCategory}
              onChange={e => handleCategoryChange(e.target.value)}
              className="filter-select"
            >
              <option value="">— பிரிவு (Category) —</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="filter-select-wrap" style={{ flex: '1 1 150px', minWidth: '130px' }}>
            <span className="filter-icon">
              <Filter size={16} />
            </span>
            <select
              value={selectedSubcategory}
              onChange={e => handleSubcategoryChange(e.target.value)}
              className="filter-select"
            >
              <option value="">— துணைப் பிரிவு (Subcategory) —</option>
              {subcategories.map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>

          <div className="filter-select-wrap" style={{ flex: '1 1 150px', minWidth: '130px' }}>
            <span className="filter-icon">
              <Filter size={16} />
            </span>
            <select
              value={selectedVariant}
              onChange={e => handleVariantChange(e.target.value)}
              className="filter-select"
            >
              <option value="">— மாடல் / ரகம் (Variant) —</option>
              {variants.map(v => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </div>

          {detailsList.length > 0 && (
            <div className="filter-select-wrap" style={{ flex: '1 1 150px', minWidth: '130px' }}>
              <span className="filter-icon">
                <Filter size={16} />
              </span>
              <select
                value={selectedDetail}
                onChange={e => setSelectedDetail(e.target.value)}
                className="filter-select"
              >
                <option value="">— விவரம் (Detail) —</option>
                {detailsList.map(det => (
                  <option key={det} value={det}>{det}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Date Range Filter Row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-sub)' }}>
            <Calendar size={15} color="var(--gold)" />
            <span>சேர்க்கப்பட்ட தேதி (Added Date Range):</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-sub)' }}>முதல் (From):</span>
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              style={{ height: '36px', padding: '0 10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)', fontSize: '13px' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-sub)' }}>வரை (To):</span>
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              style={{ height: '36px', padding: '0 10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)', fontSize: '13px' }}
            />
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleTodayFilter}
            style={{ fontSize: '12px', padding: '6px 12px', height: '36px', border: '1px solid var(--border)' }}
          >
            இன்று (Today)
          </button>
          {(dateFrom || dateTo) && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => { setDateFrom(''); setDateTo('') }}
              style={{ fontSize: '12px', padding: '6px 10px', height: '36px', color: 'var(--danger)' }}
            >
              தேதி நீக்கு (Clear Date)
            </button>
          )}
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px', color: 'var(--text-sub)' }}>
          தகவல் இல்லை — No matching stock found.
        </div>
      ) : (
        <div className="card" style={{ overflow: 'hidden', padding: 0 }}>
          <div className="table-wrap" style={{ maxHeight: '550px', overflowY: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr>
                  <th className="hide-mobile" style={{ width: '60px', textAlign: 'center' }}>வ.எண்</th>
                  <th className="hide-mobile">
                    தேதி<br />
                    <span style={{ fontSize: '10px', opacity: 0.7, fontWeight: 'normal', textTransform: 'none' }}>Added Date</span>
                  </th>
                  <th className="hide-mobile">
                    பிரிவு<br />
                    <span style={{ fontSize: '10px', opacity: 0.7, fontWeight: 'normal', textTransform: 'none' }}>Category</span>
                  </th>
                  <th>
                    மாடல் / அளவு<br />
                    <span style={{ fontSize: '10px', opacity: 0.7, fontWeight: 'normal', textTransform: 'none' }}>Variant / Size</span>
                  </th>
                  <th className="hide-mobile">
                    விவரம்<br />
                    <span style={{ fontSize: '10px', opacity: 0.7, fontWeight: 'normal', textTransform: 'none' }}>Detail</span>
                  </th>
                  <th style={{ textAlign: 'right' }}>
                    எடை<br />
                    <span style={{ fontSize: '10px', opacity: 0.7, fontWeight: 'normal', textTransform: 'none' }}>Weight g</span>
                  </th>
                  <th style={{ textAlign: 'center' }}>Qty</th>
                  <th className="hide-mobile" style={{ textAlign: 'right' }}>
                    மொத்த எடை<br />
                    <span style={{ fontSize: '10px', opacity: 0.7, fontWeight: 'normal', textTransform: 'none' }}>Total g</span>
                  </th>
                  {role === 'admin' && (
                    <th style={{ width: '80px', textAlign: 'center' }}>
                      செயல்<br />
                      <span style={{ fontSize: '10px', opacity: 0.7, fontWeight: 'normal', textTransform: 'none' }}>Action</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((item, idx) => {
                  const isWholesale = isWholesaleProduct(item)
                  const itemTotalWeight = getItemTotalWeight(item)
                  const addedDateFormatted = item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-IN') : '—'
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td className="hide-mobile" style={{ textAlign: 'center', color: 'var(--text-sub)', fontWeight: 500 }}>{idx + 1}</td>
                      <td className="hide-mobile" style={{ fontSize: '12px', color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                        {addedDateFormatted}
                      </td>
                      <td className="hide-mobile">
                        <span style={{
                          background: isWholesale ? 'rgba(46, 125, 50, 0.08)' : 'rgba(212, 175, 55, 0.08)',
                          color: isWholesale ? '#2E7D32' : 'var(--gold)',
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          {item.category}
                          {isWholesale && <span style={{ fontSize: '10px', background: '#2E7D32', color: '#fff', padding: '1px 4px', borderRadius: '3px' }}>ஹோல்சேல்</span>}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>
                        {item.variant || item.subcategory || '—'}
                        {isWholesale && (
                          <span className="show-mobile" style={{ fontSize: '10px', background: '#2E7D32', color: '#fff', padding: '1px 5px', borderRadius: '3px', marginLeft: '6px' }}>
                            ஹோல்சேல்
                          </span>
                        )}
                        <div className="show-mobile" style={{ fontSize: '11px', color: 'var(--gold)', fontWeight: 'normal', marginTop: '2px' }}>
                          {item.category} · {addedDateFormatted}
                        </div>
                        {item.detail && !item.detail.includes('#') && (
                          <div className="show-mobile" style={{ fontSize: '11px', color: 'var(--text-sub)', fontWeight: 'normal', marginTop: '2px' }}>
                            {item.detail}
                          </div>
                        )}
                      </td>
                      <td className="hide-mobile" style={{ color: 'var(--text-sub)' }}>{item.detail && !item.detail.includes('#') ? item.detail : '—'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 500 }}>
                        {parseFloat(item.weight || 0).toFixed(3)}
                        {isWholesale && item.quantity > 0 && (
                          <div style={{ fontSize: '10px', color: 'var(--text-sub)' }}>
                            மொத்தம் (~{(item.weight / item.quantity).toFixed(3)}g/pc)
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 600, color: isWholesale ? '#2E7D32' : 'var(--gold)' }}>
                        {item.quantity}
                      </td>
                      <td className="hide-mobile" style={{ textAlign: 'right', fontWeight: 700 }}>
                        {itemTotalWeight.toFixed(3)}
                      </td>
                      {role === 'admin' && (
                        <td style={{ textAlign: 'center' }}>
                          <button
                            className="btn btn-danger-ghost"
                            style={{ padding: '6px', minWidth: 'auto' }}
                            onClick={() => window.confirm('இந்த இருப்பை நீக்க வேண்டுமா?') && onDelete(item.id)}
                            title="நீக்கு"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default StockDashboard
