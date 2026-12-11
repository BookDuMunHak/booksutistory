import { useEffect, useRef, useState, type FormEvent } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { html as htmlLanguage } from '@codemirror/lang-html'
import { ArrowLeft, BookOpen, Code2, Copy, Eye, ImagePlus, Maximize, Monitor, Smartphone, Tablet, Type } from 'lucide-react'
import { assetUrl, dateLabel, newImage, presets, statuses, type Post, type PostImage, type Preset } from './model'
import { clean, documentHtml, download, escapeHtml, imageBlob, imageHtml, plainText, postAssets, renderPost, safeImage } from './html'
import { blocks } from './templates'

type Mode = 'visual' | 'html' | 'preview'
const devices = { PC: 860, '태블릿': 768, '모바일': 390 }
const htmlExtensions = [htmlLanguage()]

function VisualEditor({ html, change, register }: { html: string; change: (html: string) => void; register: (element: HTMLDivElement | null) => void }) {
  const field = useRef<HTMLDivElement>(null)
  const initial = useRef(html)
  useEffect(() => {
    const node = field.current
    if (node) node.innerHTML = clean(initial.current).innerHTML
    register(node)
    return () => register(null)
  }, [register])
  const command = (name: string, value?: string) => {
    field.current?.focus()
    document.execCommand('styleWithCSS', false, 'true')
    document.execCommand(name, false, value)
    if (field.current) change(field.current.innerHTML)
  }
  return <>
    <div className="format-tools">
      <select aria-label="문단 형식" defaultValue="p" onChange={event => command('formatBlock', event.target.value)}>
        <option value="p">일반 문단</option><option value="h2">중제목</option><option value="h3">소제목</option><option value="blockquote">인용문</option><option value="pre">코드 블록</option>
      </select>
      <select aria-label="글자 크기" defaultValue="3" onChange={event => command('fontSize', event.target.value)}>
        <option value="2">작게</option><option value="3">보통</option><option value="5">크게</option><option value="7">매우 크게</option>
      </select>
      <input type="color" aria-label="글자 색상" defaultValue="#28221e" onChange={event => command('foreColor', event.target.value)}/>
      {([['bold','굵게'],['italic','기울임'],['underline','밑줄'],['hiliteColor','강조'],['justifyLeft','왼쪽'],['justifyCenter','가운데'],['justifyRight','오른쪽'],['insertUnorderedList','글머리 기호'],['insertOrderedList','번호 목록'],['insertHorizontalRule','구분선']] as const).map(([name,label]) =>
        <button key={name} onMouseDown={event => event.preventDefault()} onClick={() => command(name, name === 'hiliteColor' ? '#ffedab' : undefined)}>{label}</button>)}
      <button onMouseDown={event => event.preventDefault()} onClick={() => { const url = prompt('링크 주소 (https:// 또는 #앵커)'); if (url && /^(https?:\/\/|#)/i.test(url)) command('createLink', url) }}>링크</button>
    </div>
    <div className="visual-field" ref={field} role="textbox" aria-label="본문 편집" aria-multiline="true" contentEditable suppressContentEditableWarning onInput={event => change(event.currentTarget.innerHTML)}
      onPaste={event => { event.preventDefault(); command('insertText', event.clipboardData.getData('text/plain')) }}
      onDrop={event => event.preventDefault()} onClick={event => { if ((event.target as HTMLElement).closest('a')) event.preventDefault() }}/>
  </>
}

export function Editor({ post, mode, draft, original, update, restore, notify }: {
  post: Post; mode: Mode; draft: boolean; original: boolean; update: (part: Partial<Post>) => void; restore: () => void; notify: (text: string) => void;
}) {
  const [device, setDevice] = useState<keyof typeof devices>('PC')
  const [widths, setWidths] = useState(devices)
  const [focus, setFocus] = useState(false)
  const [live, setLive] = useState(true)
  const [exportMode, setExportMode] = useState<'original' | 'replace'>('original')
  const [validation, setValidation] = useState('')
  const visual = useRef<HTMLDivElement | null>(null)
  const latestHtml = useRef(post.html)
  latestHtml.current = post.html
  const previewShell = useRef<HTMLDivElement>(null)
  const register = useRef((node: HTMLDivElement | null) => { visual.current = node }).current
  const editorUrl = `#/post/${post.id}`
  const fragment = () => renderPost(post, exportMode)
  const heading = post.title || '제목 없는 게시물'
  const images = postAssets(post)

  async function attempt(action: () => Promise<void>, success: string) {
    try { await action(); notify(success) }
    catch (error) { notify(error instanceof Error ? `실패 · ${error.message}` : '작업에 실패했습니다.') }
  }
  const copy = (getText: () => string) => () => void attempt(async () => {
    await navigator.clipboard.writeText(getText())
  }, '클립보드에 복사했습니다.')
  const richCopy = () => void attempt(async () => {
    const html = fragment()
    await navigator.clipboard.write([new ClipboardItem({
      'text/html': new Blob([html], { type: 'text/html' }),
      'text/plain': new Blob([plainText(html)], { type: 'text/plain' }),
    })])
  }, '서식 포함 본문을 복사했습니다.')
  const fullHtml = () => download(documentHtml(fragment(), heading), `${heading}.html`, 'text/html;charset=utf-8')
  const add = (snippet: string) => {
    if (mode === 'visual' && visual.current) {
      const range = window.getSelection()?.rangeCount ? window.getSelection()?.getRangeAt(0) : undefined
      if (range && visual.current.contains(range.commonAncestorContainer)) {
        document.execCommand('insertHTML', false, clean(snippet).innerHTML)
      } else {
        visual.current.append(...clean(snippet).childNodes)
      }
      update({ html: visual.current.innerHTML })
    } else update({ html: post.html + '\n' + snippet })
  }

  async function formatHtml(apply: boolean) {
    const source = post.html
    try {
      const [{ format }, { default: htmlPlugin }] = await Promise.all([import('prettier/standalone'), import('prettier/plugins/html')])
      const formatted = await format(source, { parser: 'html', plugins: [htmlPlugin], htmlWhitespaceSensitivity: 'strict' })
      if (latestHtml.current !== source) { setValidation('본문이 변경되었습니다. 다시 확인하세요.'); return }
      if (apply) update({ html: formatted })
      const changed = clean(source).innerHTML !== new DOMParser().parseFromString(source, 'text/html').body.innerHTML
      setValidation(changed ? 'HTML 구문 검사 통과. 보안 정책에 따라 미리보기와 내보내기에서 제거되는 요소가 있습니다.' : 'HTML 구문 검사 통과')
    } catch (error) { setValidation(error instanceof Error ? error.message.split('\n')[0] : 'HTML 구조를 확인하세요.') }
  }
  const preview = <div className="preview-shell" ref={previewShell}>
    <div className="preview-toolbar">
      <div className="device-control" aria-label="미리보기 기기">
        {([['PC', Monitor], ['태블릿', Tablet], ['모바일', Smartphone]] as const).map(([value, Icon]) =>
          <button key={value} aria-pressed={device === value} onClick={() => setDevice(value)}><Icon size={15}/>{value}</button>)}
      </div>
      <label>너비 <input aria-label="미리보기 너비" type="number" min={240} max={1600} value={widths[device]} onChange={event => setWidths({ ...widths, [device]: Number(event.target.value) })}/> px</label>
      <button onClick={() => void attempt(async () => {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await previewShell.current?.requestFullscreen()
      }, '전체 화면 설정을 변경했습니다.')}><Maximize size={15}/> 전체 화면</button>
    </div>
    <p className="preview-note">실제 티스토리 스킨과 편집기의 렌더링은 달라질 수 있습니다.</p>
    <div className="preview-stage">
      <div className="preview-paper" style={{ width: Math.max(240, Math.min(1600, widths[device])) }}>
        <header>{safeImage(post.cover) && <img src={assetUrl(post.cover)} alt={images.find(image => image.src === post.cover)?.alt ?? ''}/>}
          <p>{post.category} · {dateLabel(post.created)}</p><h1>{heading}</h1><div>{post.tags.map(tag => <span key={tag}>#{tag} </span>)}</div>
        </header>
        <iframe title="게시물 본문 미리보기" sandbox="" srcDoc={documentHtml(renderPost(post, 'preview'), heading, true)}/>
      </div>
    </div>
  </div>

  const setImage = (index: number, part: Partial<PostImage>) => update({ images: post.images.map((image, i) => i === index ? { ...image, ...part } : image) })
  const moveImage = (index: number, direction: number) => {
    const next = [...post.images]
    const other = index + direction
    if (other < 0 || other >= next.length) return
    ;[next[index], next[other]] = [next[other], next[index]]
    update({ images: next })
  }
  const addImageUrl = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const src = String(new FormData(form).get('src')).trim()
    if (!safeImage(src)) { notify('HTTPS 이미지 또는 저장소 이미지 경로를 입력하세요.'); return }
    update({ images: [...post.images, newImage(src, src.split('/').pop()?.split('?')[0] || 'image')] })
    form.reset()
  }

  return <main className={`shell editor ${focus ? 'focus-editor' : ''}`}>
    <div className="editor-heading"><a href="#/"><ArrowLeft size={17}/> 게시물 목록</a><span className="save-state">{draft ? '브라우저 로컬 초안' : '저장소 원본'}</span></div>
    <div className="editor-title"><div><h1>{heading}</h1><p>{post.status} · 수정 {dateLabel(post.updated)}</p></div>{draft && original && <button onClick={restore}>원본 복원</button>}</div>
    <section className="export-panel" aria-label="복사 및 내보내기">
      <div className="actions">
        <button className="primary" onClick={copy(fragment)}><Copy size={16}/> HTML 전체 복사</button>
        <button onClick={richCopy}>서식 포함 본문 복사</button>
        <button onClick={copy(() => post.title)}>제목 복사</button>
        <button onClick={copy(() => plainText(fragment()))}>일반 텍스트 복사</button>
        <button onClick={copy(() => post.tags.join(', '))}>태그 복사</button>
        <button onClick={fullHtml}>HTML 파일 다운로드</button>
        <button onClick={() => download(JSON.stringify(post, null, 2), `${post.id}.json`)}>게시물 JSON 다운로드</button>
        <button disabled={!images.length} onClick={() => void attempt(async () => {
          const { default: JSZip } = await import('jszip')
          const zip = new JSZip()
          for (const [index, image] of images.entries()) zip.file(`${index + 1}-${image.name.replace(/[\\/]/g, '_')}`, await imageBlob(image.src))
          zip.file('image-order.txt', images.map((image, index) => `${index + 1}. ${image.name} · ${image.caption || image.alt}`).join('\n'))
          download(await zip.generateAsync({ type: 'blob' }), `${post.id}-images.zip`)
        }, '이미지 ZIP을 다운로드했습니다.')}>전체 이미지 ZIP 다운로드</button>
      </div>
      <label>이미지 내보내기 <select value={exportMode} onChange={event => setExportMode(event.target.value as typeof exportMode)}>
        <option value="original">A · 원본 URL 유지</option><option value="replace">B · 티스토리에서 이미지 교체 (권장)</option>
      </select></label>
      <small>{exportMode === 'original' ? '외부 이미지의 주소가 변경되거나 파일이 삭제되면 게시물에도 영향을 줍니다. 로컬 업로드 이미지는 데이터 URL로 포함됩니다.' : '티스토리에 파일을 직접 업로드한 뒤 본문의 번호 표시를 이미지로 교체하세요.'}</small>
      {!!images.length && <details><summary>이미지 다운로드 및 삽입 순서</summary><ol>{images.map(image => <li key={image.src}>{image.name} <button onClick={() => void attempt(async () => download(await imageBlob(image.src), image.name), '이미지를 다운로드했습니다.')}>이미지 다운로드</button></li>)}</ol></details>}
    </section>
    <nav className="editor-tabs" aria-label="편집 모드">
      {([['visual','기본 편집',Type],['html','HTML 편집',Code2],['preview','미리보기',Eye]] as const).map(([value,label,Icon]) =>
        <a key={value} href={value === 'visual' ? editorUrl : `${editorUrl}/${value}`} aria-current={mode === value ? 'page' : undefined}><Icon size={17}/>{label}</a>)}
      {mode === 'preview' && <button onClick={() => setFocus(!focus)}>{focus ? '편집 도구 표시' : '편집 도구 숨기기'}</button>}
    </nav>
    {!focus && <details className="settings" open={mode === 'visual' || undefined}>
      <summary>게시물 정보 및 디자인</summary>
      <div className="metadata">
        <label className="wide">제목<input value={post.title} onChange={event => update({ title: event.target.value })}/></label>
        <label className="wide">설명<input value={post.description} onChange={event => update({ description: event.target.value })}/></label>
        <label>카테고리<input value={post.category} onChange={event => update({ category: event.target.value })}/></label>
        <label>태그 (쉼표 구분)<input key={post.id} defaultValue={post.tags.join(', ')} onBlur={event => update({ tags: [...new Set(event.target.value.split(',').map(tag => tag.trim()).filter(Boolean))] })}/></label>
        <label>상태<select value={post.status} onChange={event => update({ status: event.target.value as Post['status'] })}>{statuses.map(value => <option key={value}>{value}</option>)}</select></label>
        <label>디자인 프리셋<select value={post.preset} onChange={event => update({ preset: event.target.value as Preset, color: '' })}>{Object.keys(presets).map(value => <option key={value}>{value}</option>)}</select></label>
        <label>강조 색상<input type="color" value={post.color || presets[post.preset].color} onChange={event => update({ color: event.target.value })}/></label>
        <label>기본 글자 크기 <input type="range" min={12} max={30} value={post.size} onChange={event => update({ size: Number(event.target.value) })}/>{post.size}px</label>
        <label>줄 간격 <input type="range" min={1} max={3} step={0.05} value={post.line} onChange={event => update({ line: Number(event.target.value) })}/>{post.line}</label>
        <label>문단 간격 <input type="range" min={0} max={60} value={post.gap} onChange={event => update({ gap: Number(event.target.value) })}/>{post.gap}px</label>
      </div>
    </details>}
    {mode !== 'preview' && <details className="settings">
      <summary><BookOpen size={16}/> 콘텐츠 컴포넌트 삽입</summary>
      {Object.entries(blocks).map(([category, items]) => <div className="blocks" key={category}><h3>{category}</h3><div className="actions">{Object.entries(items).map(([label, snippet]) => <button key={label} onMouseDown={event => event.preventDefault()} onClick={() => add(snippet)}>{label}</button>)}</div></div>)}
    </details>}
    {mode !== 'preview' && <details className="settings">
      <summary><ImagePlus size={16}/> 이미지 관리 ({images.length})</summary>
      <div className="image-settings">
        <form className="actions" onSubmit={addImageUrl}><input name="src" aria-label="이미지 주소" placeholder="https://… 또는 images/posts/…" required/><button>이미지 URL 추가</button></form>
        <label className="button">이미지 파일 추가<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          const reader = new FileReader()
          reader.onload = () => { if (typeof reader.result === 'string' && safeImage(reader.result)) update({ images: [...post.images, newImage(reader.result, file.name)] }); else notify('지원하지 않는 이미지 파일입니다.') }
          reader.onerror = () => notify('이미지 파일을 읽지 못했습니다.')
          reader.readAsDataURL(file)
        }}/></label>
        <label>대표 이미지<select value={post.cover} onChange={event => update({ cover: event.target.value })}><option value="">없음</option>{images.map(image => <option key={image.src} value={image.src}>{image.name}</option>)}</select></label>
        {post.images.map((image, index) => <div className="image-row" key={index}>
          <img src={safeImage(image.src) ? assetUrl(image.src) : undefined} alt=""/><strong>{image.name}</strong>
          <label>대체 텍스트<input value={image.alt} onChange={event => setImage(index, { alt: event.target.value })}/></label>
          <label>이미지 설명<input value={image.caption} onChange={event => setImage(index, { caption: event.target.value })}/></label>
          <label>너비 <input type="range" min={10} max={100} value={image.width} onChange={event => setImage(index, { width: Number(event.target.value) })}/>{image.width}%</label>
          <label>정렬<select value={image.align} onChange={event => setImage(index, { align: event.target.value as PostImage['align'] })}><option value="left">왼쪽</option><option value="center">가운데</option><option value="right">오른쪽</option></select></label>
          <div className="actions"><button onClick={() => add(imageHtml(image))}>본문에 삽입</button><button aria-label="이미지 위로" disabled={!index} onClick={() => moveImage(index, -1)}>↑</button><button aria-label="이미지 아래로" disabled={index === post.images.length - 1} onClick={() => moveImage(index, 1)}>↓</button>
          <button onClick={() => update({ images: post.images.filter((_, i) => index !== i), cover: post.cover === image.src ? '' : post.cover })}>목록에서 제거</button></div>
        </div>)}
      </div>
    </details>}
    {mode === 'visual' && <section className="editor-box"><VisualEditor html={post.html} change={html => update({ html })} register={register}/></section>}
    {mode === 'html' && <section className="editor-box">
      <div className="format-tools">
        <button onClick={() => void formatHtml(true)}>HTML 정렬</button><button onClick={() => void formatHtml(false)}>구조 검증</button>
        <label className="button">HTML 가져오기<input type="file" accept=".html,.htm,text/html" onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void attempt(async () => { const source = await file.text(); update({ html: /<!doctype|<html[\s>]|<body[\s>]/i.test(source) ? new DOMParser().parseFromString(source, 'text/html').body.innerHTML : source }) }, 'HTML을 가져왔습니다.')
        }}/></label>
        <label><input type="checkbox" checked={live} onChange={event => setLive(event.target.checked)}/> 실시간 미리보기</label>
      </div>
      {validation && <p role="status" className="validation">{validation}</p>}
      <CodeMirror aria-label="HTML 소스" value={post.html} height="420px" extensions={htmlExtensions} onChange={html => { setValidation(''); update({ html }) }}/>
    </section>}
    {(mode === 'preview' || (mode === 'html' && live)) && preview}
  </main>
}
