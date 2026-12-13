import * as XLSX from 'xlsx';
import { useStore } from '@/store';
import type { AuditArea } from '@/data/types';

export interface ExportCol<T> { header: string; value: (row: T) => string | number | null | undefined }

export function exportExcel<T>(fileName: string, sheets: { name: string; cols: ExportCol<T>[]; rows: T[] }[], audit?: { what: string; area?: AuditArea }) {
  const wb = XLSX.utils.book_new();
  let rowsTotal = 0;
  for (const s of sheets) {
    const data = s.rows.map((r) => Object.fromEntries(s.cols.map((c) => [c.header, c.value(r) ?? ''])));
    rowsTotal += data.length;
    const ws = XLSX.utils.json_to_sheet(data, { header: s.cols.map((c) => c.header) });
    ws['!cols'] = s.cols.map((c) => ({ wch: Math.max(10, Math.min(40, c.header.length + 6)) }));
    XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
  }
  XLSX.writeFile(wb, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
  useStore.getState().dispatch('export', { what: audit?.what ?? fileName, format: 'Excel', rows: rowsTotal, area: audit?.area ?? 'Reports' });
}

export function exportPDF<T>(title: string, subtitle: string, cols: ExportCol<T>[], rows: T[]) {
  const w = window.open('', '_blank', 'width=1000,height=800');
  const esc = (s: unknown) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
  const html = `<!doctype html><html><head><title>${esc(title)}</title>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Sora:wght@700&display=swap">
  <style>body{font-family:Inter,sans-serif;color:#0F1F2E;margin:32px;font-variant-numeric:tabular-nums}h1{font-family:Sora,sans-serif;font-size:22px;margin:0}
  .s{color:#5B6B7A;font-size:13px;margin:4px 0 18px}table{width:100%;border-collapse:collapse;font-size:12px}th{text-align:left;background:#F6F9FB;color:#5B6B7A;text-transform:uppercase;letter-spacing:.4px;font-size:10px;padding:8px;border-bottom:1px solid #E3EBF0}
  td{padding:8px;border-bottom:1px solid #EEF2F5}.f{margin-top:18px;font-size:11px;color:#5B6B7A;display:flex;justify-content:space-between}.b{background:#111;color:#C9A227;border-radius:99px;padding:3px 10px;font-weight:700}</style></head>
  <body><h1>${esc(title)}</h1><div class="s">${esc(subtitle)} · Demo Life Sciences Pvt Ltd</div>
  <table><thead><tr>${cols.map((c) => `<th>${esc(c.header)}</th>`).join('')}</tr></thead><tbody>
  ${rows.map((r) => `<tr>${cols.map((c) => `<td>${esc(c.value(r))}</td>`).join('')}</tr>`).join('')}
  </tbody></table><div class="f"><span>RxFlow demo · sample data for a fictional company</span><span class="b">Powered by BerryX Systems</span></div>
  <script>setTimeout(()=>window.print(),400)</script></body></html>`;
  if (w) {
    w.document.write(html);
    w.document.close();
  }
  useStore.getState().dispatch('export', { what: title, format: 'PDF', rows: rows.length, area: 'Reports' });
}
