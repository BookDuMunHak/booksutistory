import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, LayoutGrid, X } from 'lucide-react'
import { Dashboard } from './Dashboard'
import { importPosts, newPost, originals, readDrafts, writeDrafts, type Drafts, type Post } from './model'
import { documentHtml, download, renderPost } from './html'
import './styles.css'

const Editor = lazy(async () => ({ default: (await import('./Editor')).Editor }))

function App() {
  const [route, setRoute] = useState(location.hash)
  const [drafts, setDrafts] = useState(readDrafts)
  const currentDrafts = useRef(drafts)
  const [message, setMessage] = useState('')
  const timeout = useRef<number>(0)
  const [storageError, setStorageError] = useState(false)
  const notify = (text: string) => {
    setMessage(text)
    window.clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => setMessage(''), 5000)
  }
  useEffect(() => {
    const handler = () => { setRoute(location.hash); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', handler)
    return () => window.removeEventListener('hashchange', handler)
  }, [])
  const postsById = new Map(originals.map(post => [post.id, post]))
  Object.entries(drafts).forEach(([id, post]) => post ? postsById.set(id, post) : postsById.delete(id))
  const posts = [...postsById.values()]
  const [, page, id, view] = route.split('/')
  const post = page === 'post' ? postsById.get(id) : undefined

  function save(next: Drafts) {
    currentDrafts.current = next
    setDrafts(next)
    try { writeDrafts(next); setStorageError(false) }
    catch { setStorageError(true) }
  }
  function persist(post: Post, open = false) {
    save({ ...currentDrafts.current, [post.id]: post })
    if (open) location.hash = `/post/${post.id}`
  }
  function removeDraft(id: string) {
    const next = { ...currentDrafts.current }
    delete next[id]
    save(next)
  }
  async function importFile(file: File) {
    try {
      const imported = importPosts(await file.text())
      const next = { ...currentDrafts.current }
      for (const item of imported) {
        if (next[item.id] || originals.some(original => original.id === item.id)) {
          if (!confirm(`‘${item.title}’의 기존 로컬 초안을 가져온 데이터로 교체할까요? 취소하면 별도 게시물로 가져옵니다.`)) item.id = crypto.randomUUID()
        }
        next[item.id] = item
      }
      save(next)
      notify(`${imported.length}개의 게시물을 가져왔습니다.`)
    } catch (error) { notify(error instanceof Error ? error.message : 'JSON을 가져오지 못했습니다.') }
  }
  return <>
    <header className="site-header"><div className="shell topbar"><a href="#/" className="brand"><span className="brand-mark"><BookOpen size={20}/></span><span><strong>BookSu</strong> Tistory Studio</span></a>
      <a className="dashboard-link" href="#/"><LayoutGrid size={16}/> 대시보드</a></div></header>
    {storageError && <div className="storage-error" role="alert">브라우저 저장 공간에 기록하지 못했습니다. 페이지를 닫기 전에 JSON으로 백업하세요.</div>}
    {post ? <Suspense fallback={<main className="shell empty">편집기를 불러오는 중입니다.</main>}><Editor key={post.id} post={post} mode={view === 'preview' ? 'preview' : view === 'html' ? 'html' : 'visual'} draft={Boolean(drafts[post.id])}
      original={originals.some(original => original.id === post.id)} update={part => {
        const active = currentDrafts.current[post.id] ?? post
        persist({ ...active, ...part, updated: new Date().toISOString() })
      }} restore={() => { if (confirm('로컬 수정본을 삭제하고 저장소 원본을 복원할까요?')) removeDraft(post.id) }} notify={notify}/></Suspense>
      : page === 'post' ? <main className="shell empty"><p>이 게시물을 찾을 수 없습니다.</p><a href="#/">게시물 목록으로</a></main>
      : <Dashboard posts={posts} drafts={drafts} create={() => persist(newPost(), true)}
        duplicate={post => persist({ ...post, id: crypto.randomUUID(), title: `${post.title || '제목 없는 게시물'} (복제)`, status: '작성 중', created: new Date().toISOString(), updated: new Date().toISOString() }, true)}
        remove={post => {
          if (!confirm(`‘${post.title || '제목 없는 게시물'}’을 삭제할까요?`)) return
          if (originals.some(original => original.id === post.id)) save({ ...currentDrafts.current, [post.id]: null })
          else removeDraft(post.id)
          notify('게시물을 삭제했습니다.')
        }}
        restore={removeDraft} backup={() => { download(JSON.stringify(posts, null, 2), 'booksutistory-backup.json'); notify('JSON 백업을 다운로드했습니다.') }}
        importFile={file => void importFile(file)} saveHtml={post => download(documentHtml(renderPost(post), post.title), `${post.title || post.id}.html`, 'text/html;charset=utf-8')}/>}
    <footer className="shell site-footer"><span>BookSu Tistory Studio</span><span>독립적인 티스토리 콘텐츠 제작 도구</span></footer>
    {message && <div className="toast" role="status">{message}<button className="icon-button" aria-label="알림 닫기" onClick={() => setMessage('')}><X size={17}/></button></div>}
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
