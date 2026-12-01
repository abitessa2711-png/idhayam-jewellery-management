/**
 * Helper utilities to load bill metadata and reconstruct a full BillModal payload
 * from grouped or individual sales rows.
 */

const BILL_META_KEY = 'idhayam_bill_meta_map'

export const getBillMetaMap = () => {
  try {
    return JSON.parse(localStorage.getItem(BILL_META_KEY) || '{}')
  } catch {
    return {}
  }
}

export const saveBillMeta = (billId, meta) => {
  if (!billId) return
  try {
    const map = getBillMetaMap()
    map[billId] = {
      ...(map[billId] || {}),
      ...meta
    }
    localStorage.setItem(BILL_META_KEY, JSON.stringify(map))
  } catch (e) {
    console.warn('Could not save bill meta:', e)
  }
}

/**
 * Reconstructs a bill object compatible with BillModal from a sale entry and the full soldItems list.
 * Groups all rows sharing the same billId.
 */
export const buildBillFromSales = (saleRow, allSoldItems = []) => {
  if (!saleRow) return null
  const matchingItems = saleRow.billId
    ? allSoldItems.filter(item => item.billId === saleRow.billId)
    : [saleRow]

  const metaMap = getBillMetaMap()
  const savedMeta = saleRow.billId ? (metaMap[saleRow.billId] || {}) : {}

  const mappedItems = matchingItems.map(item => {
    const disc = parseFloat(item.discountAmount || 0)
    const net = parseFloat(item.total || 0)
    const gross = net + disc
    return {
      ...item,
      grossAmount: gross,
      discountAmount: disc,
      total: net
    }
  })

  return {
    id: saleRow.billId || `IDH-${saleRow.id}`,
    customerName: saleRow.customerName,
    mobile: saleRow.mobile,
    date: saleRow.date,
    items: mappedItems,
    goldRate: savedMeta.goldRate || '',
    silverRate: savedMeta.silverRate || '',
    oldGoldAmount: savedMeta.oldGoldAmount || '',
    oldSilverAmount: savedMeta.oldSilverAmount || '',
    discountAmount: savedMeta.discountAmount !== undefined ? savedMeta.discountAmount : undefined
  }
}
