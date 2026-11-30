import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://tcfsansdfhopbkpgxrdi.supabase.co'
const supabaseAnonKey = 'sb_publishable_i5iNeV6dBr75SKXXjpE-hA_pDw-yrQ7'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function searchAllBombay() {
  const { data: entries } = await supabase
    .from('stock_entries')
    .select('*, categories(name), subcategories(name), variants(name)')
    .range(0, 9999)

  console.log("Searching all stock for 'பாம்பே' or 'கொலுசு' or 'மெட்டி':")
  const results = entries.filter(e => {
    const text = `${e.categories?.name} ${e.subcategories?.name} ${e.variants?.name} ${e.detail}`
    return text.includes('பாம்பே') || text.includes('மெட்டி')
  })

  console.log(`Found ${results.length} items:`)
  results.forEach(r => {
    console.log(`ID: ${r.id} | Cat: ${r.categories?.name} | Sub: ${r.subcategories?.name} | Var: ${r.variants?.name} | Detail: ${r.detail} | Qty: ${r.quantity} | Wt: ${r.weight}g`)
  })
}

searchAllBombay()
