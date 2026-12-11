export const statuses = ['작성 중', '검토 중', '발행 준비 완료', '발행 완료'] as const
export const presets = {
  'Classic Editorial': { color: '#9b4c32', background: '#fffaf3', font: 'Georgia, serif' },
  'Modern Information': { color: '#245a88', background: '#f4f8fc', font: 'system-ui, sans-serif' },
  'Minimal Essay': { color: '#242424', background: '#ffffff', font: 'system-ui, sans-serif' },
  'Book Review': { color: '#536042', background: '#f5f7ee', font: 'Georgia, serif' },
  Magazine: { color: '#a03c27', background: '#fff6ef', font: 'Georgia, serif' },
}
export type Preset = keyof typeof presets
export type PostImage = { src: string; name: string; alt: string; caption: string; width: number; align: 'left' | 'center' | 'right' }
export type Post = {
  id: string; title: string; description: string; created: string; updated: string;
  category: string; tags: string[]; cover: string; preset: Preset;
  status: typeof statuses[number]; bodyPath: string; images: PostImage[];
  html: string; color: string; size: number; line: number; gap: number;
}
export const newImage = (src = '', name = 'image'): PostImage => ({ src, name, alt: '', caption: '', width: 100, align: 'center' })
export function newPost(): Post {
  const now = new Date().toISOString()
  return { id: crypto.randomUUID(), title: '', description: '', created: now, updated: now, category: '미분류', tags: [], cover: '',
    preset: 'Classic Editorial', status: '작성 중', bodyPath: 'body.html', images: [], html: '<p>본문을 입력하세요.</p>', color: '', size: 17, line: 1.85, gap: 22 }
}
const metadata = import.meta.glob<Partial<Post>>('../content/posts/*/metadata.json', { eager: true, import: 'default' })
const bodies = import.meta.glob<string>('../content/posts/*/*.html', { eager: true, query: '?raw', import: 'default' })
export const originals = Object.entries(metadata).map(([path, post]) => ({
  ...newPost(), ...post, html: bodies[path.replace('metadata.json', post.bodyPath ?? 'body.html')] ?? '',
}))
export const assetUrl = (src: string) => /^images\/posts\//.test(src) ? import.meta.env.BASE_URL + src : src
export const dateLabel = (date: string) => new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'Asia/Seoul' }).format(new Date(date))
const draftKey = 'booksutistory-drafts-v1'
export type Drafts = Record<string, Post | null>
export function readDrafts(): Drafts {
  try { return JSON.parse(localStorage.getItem(draftKey) ?? '{}') as Drafts } catch { return {} }
}
export function writeDrafts(drafts: Drafts) { localStorage.setItem(draftKey, JSON.stringify(drafts)) }
export function importPosts(text: string): Post[] {
  const payload: unknown = JSON.parse(text)
  const entries = Array.isArray(payload) ? payload : [payload]
  if (!entries.length) throw new Error('게시물이 없습니다.')
  return entries.map((candidate: unknown) => {
    if (!candidate || typeof candidate !== 'object') throw new Error('JSON 게시물 형식이 올바르지 않습니다.')
    const post = candidate as Partial<Post>
    if (typeof post.title !== 'string' || typeof post.html !== 'string') throw new Error('title과 html이 필요합니다.')
    const defaults = newPost()
    const str = (value: unknown, fallback = '') => typeof value === 'string' ? value : fallback
    const date = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : defaults.created
    const number = (value: unknown, min: number, max: number, fallback: number) => typeof value === 'number' && value >= min && value <= max ? value : fallback
    return { ...defaults, title: post.title, html: post.html, id: typeof post.id === 'string' && /^[\w-]+$/.test(post.id) && !Object.hasOwn(Object.prototype, post.id) ? post.id : defaults.id,
      description: str(post.description), category: str(post.category, defaults.category), created: date(post.created), updated: date(post.updated),
      tags: Array.isArray(post.tags) ? post.tags.filter((tag): tag is string => typeof tag === 'string') : [],
      cover: str(post.cover), preset: post.preset && Object.hasOwn(presets, post.preset) ? post.preset : defaults.preset,
      status: post.status && statuses.includes(post.status) ? post.status : defaults.status,
      color: /^#[0-9a-f]{6}$/i.test(str(post.color)) ? str(post.color) : '',
      size: number(post.size, 12, 30, defaults.size), line: number(post.line, 1, 3, defaults.line), gap: number(post.gap, 0, 60, defaults.gap),
      images: Array.isArray(post.images) ? post.images.filter(image => image && typeof image.src === 'string').map(image => ({
        src: image.src, name: str(image.name, 'image'), alt: str(image.alt), caption: str(image.caption), width: number(image.width, 10, 100, 100),
        align: ['left', 'center', 'right'].includes(image.align) ? image.align : 'center',
      })) : [],
    }
  })
}
