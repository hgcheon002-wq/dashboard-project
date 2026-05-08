# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

**사내 토큰 사용 대시보드** — 팀의 AI 토큰 사용량을 실시간으로 모니터링하는 웹 애플리케이션.
Vercel에 배포되며, Supabase를 백엔드 데이터 소스로 사용한다.

## 개발 명령어

```bash
# 개발 서버 실행 (http://localhost:5173)
npm run dev

# 프로덕션 빌드 (dist/ 폴더에 출력)
npm run build

# 빌드 결과물 로컬 미리보기
npm run preview
```

## 기술 스택

| 역할 | 도구 |
|------|------|
| 빌드 | Vite 5 |
| DB 클라이언트 | Supabase JS |
| 차트 | Chart.js 4 |
| 언어 | HTML5 · CSS3 · Vanilla JS (ES Modules) |

## 아키텍처

진입점은 `index.html` → `scripts/app.js` (ES module).
모듈 간 의존 흐름:

```
app.js
 ├── supabase.js   Supabase 클라이언트 초기화 (환경변수 로드)
 ├── db.js         데이터 조회/구독 로직 (supabase.js에 의존)
 └── chart.js      Chart.js 래퍼, db.js 데이터를 받아 렌더링
```

`data/sample.json`은 Supabase 연결 없이 UI를 테스트할 때 사용하는 목업 데이터.

## 환경 변수

`.env` 파일은 **절대 수정하거나 Git에 추가하지 않는다.**
Supabase 관련 키는 반드시 `VITE_` 접두사를 붙여야 Vite가 클라이언트에 노출한다.

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

## 코딩 컨벤션

- **함수명**: camelCase — `loadDashboardData`
- **파일명**: kebab-case — `dashboard-chart.js`
- **들여쓰기**: 스페이스 2칸
- **주석**: 한국어로 작성

## 커밋 규칙

Conventional Commit 형식을 따른다.

```
feat: 팀별 사용량 차트 추가
fix: 실시간 구독 연결 오류 수정
chore: Vite 설정 업데이트
```

## 작업 완료 기준

기능 구현 후 반드시 `npm run dev`로 브라우저에서 동작을 직접 확인한다.
