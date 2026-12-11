# BookSu Tistory Studio

티스토리에 옮길 글을 작성하고 HTML과 이미지 배치를 검수하는 한국어 콘텐츠 제작 도구입니다. React, TypeScript, Vite와 GitHub Pages로 실행됩니다. 티스토리 계정 연동과 자동 발행은 제공하지 않습니다.

## 시작하기

Node.js 24를 권장합니다.

```sh
npm ci
npm run dev
npm run check
npm run build
npm run preview
```

개발 및 빌드 미리보기 경로는 `/booksutistory/`입니다. 대시보드에서 게시물을 열고 기본 편집, HTML 편집, 미리보기를 전환합니다. 브라우저 수정은 현재 브라우저에 자동 저장됩니다. 대시보드의 JSON 백업과 가져오기를 통해 보관하거나 이동할 수 있습니다. 저장소 원본을 바꾸려면 내보낸 파일을 Codex에 전달합니다.

## 브라우저 테스트

프로덕션 빌드 후 Playwright Chromium으로 확인합니다. 시스템 Chromium을 사용할 경우 `CHROMIUM_PATH`로 실행 파일을 지정할 수 있습니다.

```sh
npm run build
npx playwright install chromium
npm test
```

## 문서

- [배포](docs/DEPLOYMENT.md)
- [콘텐츠 제작](docs/CONTENT_GUIDE.md)
- [티스토리 HTML](docs/TISTORY_HTML_GUIDE.md)
- [직접 붙여넣기 테스트](docs/TISTORY_COPY_TEST.md)

## 검색 색인과 공개 범위

대시보드와 상세 화면은 같은 HTML 문서에 들어 있는 `noindex, nofollow`를 공유합니다. robots.txt는 크롤러가 메타 태그를 읽을 수 있도록 접근을 허용합니다. 색인 제외 설정은 접근 제어나 보안 기능이 아닙니다. 공개 GitHub 저장소의 원고와 이미지는 누구나 볼 수 있으므로 개인정보, 기밀 정보, API 키를 저장하지 마세요.

본문 복사 결과는 티스토리에 삽입할 HTML 조각이며 사이트의 NOINDEX는 포함되지 않습니다.
