/**
 * Utility functions for Wholesale vs Retail product handling
 * Wholesale concept applies ONLY to:
 * 1. மெட்டி (Metti) - all variants
 * 2. பாம்பே கொலுசு (Bombay Kolusu) - any Kolusu with 'பாம்பே' in subcategory, variant, or detail
 */

export const isWholesaleItem = (category = '', subcategory = '', variant = '', detail = '') => {
  const cat = (category || '').toString().trim()
  const sub = (subcategory || '').toString().trim()
  const v = (variant || '').toString().trim()
  const d = (detail || '').toString().trim()

  // 1. Metti: All variants of Metti
  if (cat === 'மெட்டி') return true

  // 2. Bombay Kolusu: Any Kolusu containing 'பாம்பே'
  if (cat === 'கொலுசு') {
    if (sub.includes('பாம்பே') || v.includes('பாம்பே') || d.includes('பாம்பே')) {
      return true
    }
  }

  // Also check if category itself specifies Bombay Kolusu
  if (cat.includes('பாம்பே கொலுசு')) return true

  return false
}

export const isWholesaleProduct = (p) => {
  if (!p) return false
  return isWholesaleItem(p.category, p.subcategory, p.variant, p.detail)
}

/**
 * Calculates total weight of a stock entry item
 * - For Wholesale items & Kodi Roll: 'weight' in DB already represents total batch/pool weight
 * - For Retail items: total weight = quantity * unit weight
 */
export const getItemTotalWeight = (p) => {
  if (!p) return 0
  const q = parseInt(p.quantity) || 0
  const w = parseFloat(p.weight) || 0
  if (q <= 0 || w <= 0) return 0

  if (isWholesaleProduct(p) || (p.category === 'கொடி' && (p.variant || '').includes('ரோல்'))) {
    return w
  }

  return q * w
}
