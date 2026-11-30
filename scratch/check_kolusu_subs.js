import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://tcfsansdfhopbkpgxrdi.supabase.co'
const supabaseAnonKey = 'sb_publishable_i5iNeV6dBr75SKXXjpE-hA_pDw-yrQ7'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function checkKolusuSubs() {
  const { data: entries } = await supabase
    .from('stock_entries')
    .select('*, categories(name), subcategories(name), variants(name)')
    .eq('categories.name', 'கொலுசு')
    .range(0, 9999)

  const subs = {}
  entries.filter(e => e.categories?.name === 'கொலுசு').forEach(e => {
    const s = e.subcategories?.name || 'No sub'
    subs[s] = (subs[s] || 0) + 1
  })
  console.log('Kolusu subcategories in stock:', subs)
}

checkKolusuSubs()
