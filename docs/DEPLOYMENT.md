# GitHub Pages 배포

GitHub 저장소의 Settings → Pages → Build and deployment → Source에서 GitHub Actions를 선택합니다. Private 저장소는 플랜과 공개 범위 설정을 먼저 확인하세요. 기존 공개 범위를 임의로 바꿀 필요는 없습니다.

main에 변경 사항을 반영하면 Deploy GitHub Pages 워크플로가 npm ci와 프로덕션 빌드를 실행하고 github-pages 환경에 게시합니다. Actions에서 build와 deploy 작업의 성공 여부를 확인한 뒤 https://bookdumunhak.github.io/booksutistory/ 에 접속합니다.

상세 화면은 해시 경로를 사용합니다. 상세 주소를 연 뒤 새로고침해 보세요. 브라우저에서 페이지 소스를 열어 robots 메타 값이 noindex, nofollow 인지 확인합니다. /booksutistory/robots.txt에는 크롤링 허용 규칙이 있습니다.
