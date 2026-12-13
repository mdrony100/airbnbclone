import type { Reservation } from '@/types/dashboard'
import { dateLong, money } from './format'

const WIDTH = 66
const HR = '='.repeat(WIDTH)
const DASH = '-'.repeat(WIDTH)

function twoCol(left: string, right: string): string {
  const maxLeft = WIDTH - right.length - 1
  const l = left.length > maxLeft ? `${left.slice(0, Math.max(0, maxLeft - 1))}…` : left
  return `${l}${' '.repeat(Math.max(1, WIDTH - l.length - right.length))}${right}`
}

function twoBlock(left: string, right: string, split = 34): string {
  const l = left.length >= split ? `${left.slice(0, split - 2)}… ` : left.padEnd(split, ' ')
  const r = right.slice(0, WIDTH - split)
  return `${l}${r}`
}

function itemRow(desc: string, qty: string, rate: string, amount: string): string {
  const d = desc.length > 33 ? `${desc.slice(0, 32)}…` : desc.padEnd(34, ' ')
  const q = qty.padStart(5, ' ')
  const r = rate.padStart(12, ' ')
  const a = amount.padStart(15, ' ')
  return `${d}${q}${r}${a}`
}

function summaryRow(label: string, amount: string): string {
  const leftSpace = ' '.repeat(34)
  const rightWidth = WIDTH - 34
  const gap = Math.max(1, rightWidth - label.length - amount.length)
  return `${leftSpace}${label}${' '.repeat(gap)}${amount}`
}

/** Builds an invoice-formatted demo receipt text. */
export function receiptText(r: Reservation): string {
  const nights = r.breakdown.nights
  const nightlyRate = nights > 0 ? Math.round(r.breakdown.nightly / nights) : r.breakdown.nightly
  const subtotal = r.breakdown.nightly + r.breakdown.cleaning + r.breakdown.platform
  const issuedDate = dateLong(new Date().toISOString().slice(0, 10))
  const statusLabel = r.status === 'canceled' ? 'CANCELLED' : 'PAID'

  const lines: (string | null)[] = [
    HR,
    twoCol('STAYNEST', 'I N V O I C E'),
    twoCol('staynest.com · Demo Booking Platform', `Invoice # : ${r.reference}`),
    twoCol('Simulated Prototype Receipt', `Code      : ${r.code}`),
    twoCol('', `Issued    : ${issuedDate}`),
    twoCol('', `Status    : ${statusLabel}`),
    HR,
    '',
    twoBlock('BILL TO:', 'STAY DETAILS:'),
    twoBlock(r.guestName, r.propertyTitle),
    twoBlock(r.guestEmail || 'Guest Account', `${r.city}, ${r.state}`),
    twoBlock(`Guests: ${r.guests} guest${r.guests > 1 ? 's' : ''}`, `Host: ${r.hostName}`),
    twoBlock('', `Check-in : ${dateLong(r.checkIn)}`),
    twoBlock('', `Check-out: ${dateLong(r.checkOut)}`),
    '',
    DASH,
    itemRow('DESCRIPTION', 'QTY', 'RATE', 'AMOUNT'),
    DASH,
    itemRow(`Nightly Stay (${nights} night${nights > 1 ? 's' : ''})`, String(nights), money(nightlyRate), money(r.breakdown.nightly)),
    itemRow('Cleaning Fee', '1', money(r.breakdown.cleaning), money(r.breakdown.cleaning)),
    itemRow('StayNest Service Fee', '1', money(r.breakdown.platform), money(r.breakdown.platform)),
    DASH,
    summaryRow('Subtotal', money(subtotal)),
    summaryRow('Estimated Taxes', money(r.breakdown.tax)),
    `${' '.repeat(34)}${'='.repeat(WIDTH - 34)}`,
    summaryRow('TOTAL PAID (USD)', money(r.breakdown.total)),
    r.refundAmount !== undefined ? summaryRow('REFUNDED', `-${money(r.refundAmount)}`) : null,
    `${' '.repeat(34)}${'='.repeat(WIDTH - 34)}`,
    '',
    'NOTES & POLICY',
    DASH,
    `Cancellation Policy : ${r.policy}`,
    'Property Address    : Exact address is shared once confirmed.',
    'Payment Note        : Simulated demo transaction (no real charge).',
    '',
    HR,
    '                Thank you for booking with StayNest!              ',
    HR,
  ]

  return lines.filter((l): l is string => l !== null).join('\r\n')
}

export function downloadReceipt(r: Reservation): void {
  const blob = new Blob([receiptText(r)], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `staynest-invoice-${r.reference}.txt`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function printInvoice(r: Reservation): void {
  const win = window.open('', '_blank')
  if (!win) return

  const nights = r.breakdown.nights
  const nightlyRate = nights > 0 ? Math.round(r.breakdown.nightly / nights) : r.breakdown.nightly
  const subtotal = r.breakdown.nightly + r.breakdown.cleaning + r.breakdown.platform
  const issuedDate = dateLong(new Date().toISOString().slice(0, 10))
  const statusLabel = r.status === 'canceled' ? 'CANCELLED' : 'PAID'

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(r.reference)} — StayNest</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1f1b18; background: #f8f5f0; margin: 0; padding: 32px; }
    .sheet { max-width: 760px; margin: 0 auto; background: #fff; border: 1px solid #e7dfd5; border-radius: 16px; padding: 40px; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1f1b18; padding-bottom: 24px; }
    .brand { font-size: 24px; font-weight: 700; letter-spacing: -0.02em; }
    .brand span { color: #e25d43; }
    .sub { font-size: 12px; color: #6e655f; margin-top: 4px; }
    .inv-title { text-align: right; }
    .inv-title h1 { margin: 0; font-size: 28px; letter-spacing: 0.14em; font-weight: 700; }
    .meta { margin-top: 8px; font-size: 12px; color: #6e655f; line-height: 1.6; }
    .badge { display: inline-block; margin-top: 6px; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #e8f5ee; color: #1f6b45; }
    .badge.canceled { background: #fdecea; color: #b42318; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 28px 0; }
    .label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #6e655f; margin-bottom: 6px; }
    .val { font-size: 14px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #6e655f; border-bottom: 1px solid #e7dfd5; padding: 10px 8px; }
    td { padding: 14px 8px; border-bottom: 1px solid #f1ebe3; font-size: 14px; }
    .num { text-align: right; }
    .totals { margin-top: 20px; margin-left: auto; width: 300px; font-size: 14px; }
    .totals .row { display: flex; justify-content: space-between; padding: 6px 0; color: #6e655f; }
    .totals .grand { border-top: 2px solid #1f1b18; margin-top: 8px; padding-top: 12px; font-size: 17px; font-weight: 700; color: #1f1b18; }
    .footer { margin-top: 36px; border-top: 1px solid #e7dfd5; padding-top: 18px; font-size: 12px; color: #6e655f; display: flex; justify-content: space-between; gap: 16px; }
    .print-bar { max-width: 760px; margin: 0 auto 16px; display: flex; justify-content: flex-end; }
    .btn { background: #1f1b18; color: #fff; border: 0; border-radius: 999px; padding: 10px 18px; font-size: 13px; font-weight: 600; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: 0; border-radius: 0; padding: 0; } .print-bar { display: none; } }
  </style>
</head>
<body>
  <div class="print-bar"><button class="btn" onclick="window.print()">Print / Save as PDF</button></div>
  <div class="sheet">
    <div class="top">
      <div>
        <div class="brand">Stay<span>Nest</span></div>
        <div class="sub">staynest.com · Demo Booking Invoice</div>
      </div>
      <div class="inv-title">
        <h1>INVOICE</h1>
        <div class="meta">
          Invoice #: <strong>${escapeHtml(r.reference)}</strong><br/>
          Reservation: ${escapeHtml(r.code)}<br/>
          Issued: ${escapeHtml(issuedDate)}
        </div>
        <span class="badge ${r.status === 'canceled' ? 'canceled' : ''}">${statusLabel}</span>
      </div>
    </div>

    <div class="grid">
      <div>
        <div class="label">Billed To</div>
        <div class="val">
          <strong>${escapeHtml(r.guestName)}</strong><br/>
          ${escapeHtml(r.guestEmail || '')}<br/>
          ${r.guests} guest${r.guests > 1 ? 's' : ''}
        </div>
      </div>
      <div>
        <div class="label">Stay Details</div>
        <div class="val">
          <strong>${escapeHtml(r.propertyTitle)}</strong><br/>
          ${escapeHtml(r.city)}, ${escapeHtml(r.state)}<br/>
          ${escapeHtml(dateLong(r.checkIn))} – ${escapeHtml(dateLong(r.checkOut))} · Host: ${escapeHtml(r.hostName)}
        </div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="num">Qty</th>
          <th class="num">Rate</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Accommodation (${nights} night${nights > 1 ? 's' : ''})</td>
          <td class="num">${nights}</td>
          <td class="num">${escapeHtml(money(nightlyRate))}</td>
          <td class="num">${escapeHtml(money(r.breakdown.nightly))}</td>
        </tr>
        <tr>
          <td>Cleaning fee</td>
          <td class="num">1</td>
          <td class="num">${escapeHtml(money(r.breakdown.cleaning))}</td>
          <td class="num">${escapeHtml(money(r.breakdown.cleaning))}</td>
        </tr>
        <tr>
          <td>StayNest service fee</td>
          <td class="num">1</td>
          <td class="num">${escapeHtml(money(r.breakdown.platform))}</td>
          <td class="num">${escapeHtml(money(r.breakdown.platform))}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div class="row"><span>Subtotal</span><span>${escapeHtml(money(subtotal))}</span></div>
      <div class="row"><span>Estimated taxes</span><span>${escapeHtml(money(r.breakdown.tax))}</span></div>
      <div class="row grand"><span>Total Paid (USD)</span><span>${escapeHtml(money(r.breakdown.total))}</span></div>
      ${r.refundAmount !== undefined ? `<div class="row" style="color:#1f6b45"><span>Refunded</span><span>-${escapeHtml(money(r.refundAmount))}</span></div>` : ''}
    </div>

    <div class="footer">
      <div><strong>Cancellation policy:</strong> ${escapeHtml(r.policy)}</div>
      <div>Simulated demo invoice · No real charge</div>
    </div>
  </div>
</body>
</html>`

  win.document.open()
  win.document.write(html)
  win.document.close()
}
