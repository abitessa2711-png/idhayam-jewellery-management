import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://tcfsansdfhopbkpgxrdi.supabase.co'
const supabaseAnonKey = 'sb_publishable_i5iNeV6dBr75SKXXjpE-hA_pDw-yrQ7'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function checkAllStock() {
  const { data: entries, error } = await supabase
    .from('stock_entries')
    .select('*, categories(name), subcategories(name), variants(name)')
    .range(0, 9999)

  if (error) {
    console.error(error)
    return
  }

  const catMap = {}
  entries.forEach(e => {
    const c = e.categories?.name || 'Unknown'
    if (!catMap[c]) catMap[c] = { count: 0, pcs: 0, wt: 0 }
    const q = parseInt(e.quantity) || 0
    const w = (parseFloat(e.weight) || 0) * (q || 1)
    catMap[c].count += 1
    catMap[c].pcs += q
    catMap[c].wt += w
  })

  console.log('Category breakdown in DB:', catMap)
}

checkAllStock()
