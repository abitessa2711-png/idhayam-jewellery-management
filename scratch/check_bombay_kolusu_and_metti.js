import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://tcfsansdfhopbkpgxrdi.supabase.co'
const supabaseAnonKey = 'sb_publishable_i5iNeV6dBr75SKXXjpE-hA_pDw-yrQ7'

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function checkStock() {
  const { data: entries, error } = await supabase
    .from('stock_entries')
    .select('*, categories(name), subcategories(name), variants(name)')
    .order('created_at', { ascending: true })

  if (error) {
    console.error(error)
    return
  }

  const bombayKolusu = entries.filter(e => 
    (e.categories?.name === 'கொலுசு' && (
      e.subcategories?.name?.includes('பாம்பே') || 
      e.variants?.name?.includes('பாம்பே') ||
      e.detail?.includes('பாம்பே')
    ))
  )

  const metti = entries.filter(e => e.categories?.name === 'மெட்டி')

  console.log(`Total Bombay Kolusu items in stock: ${bombayKolusu.length}`)
  let bkPcs = 0, bkWt = 0
  bombayKolusu.forEach(e => {
    bkPcs += parseInt(e.quantity) || 0
    bkWt += (parseFloat(e.weight) || 0) * (parseInt(e.quantity) || 1)
  })
  console.log(`Bombay Kolusu: ${bkPcs} pcs | ${bkWt.toFixed(3)}g`)
  console.log('Sample Bombay Kolusu:', bombayKolusu.slice(0, 5).map(e => ({
    id: e.id,
    cat: e.categories?.name,
    sub: e.subcategories?.name,
    var: e.variants?.name,
    detail: e.detail,
    weight: e.weight,
    quantity: e.quantity
  })))

  console.log(`\nTotal Metti items in stock: ${metti.length}`)
  let mettiPcs = 0, mettiWt = 0
  metti.forEach(e => {
    mettiPcs += parseInt(e.quantity) || 0
    mettiWt += (parseFloat(e.weight) || 0) * (parseInt(e.quantity) || 1)
  })
  console.log(`Metti: ${mettiPcs} pcs | ${mettiWt.toFixed(3)}g`)
  console.log('Sample Metti:', metti.slice(0, 5).map(e => ({
    id: e.id,
    cat: e.categories?.name,
    sub: e.subcategories?.name,
    var: e.variants?.name,
    weight: e.weight,
    quantity: e.quantity
  })))
}

checkStock()
