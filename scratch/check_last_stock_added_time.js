import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://tcfsansdfhopbkpgxrdi.supabase.co'
const supabaseAnonKey = 'sb_publishable_i5iNeV6dBr75SKXXjpE-hA_pDw-yrQ7'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function checkLastStockAddedTime() {
  console.log("=== FETCHING LATEST STOCK ENTRIES FROM SUPABASE ===")

  const { data: latestEntries, error } = await supabase
    .from('stock_entries')
    .select('*, categories(name), subcategories(name), variants(name)')
    .order('created_at', { ascending: false })
    .limit(10)

  if (error) {
    console.error("Error fetching latest entries:", error)
    return
  }

  console.log("Most recent 10 stock entries added to DB:")
  latestEntries.forEach((e, idx) => {
    console.log(`${idx + 1}. ID: ${e.id} | Cat: ${e.categories?.name} | Sub: ${e.subcategories?.name} | Var: ${e.variants?.name} | Wt: ${e.weight}g | Qty: ${e.quantity} | CreatedAt: ${e.created_at}`)
  })
}

checkLastStockAddedTime()
