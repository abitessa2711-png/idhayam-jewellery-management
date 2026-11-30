import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://tcfsansdfhopbkpgxrdi.supabase.co'
const supabaseAnonKey = 'sb_publishable_i5iNeV6dBr75SKXXjpE-hA_pDw-yrQ7'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function debugNoStock() {
  console.log("=== DEBUGGING WHY NO STOCK IS SHOWING ===")

  // 1. Fetch categories
  const { data: cats, error: catErr } = await supabase.from('categories').select('*')
  console.log("Categories:", cats?.length, catErr)

  // 2. Fetch subcategories
  const { data: subs, error: subErr } = await supabase.from('subcategories').select('*')
  console.log("Subcategories:", subs?.length, subErr)

  // 3. Fetch variants
  const { data: vars, error: varErr } = await supabase.from('variants').select('*')
  console.log("Variants:", vars?.length, varErr)

  // 4. Fetch stock_entries (same query as App.jsx)
  let allStocks = []
  let fromIndex = 0
  const pageSize = 1000
  let hasMore = true

  while (hasMore) {
    const { data: pageData, error } = await supabase
      .from('stock_entries')
      .select('*, categories(name), subcategories(name), variants(name)')
      .range(fromIndex, fromIndex + pageSize - 1)
      .order('created_at', { ascending: true })

    if (error) {
      console.error("Error fetching stock_entries page:", error)
      hasMore = false
    } else if (!pageData || pageData.length === 0) {
      hasMore = false
    } else {
      allStocks = allStocks.concat(pageData)
      if (pageData.length < pageSize) {
        hasMore = false
      } else {
        fromIndex += pageSize
      }
    }
  }

  console.log("Total stock_entries fetched from Supabase:", allStocks.length)

  if (allStocks.length > 0) {
    const mapped = allStocks.map(item => ({
      id: item.id,
      category: item.categories?.name || '',
      subcategory: item.subcategories?.name || '',
      variant: item.variants?.name || '',
      detail: item.detail || '',
      weight: parseFloat(item.weight || 0),
      quantity: parseInt(item.quantity || 0),
      createdAt: item.created_at
    }))

    const availableProducts = mapped.filter(p => (parseFloat(p.weight) || 0) > 0 && (parseInt(p.quantity) || 0) > 0)
    console.log("Available Products (weight > 0 && quantity > 0):", availableProducts.length)

    // Log sample product
    console.log("Sample product:", mapped[0])
  }
}

debugNoStock()
