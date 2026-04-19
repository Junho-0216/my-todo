<!-- Created: 2026-04-19 -->
<!-- Updated: 2026-04-19 - Step 5: 배포 준비 -->

# My Todo

개인용 할일 관리 웹앱입니다.

## 배포 URL

👉 **https://junho000216.github.io/my-todo/**

_(배포 완료 후 위 URL로 접속 가능)_

## 기능

- ✅ 할일 추가/수정/삭제
- ✅ 완료 상태 토글 (체크박스)
- ✅ 카테고리 분류 (업무/개인/공부)
- ✅ 카테고리별 필터링
- ✅ 전체 진행률 표시 (막대 그래프)
- ✅ 카테고리별 완료 현황
- ✅ 다크 모드 자동 지원
- ✅ 모바일 (iPhone Safari) 최적화

## 사용 기술

- HTML5
- CSS3 (CSS Variables, Flexbox, 다크 모드)
- Vanilla JavaScript (ES6+)
- localStorage (데이터 저장)

## 로컬 실행 방법

별도 설치 없이 브라우저에서 `index.html` 파일을 열면 됩니다.

```
todo-app/
├── index.html   # 메인 HTML
├── style.css    # 스타일시트
├── app.js       # 앱 로직
└── README.md    # 프로젝트 설명
```

## 데이터 저장 안내

- 데이터는 **브라우저의 localStorage**에 저장됩니다.
- 같은 브라우저에서는 새로고침/재시작 후에도 데이터가 유지됩니다.
- ⚠️ **기기 간 동기화는 지원하지 않습니다** (PC ↔ 모바일 별도 저장)
- ⚠️ **Private/시크릿 모드**에서는 브라우저 종료 시 데이터가 삭제됩니다.
- 브라우저 데이터 삭제 시 할일 목록도 함께 삭제됩니다.

## 라이선스

MIT License
