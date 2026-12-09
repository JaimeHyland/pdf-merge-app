'use client'

import { useEffect, useRef, useState } from 'react'
import { PDFDocument, PDFName } from 'pdf-lib'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import JSZip from 'jszip'

type Operation = 'merge' | 'reorder' | 'delete' | 'split'
type Entry = { id: string; file: File; count: number; features: string[] }
type Range = { start: number; end: number }
const labels: Record<Operation, string> = { merge: 'Merge PDFs', reorder: 'Reorder pages', delete: 'Delete pages', split: 'Split PDF' }
let renderQueue: Promise<void> = Promise.resolve()

function Thumbnail({ document, page }: { document: PDFDocumentProxy; page: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [visible, setVisible] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const node = canvas.current
    if (!node) return
    const observer = new IntersectionObserver(entries => { if (entries[0].isIntersecting) setVisible(true) }, { rootMargin: '200px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!visible) return
    let cancelled = false
    const canvasNode = canvas.current
    let task: RenderTask | undefined
    renderQueue = renderQueue.catch(() => {}).then(async () => {
      if (cancelled || !canvas.current) return
      try {
        const pdfPage = await document.getPage(page)
        if (cancelled || !canvas.current) return
        const viewport = pdfPage.getViewport({ scale: 150 / pdfPage.getViewport({ scale: 1 }).width })
        const target = canvas.current
        target.width = Math.ceil(viewport.width); target.height = Math.ceil(viewport.height)
        const context = target.getContext('2d')
        if (!context) throw new Error('Canvas unavailable')
        task = pdfPage.render({ canvas: target, canvasContext: context, viewport })
        await task.promise
        pdfPage.cleanup()
      } catch { if (!cancelled) setFailed(true) }
    })
    return () => { cancelled = true; task?.cancel(); if (canvasNode) { canvasNode.width = 0; canvasNode.height = 0 } }
  }, [document, page, visible])
  return <div className="thumbnail"><canvas ref={canvas} aria-label={`Preview of page ${page}`} />{failed && <span>Preview unavailable</span>}</div>
}

function parseRanges(text: string, count: number, mode: 'boundaries' | 'ranges'): Range[] {
  const parts = text.split(',').map(part => part.trim())
  if (!text.trim() || parts.some(part => !part)) throw new Error('Enter comma-separated page numbers or ranges.')
  if (mode === 'boundaries') {
    const values = parts.map(part => { if (!/^\d+$/.test(part)) throw new Error('Enter whole page numbers separated by commas.'); return Number(part) })
    if (values.some(n => !Number.isSafeInteger(n) || n < 1 || n >= count)) throw new Error(`Split boundaries must be between 1 and ${count - 1}.`)
    if (new Set(values).size !== values.length) throw new Error('Each split boundary must be specified only once.')
    values.sort((a, b) => a - b)
    let start = 1
    return [...values, count].map(end => { const range = { start, end }; start = end + 1; return range })
  }
  return parts.map(part => {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part)
    if (!match) throw new Error('Use ranges such as 1-3, 5-7 or single page numbers.')
    const start = Number(match[1]), end = Number(match[2] ?? match[1])
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end < start || end > count) throw new Error(`Ranges must be in ascending order and within pages 1-${count}.`)
    return { start, end }
  })
}

export default function PdfTools() {
  const [operation, setOperation] = useState<Operation>('merge')
  const [files, setFiles] = useState<Entry[]>([])
  const [pages, setPages] = useState<number[]>([])
  const [selected, setSelected] = useState<number[]>([])
  const [preview, setPreview] = useState<PDFDocumentProxy | null>(null)
  const [previewError, setPreviewError] = useState('')
  const [splitMode, setSplitMode] = useState<'individual' | 'boundaries' | 'ranges'>('individual')
  const [rangeText, setRangeText] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [overlapConfirmed, setOverlapConfirmed] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [dragging, setDragging] = useState(false)
  const [download, setDownload] = useState<{ url: string; name: string } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const depth = useRef(0)
  useEffect(() => () => { if (download) URL.revokeObjectURL(download.url) }, [download])
  const file = files[0]
  useEffect(() => {
    if (!file || operation === 'merge' || operation === 'split') return
    let cancelled = false
    let loading: import('pdfjs-dist').PDFDocumentLoadingTask | undefined
    void (async () => {
      try {
        const pdfjs = await import('pdfjs-dist')
        pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
        const data = await file.file.arrayBuffer()
        if (cancelled) return
        loading = pdfjs.getDocument({ data })
        const doc = await loading.promise
        if (!cancelled) setPreview(doc)
      } catch { if (!cancelled) setPreviewError('Page previews could not be loaded. The PDF may still be processed; use the numbered controls below.') }
    })()
    return () => { cancelled = true; void loading?.destroy() }
  }, [file, operation])
  function invalidate() { setConfirmed(false); setOverlapConfirmed(false); setDownload(null); setErrors([]) }
  function changeOperation(next: Operation) {
    setOperation(next); setFiles([]); setPages([]); setSelected([]); setPreview(null); setPreviewError(''); setRangeText(''); invalidate()
  }
  async function addFiles(incoming: File[]) {
    if (!incoming.length || busy) return
    if (operation !== 'merge' && (incoming.length !== 1 || files.length)) { setErrors(['This operation accepts exactly one PDF. Clear the current file before choosing another.']); return }
    setBusy(true); setProgress('Checking files...'); invalidate()
    const valid: Entry[] = [], problems: string[] = []
    for (const item of incoming) {
      if (!item.name.toLowerCase().endsWith('.pdf') && item.type !== 'application/pdf') { problems.push(`${item.name}: Please select a PDF file.`); continue }
      try {
        const doc = await PDFDocument.load(await item.arrayBuffer(), { throwOnInvalidObject: true, updateMetadata: false })
        if (!doc.getPageCount()) throw new Error('Empty document')
        const features = [doc.catalog.has(PDFName.of('AcroForm')) ? 'interactive forms or signatures' : '', doc.catalog.has(PDFName.of('Outlines')) ? 'bookmarks' : ''].filter(Boolean)
        valid.push({ id: crypto.randomUUID(), file: item, count: doc.getPageCount(), features })
      } catch { problems.push(`${item.name}: Could not open this PDF. It may be damaged, encrypted or password-protected, empty, or unsupported.`) }
    }
    setFiles(previous => [...previous, ...valid]); setErrors(problems)
    if (operation !== 'merge' && valid[0]) { setPages(Array.from({ length: valid[0].count }, (_, i) => i + 1)); setSelected([]) }
    setBusy(false); setProgress('')
  }
  function removeFile(id: string) { setFiles(files.filter(item => item.id !== id)); setPages([]); setSelected([]); setPreview(null); setPreviewError(''); invalidate() }
  function move<T>(items: T[], index: number, delta: number): T[] { const result = [...items], target = index + delta; if (target < 0 || target >= items.length) return items; [result[index], result[target]] = [result[target], result[index]]; return result }
  let ranges: Range[] = [], rangeError = ''
  if (file && operation === 'split') {
    try { ranges = splitMode === 'individual' ? pages.map(n => ({ start: n, end: n })) : parseRanges(rangeText, file.count, splitMode) } catch (error) { rangeError = error instanceof Error ? error.message : 'Invalid ranges.' }
  }
  const hits = file && splitMode === 'ranges' && !rangeError ? Array.from({ length: file.count }, (_, i) => ranges.filter(range => i + 1 >= range.start && i + 1 <= range.end).length) : []
  const overlaps = hits.flatMap((n, i) => n > 1 ? [i + 1] : [])
  const omitted = hits.flatMap((n, i) => n === 0 ? [i + 1] : [])
  const ready = operation === 'merge' ? files.length >= 2 : !!file && (operation !== 'delete' || (selected.length > 0 && selected.length < pages.length)) && (operation !== 'split' || (!rangeError && ranges.length > 0))
  async function process() {
    if (!ready || !confirmed || (overlaps.length > 0 && !overlapConfirmed) || busy) return
    setBusy(true); setDownload(null); setErrors([])
    try {
      if (operation === 'merge') {
        const output = await PDFDocument.create()
        for (let i = 0; i < files.length; i++) { setProgress(`Merging file ${i + 1} of ${files.length}...`); const doc = await PDFDocument.load(await files[i].file.arrayBuffer(), { throwOnInvalidObject: true, updateMetadata: false }); const copied = await output.copyPages(doc, doc.getPageIndices()); copied.forEach(page => output.addPage(page)) }
        const bytes = await output.save(); setDownload({ url: URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })), name: 'merged.pdf' })
      } else {
        const original = await PDFDocument.load(await file.file.arrayBuffer(), { throwOnInvalidObject: true, updateMetadata: false })
        if (operation === 'split') {
          const zip = new JSZip()
          for (let i = 0; i < ranges.length; i++) { setProgress(`Creating PDF ${i + 1} of ${ranges.length}...`); const { start, end } = ranges[i]; const output = await PDFDocument.create(); const indices = Array.from({ length: end - start + 1 }, (_, n) => start + n - 1); (await output.copyPages(original, indices)).forEach(page => output.addPage(page)); zip.file(`part-${String(i + 1).padStart(3, '0')}-pages-${start}-${end}.pdf`, await output.save()) }
          setProgress('Preparing ZIP...'); const blob = await zip.generateAsync({ type: 'blob' }); setDownload({ url: URL.createObjectURL(blob), name: 'split-pdfs.zip' })
        } else {
          setProgress('Preparing PDF...')
          if (operation === 'delete') { for (const n of [...selected].sort((a, b) => b - a)) original.removePage(n - 1) }
          else { const originals = original.getPages(); for (let i = originals.length - 1; i >= 0; i--) original.removePage(i); pages.forEach(n => original.addPage(originals[n - 1])) }
          const bytes = await original.save(); setDownload({ url: URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })), name: operation === 'reorder' ? 'reordered.pdf' : 'pages-removed.pdf' })
        }
      }
    } catch { setErrors(['Processing failed. The PDF may be damaged, encrypted, unsupported, or too large for this device. Your original files were not changed.']) }
    finally { setBusy(false); setProgress('') }
  }
  return <section className="workspace" aria-label="PDF tools">
    <div className="workspace-heading"><div><span className="step-label">YOUR WORKSPACE</span><h2>{labels[operation]}</h2><p>Choose an operation and add your PDF files.</p></div><span className="privacy-badge">Files stay on your device</span></div>
    <label htmlFor="operation">Operation</label><select id="operation" className="operation-select" value={operation} disabled={busy} onChange={event => changeOperation(event.target.value as Operation)}>{Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
    <p className="tool-hint">Changing operations clears your selection. {operation === 'merge' ? 'Select two or more PDFs.' : 'Select exactly one PDF.'}</p>
    <div className={`drop-zone ${dragging ? 'is-dragging' : ''}`} onDragEnter={event => { event.preventDefault(); depth.current++; if (!busy) setDragging(true) }} onDragOver={event => event.preventDefault()} onDragLeave={event => { event.preventDefault(); if (--depth.current <= 0) { depth.current = 0; setDragging(false) } }} onDrop={event => { event.preventDefault(); depth.current = 0; setDragging(false); void addFiles(Array.from(event.dataTransfer.files)) }}>
      <div className="upload-icon" aria-hidden="true">↑</div><strong>Drop your PDF {operation === 'merge' ? 'files' : 'file'} here</strong><span>or select from your device</span><input ref={input} type="file" accept=".pdf,application/pdf" multiple={operation === 'merge'} className="visually-hidden" disabled={busy} onChange={event => { void addFiles(Array.from(event.target.files ?? [])); event.target.value = '' }} /><button type="button" className="select-button" disabled={busy} onClick={() => input.current?.click()}>Choose PDF {operation === 'merge' ? 'files' : 'file'}</button><small>PDF files only</small>
    </div>
    {busy && <p className="status" role="status"><span className="spinner" aria-hidden="true" /> {progress}</p>}
    {errors.length > 0 && <div className="message error" role="alert"><strong>Some files need your attention</strong><ul>{errors.map((error, index) => <li key={index}>{error}</li>)}</ul></div>}
    {files.length > 0 && <div className="file-section"><div className="list-heading"><h3>Selected files <span>{files.length}</span></h3><button type="button" className="clear-button" disabled={busy} onClick={() => { setFiles([]); setPages([]); setSelected([]); setPreview(null); setPreviewError(''); invalidate() }}>Clear all</button></div><ol className="file-list">{files.map((entry, i) => <li key={entry.id} className="file-row"><span className="pdf-icon">PDF</span><div className="file-info"><strong title={entry.file.name}>{entry.file.name}</strong><span>{(entry.file.size / 1024 / 1024).toFixed(2)} MB · {entry.count} pages</span></div><div className="file-actions">{operation === 'merge' && <><button disabled={busy || i === 0} onClick={() => { setFiles(move(files, i, -1)); invalidate() }} aria-label={`Move ${entry.file.name} up`}>↑</button><button disabled={busy || i === files.length - 1} onClick={() => { setFiles(move(files, i, 1)); invalidate() }} aria-label={`Move ${entry.file.name} down`}>↓</button></>}<button disabled={busy} onClick={() => removeFile(entry.id)} aria-label={`Remove ${entry.file.name}`}>×</button></div></li>)}</ol></div>}
    {file && (operation === 'reorder' || operation === 'delete') && <div className="file-section"><h3>{operation === 'reorder' ? 'Arrange pages' : `Select pages to delete (${selected.length} selected)`}</h3>{previewError && <p className="message error" role="status">{previewError}</p>}<ol className="page-grid">{pages.map((n, i) => <li className={`page-card ${selected.includes(n) ? 'selected' : ''}`} key={n}>{preview ? <Thumbnail document={preview} page={n} /> : <div className="thumbnail">Page {n}</div>}<strong>Page {n}</strong>{operation === 'reorder' ? <div className="file-actions"><button disabled={busy || i === 0} onClick={() => { setPages(move(pages, i, -1)); invalidate() }} aria-label={`Move page ${n} up`}>↑</button><button disabled={busy || i === pages.length - 1} onClick={() => { setPages(move(pages, i, 1)); invalidate() }} aria-label={`Move page ${n} down`}>↓</button></div> : <label><input type="checkbox" disabled={busy} checked={selected.includes(n)} onChange={event => { setSelected(event.target.checked ? [...selected, n] : selected.filter(page => page !== n)); invalidate() }} /> Delete page {n}</label>}</li>)}</ol>{operation === 'delete' && selected.length === pages.length && <p className="message error">At least one page must remain.</p>}</div>}
    {file && operation === 'split' && <div className="file-section split-options"><label htmlFor="split-mode">How to split</label><select id="split-mode" value={splitMode} disabled={busy} onChange={event => { setSplitMode(event.target.value as typeof splitMode); setRangeText(''); invalidate() }}><option value="individual">One PDF per page</option><option value="boundaries">Split after page numbers</option><option value="ranges">Extract page ranges</option></select>{splitMode !== 'individual' && <><label htmlFor="ranges">{splitMode === 'boundaries' ? 'Split after pages (e.g. 4, 8)' : 'Ranges (e.g. 1-3, 5-7)'}</label><input id="ranges" value={rangeText} disabled={busy} onChange={event => { setRangeText(event.target.value); invalidate() }} />{rangeError && <p className="tool-hint">{rangeError}</p>}</>}{overlaps.length > 0 && <div className="message error"><p>Ranges overlap at pages {overlaps.join(', ')}. These pages will appear in more than one output PDF.</p><label><input type="checkbox" checked={overlapConfirmed} disabled={busy} onChange={event => setOverlapConfirmed(event.target.checked)} /> I understand the overlap.</label></div>}{omitted.length > 0 && <p className="tool-hint">Pages omitted from all outputs: {omitted.join(', ')}.</p>}<p className="tool-hint">Splitting large PDFs may take time and memory. Outputs are combined into a ZIP.</p></div>}
    {ready && <div className="feature-warning"><strong>Check your PDF features</strong>{files.some(entry => entry.features.length > 0) && <p>Detected: {[...new Set(files.flatMap(entry => entry.features))].join(', ')}. These features may be affected.</p>}<p>Links, annotations, forms, bookmarks, attachments, metadata and accessibility information may be lost or stop working. Signatures may become invalid. Detection is not exhaustive. Keep your original and check the result.</p><label><input type="checkbox" checked={confirmed} disabled={busy} onChange={event => setConfirmed(event.target.checked)} /> I understand and want to continue.</label></div>}
    <div className="merge-footer"><p>{ready ? 'Ready when you are.' : operation === 'merge' ? 'Add at least two PDFs to get started.' : 'Choose one PDF and complete the options above.'}</p><button className="merge-button" disabled={!ready || !confirmed || busy || (overlaps.length > 0 && !overlapConfirmed)} onClick={() => void process()}>{busy ? 'Processing...' : labels[operation]} →</button></div>
    {download && <div className="message success" role="status"><div><strong>Your file is ready</strong><p>Processing finished on your device.</p></div><a href={download.url} download={download.name}>Download {download.name} ↓</a></div>}
  </section>
}
