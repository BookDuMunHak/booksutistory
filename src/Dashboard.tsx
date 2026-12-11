import { useState } from 'react'
import { ArrowDown, ArrowRight, BookOpen, CheckCheck, CircleCheck, Copy, Download, Eye, FilePenLine, FileText, Layers3, Plus, Search, Trash2, Upload } from 'lucide-react'
import { safeImage } from './html'
import { assetUrl, dateLabel, statuses, type Drafts, type Post } from './model'

export function Dashboard({ posts, drafts, create, duplicate, remove, restore, backup, importFile, saveHtml }: {
  posts: Post[]; drafts: Drafts; create: () => void; duplicate: (post: Post) => void; remove: (post: Post) => void;
  restore: (id: string) => void; backup: () => void; importFile: (file: File) => void; saveHtml: (post: Post) => void;
}) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState<'created' | 'updated'>('updated')
  const stats = ['전체 게시물', ...statuses]
  const icons = [Layers3, FilePenLine, Eye, CircleCheck, CheckCheck]
  const filtered = posts.filter(post => (!category || post.category === category) && (!status || status === post.status)
    && [post.title, post.description, post.category, ...post.tags].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Date.parse(b[sort]) - Date.parse(a[sort]))
  return <main className="shell dashboard">
    <section className="hero">
      <img className="hero-image" src={assetUrl('images/posts/paper-books/hero.svg')} alt="" />
      <div className="hero-inner">
        <span className="hero-label"><span /> 나의 콘텐츠 작업실</span>
        <h1>콘텐츠 대시보드</h1>
        <p>티스토리에 올릴 글을 쓰고, 게시될 모습을 미리 살펴보세요.</p>
        <button className="primary" onClick={create}><Plus size={18} /> 새 게시물 작성</button>
      </div>
    </section>
    <section className="stats" aria-label="게시물 상태 필터">
      {stats.map((label, index) => {
        const Icon = icons[index]
        const value = index ? statuses[index - 1] : ''
        return <button key={label} className={status === value ? 'stat active' : 'stat'} aria-pressed={status === value} onClick={() => setStatus(value)}>
          <span className={`stat-icon tone-${index}`}><Icon size={18} /></span><span><strong>{posts.filter(post => !value || post.status === value).length}</strong><small>{label}</small></span>
        </button>
      })}
    </section>
    <section className="posts">
      <div className="section-top"><div><h2>게시물</h2><p>{filtered.length}개의 게시물</p></div><div className="actions">
        <label className="button"><Upload size={15}/> JSON 가져오기<input type="file" accept=".json,application/json" onChange={event => { const file = event.target.files?.[0]; if (file) importFile(file); event.target.value = '' }} /></label>
        <button onClick={backup}><Download size={15}/> JSON 백업</button>
      </div></div>
      <div className="filters">
        <label className="search"><Search size={17}/><input aria-label="게시물 검색" type="search" placeholder="제목, 카테고리, 태그로 검색" value={query} onChange={event => setQuery(event.target.value)}/></label>
        <select aria-label="카테고리 필터" value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">모든 카테고리</option>{[...new Set(posts.map(post => post.category))].sort().map(value => <option key={value}>{value}</option>)}
        </select>
        <label className="sort"><ArrowDown size={15}/><select aria-label="정렬" value={sort} onChange={event => setSort(event.target.value as typeof sort)}><option value="updated">수정순</option><option value="created">최신 작성순</option></select></label>
      </div>
      <div className="post-list">
        <div className="list-head"><span>게시물</span><span>카테고리</span><span>상태</span><span>수정일 / 작성일</span><span>관리</span></div>
        {filtered.map(post => <div className="post-row" key={post.id}>
          <a className="post-title" href={`#/post/${post.id}`}>
            <span className="thumb">{safeImage(post.cover) ? <img src={assetUrl(post.cover)} alt=""/> : <FileText size={21}/>}</span>
            <span><strong>{post.title || '제목 없는 게시물'}</strong><span className="post-meta">{drafts[post.id] && <b>로컬 초안</b>}{post.tags.map(tag => <span key={tag}>#{tag}</span>)}</span></span>
          </a>
          <span className="row-category">{post.category}</span>
          <span className={`status status-${statuses.indexOf(post.status)}`}><i/>{post.status}</span>
          <div className="row-date"><time dateTime={post.updated}>{dateLabel(post.updated)}</time><small><time dateTime={post.created}>{dateLabel(post.created)}</time></small></div>
          <div className="row-actions">
            <a className="icon-button" title="미리보기" aria-label="미리보기" href={`#/post/${post.id}/preview`}><Eye size={17}/></a>
            <button className="icon-button" title="HTML 다운로드" aria-label="HTML 다운로드" onClick={() => saveHtml(post)}><Download size={16}/></button>
            <button className="icon-button" title="복제" aria-label="복제" onClick={() => duplicate(post)}><Copy size={16}/></button>
            <button className="icon-button" title="삭제" aria-label="삭제" onClick={() => remove(post)}><Trash2 size={16}/></button>
            <a className="icon-button open-post" title="수정" aria-label="수정" href={`#/post/${post.id}`}><ArrowRight size={17}/></a>
          </div>
        </div>)}
        {!filtered.length && <div className="empty"><BookOpen size={26}/><p>표시할 게시물이 없습니다.</p></div>}
      </div>
      {Object.entries(drafts).some(([, post]) => post === null) && <details className="deleted"><summary>숨긴 저장소 원본 복원</summary>{Object.entries(drafts).filter(([, post]) => post === null).map(([id]) => <button key={id} onClick={() => restore(id)}>{id} 복원</button>)}</details>}
    </section>
  </main>
}
