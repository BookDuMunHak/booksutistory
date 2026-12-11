import DOMPurify from 'dompurify'
import { assetUrl, presets, type Post, type PostImage } from './model'

const pagesUrl = 'https://bookdumunhak.github.io/booksutistory/'
const unsafeStyle = /url\s*\(|expression\s*\(|@import|[\\]|position\s*:\s*(?:fixed|sticky)|behavior\s*:/i
export function clean(html: string) {
  const fragment = DOMPurify.sanitize(html, {
    RETURN_DOM_FRAGMENT: true,
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'style', 'link', 'meta', 'base', 'form', 'input', 'button', 'textarea', 'select', 'video', 'audio'],
    FORBID_ATTR: ['srcset', 'ping', 'background', 'autofocus', 'contenteditable', 'download', 'target'],
  }) ?? document.createDocumentFragment()
  for (const node of fragment.querySelectorAll<HTMLElement>('[style]')) {
    if (unsafeStyle.test(node.getAttribute('style') ?? '')) node.removeAttribute('style')
  }
  for (const img of fragment.querySelectorAll('img')) {
    const src = img.getAttribute('src') ?? ''
    if (src && !safeImage(src)) img.removeAttribute('src')
  }
  const container = document.createElement('div')
  container.append(fragment)
  return container
}
export function safeImage(src: string) {
  const value = src.trim()
  return /^https?:\/\//i.test(value) || /^data:image\/(?:png|jpeg|webp|gif|avif);base64,[a-z0-9+/=]+$/i.test(value) ||
    /^images\/posts\/[\w./-]+$/i.test(value) && !value.split('/').includes('..')
}
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch)
export function imageHtml(image: PostImage) {
  return `<figure style="margin:24px 0;text-align:${image.align}"><img src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt)}" style="width:${image.width}%;max-width:100%;height:auto"><figcaption style="color:#666;font-size:.85em">${escapeHtml(image.caption)}</figcaption></figure>`
}
export function fileName(src: string) {
  try { return new URL(src, pagesUrl).pathname.split('/').pop() || 'image' } catch { return 'image' }
}
export function postAssets(post: Post): PostImage[] {
  const bySource = new Map(post.images.filter(image => safeImage(image.src)).map(image => [image.src, image]))
  const ordered = new Map<string, PostImage>()
  const remember = (src: string, alt = '') => {
    if (safeImage(src) && !ordered.has(src)) ordered.set(src, bySource.get(src) ??
      { src, name: fileName(src), alt, caption: '', width: 100, align: 'center' })
  }
  if (post.cover) remember(post.cover)
  clean(post.html).querySelectorAll('img[src]').forEach(img => remember(img.getAttribute('src') ?? '', img.getAttribute('alt') ?? ''))
  bySource.forEach(image => remember(image.src))
  return [...ordered.values()]
}
export function renderPost(post: Post, mode: 'preview' | 'original' | 'replace' = 'original') {
  const content = clean(post.html)
  const preset = presets[post.preset]
  const color = /^#[0-9a-f]{6}$/i.test(post.color) ? post.color : preset.color
  const assets = postAssets(post)
  for (const img of content.querySelectorAll<HTMLImageElement>('img[src]')) {
    const src = img.getAttribute('src') ?? ''
    if (mode === 'replace') {
      const position = assets.findIndex(image => image.src === src) + 1
      const marker = document.createElement('span')
      marker.style.cssText = 'display:block;border:1px dashed #aaa;padding:16px;margin:8px 0'
      marker.textContent = `[이미지 ${position} 교체 · ${assets[position - 1]?.name ?? fileName(src)}] ${img.alt}`
      img.replaceWith(marker)
    } else {
      if (src.startsWith('images/posts/')) img.setAttribute('src', mode === 'preview' ? assetUrl(src) : new URL(src, pagesUrl).href)
      if (!img.style.maxWidth) img.style.maxWidth = '100%'
      if (!img.style.height) img.style.height = 'auto'
    }
  }
  if (mode === 'preview') {
    for (const anchor of content.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
      anchor.setAttribute('href', 'about:srcdoc' + anchor.getAttribute('href'))
    }
  }
  for (const heading of content.querySelectorAll<HTMLElement>('h1,h2,h3,h4')) {
    if (!heading.style.color) heading.style.color = color
    if (!heading.style.fontFamily) heading.style.fontFamily = preset.font
  }
  for (const block of content.querySelectorAll<HTMLElement>('p,ul,ol,blockquote,pre')) {
    if (!block.style.margin) block.style.margin = `0 0 ${post.gap}px`
    if (block.tagName === 'PRE') block.style.whiteSpace = 'pre-wrap'
  }
  for (const table of content.querySelectorAll('table')) {
    const scroller = document.createElement('div')
    scroller.style.cssText = 'max-width:100%;overflow-x:auto;margin:16px 0'
    table.before(scroller)
    scroller.append(table)
    table.style.borderCollapse ||= 'collapse'
    table.style.width ||= '100%'
    for (const cell of table.querySelectorAll<HTMLElement>('th,td')) {
      cell.style.padding ||= '8px'
      cell.style.border ||= '1px solid #ddd'
    }
  }
  return `<article style="font-family:${preset.font};font-size:${post.size}px;line-height:${post.line};color:#272321;background:${preset.background};padding:clamp(12px,3vw,30px);overflow-wrap:anywhere">${content.innerHTML}</article>`
}
export function documentHtml(fragment: string, title: string, preview = false) {
  const previewCsp = preview ? `<base href="${window.location.origin}${import.meta.env.BASE_URL}"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: http: data:; style-src 'unsafe-inline'; base-uri 'self'; form-action 'none'"><meta name="robots" content="noindex, nofollow">` : ''
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${previewCsp}<title>${escapeHtml(title)}</title></head><body style="margin:0">${fragment}</body></html>`
}
export function plainText(fragment: string) {
  const dom = new DOMParser().parseFromString(fragment.replace(/<\/(?:p|h[1-6]|li|div|blockquote|tr)>|<br\s*\/?>/gi, '$&\n'), 'text/html')
  return dom.body.textContent?.trim() ?? ''
}
export function download(data: BlobPart, filename: string, type = 'application/json') {
  const blob = data instanceof Blob ? data : new Blob([data], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.replace(/[\\/<>:"|?*]/g, '_')
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export async function imageBlob(src: string) {
  if (!safeImage(src)) throw new Error('지원하지 않는 이미지 주소입니다.')
  const response = await fetch(assetUrl(src), { credentials: 'omit' })
  if (!response.ok) throw new Error('이미지 파일을 가져올 수 없습니다.')
  return response.blob()
}
