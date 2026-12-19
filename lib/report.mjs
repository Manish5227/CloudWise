import { jsPDF } from 'jspdf'
import { number, times } from './format.mjs'
import { SYSTEM as cfg } from './config.mjs'

export function download(name, w, result) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const blue = '#204FE7',
    ink = '#122441',
    muted = '#53647C'
  const cash = (v) => 'INR ' + number(v)
  function line(str, x, y, size = 10, tone = ink, bold = false, align = 'left') {
    doc
      .setTextColor(tone)
      .setFont('helvetica', bold ? 'bold' : 'normal')
      .setFontSize(size)
    doc.text(String(str), x, y, { align })
  }
  function box(x, y, width, height, fill) {
    doc.setFillColor(fill).roundedRect(x, y, width, height, 6, 6, 'F')
  }
  function title(str, y) {
    line(str, 40, y, 14, ink, true)
  }
  const rec = result.recommendation
  doc.setProperties({ title: 'CloudWise - ' + name, subject: 'Simulated ABES Cloud estimate' })
  box(34, 32, 527, 104, blue)
  line('CloudWise   /   ABES CLOUD', 52, 60, 11, '#ffffff', true)
  line('MONTHLY ESTIMATE', 542, 60, 9, '#dbeafe', true, 'right')
  // Canvas preserves the glyphs when the snapshot title uses non-Latin text.
  const canvas = document.createElement('canvas')
  canvas.width = 1470
  canvas.height = 90
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.font = 'bold 64px sans-serif'
  ctx.fillText(name, 0, 68, 1450)
  doc.addImage(canvas.toDataURL('image/png'), 'PNG', 52, 72, 490, 30)
  line(
    number(w.users) +
      ' users    /    ' +
      w.storageGB +
      ' GB storage    /    ' +
      w.dataOutGB +
      ' GB out    /    ' +
      cfg.vms[w.size].name +
      ' VM',
    52,
    119,
    10,
    '#eff6ff',
  )
  title(rec.service + ' + ' + rec.deployment + ' cloud', 168)
  line(doc.splitTextToSize(rec.reason + ' ' + rec.location, 495).join('\n'), 40, 187, 10, muted)
  title(cfg.days + '-day cost comparison', 240)
  const cols = [42, 238, 332, 426, 548]
  function cells(values, y, bold = false, color = ink) {
    values.forEach((v, i) => line(v, cols[i], y, 10, color, bold, i ? 'right' : 'left'))
  }
  cells(['Plan', 'Compute', 'Storage', 'Transfer', 'Total (INR)'], 267, true, muted)
  Object.values(result.costs).forEach((c, i) => {
    const y = 296 + 29 * i
    if (i % 2 === 0) box(34, y - 17, 527, 25, '#f0f5ff')
    cells(
      [c.label, ...[c.compute, c.storage, c.transfer, c.total].map(number)],
      y,
      c.total === result.costs[result.cheapest].total,
    )
  })
  title('Elasticity and service levels', 449)
  const s = result.iaas
  const details = [
    'Peak: ' +
      s.peak +
      ' VMs. Fixed capacity wasted: ' +
      s.wastePercent +
      '%. Planned monthly savings: ' +
      cash(s.saved) +
      '.',
    'IaaS SLA breach hours: ' + times(s.breachHours) + '.',
    'PaaS SLA breach hours: ' + times(result.paas.breachHours) + '.',
    'Headroom target: ' +
      cfg.target * 100 +
      '%. Minimum: ' +
      cfg.minimum +
      '. Scale-up delay: ' +
      cfg.delayHours +
      ' hour(s).',
  ]
  let y = 471
  details.forEach((t) => {
    doc.setFontSize(10)
    const parts = doc.splitTextToSize(t, 495)
    parts.forEach((p) => {
      line(p, 40, y, 10, muted)
      y += 14
    })
    y += 4
  })
  title('Optimisation', 600)
  line(
    'Mixed IaaS: ' +
      result.mix.base +
      ' reserved + ' +
      number(result.mix.extraHours) +
      ' extra VM-hours. Total ' +
      cash(result.mix.total) +
      '/month.',
    40,
    621,
    10,
    muted,
  )
  line(
    result.breakEven.month
      ? 'On-premise beats on-demand IaaS in month ' + result.breakEven.month + '.'
      : 'No on-premise break-even against on-demand IaaS within ' + cfg.onsite.months + ' months.',
    40,
    641,
    10,
    muted,
  )
  title('Traffic profile', 682)
  const max = Math.max(1, ...w.traffic)
  w.traffic.forEach((v, i) => {
    const h = Math.max(1, (v / max) * 54)
    doc.setFillColor(blue).rect(40 + 21.5 * i, 750 - h, 15, h, 'F')
  })
  line('00:00', 40, 765, 9, muted)
  line('Peak ' + Math.max(...w.traffic) + ' req/s', 295, 765, 9, muted, false, 'center')
  line('23:00', 552, 765, 9, muted, false, 'right')
  line(
    'Fictional rate card. Prices are estimates in INR. No resources are provisioned.',
    40,
    803,
    9,
    muted,
  )
  doc.save('CloudWise-report.pdf')
}
