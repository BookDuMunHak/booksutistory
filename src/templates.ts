const box = (title: string, background = '#fff4e9') => `<aside style="padding:18px 20px;margin:20px 0;background:${background};border-left:4px solid #a45b38;border-radius:4px"><strong>${title}</strong><p>내용을 입력하세요.</p></aside>`
const table = (first: string, second: string) => `<table><caption>표 제목</caption><thead><tr><th scope="col">${first}</th><th scope="col">${second}</th></tr></thead><tbody><tr><td>항목</td><td>내용</td></tr></tbody></table>`
const list = (tag: 'ul' | 'ol', one: string, two: string) => `<${tag}><li>${one}</li><li>${two}</li></${tag}>`
const gallery = (count: number) => `<div style="display:flex;flex-wrap:wrap;gap:12px">${Array.from({length:count}, (_, i) => `<figure style="flex:1 1 180px;margin:0;min-width:0"><div style="padding:16px;background:#f5eee7">이미지 ${i + 1}을 삽입하세요.</div><figcaption>이미지 설명</figcaption></figure>`).join('')}</div>`
export const blocks: Record<string, Record<string, string>> = {
  '기본 콘텐츠': {
    '대제목':'<h1>대제목</h1>', '중제목':'<h2>중제목</h2>', '소제목':'<h3>소제목</h3>', '일반 문단':'<p>본문을 입력하세요.</p>',
    '강조 문단':'<p style="padding:12px;background:#fff3e6"><strong>강조할 문장</strong></p>', '번호 목록':list('ol','첫 번째 항목','두 번째 항목'),
    '글머리 기호 목록':list('ul','첫 번째 항목','두 번째 항목'), '구분선':'<hr style="border:0;border-top:1px solid #ddd;margin:24px 0">',
    '이미지 및 캡션': gallery(1), '코드 블록':'<pre style="padding:14px;background:#f3f1ef"><code>코드를 입력하세요.</code></pre>',
  },
  '정보 전달': {
    '핵심 요약 박스':box('핵심 요약'), '참고 정보 박스':box('참고 정보','#edf4f8'), '주의사항 박스':box('주의사항','#fff0ec'), '팁 박스':box('팁','#eef5eb'),
    '질문과 답변 박스':'<dl style="padding:16px;background:#f7f4ee"><dt><strong>질문</strong></dt><dd>답변을 입력하세요.</dd></dl>',
    '체크리스트':list('ul','☐ 첫 번째 확인 항목','☐ 두 번째 확인 항목'), '단계별 설명':list('ol','1단계 세부 내용','2단계 세부 내용'),
    '비교표':table('비교 항목','차이점'), '데이터 표':table('지표','수치'), '핵심 수치 카드':box('핵심 수치'), '참고문헌 영역':list('ol','저자. 제목. 출판사, 연도.','자료명 및 링크'),
  },
  '문학 및 도서': {
    '도서 소개 카드':'<section style="padding:18px;background:#f5f1e9"><h3>도서 제목</h3><p>저자 · 출판사 · 출간 연도</p><p>소개를 입력하세요.</p></section>',
    '저자 소개 박스':box('저자 소개'), '책 속 문장 인용구':'<blockquote style="border-left:3px solid #9f654b;padding:12px 18px"><p>검증한 인용문</p><cite>책 제목 및 쪽수</cite></blockquote>',
    '작품 해설 박스':box('작품 해설'), '등장인물 소개':'<dl style="padding:12px;background:#f5f1e9"><dt><strong>인물 이름</strong></dt><dd>인물 소개</dd></dl>',
    '작품별 비교표':table('작품','비교 내용'), '추천 도서 목록':list('ol','추천 도서와 이유','추천 도서와 이유'), '독서 기록':box('독서 기록'),
    '서평 요약':box('서평 요약'), '참고 자료 및 출처':list('ul','자료 제목과 주소','자료 제목과 주소'),
  },
  '시각적 콘텐츠': {
    '이미지 갤러리':gallery(4), '2열 이미지 배치':gallery(2), '3열 이미지 배치':gallery(3),
    '타임라인':'<ol style="border-left:3px solid #b67952;padding-left:26px"><li><time>2026</time> · 첫 사건</li><li>다음 사건</li></ol>',
    '프로세스 설명':list('ol','입력과 준비','처리와 결과'), 'CSS 기반 막대그래프':'<div><p>지표 A · 65%</p><div style="background:#eee"><div style="width:65%;height:12px;background:#a95a3b"></div></div></div>',
    '통계 요약':table('항목','집계'), '목차 및 앵커 링크':'<nav aria-label="목차" style="padding:16px;background:#f7f2ec"><strong>목차</strong><ol><li><a href="#section-one">첫 번째 항목</a></li><li><a href="#section-two">두 번째 항목</a></li></ol></nav><h2 id="section-one">첫 번째 항목</h2><h2 id="section-two">두 번째 항목</h2>',
  },
}
