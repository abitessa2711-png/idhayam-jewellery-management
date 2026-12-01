import React, { useState, useEffect } from 'react'
import Login          from './components/Login'
import Signup         from './components/Signup'
import Sidebar        from './components/Sidebar'
import Header         from './components/Header'
import AddStock       from './components/AddStock'
import SellDashboard  from './components/SellDashboard'
import Reports        from './components/Reports'
import Dashboard      from './components/Dashboard'
import SoldItems      from './components/SoldItems'
import StockDashboard from './components/StockDashboard'
import { supabase }   from './supabaseClient'
import OldBuyback     from './components/OldBuyback'
import { isWholesaleItem } from './utils/productUtils'
import { saveBillMeta } from './utils/billUtils'

export default function App() {
  // ── Auth ───────────────────────────────────────────────────────────────────
  const [user, setUser]           = useState(null)
  const [showSignup, setShowSignup] = useState(false)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [theme, setTheme]         = useState('light')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  // ── Data ───────────────────────────────────────────────────────────────────
  const [products, setProducts]   = useState([])
  const [soldItems, setSoldItems] = useState([])
  const [ledger, setLedger]       = useState([])
  const [buybacks, setBuybacks]   = useState([])

  // Lookup Tables for Category/Subcategory/Variant mappings
  const [dbCategories, setDbCategories] = useState([])
  const [dbSubcategories, setDbSubcategories] = useState([])
  const [dbVariants, setDbVariants] = useState([])

  // ── Auth Listeners ────────────────────────────────────────────────────────
  useEffect(() => {
    // Check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setUser({
          id: session.user.id,
          name: session.user.user_metadata?.name || session.user.email,
          email: session.user.email,
          role: session.user.user_metadata?.role || 'admin',
          token: session.access_token
        })
      } else {
        setUser(null)
      }
    })

    // Listen to changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        setUser({
          id: session.user.id,
          name: session.user.user_metadata?.name || session.user.email,
          email: session.user.email,
          role: session.user.user_metadata?.role || 'admin',
          token: session.access_token
        })
      } else {
        setUser(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  // ── Load Data from Database ────────────────────────────────────────────────
  const loadLookupTables = async () => {
    const { data: cats } = await supabase.from('categories').select('*')
    const { data: subs } = await supabase.from('subcategories').select('*')
    const { data: vars } = await supabase.from('variants').select('*')
    if (cats) setDbCategories(cats)
    if (subs) setDbSubcategories(subs)
    if (vars) setDbVariants(vars)
  }

  const loadData = async () => {
    // 1. Fetch categories/subcategories/variants lookup
    await loadLookupTables()

    // 2. Fetch products (stock entries with pagination to bypass Supabase 1000 limit)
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

      if (error || !pageData || pageData.length === 0) {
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

    if (allStocks.length > 0) {
      setProducts(allStocks.map(item => ({
        id: item.id,
        category: item.categories?.name || '',
        subcategory: item.subcategories?.name || '',
        variant: item.variants?.name || '',
        detail: item.detail || '',
        weight: parseFloat(item.weight || 0),
        quantity: parseInt(item.quantity || 0),
        createdAt: item.created_at
      })))
    }

    // 3. Fetch sales history (Sales Module with pagination)
    let allSales = []
    let salesFrom = 0
    let salesHasMore = true
    while (salesHasMore) {
      const { data: salesPage, error } = await supabase
        .from('sales')
        .select('*')
        .range(salesFrom, salesFrom + pageSize - 1)
        .order('date', { ascending: true })

      if (error || !salesPage || salesPage.length === 0) {
        salesHasMore = false
      } else {
        allSales = allSales.concat(salesPage)
        if (salesPage.length < pageSize) salesHasMore = false
        else salesFrom += pageSize
      }
    }

    if (allSales) {
      setSoldItems(allSales.map(item => ({
        id: item.id,
        billId: item.bill_id,
        customerName: item.customer_name,
        mobile: item.mobile,
        category: item.category,
        subcategory: item.subcategory,
        variant: item.variant,
        detail: item.detail,
        weight: parseFloat(item.weight || 0),
        quantity: parseInt(item.quantity || 0),
        pricePerGram: parseFloat(item.rate || 0),
        discountAmount: parseFloat(item.discount_amount || 0),
        total: parseFloat(item.amount || 0),
        date: item.date
      })))
    }

    // 4. Fetch ledger (with pagination)
    let allLedger = []
    let ledgerFrom = 0
    let ledgerHasMore = true
    while (ledgerHasMore) {
      const { data: ledgerPage, error } = await supabase
        .from('ledger')
        .select('*')
        .range(ledgerFrom, ledgerFrom + pageSize - 1)
        .order('created_at', { ascending: false })

      if (error || !ledgerPage || ledgerPage.length === 0) {
        ledgerHasMore = false
      } else {
        allLedger = allLedger.concat(ledgerPage)
        if (ledgerPage.length < pageSize) ledgerHasMore = false
        else ledgerFrom += pageSize
      }
    }

    if (allLedger) {
      setLedger(allLedger)
    }

    // 5. Fetch purchases/old buyback (with pagination)
    let allBuybacks = []
    let buyFrom = 0
    let buyHasMore = true
    while (buyHasMore) {
      const { data: buyPage, error } = await supabase
        .from('purchases')
        .select('*')
        .eq('category', 'Old Item')
        .range(buyFrom, buyFrom + pageSize - 1)
        .order('date', { ascending: false })

      if (error || !buyPage || buyPage.length === 0) {
        buyHasMore = false
      } else {
        allBuybacks = allBuybacks.concat(buyPage)
        if (buyPage.length < pageSize) buyHasMore = false
        else buyFrom += pageSize
      }
    }

    if (allBuybacks) {
      setBuybacks(allBuybacks.map(item => ({
        id: item.id,
        date: item.date,
        itemName: item.variant,
        weight: parseFloat(item.weight || 0),
        amount: parseFloat(item.amount || 0),
        detail: item.detail || '',
        customerName: item.supplier_name
      })))
    }
  }

  // ── Realtime Postgres Subscriptions & Mobile Sync ───────────────────────────
  useEffect(() => {
    if (!user) return

    loadData()

    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_entries' }, () => { loadData() })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ledger' }, () => { loadData() })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, () => { loadData() })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'purchases' }, () => { loadData() })
      .subscribe()

    // Auto-sync when switching back to tab/browser on mobile
    const handleFocus = () => { loadData() }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') loadData()
    }
    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      supabase.removeChannel(channel)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [user])

  // ── Theme toggle (locked to light/default) ─────────────────────────────────
  useEffect(() => {
    document.body.className = ''
    localStorage.setItem('tas_theme', 'light')
  }, [])

  // Redirect non-admin users away from admin-only tabs
  useEffect(() => {
    if (user) {
      const adminOnlyTabs = ['reports', 'old_buyback']
      if (user.role !== 'admin' && adminOnlyTabs.includes(activeTab)) {
        setActiveTab('stock')
      }
    }
  }, [user, activeTab])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUser(null)
  }

  // ── Product CRUD (Stock Adding) ───────────────────────────────────────────
  const addProduct = async (newProduct) => {
    // 1. Look up category ID (or insert/fetch if not in state)
    let category = dbCategories.find(c => c.name === newProduct.category)
    if (!category) {
      const { data: existingCat } = await supabase.from('categories').select('*').eq('name', newProduct.category).maybeSingle()
      if (existingCat) {
        category = existingCat
        setDbCategories(prev => [...prev, category])
      } else {
        const { data, error } = await supabase.from('categories').insert({ name: newProduct.category }).select().single()
        if (error) throw error
        category = data
        setDbCategories(prev => [...prev, category])
      }
    }

    // 2. Look up subcategory ID (or insert/fetch if not in state)
    let subcategory = null
    if (newProduct.subcategory) {
      subcategory = dbSubcategories.find(s => s.name === newProduct.subcategory && s.category_id === category.id)
      if (!subcategory) {
        const { data: existingSub } = await supabase.from('subcategories').select('*').eq('category_id', category.id).eq('name', newProduct.subcategory).maybeSingle()
        if (existingSub) {
          subcategory = existingSub
          setDbSubcategories(prev => [...prev, subcategory])
        } else {
          const { data, error } = await supabase.from('subcategories').insert({ category_id: category.id, name: newProduct.subcategory }).select().single()
          if (error) throw error
          subcategory = data
          setDbSubcategories(prev => [...prev, subcategory])
        }
      }
    }

    // 3. Look up variant ID (or insert/fetch if not in state)
    let variant = null
    if (newProduct.variant) {
      variant = dbVariants.find(v => v.name === newProduct.variant && v.category_id === category.id && v.subcategory_id === (subcategory?.id || null))
      if (!variant) {
        const { data: existingVar } = await supabase.from('variants').select('*').eq('category_id', category.id).eq('subcategory_id', subcategory?.id || null).eq('name', newProduct.variant).maybeSingle()
        if (existingVar) {
          variant = existingVar
          setDbVariants(prev => [...prev, variant])
        } else {
          const { data, error } = await supabase.from('variants').insert({
            category_id: category.id,
            subcategory_id: subcategory?.id || null,
            name: newProduct.variant
          }).select().single()
          if (error) throw error
          variant = data
          setDbVariants(prev => [...prev, variant])
        }
      }
    }

    const newWeight = parseFloat(newProduct.weight || 0)
    const newQty = parseInt(newProduct.quantity || 0)
    const isWholesale = isWholesaleItem(newProduct.category, newProduct.subcategory, newProduct.variant, newProduct.detail)

    if (isWholesale) {
      // 4. For Wholesale items (மெட்டி & பாம்பே கொலுசு):
      // Pool/Merge into an existing batch for the same category, subcategory, variant, detail
      const { data: existingEntries } = await supabase
        .from('stock_entries')
        .select('*')
        .eq('category_id', category.id)
        .eq('subcategory_id', subcategory?.id || null)
        .eq('variant_id', variant?.id || null)
        .eq('detail', newProduct.detail || '')

      if (existingEntries && existingEntries.length > 0) {
        // Merge into existing wholesale batch
        const matchedEntry = existingEntries[0]
        const updatedQty = (parseInt(matchedEntry.quantity) || 0) + newQty
        const updatedWeight = (parseFloat(matchedEntry.weight) || 0) + newWeight

        const { error: updateErr } = await supabase
          .from('stock_entries')
          .update({ 
            quantity: updatedQty,
            weight: parseFloat(updatedWeight.toFixed(3))
          })
          .eq('id', matchedEntry.id)

        if (updateErr) throw updateErr
      } else {
        // Insert new wholesale stock entry
        const insertData = {
          category_id: category.id,
          subcategory_id: subcategory?.id || null,
          variant_id: variant?.id || null,
          weight: newWeight,
          quantity: newQty,
          detail: newProduct.detail || ''
        }
        if (newProduct.customDate) {
          insertData.created_at = newProduct.customDate
        }
        const { error: stockErr } = await supabase.from('stock_entries').insert(insertData)
        if (stockErr) throw stockErr
      }
    } else {
      // 4. Retail: Check for an existing stock entry with the same characteristics and exact unit weight
      const { data: existingEntries } = await supabase
        .from('stock_entries')
        .select('*')
        .eq('category_id', category.id)
        .eq('subcategory_id', subcategory?.id || null)
        .eq('variant_id', variant?.id || null)
        .eq('detail', newProduct.detail || '')
        .eq('weight', newWeight)

      if (existingEntries && existingEntries.length > 0) {
        // Update existing stock entry quantity (unit weight stays the same)
        const matchedEntry = existingEntries[0]
        const updatedQty = parseInt(matchedEntry.quantity || 0) + newQty

        const { error: updateErr } = await supabase
          .from('stock_entries')
          .update({ quantity: updatedQty })
          .eq('id', matchedEntry.id)

        if (updateErr) throw updateErr
      } else {
        // Insert new stock entry
        const insertData = {
          category_id: category.id,
          subcategory_id: subcategory?.id || null,
          variant_id: variant?.id || null,
          weight: newWeight,
          quantity: newQty,
          detail: newProduct.detail || ''
        }
        if (newProduct.customDate) {
          insertData.created_at = newProduct.customDate
        }
        const { error: stockErr } = await supabase.from('stock_entries').insert(insertData)
        if (stockErr) throw stockErr
      }
    }

    // 5. Create ledger entry of type ADD
    const ledgerData = {
      type: 'ADD',
      category_name: newProduct.category,
      subcategory_name: newProduct.subcategory || null,
      variant_name: newProduct.variant || null,
      weight: isWholesale ? newWeight : (newWeight * newQty) // Wholesale stores total batch weight added
    }
    if (newProduct.customDate) {
      ledgerData.created_at = newProduct.customDate
    }
    const { error: ledgerErr } = await supabase.from('ledger').insert(ledgerData)
    if (ledgerErr) throw ledgerErr
  }

  const deleteProduct = async (id) => {
    const { error } = await supabase.from('stock_entries').delete().eq('id', id)
    if (error) console.error("Error deleting product:", error)
  }

  const clearAllStockData = async () => {
    if (window.confirm('அனைத்து பழைய/டெமோ இருப்புத் தரவுகளையும் நீக்க வேண்டுமா? (Are you sure you want to clear all stock data?)')) {
      const { error } = await supabase.from('stock_entries').delete().gt('id', 0)
      if (!error) {
        alert('அனைத்து இருப்புத் தரவுகளும் வெற்றிகரமாக நீக்கப்பட்டன! (All stock entries cleared successfully)')
        loadData()
      } else {
        alert('பிழை: ' + error.message)
      }
    }
  }

  const updateProduct = async (id, updates) => {
    const dbUpdates = {}
    if (updates.weight !== undefined) dbUpdates.weight = parseFloat(updates.weight)
    if (updates.quantity !== undefined) dbUpdates.quantity = parseInt(updates.quantity)
    if (updates.detail !== undefined) dbUpdates.detail = updates.detail

    const { error } = await supabase.from('stock_entries').update(dbUpdates).eq('id', id)
    if (error) console.error("Error updating product:", error)
  }

  const addBuyback = async (buyback) => {
    const { error } = await supabase.from('purchases').insert({
      supplier_name: buyback.customerName || 'Old Gold/Silver Buyback',
      category: 'Old Item',
      variant: buyback.itemName,
      weight: buyback.weight,
      quantity: 1,
      rate: buyback.weight > 0 ? (buyback.amount / buyback.weight) : 0,
      amount: buyback.amount,
      detail: buyback.customerPhone ? `Ph: ${buyback.customerPhone} ${buyback.detail ? `· ${buyback.detail}` : ''}` : (buyback.detail || ''),
      date: buyback.date
    })
    if (error) throw error
  }

  const deleteBuyback = async (id) => {
    const { error } = await supabase.from('purchases').delete().eq('id', id)
    if (error) console.error("Error deleting buyback:", error)
  }

  // ── Sales (Process sale, deduct stock, log history) ───────────────────────
  const processSale = async (customerName, mobile, cartItems, customDate, goldRate = '', silverRate = '', oldSilverAmount = '', oldGoldAmount = '') => {
    const billId = `IDH-${Date.now()}`
    const date = customDate || new Date().toISOString()

    for (const item of cartItems) {
      // 1. Fetch current stock entry to ensure it exists and has sufficient balance
      const { data: stock, error: fetchErr } = await supabase
        .from('stock_entries')
        .select('*')
        .eq('id', item.productId)
        .single()

      if (fetchErr || !stock) {
        throw new Error(`பொருள் இருப்பில் இல்லை (Item not found in stock)`)
      }

      const isWholesale = isWholesaleItem(item.category, item.subcategory, item.variant, item.detail)
      const isKodi = (stock.category === 'கொடி' || item.category === 'கொடி')
      let newQty = 0
      let newWeight = 0

      if (isWholesale) {
        const curWt = parseFloat(stock.weight || 0)
        const curQty = parseInt(stock.quantity || 0)
        const sellWt = parseFloat(item.weight || 0)
        const sellQty = parseInt(item.quantity || 0)

        if (curWt < sellWt - 0.0001) {
          throw new Error(`இருப்பில் போதுமான மொத்த எடை இல்லை! (இருப்பில் உள்ள மொத்த எடை: ${curWt.toFixed(3)}g)`)
        }
        if (curQty < sellQty) {
          throw new Error(`இருப்பில் போதுமான மொத்த எண்ணிக்கை இல்லை! (இருப்பில் உள்ள மொத்த எண்ணிக்கை: ${curQty} pcs)`)
        }

        newWeight = Math.max(0, parseFloat((curWt - sellWt).toFixed(3)))
        newQty = Math.max(0, curQty - sellQty)

        if (newQty <= 0 || newWeight <= 0.0001) {
          newQty = 0
          newWeight = 0
        }
      } else if (isKodi) {
        if (parseFloat(stock.weight || 0) < (parseFloat(item.weight) || 0) - 0.0001) {
          throw new Error(`போதுமான எடை இல்லை (Insufficient weight in Kodi Roll)`)
        }
        newWeight = Math.max(0, parseFloat(stock.weight || 0) - (parseFloat(item.weight) || 0))
        newQty = newWeight > 0.0001 ? 1 : 0
      } else {
        if (parseInt(stock.quantity || 0) < item.quantity) {
          throw new Error(`போதுமான எண்ணிக்கை இல்லை (Insufficient quantity)`)
        }
        newQty = Math.max(0, parseInt(stock.quantity || 0) - (item.quantity || 0))
        newWeight = newQty > 0 ? Math.max(0, parseFloat(stock.weight || 0) - (parseFloat(item.weight) || 0)) : 0
      }

      const { error: updateErr } = await supabase
        .from('stock_entries')
        .update({ weight: newWeight, quantity: newQty })
        .eq('id', item.productId)

      if (updateErr) throw updateErr

      // 3. Create sales_entries record
      const { error: salesEntryErr } = await supabase
        .from('sales_entries')
        .insert({
          category_id: stock.category_id,
          subcategory_id: stock.subcategory_id,
          variant_id: stock.variant_id,
          weight: item.weight,
          quantity: item.quantity,
          detail: item.detail || '',
          created_at: date
        })
      if (salesEntryErr) throw salesEntryErr

      // 4. Create ledger record with type SELL
      const { error: ledgerErr } = await supabase
        .from('ledger')
        .insert({
          type: 'SELL',
          category_name: item.category,
          subcategory_name: item.subcategory || null,
          variant_name: item.variant || null,
          weight: item.weight,
          created_at: date
        })
      if (ledgerErr) throw ledgerErr

      // 5. Store in sales history (Sales Module)
      const { error: saleHistoryErr } = await supabase
        .from('sales')
        .insert({
          customer_name: customerName || 'Walk-in',
          mobile: mobile || '',
          category: item.category,
          subcategory: item.subcategory || null,
          variant: item.variant || null,
          detail: item.detail || '',
          weight: item.weight,
          quantity: item.quantity,
          rate: item.pricePerGram,
          discount_amount: item.discountAmount || 0,
          amount: item.total,
          bill_id: billId,
          date: date
        })
      if (saleHistoryErr) throw saleHistoryErr
    }

    // Save bill rates/deductions metadata locally so past bills retain gold/silver rates and old gold/silver
    const itemDiscountsSum = cartItems.reduce((s, i) => s + (parseFloat(i.discountAmount) || 0), 0)
    saveBillMeta(billId, {
      goldRate: goldRate || '',
      silverRate: silverRate || '',
      oldGoldAmount: oldGoldAmount || '',
      oldSilverAmount: oldSilverAmount || '',
      discountAmount: itemDiscountsSum > 0 ? itemDiscountsSum.toString() : ''
    })

    await loadData()

    return { id: billId, customerName, mobile, items: cartItems, date, goldRate, silverRate, oldSilverAmount, oldGoldAmount }
  }

  const restoreAndDeleteSingleSale = async (id) => {
    // 1. Fetch sale entry to be deleted
    const { data: sale, error: fetchErr } = await supabase
      .from('sales')
      .select('*')
      .eq('id', id)
      .single()

    if (fetchErr || !sale) {
      throw new Error('விற்பனைப் பதிவு கண்டறியப்படவில்லை (Sale entry not found)')
    }

    const saleQty = parseInt(sale.quantity || 1)
    const saleWt = parseFloat(sale.weight || 0)

    // 2. Lookup Category ID
    let category = dbCategories.find(c => c.name === sale.category)
    if (!category) {
      const { data: cData } = await supabase.from('categories').select('*').eq('name', sale.category).maybeSingle()
      category = cData
    }

    // 3. Lookup Subcategory ID
    let subcategory = null
    if (sale.subcategory && category) {
      subcategory = dbSubcategories.find(s => s.name === sale.subcategory && s.category_id === category.id)
      if (!subcategory) {
        const { data: sData } = await supabase.from('subcategories').select('*').eq('category_id', category.id).eq('name', sale.subcategory).maybeSingle()
        subcategory = sData
      }
    }

    // 4. Lookup Variant ID
    let variant = null
    if (sale.variant && category) {
      variant = dbVariants.find(v => v.name === sale.variant && v.category_id === category.id && v.subcategory_id === (subcategory?.id || null))
      if (!variant) {
        const { data: vData } = await supabase.from('variants').select('*').eq('category_id', category.id).eq('subcategory_id', subcategory?.id || null).eq('name', sale.variant).maybeSingle()
        variant = vData
      }
    }

    // 5. Restore stock to stock_entries
    if (category) {
      const isWholesale = isWholesaleItem(sale.category, sale.subcategory, sale.variant, sale.detail)

      if (isWholesale) {
        const { data: existingStock } = await supabase
          .from('stock_entries')
          .select('*')
          .eq('category_id', category.id)
          .eq('subcategory_id', subcategory?.id || null)
          .eq('variant_id', variant?.id || null)
          .eq('detail', sale.detail || '')

        if (existingStock && existingStock.length > 0) {
          const currentEntry = existingStock[0]
          const updatedQty = (parseInt(currentEntry.quantity) || 0) + saleQty
          const updatedWeight = (parseFloat(currentEntry.weight) || 0) + saleWt
          await supabase
            .from('stock_entries')
            .update({
              quantity: updatedQty,
              weight: parseFloat(updatedWeight.toFixed(3))
            })
            .eq('id', currentEntry.id)
        } else {
          await supabase.from('stock_entries').insert({
            category_id: category.id,
            subcategory_id: subcategory?.id || null,
            variant_id: variant?.id || null,
            detail: sale.detail || '',
            weight: saleWt,
            quantity: saleQty
          })
        }
      } else {
        const { data: existingStock } = await supabase
          .from('stock_entries')
          .select('*')
          .eq('category_id', category.id)
          .eq('subcategory_id', subcategory?.id || null)
          .eq('variant_id', variant?.id || null)
          .eq('detail', sale.detail || '')
          .eq('weight', saleWt)

        if (existingStock && existingStock.length > 0) {
          const currentEntry = existingStock[0]
          const updatedQty = (parseInt(currentEntry.quantity) || 0) + saleQty
          await supabase
            .from('stock_entries')
            .update({ quantity: updatedQty })
            .eq('id', currentEntry.id)
        } else {
          await supabase.from('stock_entries').insert({
            category_id: category.id,
            subcategory_id: subcategory?.id || null,
            variant_id: variant?.id || null,
            detail: sale.detail || '',
            weight: saleWt,
            quantity: saleQty
          })
        }
      }

      // 6. Log to ledger (type ADD)
      await supabase.from('ledger').insert({
        type: 'ADD',
        category_name: sale.category,
        subcategory_name: sale.subcategory || null,
        variant_name: sale.variant || null,
        weight: saleWt
      })
    }

    // 7. Delete sale entry permanently from sales table
    const { data: delResult, error: deleteErr } = await supabase.from('sales').delete().eq('id', id).select()
    if (deleteErr) {
      throw new Error('விற்பனைப் பதிவை நீக்குவதில் பிழை (Failed to delete sale): ' + deleteErr.message)
    }
    if (!delResult || delResult.length === 0) {
      await supabase.from('sales').delete().eq('id', id)
    }
  }

  const deleteSale = async (id) => {
    try {
      await restoreAndDeleteSingleSale(id)
      await loadData()
      alert("விற்பனைப் பதிவு நீக்கப்பட்டு, அந்த நகை மீண்டும் இருப்புச் சரக்கில் (Live Stock) வெற்றிகரமாக சேர்க்கப்பட்டது! (Sale deleted and item restored to Live Stock successfully)")
    } catch (err) {
      console.error("Error deleting sale & restoring stock:", err)
      alert("பிழை: " + err.message)
    }
  }

  const deleteBill = async (saleIds = []) => {
    try {
      for (const id of saleIds) {
        await restoreAndDeleteSingleSale(id)
      }
      await loadData()
      alert("பில் நீக்கப்பட்டு, அதிலிருந்த நகைகள் அனைத்தும் மீண்டும் இருப்புச் சரக்கில் (Live Stock) வெற்றிகரமாக சேர்க்கப்பட்டன! (Bill deleted and all items restored to Live Stock)")
    } catch (err) {
      console.error("Error deleting bill & restoring stock:", err)
      alert("பிழை: " + err.message)
    }
  }

  // ── Auth gates ─────────────────────────────────────────────────────────────
  if (!user) {
    if (showSignup) return <Signup onBack={() => setShowSignup(false)} onSignupSuccess={() => setShowSignup(false)} />
    return <Login onLogin={setUser} onShowSignup={() => setShowSignup(true)} />
  }

  // ── Pages ──────────────────────────────────────────────────────────────────
  const pages = {
    dashboard: <Dashboard      products={products}   sales={soldItems}  setActiveTab={setActiveTab} />,
    stock:     <StockDashboard products={products}   onDelete={deleteProduct} onClearAllStock={clearAllStockData} role={user?.role} />,
    add:       <AddStock       onAddProduct={addProduct} />,
    sell:      <SellDashboard  products={products}   processSale={processSale} soldItems={soldItems} />,
    sold:        <SoldItems      soldItems={soldItems} onDeleteSale={deleteSale} onDeleteBill={deleteBill} />,
    old_buyback: <OldBuyback     buybacks={buybacks}   onAddBuyback={addBuyback} onDeleteBuyback={deleteBuyback} />,
    reports:     <Reports        products={products}   soldItems={soldItems} role={user?.role} deleteProduct={deleteProduct} />
  }

  const currentPage = pages[activeTab] || pages.dashboard

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        role={user?.role || 'admin'}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      <div className="app-content">
        <Header
          username={user?.name || 'User'}
          onLogout={handleLogout}
          onMenuClick={() => setIsSidebarOpen(true)}
          onRefresh={loadData}
        />
        <main className="container animate-fade-in">
          {currentPage}
        </main>
      </div>
    </div>
  )
}
