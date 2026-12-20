import { useRef, useState, type DragEvent } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { UploadSimple, FilePdf, X, CheckCircle, WarningCircle, CircleNotch } from '@phosphor-icons/react'

export interface Extracted {
  name?: string
  obtained?: number
  total?: number
  grades?: string[]
}

type Status = 'reading' | 'done' | 'failed'

interface Item {
  file: File
  url: string | null
  status: Status
  message?: string
}

const MAX = 10 * 1024 * 1024
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const MAX_PDF = 4 * 1024 * 1024

function sizeLabel(b: number) {
  return b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`
}

/** Shrinks a photo to at most 1600px on its long side as JPEG: enough to read marks, small enough to upload fast. */
async function shrink(file: File): Promise<{ mediaType: string; data: string }> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  return { mediaType: 'image/jpeg', data: canvas.toDataURL('image/jpeg', 0.88).split(',')[1] ?? '' }
}

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
    r.onerror = reject
    r.readAsDataURL(file)
  })
}

export function ResultUpload({
  title, kind, onExtract,
}: {
  title: string
  kind: 'matric' | 'fsc' | 'olevel' | 'alevel'
  onExtract: (d: Extracted) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [item, setItem] = useState<Item | null>(null)
  const [drag, setDrag] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const reduce = useReducedMotion()

  async function handle(file: File | undefined) {
    if (!file) return
    setError(null)
    if (!ACCEPT.includes(file.type)) return setError('Use a JPG, PNG or PDF file.')
    if (file.size > MAX) return setError('That file is over 10 MB. Try a smaller photo.')
    if (file.type === 'application/pdf' && file.size > MAX_PDF) return setError('That PDF is over 4 MB. Upload a photo of the card instead.')
    const url = file.type.startsWith('image/') ? URL.createObjectURL(file) : null
    setItem({ file, url, status: 'reading' })
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, ...(file.type === 'application/pdf' ? { mediaType: file.type, data: await toBase64(file) } : await shrink(file)) }),
      })
      if (!res.ok) throw new Error(String(res.status))
      const data = (await res.json()) as Extracted
      onExtract(data)
      setItem((i) => i && { ...i, status: 'done', message: 'Marks filled in below. Check them before you continue.' })
    } catch {
      setItem((i) => i && { ...i, status: 'failed', message: "We couldn't read this card automatically. Type your marks below." })
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDrag(false)
    handle(e.dataTransfer.files[0])
  }

  function clear() {
    if (item?.url) URL.revokeObjectURL(item.url)
    setItem(null)
    if (input.current) input.current.value = ''
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-ink">{title}</p>
      <AnimatePresence mode="wait" initial={false}>
        {!item ? (
          <motion.button
            key="drop"
            type="button"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            className={`group flex min-h-[168px] w-full flex-col items-center justify-center gap-3 rounded-xl border-[1.5px] border-dashed px-6 py-7 text-center transition-colors ${drag ? 'border-brand-500 bg-brand-50' : 'border-[#cfd7d3] bg-[#fbfcfb] hover:border-brand-200 hover:bg-brand-50/60'}`}
          >
            <span className="flex size-11 items-center justify-center rounded-full border border-line bg-white text-brand-700 shadow-[0_1px_2px_rgba(23,33,28,0.06)] transition-transform group-hover:-translate-y-0.5">
              <UploadSimple size={20} weight="bold" />
            </span>
            <span className="text-[15px] text-body">
              <span className="font-semibold text-brand-700">Upload a photo</span> or drag it here
            </span>
            <span className="text-[13px] text-muted">JPG, PNG or PDF, up to 10 MB</span>
          </motion.button>
        ) : (
          <motion.div
            key="file"
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex min-h-[168px] flex-col justify-between gap-3 rounded-xl border border-line bg-white p-3"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-canvas">
                {item.url ? (
                  <img src={item.url} alt={`Preview of ${item.file.name}`} className="size-full object-cover" />
                ) : (
                  <FilePdf size={28} className="text-[#b42318]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-ink">{item.file.name}</p>
                <p className="text-[13px] text-muted">{sizeLabel(item.file.size)}</p>
              </div>
              <button type="button" onClick={clear} aria-label="Remove file" className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink">
                <X size={18} weight="bold" />
              </button>
            </div>
            <div className="flex items-start gap-2 rounded-lg bg-canvas px-3 py-2.5 text-[13px]">
              {item.status === 'reading' && <><CircleNotch size={16} className="mt-px shrink-0 animate-spin text-brand-700" /><span className="text-body">Reading your marks…</span></>}
              {item.status === 'done' && <><CheckCircle size={16} weight="fill" className="mt-px shrink-0 text-brand-600" /><span className="text-body">{item.message}</span></>}
              {item.status === 'failed' && <><WarningCircle size={16} weight="fill" className="mt-px shrink-0 text-target" /><span className="text-body">{item.message}</span></>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {error && <p role="alert" className="text-[13px] font-medium text-reach">{error}</p>}
      <input ref={input} type="file" accept={ACCEPT.join(',')} className="sr-only" tabIndex={-1} onChange={(e) => handle(e.target.files?.[0])} />
    </div>
  )
}
