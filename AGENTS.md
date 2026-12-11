# 작업 지침

- 기존 게시물과 src/templates.ts를 참고하고 기존 게시물을 훼손하지 않는다.
- 새 게시물에 고유 ID와 content/posts/ID/metadata.json 및 body.html을 작성한다. 이미지 경로는 public/images/posts/ID/ 아래에 둔다.
- 티스토리 본문에는 의미론적 HTML, 독립적인 인라인 스타일, 모바일에서도 읽히는 이미지와 표를 사용한다. 글에 맞는 프리셋을 선택한다.
- 출처와 인용을 원문으로 검증한다. 정보가 불확실하면 원고에 사실로 싣지 않는다.
- npm run check, npm run build, 필요한 브라우저 테스트를 실행한다.
- 사이트 문서의 NOINDEX를 유지하고 본문 복사에서 분리한다. 실제 티스토리 자동 발행 기능을 추가하지 않는다.
