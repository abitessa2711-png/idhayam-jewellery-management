import React, { useState } from 'react'
import { Printer, X } from 'lucide-react'
import billLogo from './bill_logo.png'

const BillModal = ({ bill, onClose }) => {
  if (!bill) return null
  const [goldRate, setGoldRate] = useState(bill.goldRate || '')
  const [silverRate, setSilverRate] = useState(bill.silverRate || '')
  const [oldSilverAmount, setOldSilverAmount] = useState(bill.oldSilverAmount || '')
  const [oldGoldAmount, setOldGoldAmount] = useState(bill.oldGoldAmount || '')
  const items = bill.items || []

  const totalQty = items.reduce((s, i) => s + (parseInt(i.quantity) || 1), 0)
  const totalWeight = items.reduce((s, i) => s + (parseFloat(i.weight) || 0), 0)
  const totalGross = items.reduce((s, i) => s + (parseFloat(i.grossAmount || i.subtotal || i.total) || 0), 0)
  const totalDiscount = items.reduce((s, i) => s + (parseFloat(i.discountAmount) || 0), 0)
  
  // Taxable Value (Base amount before GST)
  const totalTaxable = Math.max(0, totalGross - totalDiscount)
  
  // GST 3% Breakdown: CGST 1.5% + SGST 1.5%
  const totalCgst = Number((totalTaxable * 0.015).toFixed(2))
  const totalSgst = Number((totalTaxable * 0.015).toFixed(2))
  const totalGst = Number((totalCgst + totalSgst).toFixed(2))
  
  const subtotalWithGst = totalTaxable + totalGst
  
  const oldGoldVal = parseFloat(oldGoldAmount) || 0
  const oldSilverVal = parseFloat(oldSilverAmount) || 0
  const totalOldDeductions = oldGoldVal + oldSilverVal
  
  const rawFinalAmount = Math.max(0, subtotalWithGst - totalOldDeductions)
  const finalBillAmount = Math.round(rawFinalAmount)
  const roundOff = Number((finalBillAmount - rawFinalAmount).toFixed(2))

  const handlePrint = () => {
    window.print()
  }

  // Convert numbers to words (Rupees in English)
  const numberToEnglishWords = (num) => {
    if (!num || num === 0) return 'Rupees Zero Only'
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

  return (
    <div className="modal-overlay">
      <style>{`
        .gst-invoice-container {
          background: #FFFFFF !important;
          color: #111827;
          width: 860px;
          max-width: 95vw;
          max-height: 94vh;
          overflow-y: auto;
          border-radius: 8px;
          box-shadow: 0 25px 65px rgba(0,0,0,0.3);
          border: 1px solid #D1D5DB;
          font-family: 'Noto Sans Tamil', 'Inter', -apple-system, sans-serif;
          position: relative;
        }

        .invoice-sheet {
          padding: 24px 30px;
          background: #FFFFFF !important;
          position: relative;
        }

        .invoice-top-banner {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #111827;
          padding-bottom: 6px;
          margin-bottom: 12px;
        }

        .invoice-main-heading {
          font-size: 18px;
          font-weight: 800;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: #111827;
        }

        .invoice-copy-tag {
          font-size: 11px;
          color: #4B5563;
          font-weight: 600;
        }

        .shop-header-wrap {
          text-align: center;
          margin-bottom: 14px;
        }

        .shop-title-text {
          font-size: 26px;
          font-weight: 900;
          color: #0F3D34;
          letter-spacing: 0.5px;
          line-height: 1.2;
          margin-bottom: 4px;
        }

        .shop-sub-info {
          font-size: 11px;
          color: #374151;
          line-height: 1.5;
        }

        .gstin-pill {
          display: inline-block;
          font-weight: 800;
          color: #0F3D34;
          font-size: 12px;
          margin-top: 2px;
        }

        .customer-meta-box {
          display: grid;
          grid-template-columns: 1.5fr 1fr;
          border: 1px solid #9CA3AF;
          border-radius: 6px;
          padding: 10px 14px;
          margin-bottom: 14px;
          background: #FFFFFF !important;
          font-size: 12px;
        }

        .meta-col-right {
          text-align: right;
          line-height: 1.6;
        }

        .gst-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 14px;
          font-size: 11.5px;
          background: #FFFFFF !important;
        }

        .gst-table th {
          background: #FFFFFF !important;
          color: #111827 !important;
          border-top: 1.5px solid #111827 !important;
          border-bottom: 1.5px solid #111827 !important;
          border-left: 1px solid #E5E7EB;
          border-right: 1px solid #E5E7EB;
          padding: 7px 6px;
          font-weight: 700;
          font-size: 10.5px;
          text-align: center;
        }

        .gst-table td {
          padding: 7px 6px;
          border: 1px solid #E5E7EB !important;
          vertical-align: middle;
          background: #FFFFFF !important;
        }

        .gst-table tfoot td {
          font-weight: 700;
          background: #FFFFFF !important;
          border-top: 1.5px solid #111827 !important;
          border-bottom: 1.5px solid #111827 !important;
          padding: 8px 6px;
        }

        .gst-summary-grid {
          display: grid;
          grid-template-columns: 1.25fr 1fr;
          gap: 20px;
          font-size: 11.5px;
          margin-bottom: 16px;
          background: #FFFFFF !important;
        }

        .totals-block-white {
          background: #FFFFFF !important;
          border: 1px solid #9CA3AF;
          border-radius: 6px;
          padding: 10px 14px;
        }

        .totals-row-gst {
          display: flex;
          justify-content: space-between;
          padding: 3.5px 0;
          font-weight: 500;
          color: #1F2937;
        }

        .totals-row-gst.highlight-gst {
          color: #0F3D34;
          font-weight: 600;
        }

        .totals-row-gst.grand-total-gst {
          border-top: 1.5px double #111827;
          margin-top: 5px;
          padding-top: 6px;
          font-size: 14.5px;
          font-weight: 800;
          color: #0F3D34;
        }

        .signature-section-white {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-top: 30px;
          padding: 0 10px;
          font-size: 11.5px;
          font-weight: 600;
          color: #374151;
        }

        .signature-line-white {
          border-top: 1px solid #111827;
          width: 160px;
          text-align: center;
          padding-top: 5px;
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm 12mm 10mm 12mm !important;
          }
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: #FFFFFF !important;
          }
          body * {
            visibility: hidden;
          }
          .modal-overlay, .gst-invoice-container, .gst-invoice-container * {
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
          .gst-invoice-container {
            box-shadow: none !important;
            border: none !important;
            width: 100% !important;
            max-width: 100% !important;
            max-height: none !important;
            overflow: visible !important;
            background: #FFFFFF !important;
          }
          .invoice-sheet {
            padding: 0 !important;
            background: #FFFFFF !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="gst-invoice-container animate-fade-in" onClick={e => e.stopPropagation()}>

        {/* Top Control Bar (Hidden when printing) */}
        <div className="no-print" style={{
          background: '#0F3D34', borderBottom: '1px solid rgba(255,255,255,0.1)',
          padding: '12px 24px'
        }}>
          {/* Row 1: Title & Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '15px' }}>
            <span style={{ color: '#F0DFA8', fontWeight: 600, fontSize: '14px' }}>
              🧾 ஜிஎஸ்டி பில் அச்சு வடிவம் (GST Invoice 1.5% + 1.5%)
            </span>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={handlePrint}
                style={{
                  background: 'linear-gradient(135deg, #C8A96A 0%, #A6834A 100%)',
                  color: '#0F1A17', border: 'none', padding: '7px 18px', borderRadius: '8px',
                  fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                }}
              >
                <Printer size={15} /> பில் அச்சிடு (Print Bill)
              </button>
              <button
                onClick={onClose}
                style={{
                  background: 'rgba(255,255,255,0.15)', color: '#fff', border: 'none',
                  width: '32px', height: '32px', borderRadius: '8px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Row 2: Rate Controls */}
          <div style={{
            display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap',
            background: 'rgba(0,0,0,0.2)', padding: '8px 14px', borderRadius: '8px'
          }}>
            <div style={{ fontSize: '11px', color: '#C8A96A', fontWeight: 700 }}>இன்றைய விலை / பழைய நகை கழிவு:</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <label style={{ color: '#ddd', fontSize: '11px' }}>தங்கம் (1g):</label>
              <input
                type="text"
                placeholder="7250"
                value={goldRate}
                onChange={e => setGoldRate(e.target.value)}
                style={{ width: '75px', padding: '3px 6px', borderRadius: '4px', border: '1px solid #C8A96A', background: '#0D1A17', color: '#FFFDF6', fontSize: '11px' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <label style={{ color: '#ddd', fontSize: '11px' }}>வெள்ளி (1g):</label>
              <input
                type="text"
                placeholder="105"
                value={silverRate}
                onChange={e => setSilverRate(e.target.value)}
                style={{ width: '70px', padding: '3px 6px', borderRadius: '4px', border: '1px solid #C8A96A', background: '#0D1A17', color: '#FFFDF6', fontSize: '11px' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <label style={{ color: '#ddd', fontSize: '11px' }}>பழைய தங்கம் (₹):</label>
              <input
                type="text"
                placeholder="0"
                value={oldGoldAmount}
                onChange={e => setOldGoldAmount(e.target.value)}
                style={{ width: '75px', padding: '3px 6px', borderRadius: '4px', border: '1px solid #C8A96A', background: '#0D1A17', color: '#FFFDF6', fontSize: '11px' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <label style={{ color: '#ddd', fontSize: '11px' }}>பழைய வெள்ளி (₹):</label>
              <input
                type="text"
                placeholder="0"
                value={oldSilverAmount}
                onChange={e => setOldSilverAmount(e.target.value)}
                style={{ width: '75px', padding: '3px 6px', borderRadius: '4px', border: '1px solid #C8A96A', background: '#0D1A17', color: '#FFFDF6', fontSize: '11px' }}
              />
            </div>
          </div>
        </div>

        {/* Printable Invoice Sheet (Clean Pure White Background) */}
        <div className="invoice-sheet">

          {/* Top Banner */}
          <div className="invoice-top-banner">
            <span className="invoice-main-heading">GST INVOICE / வரி ரசீது</span>
            <span className="invoice-copy-tag">Original Copy / அசல் பிரதி</span>
          </div>

          {/* Shop Header Section */}
          <div className="shop-header-wrap">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginBottom: '4px' }}>
              <img src={billLogo} alt="Logo" style={{ height: '65px', objectFit: 'contain' }} />
              <div>
                <div className="shop-title-text">இதயம் ஜூவல்லரி &amp; நகை தொழிலகம்</div>
                <div className="shop-sub-info">
                  📍 940/E, SKS வில்லா, ரத்தினவிலாஸ் பஸ்ஸ்டாப், சிவகாசி. | கிளை: 7, கீழரத வீதி, சிவகாசி.<br />
                  📞 95979 76729 | 81480 03454
                </div>
                <div className="gstin-pill">GSTIN: 33AUIPL7759H1Z8</div>
              </div>
            </div>

            {/* Today Rate Display Box (inside printable bill) */}
            {(goldRate || silverRate) && (
              <div style={{
                display: 'inline-flex',
                gap: '20px',
                marginTop: '4px',
                padding: '3px 12px',
                border: '1px solid #D1D5DB',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: '700',
                color: '#111827'
              }}>
                {goldRate && <span>Today Gold Rate (1g): ₹{Number(goldRate).toLocaleString('en-IN')}</span>}
                {silverRate && <span>Today Silver Rate (1g): ₹{Number(silverRate).toLocaleString('en-IN')}</span>}
              </div>
            )}
          </div>

          {/* Customer & Invoice Meta Details (Clean White Box) */}
          <div className="customer-meta-box">
            <div>
              <span style={{ color: '#6B7280', fontSize: '10.5px', fontWeight: 600 }}>வாடிக்கையாளர் விவரம் / Billed To:</span>
              <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#111827', marginTop: '2px' }}>
                {bill.customerName || 'Walk-in Customer'}
              </div>
              {bill.mobile && <div style={{ color: '#4B5563', marginTop: '2px' }}>Ph: {bill.mobile}</div>}
            </div>
            <div className="meta-col-right">
              <div><b>பில் எண் / Invoice No:</b> IDH-{bill.id ? bill.id.toString().slice(-6) : Date.now().toString().slice(-6)}</div>
              <div><b>தேதி / Date:</b> {bill.date ? new Date(bill.date).toLocaleString('en-IN') : new Date().toLocaleString('en-IN')}</div>
              <div><b>கட்டண முறை / Payment:</b> Cash / நேரடி</div>
            </div>
          </div>

          {/* Items Table with 1.5% CGST + 1.5% SGST Breakdown */}
          <table className="gst-table">
            <thead>
              <tr>
                <th style={{ width: '4%' }}>#</th>
                <th style={{ textAlign: 'left', width: '28%' }}>பொருள் விவரம் (Description)</th>
                <th style={{ width: '8%' }}>Qty</th>
                <th style={{ textAlign: 'right', width: '11%' }}>எடை (Weight g)</th>
                <th style={{ textAlign: 'right', width: '10%' }}>விலை (Rate ₹)</th>
                <th style={{ textAlign: 'right', width: '13%' }}>வரிக்குட்பட்ட மதிப்பு (Taxable)</th>
                <th style={{ textAlign: 'right', width: '10%' }}>CGST (1.5%)</th>
                <th style={{ textAlign: 'right', width: '10%' }}>SGST (1.5%)</th>
                <th style={{ textAlign: 'right', width: '14%' }}>மொத்தம் (Total ₹)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => {
                const gross = item.grossAmount || item.subtotal || item.total || 0
                const disc = item.discountAmount || 0
                const taxable = Math.max(0, gross - disc)
                const cgst = Number((taxable * 0.015).toFixed(2))
                const sgst = Number((taxable * 0.015).toFixed(2))
                const rowTotal = Number((taxable + cgst + sgst).toFixed(2))
                const ratePerGram = (item.weight && item.weight > 0) ? (gross / item.weight) : (item.pricePerGram || 0)

                return (
                  <tr key={idx}>
                    <td style={{ textAlign: 'center', color: '#6B7280' }}>{idx + 1}</td>
                    <td>
                      <strong style={{ color: '#111827' }}>
                        {item.variant || item.subcategory || item.category}
                      </strong>
                      <div style={{ fontSize: '10px', color: '#6B7280' }}>
                        {item.category} {item.detail ? `· ${item.detail}` : ''}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 600 }}>{item.quantity || 1}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>{(item.weight || 0).toFixed(3)}g</td>
                    <td style={{ textAlign: 'right', color: '#374151' }}>
                      {ratePerGram > 0 ? `₹${Number(ratePerGram.toFixed(1)).toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>
                      ₹{taxable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td style={{ textAlign: 'right', color: '#0F3D34' }}>
                      ₹{cgst.toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'right', color: '#0F3D34' }}>
                      ₹{sgst.toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#111827' }}>
                      ₹{rowTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan="2" style={{ textAlign: 'right' }}>மொத்தம் (Total):</td>
                <td style={{ textAlign: 'center' }}>{totalQty} pcs</td>
                <td style={{ textAlign: 'right' }}>{totalWeight.toFixed(3)}g</td>
                <td></td>
                <td style={{ textAlign: 'right' }}>₹{totalTaxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                <td style={{ textAlign: 'right', color: '#0F3D34' }}>₹{totalCgst.toFixed(2)}</td>
                <td style={{ textAlign: 'right', color: '#0F3D34' }}>₹{totalSgst.toFixed(2)}</td>
                <td style={{ textAlign: 'right' }}>₹{subtotalWithGst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
            </tfoot>
          </table>

          {/* Summary & Totals Section */}
          <div className="gst-summary-grid">
            {/* Left: Declaration, Terms & Amount in Words */}
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ border: '1px solid #D1D5DB', borderRadius: '6px', padding: '10px 12px' }}>
                <div style={{ fontWeight: 700, marginBottom: '4px', color: '#111827', fontSize: '11px' }}>
                  விதிமுறைகள் / Terms &amp; Conditions:
                </div>
                <div style={{ fontSize: '10px', color: '#4B5563', lineHeight: '1.6' }}>
                  • 916 தங்கம் மற்றும் வெள்ளி நகைகள் ஆர்டரின் பேரில் சிறந்த முறையில் செய்து தரப்படும்.<br />
                  • வெள்ளி கொலுசுகளுக்கு செய்கூலி, சேதாரம் இல்லை.<br />
                  • வாங்கிய நகைகளை 7 நாட்களுக்குள் ரசீதுடன் கொண்டு வந்து மாற்றிக்கொள்ளலாம்.
                </div>
              </div>

              <div style={{ marginTop: '10px', padding: '6px 10px', border: '1px solid #D1D5DB', borderRadius: '6px' }}>
                <span style={{ fontSize: '9.5px', color: '#6B7280', display: 'block', fontWeight: 600 }}>
                  தொகை வார்த்தைகளில் / Amount in Words:
                </span>
                <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#0F3D34' }}>
                  {numberToEnglishWords(finalBillAmount)}
                </span>
              </div>
            </div>

            {/* Right: Totals Breakdown Box (Clean White) */}
            <div className="totals-block-white">
              <div className="totals-row-gst">
                <span style={{ color: '#4B5563' }}>வரிக்குட்பட்ட மதிப்பு (Taxable Value):</span>
                <span>₹{totalTaxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>

              <div className="totals-row-gst highlight-gst">
                <span>CGST @ 1.5%:</span>
                <span>+₹{totalCgst.toFixed(2)}</span>
              </div>

              <div className="totals-row-gst highlight-gst">
                <span>SGST @ 1.5%:</span>
                <span>+₹{totalSgst.toFixed(2)}</span>
              </div>

              {totalDiscount > 0 && (
                <div className="totals-row-gst" style={{ color: '#DC2626' }}>
                  <span>தள்ளுபடி (Discount):</span>
                  <span>-₹{totalDiscount.toLocaleString('en-IN')}</span>
                </div>
              )}

              {oldGoldVal > 0 && (
                <div className="totals-row-gst" style={{ color: '#DC2626' }}>
                  <span>பழைய தங்கம் கழிப்பு (Old Gold):</span>
                  <span>-₹{oldGoldVal.toLocaleString('en-IN')}</span>
                </div>
              )}

              {oldSilverVal > 0 && (
                <div className="totals-row-gst" style={{ color: '#DC2626' }}>
                  <span>பழைய வெள்ளி கழிப்பு (Old Silver):</span>
                  <span>-₹{oldSilverVal.toLocaleString('en-IN')}</span>
                </div>
              )}

              {roundOff !== 0 && (
                <div className="totals-row-gst" style={{ color: '#6B7280', fontSize: '11px' }}>
                  <span>ரவுண்ட் ஆஃப் (Round Off):</span>
                  <span>{roundOff >= 0 ? `+₹${roundOff.toFixed(2)}` : `-₹${Math.abs(roundOff).toFixed(2)}`}</span>
                </div>
              )}

              <div className="totals-row-gst grand-total-gst">
                <span>மொத்த பில் தொகை (Grand Total):</span>
                <span>₹{finalBillAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Bottom Signatures (No QR Code) */}
          <div className="signature-section-white">
            <div className="signature-line-white">
              Customer Signature<br />
              <span style={{ fontSize: '10px', color: '#6B7280' }}>வாடிக்கையாளர் கையொப்பம்</span>
            </div>
            <div className="signature-line-white">
              For இதயம் ஜூவல்லரி<br />
              <span style={{ fontSize: '10px', color: '#6B7280' }}>Authorised Signatory</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  )
}

export default BillModal
