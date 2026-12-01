import React, { useState, useRef, useEffect } from 'react'
import { Printer, X, Share2, Download, CheckCircle2 } from 'lucide-react'
import html2canvas from 'html2canvas'
import billLogo from './bill_logo.png'
import bisHallmark from './bis_hallmark.png'
import eagleWatermark from './eagle_watermark.png'
import { saveBillMeta, getTodayRates, saveTodayRates } from '../utils/billUtils'

const BillModal = ({ bill, onClose }) => {
  const invoiceRef = useRef(null)
  const items = bill?.items || []
  const totalItemDiscounts = items.reduce((s, i) => s + (parseFloat(i.discountAmount) || 0), 0)
  const initialTodayRates = getTodayRates()

  const [goldRate, setGoldRate] = useState(bill?.goldRate || initialTodayRates.goldRate || '')
  const [silverRate, setSilverRate] = useState(bill?.silverRate || initialTodayRates.silverRate || '')
  const [oldSilverAmount, setOldSilverAmount] = useState(bill?.oldSilverAmount || '')
  const [oldGoldAmount, setOldGoldAmount] = useState(bill?.oldGoldAmount || '')
  const [discountAmount, setDiscountAmount] = useState(
    bill?.discountAmount !== undefined && bill?.discountAmount !== ''
      ? bill.discountAmount
      : (totalItemDiscounts > 0 ? totalItemDiscounts.toString() : '')
  )
  const [sharing, setSharing] = useState(false)
  const [shareNotice, setShareNotice] = useState('')

  useEffect(() => {
    if (!bill) return
    const itemDiscs = (bill.items || []).reduce((s, i) => s + (parseFloat(i.discountAmount) || 0), 0)
    const todayRates = getTodayRates()
    setGoldRate(bill.goldRate || todayRates.goldRate || '')
    setSilverRate(bill.silverRate || todayRates.silverRate || '')
    setOldGoldAmount(bill.oldGoldAmount || '')
    setOldSilverAmount(bill.oldSilverAmount || '')
    setDiscountAmount(
      bill.discountAmount !== undefined && bill.discountAmount !== ''
        ? bill.discountAmount
        : (itemDiscs > 0 ? itemDiscs.toString() : '')
    )
    setShareNotice('')
  }, [bill])

  const persistMeta = (patch) => {
    if (!bill?.id) return
    saveBillMeta(bill.id, {
      goldRate,
      silverRate,
      oldGoldAmount,
      oldSilverAmount,
      discountAmount,
      ...patch
    })
  }

  if (!bill) return null

  const totalQty = items.reduce((s, i) => s + (parseInt(i.quantity) || 1), 0)
  const totalWeight = items.reduce((s, i) => s + (parseFloat(i.weight) || 0), 0)
  const totalGross = items.reduce((s, i) => s + (parseFloat(i.grossAmount || i.subtotal || i.total) || 0), 0)

  // Taxable Value (Full Gross value before Discount — Discount is deducted AFTER GST)
  const totalTaxable = Math.max(0, totalGross)

  // GST 3% Breakdown (CGST 1.5% + SGST 1.5%)
  const cgstAmount = Number((totalTaxable * 0.015).toFixed(2))
  const sgstAmount = Number((totalTaxable * 0.015).toFixed(2))
  const totalGst = Number((cgstAmount + sgstAmount).toFixed(2))

  const subtotalWithGst = totalTaxable + totalGst

  const oldGoldVal = parseFloat(oldGoldAmount) || 0
  const oldSilverVal = parseFloat(oldSilverAmount) || 0
  const discountVal = parseFloat(discountAmount) || 0
  const totalOldDeductions = oldGoldVal + oldSilverVal

  // Deduct Old Gold, Old Silver, and Discount AFTER GST
  const rawFinalAmount = Math.max(0, subtotalWithGst - totalOldDeductions - discountVal)
  const finalBillAmount = Math.round(rawFinalAmount)
  const roundOff = Number((finalBillAmount - rawFinalAmount).toFixed(2))

  const billShortNo = bill.id ? bill.id.toString().slice(-6) : Date.now().toString().slice(-6)
  const fileName = `Idhayam_Bill_IDH-${billShortNo}.png`

  const handlePrint = () => {
    window.print()
  }

  const captureBillBlob = async () => {
    if (!invoiceRef.current) throw new Error('Invoice element not ready')
    const canvas = await html2canvas(invoiceRef.current, {
      scale: 2,
      backgroundColor: '#FFFFFF',
      useCORS: true,
      logging: false
    })
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Failed to generate bill image'))
      }, 'image/png', 1.0)
    })
  }

  const triggerDownload = (blob) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const handleDownloadImage = async () => {
    setSharing(true)
    setShareNotice('')
    try {
      const blob = await captureBillBlob()
      triggerDownload(blob)
      setShareNotice(`✅ பில் படம் (${fileName}) பதிவிறக்கம் செய்யப்பட்டது!`)
    } catch (err) {
      alert('படம் உருவாக்குவதில் பிழை: ' + err.message)
    } finally {
      setSharing(false)
    }
  }

  const handleWhatsAppShare = async () => {
    setSharing(true)
    setShareNotice('')
    try {
      const blob = await captureBillBlob()
      const file = new File([blob], fileName, { type: 'image/png' })
      const custName = bill.customerName || 'Customer'
      const summaryText = `இதயம் ஜூவல்லரி & நகை தொழிலகம்\nBill No: IDH-${billShortNo}\nCustomer: ${custName}\nTotal Qty: ${totalQty} pcs | Wt: ${totalWeight.toFixed(3)}g\nGrand Total: ₹${finalBillAmount.toLocaleString('en-IN')}.00\nநன்றி! மீண்டும் வருக!`

      // 1. Try native OS / Mobile file share (attaches PNG directly to WhatsApp on mobile)
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `Idhayam Jewellery Bill - IDH-${billShortNo}`,
            text: summaryText
          })
          setShareNotice('✅ பில் படம் வெற்றிகரமாக பகிரப்பட்டது!')
          setSharing(false)
          return
        } catch (shareErr) {
          if (shareErr.name === 'AbortError') {
            setSharing(false)
            return
          }
          // Fall through to clipboard + download + wa.me on desktop if native share fails
        }
      }

      // 2. Desktop fallback: Copy image to clipboard + Download PNG + Open WhatsApp
      let copiedToClipboard = false
      if (navigator.clipboard && window.ClipboardItem) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
          copiedToClipboard = true
        } catch (clipErr) {
          console.warn('Clipboard image write failed:', clipErr)
        }
      }

      triggerDownload(blob)

      const digits = (bill.mobile || '').replace(/\D/g, '')
      let waPhone = ''
      if (digits.length === 10) waPhone = `91${digits}`
      else if (digits.length === 12 && digits.startsWith('91')) waPhone = digits
      else if (digits.length > 10 && digits.startsWith('0')) waPhone = `91${digits.slice(-10)}`
      else if (digits.length >= 10) waPhone = digits

      const waUrl = waPhone
        ? `https://wa.me/${waPhone}?text=${encodeURIComponent(summaryText)}`
        : `https://wa.me/?text=${encodeURIComponent(summaryText)}`

      window.open(waUrl, '_blank', 'noopener,noreferrer')

      setShareNotice(
        copiedToClipboard
          ? '✅ பில் Image Copy & Download ஆகிவிட்டது! WhatsApp Chat-ல் Ctrl+V அழுத்தி Paste செய்யவும்!'
          : `✅ பில் படம் (${fileName}) Download ஆகிவிட்டது! WhatsApp-ல் Attach செய்து அனுப்பவும்.`
      )
    } catch (err) {
      alert('WhatsApp பகிர்வு பிழை: ' + err.message)
    } finally {
      setSharing(false)
    }
  }

  // Convert numbers to words (Rupees in English)
  const numberToEnglishWords = (num) => {
    if (!num || num === 0) return 'RUPEES ZERO ONLY'
    const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen ']
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
    const g = ['', 'Thousand', 'Million', 'Billion', 'Trillion']

    const check = (n) => {
      let str = ''
      if (n > 99) {
        str += a[Math.floor(n / 100)] + 'Hundred '
        n %= 100
      }
      if (n > 19) {
        str += b[Math.floor(n / 10)] + ' ' + a[n % 10]
      } else {
        str += a[n]
      }
      return str
    }

    let i = 0
    let words = ''
    let temp = Math.floor(num)
    while (temp > 0) {
      let rem = temp % 1000
      if (rem > 0) {
        words = check(rem) + g[i] + ' ' + words
      }
      temp = Math.floor(temp / 1000)
      i++
    }
    return 'RUPEES ' + words.trim() + ' ONLY'
  }

  const getItemPurity = (item) => {
    const text = `${item.category} ${item.variant} ${item.detail}`.toLowerCase()
    if (text.includes('92.5') || text.includes('925')) return '92.5'
    if (text.includes('gold') || text.includes('தங்கம்')) return '22K'
    return 'SILVER'
  }

  return (
    <div className="modal-overlay">
      <style>{`
        .modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0, 0, 0, 0.65);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 9999;
          padding: 16px;
        }

        .mahalaxmi-invoice-wrap {
          background: #FFFFFF !important;
          color: #000000;
          width: 860px;
          max-width: 96vw;
          max-height: 94vh;
          overflow-y: auto;
          border-radius: 6px;
          box-shadow: 0 20px 50px rgba(0,0,0,0.4);
          font-family: 'Noto Sans Tamil', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          position: relative;
        }

        .invoice-outer-box {
          border: 2.5px solid #000000;
          margin: 20px;
          padding: 18px 20px;
          background: #FFFFFF !important;
          box-sizing: border-box;
          color: #000000;
          -webkit-font-smoothing: antialiased;
          position: relative;
          overflow: hidden;
        }

        .invoice-watermark-layer {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          z-index: 1;
        }

        .invoice-watermark-img {
          width: 78%;
          max-width: 560px;
          height: auto;
          object-fit: contain;
        }

        .invoice-foreground {
          position: relative;
          z-index: 2;
        }

        /* Top Header */
        .invoice-header-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
          padding-bottom: 10px;
          border-bottom: 2px solid #000000;
        }

        .invoice-title-center {
          text-align: center;
          flex: 1;
          padding: 0 10px;
        }

        .invoice-main-title {
          font-size: 15px;
          font-weight: 900;
          letter-spacing: 2.5px;
          text-transform: uppercase;
          color: #000000;
          margin-bottom: 3px;
        }

        .invoice-copy-label {
          font-size: 11px;
          color: #000000;
          font-weight: 800;
          text-align: right;
          width: 90px;
        }

        .brand-name-header {
          font-size: 21px;
          font-weight: 900;
          color: #6B0F0F;
          letter-spacing: 0.3px;
          margin-top: 2px;
          margin-bottom: 4px;
          line-height: 1.25;
        }

        .brand-sub-details {
          font-size: 11.5px;
          font-weight: 700;
          color: #000000;
          line-height: 1.45;
        }

        .brand-gstin-line {
          font-size: 12.5px;
          font-weight: 900;
          color: #000000;
          margin-top: 3px;
          letter-spacing: 0.5px;
        }

        .today-rate-strip {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 24px;
          padding: 6px 12px;
          margin: 0 0 10px 0;
          border: 1.5px solid #000000;
          border-radius: 4px;
          background: transparent;
          font-size: 12px;
          font-weight: 900;
          color: #000000;
        }

        /* Meta Info Boxes */
        .meta-boxes-grid {
          display: grid;
          grid-template-columns: 1.4fr 1fr;
          gap: 12px;
          margin-top: 10px;
          margin-bottom: 12px;
        }

        .meta-box-card {
          border: 1.5px solid #000000;
          border-radius: 4px;
          overflow: hidden;
          background: transparent !important;
        }

        .meta-box-header {
          background: rgba(229, 231, 235, 0.72);
          border-bottom: 1.5px solid #000000;
          padding: 5px 10px;
          font-size: 11.5px;
          font-weight: 900;
          color: #000000;
        }

        .meta-box-body {
          padding: 8px 10px;
          font-size: 12px;
          font-weight: 700;
          line-height: 1.5;
          color: #000000;
        }

        .meta-table-right {
          width: 100%;
          font-size: 12px;
          border-collapse: collapse;
          color: #000000;
        }

        .meta-table-right td {
          padding: 3px 6px;
          vertical-align: top;
          border: none !important;
          color: #000000;
          font-weight: 800;
        }

        /* Invoice Table */
        .invoice-items-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 6px;
          margin-bottom: 12px;
          font-size: 11.5px;
          border: 1.5px solid #000000;
        }

        .invoice-items-table th {
          background: rgba(229, 231, 235, 0.72) !important;
          color: #000000 !important;
          border: 1.5px solid #000000 !important;
          padding: 7px 5px;
          font-weight: 900;
          font-size: 11px;
          text-align: center;
        }

        .invoice-items-table td {
          border: 1.2px solid #000000 !important;
          padding: 7px 5px;
          vertical-align: middle;
          background: transparent !important;
          color: #000000;
          font-weight: 700;
        }

        .invoice-items-table tfoot td {
          background: rgba(229, 231, 235, 0.72) !important;
          border: 1.5px solid #000000 !important;
          font-weight: 900;
          color: #000000;
          padding: 7px 5px;
        }

        /* Summary Bottom Grid */
        .invoice-bottom-grid {
          display: grid;
          grid-template-columns: 1.3fr 1fr;
          gap: 16px;
          margin-top: 8px;
        }

        .terms-left-box {
          border: 1.5px solid #000000;
          border-radius: 4px;
          padding: 10px 12px;
          font-size: 11px;
          font-weight: 700;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          color: #000000;
        }

        .totals-right-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12px;
          color: #000000;
        }

        .totals-right-table td {
          padding: 4px 6px;
          border: none !important;
          color: #000000;
          font-weight: 800;
        }

        .totals-right-table tr.grand-row td {
          border-top: 2px solid #000000 !important;
          border-bottom: 2px solid #000000 !important;
          font-size: 15.5px;
          font-weight: 900;
          color: #000000;
          padding: 6px;
        }

        /* Signatures */
        .signatures-bottom-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-top: 26px;
          padding: 0 10px;
        }

        .sig-block {
          text-align: center;
          font-size: 11.5px;
          font-weight: 800;
          color: #000000;
        }

        .sig-line {
          border-top: 1.5px solid #000000;
          width: 160px;
          padding-top: 4px;
          margin-top: 32px;
          color: #000000;
          font-weight: 800;
        }

        /* Print Settings */
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: #FFFFFF !important;
          }
          body * {
            visibility: hidden;
          }
          .modal-overlay, .mahalaxmi-invoice-wrap, .mahalaxmi-invoice-wrap * {
            visibility: visible;
          }
          .modal-overlay {
            position: absolute;
            left: 0; top: 0;
            width: 100%; height: 100%;
            background: #FFFFFF !important;
            padding: 0 !important;
            display: block !important;
          }
          .mahalaxmi-invoice-wrap {
            box-shadow: none !important;
            border: none !important;
            width: 100% !important;
            max-width: 100% !important;
            max-height: none !important;
            overflow: visible !important;
            background: #FFFFFF !important;
          }
          .invoice-outer-box {
            margin: 0 !important;
            padding: 12px 14px !important;
            border: 2.5px solid #000000 !important;
            color: #000000 !important;
          }
          .invoice-outer-box *:not(.brand-name-header) {
            color: #000000 !important;
          }
          .meta-table-right td,
          .totals-right-table td {
            border: none !important;
          }
          .totals-right-table tr.grand-row td {
            border-top: 2px solid #000000 !important;
            border-bottom: 2px solid #000000 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="mahalaxmi-invoice-wrap animate-fade-in" onClick={e => e.stopPropagation()}>

        {/* Top Control Bar (Hidden when printing) */}
        <div className="no-print" style={{
          background: '#0F3D34', borderBottom: '1px solid rgba(255,255,255,0.1)',
          padding: '12px 20px', borderRadius: '6px 6px 0 0'
        }}>
          {/* Row 1: Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ color: '#F0DFA8', fontWeight: 700, fontSize: '13.5px' }}>
              🧾 GST INVOICE (3% GST) அச்சு வடிவம்
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                onClick={handleWhatsAppShare}
                disabled={sharing}
                style={{
                  background: '#25D366',
                  color: '#FFFFFF', border: 'none', padding: '6px 14px', borderRadius: '6px',
                  fontWeight: 700, fontSize: '12.5px', cursor: sharing ? 'wait' : 'pointer',
                  display: 'flex', alignItems: 'center', gap: '6px'
                }}
                title="பில் படத்தை WhatsApp-ல் அனுப்ப"
              >
                <Share2 size={14} /> {sharing ? 'தயாராகிறது...' : 'WhatsApp பில் படம்'}
              </button>
              <button
                onClick={handleDownloadImage}
                disabled={sharing}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  color: '#F0DFA8', border: '1px solid rgba(240,223,168,0.4)', padding: '6px 12px', borderRadius: '6px',
                  fontWeight: 700, fontSize: '12px', cursor: sharing ? 'wait' : 'pointer',
                  display: 'flex', alignItems: 'center', gap: '5px'
                }}
                title="பில் படத்தை PNG-ஆக சேமிக்க"
              >
                <Download size={14} /> Image
              </button>
              <button
                onClick={handlePrint}
                style={{
                  background: 'linear-gradient(135deg, #C8A96A 0%, #A6834A 100%)',
                  color: '#0F1A17', border: 'none', padding: '6px 16px', borderRadius: '6px',
                  fontWeight: 700, fontSize: '12.5px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                }}
              >
                <Printer size={15} /> பில் அச்சிடு (Print)
              </button>
              <button
                onClick={onClose}
                style={{
                  background: 'rgba(255,255,255,0.15)', color: '#fff', border: 'none',
                  width: '30px', height: '30px', borderRadius: '6px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {shareNotice && (
            <div style={{
              background: 'rgba(37, 211, 102, 0.18)',
              border: '1px solid #25D366',
              color: '#ECFDF5',
              padding: '6px 12px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 600,
              marginBottom: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <CheckCircle2 size={15} color="#4ADE80" />
              <span>{shareNotice}</span>
            </div>
          )}

          {/* Row 2: Rate & Deduction Updates */}
          <div style={{
            display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap',
            background: 'rgba(0,0,0,0.2)', padding: '6px 12px', borderRadius: '6px'
          }}>
            <div style={{ fontSize: '11px', color: '#C8A96A', fontWeight: 700 }}>இன்றைய விலை / கழிவு:</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <label style={{ color: '#ddd', fontSize: '11px' }}>தங்கம் (1g):</label>
              <input
                type="text"
                placeholder="7250"
                value={goldRate}
                onChange={e => {
                  setGoldRate(e.target.value)
                  persistMeta({ goldRate: e.target.value })
                  saveTodayRates({ goldRate: e.target.value })
                }}
                style={{ width: '65px', padding: '2px 6px', borderRadius: '4px', border: '1px solid #C8A96A', background: '#0D1A17', color: '#FFFDF6', fontSize: '11px' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <label style={{ color: '#ddd', fontSize: '11px' }}>வெள்ளி (1g):</label>
              <input
                type="text"
                placeholder="105"
                value={silverRate}
                onChange={e => {
                  setSilverRate(e.target.value)
                  persistMeta({ silverRate: e.target.value })
                  saveTodayRates({ silverRate: e.target.value })
                }}
                style={{ width: '60px', padding: '2px 6px', borderRadius: '4px', border: '1px solid #C8A96A', background: '#0D1A17', color: '#FFFDF6', fontSize: '11px' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <label style={{ color: '#ddd', fontSize: '11px' }}>பழைய தங்கம் (₹):</label>
              <input
                type="text"
                placeholder="0"
                value={oldGoldAmount}
                onChange={e => {
                  setOldGoldAmount(e.target.value)
                  persistMeta({ oldGoldAmount: e.target.value })
                }}
                style={{ width: '65px', padding: '2px 6px', borderRadius: '4px', border: '1px solid #C8A96A', background: '#0D1A17', color: '#FFFDF6', fontSize: '11px' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <label style={{ color: '#ddd', fontSize: '11px' }}>பழைய வெள்ளி (₹):</label>
              <input
                type="text"
                placeholder="0"
                value={oldSilverAmount}
                onChange={e => {
                  setOldSilverAmount(e.target.value)
                  persistMeta({ oldSilverAmount: e.target.value })
                }}
                style={{ width: '65px', padding: '2px 6px', borderRadius: '4px', border: '1px solid #C8A96A', background: '#0D1A17', color: '#FFFDF6', fontSize: '11px' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <label style={{ color: '#F0DFA8', fontSize: '11px', fontWeight: 700 }}>தள்ளுபடி (Discount ₹):</label>
              <input
                type="text"
                placeholder="0"
                value={discountAmount}
                onChange={e => {
                  setDiscountAmount(e.target.value)
                  persistMeta({ discountAmount: e.target.value })
                }}
                style={{ width: '65px', padding: '2px 6px', borderRadius: '4px', border: '1px solid #C8A96A', background: '#0D1A17', color: '#FFFDF6', fontSize: '11px', fontWeight: 700 }}
              />
            </div>
          </div>
        </div>

        {/* Printable / Capturable Outer Box */}
        <div className="invoice-outer-box" ref={invoiceRef}>

          {/* Subtle Blended Eagle Watermark Background */}
          <div className="invoice-watermark-layer" aria-hidden="true">
            <img src={eagleWatermark} alt="" className="invoice-watermark-img" />
          </div>

          <div className="invoice-foreground">

          {/* Header Top: GST INVOICE + Logos */}
          <div className="invoice-header-top">
            <div style={{ width: '85px', textAlign: 'left' }}>
              <img src={billLogo} alt="Logo" style={{ height: '62px', objectFit: 'contain' }} />
            </div>

            <div className="invoice-title-center">
              <div className="invoice-main-title">GST INVOICE</div>
              <div className="brand-name-header">இதயம் ஜூவல்லரி &amp; நகை தொழிலகம்</div>
              <div className="brand-sub-details">
                940/E, SKS வில்லா, ரத்தினவிலாஸ் பஸ்ஸ்டாப், சிவகாசி. | கிளை: 7, கீழரத வீதி, சிவகாசி.<br />
                Contact: +91 95979 76729 | +91 81480 03454
              </div>
              <div className="brand-gstin-line">GSTIN: 33AUIPL7759H1Z8</div>
            </div>

            {/* BIS Hallmark Official Logo & Copy Label */}
            <div style={{ width: '85px', textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <div className="invoice-copy-label">Original Copy</div>
              <img src={bisHallmark} alt="BIS Hallmark" style={{ height: '54px', objectFit: 'contain', marginTop: '4px' }} />
            </div>
          </div>

          {/* Today Gold & Silver Rate Strip inside Printable Bill (Always shown) */}
          <div className="today-rate-strip">
            <span>
              Today Gold Rate (1g): {goldRate ? `₹${Number(goldRate).toLocaleString('en-IN')}` : '₹ ________'}
            </span>
            <span>|</span>
            <span>
              Today Silver Rate (1g): {silverRate ? `₹${Number(silverRate).toLocaleString('en-IN')}` : '₹ ________'}
            </span>
          </div>

          {/* Two Boxes: Details of Receiver | Invoice Info */}
          <div className="meta-boxes-grid">
            <div className="meta-box-card">
              <div className="meta-box-header">
                Details of Receiver | Billed to:
              </div>
              <div className="meta-box-body">
                <div style={{ fontSize: '14px', fontWeight: 900, color: '#000000' }}>
                  {bill.customerName || 'Walk-in Customer'}
                </div>
                <div style={{ marginTop: '2px', color: '#000000', fontWeight: 700 }}>
                  Contact: {bill.mobile || '—'}
                </div>
                <div style={{ color: '#000000', fontSize: '11.5px', fontWeight: 700, marginTop: '2px' }}>
                  State: Tamil Nadu (33)
                </div>
              </div>
            </div>

            <div className="meta-box-card">
              <div className="meta-box-header">
                Invoice Details:
              </div>
              <div className="meta-box-body" style={{ padding: '8px 10px' }}>
                <table className="meta-table-right">
                  <tbody>
                    <tr>
                      <td style={{ color: '#000000', fontWeight: 800, width: '90px' }}>Invoice No</td>
                      <td style={{ width: '10px', fontWeight: 800 }}>:</td>
                      <td style={{ fontWeight: 900, color: '#000000' }}>IDH-{billShortNo}</td>
                    </tr>
                    <tr>
                      <td style={{ color: '#000000', fontWeight: 800 }}>Date</td>
                      <td style={{ fontWeight: 800 }}>:</td>
                      <td style={{ fontWeight: 800, color: '#000000' }}>{bill.date ? new Date(bill.date).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Items Table (GST% = 3% on Gross Value before Discount) */}
          <table className="invoice-items-table">
            <thead>
              <tr>
                <th style={{ width: '4%' }}>#</th>
                <th style={{ textAlign: 'left', width: '27%' }}>Product (பொருள் விவரம்)</th>
                <th style={{ width: '8%' }}>Purity</th>
                <th style={{ width: '7%' }}>Qty</th>
                <th style={{ textAlign: 'right', width: '11%' }}>Weight (g)</th>
                <th style={{ textAlign: 'right', width: '11%' }}>Rate (₹)</th>
                <th style={{ textAlign: 'right', width: '12%' }}>Taxable Value</th>
                <th style={{ width: '7%' }}>GST%</th>
                <th style={{ textAlign: 'right', width: '11%' }}>GST Amt</th>
                <th style={{ textAlign: 'right', width: '13%' }}>Total (₹)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => {
                const gross = parseFloat(item.grossAmount || item.subtotal || item.total || 0)
                const taxable = Math.max(0, gross)
                const gstAmt = Number((taxable * 0.03).toFixed(2))
                const rowTotal = Number((taxable + gstAmt).toFixed(2))
                const ratePerGram = (item.weight && item.weight > 0) ? (gross / item.weight) : (item.pricePerGram || 0)
                const purity = getItemPurity(item)

                return (
                  <tr key={idx}>
                    <td style={{ textAlign: 'center', color: '#000000', fontWeight: 800 }}>{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: 900, color: '#000000' }}>
                        {item.variant || item.subcategory || item.category}
                      </div>
                      <div style={{ fontSize: '10.5px', color: '#000000', fontWeight: 700 }}>
                        {item.category} {item.detail ? `· ${item.detail}` : ''}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 800, color: '#000000' }}>{purity}</td>
                    <td style={{ textAlign: 'center', fontWeight: 800, color: '#000000' }}>{item.quantity || 1}</td>
                    <td style={{ textAlign: 'right', fontWeight: 800, color: '#000000' }}>{(item.weight || 0).toFixed(3)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 800, color: '#000000' }}>
                      {ratePerGram > 0 ? Number(ratePerGram.toFixed(1)).toLocaleString('en-IN') : '—'}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 800, color: '#000000' }}>
                      {taxable.toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 900, color: '#000000' }}>
                      3%
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 800, color: '#000000' }}>
                      {gstAmt.toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 900, color: '#000000' }}>
                      {rowTotal.toFixed(2)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan="3" style={{ textAlign: 'right' }}>Total :</td>
                <td style={{ textAlign: 'center' }}>{totalQty}</td>
                <td style={{ textAlign: 'right' }}>{totalWeight.toFixed(3)}</td>
                <td></td>
                <td style={{ textAlign: 'right' }}>{totalTaxable.toFixed(2)}</td>
                <td style={{ textAlign: 'center' }}>3%</td>
                <td style={{ textAlign: 'right' }}>{totalGst.toFixed(2)}</td>
                <td style={{ textAlign: 'right' }}>{subtotalWithGst.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>

          {/* Bottom Grid: Declaration & Terms (Left) + Totals Box (Right) */}
          <div className="invoice-bottom-grid">
            {/* Left Box: Declaration, Terms & Amount in Words */}
            <div className="terms-left-box">
              <div>
                <div style={{ fontWeight: 900, color: '#000000', marginBottom: '5px', textTransform: 'uppercase', fontSize: '11px' }}>
                  Declaration &amp; Terms:
                </div>
                <div style={{ color: '#000000', lineHeight: '1.55', fontSize: '10.5px', fontWeight: 700 }}>
                  • 916 தங்கம் மற்றும் வெள்ளி நகைகள் ஆர்டரின் பேரில் சிறந்த முறையில் செய்து தரப்படும்.<br />
                  • வெள்ளி கொலுசுகளுக்கு செய்கூலி, சேதாரம் இல்லை.<br />
                  • Goods once sold can be exchanged with original bill within 7 days.<br />
                  • Prices are inclusive of GST.
                </div>
              </div>

              <div style={{ marginTop: '10px', paddingTop: '7px', borderTop: '1.5px dashed #000000' }}>
                <span style={{ fontSize: '10px', color: '#000000', display: 'block', fontWeight: 900, textTransform: 'uppercase' }}>
                  Amount in Words:
                </span>
                <span style={{ fontSize: '11px', fontWeight: 900, color: '#000000' }}>
                  {numberToEnglishWords(finalBillAmount)}
                </span>
              </div>
            </div>

            {/* Right Box: Totals Breakdown Box (Discount deducted AFTER GST & Old Gold/Silver) */}
            <div style={{ border: '1.5px solid #000000', borderRadius: '4px', padding: '8px 12px', background: 'transparent' }}>
              <table className="totals-right-table">
                <tbody>
                  <tr>
                    <td>Taxable Value</td>
                    <td style={{ textAlign: 'right' }}>{totalTaxable.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td>CGST (1.5%)</td>
                    <td style={{ textAlign: 'right' }}>{cgstAmount.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td>SGST (1.5%)</td>
                    <td style={{ textAlign: 'right' }}>{sgstAmount.toFixed(2)}</td>
                  </tr>

                  {oldGoldVal > 0 && (
                    <tr>
                      <td style={{ color: '#000000', fontWeight: 800 }}>Less Old Gold</td>
                      <td style={{ textAlign: 'right', color: '#000000', fontWeight: 800 }}>-₹{oldGoldVal.toLocaleString('en-IN')}</td>
                    </tr>
                  )}

                  {oldSilverVal > 0 && (
                    <tr>
                      <td style={{ color: '#000000', fontWeight: 800 }}>Less Old Silver</td>
                      <td style={{ textAlign: 'right', color: '#000000', fontWeight: 800 }}>-₹{oldSilverVal.toLocaleString('en-IN')}</td>
                    </tr>
                  )}

                  {discountVal > 0 && (
                    <tr>
                      <td style={{ color: '#000000', fontWeight: 800 }}>Less Discount (தள்ளுபடி)</td>
                      <td style={{ textAlign: 'right', color: '#000000', fontWeight: 800 }}>-₹{discountVal.toLocaleString('en-IN')}</td>
                    </tr>
                  )}

                  {roundOff !== 0 && (
                    <tr style={{ fontSize: '11.5px' }}>
                      <td>Round Off</td>
                      <td style={{ textAlign: 'right' }}>{roundOff.toFixed(2)}</td>
                    </tr>
                  )}

                  <tr className="grand-row">
                    <td>Total</td>
                    <td style={{ textAlign: 'right' }}>₹ {finalBillAmount.toLocaleString('en-IN')}.00</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Signatures (Customer Signature & Authorised Signatory) */}
          <div className="signatures-bottom-row">
            <div className="sig-block">
              <div style={{ height: '32px' }}></div>
              <div className="sig-line">Customer Signature</div>
            </div>
            <div className="sig-block">
              <div style={{ height: '32px' }}></div>
              <div className="sig-line">
                For இதயம் ஜூவல்லரி<br />
                <span style={{ fontSize: '10.5px', color: '#000000', fontWeight: 800 }}>Authorised Signatory</span>
              </div>
            </div>
          </div>

          </div>

        </div>

      </div>
    </div>
  )
}

export default BillModal
