# 사내 부서별 LLM 토큰 사용 대시보드 — 설계 문서

**작성일**: 2026-05-08
**배포 환경**: Vercel
**기술 스택**: Vite 5 · Vanilla JS (ES Modules) · Supabase JS · Chart.js 4

---

## 1. 개요

사내 각 부서의 LLM 토큰 사용량을 실시간으로 모니터링하는 웹 대시보드.
로그인 없이 전 직원이 접근 가능한 공개 페이지로 운영한다.

---

## 2. 데이터 모델

### Supabase `dashboard_data` 테이블

| 컬럼 | 타입 | 설명 |
|------|------|------|
| `id` | bigint (PK) | 고유 식별자 |
| `department` | text | 부서명 (예: "개발팀", "마케팅팀") |
| `date` | date | 사용 일자 |
| `tokens_used` | integer | 실제 사용 토큰 수 |
| `tokens_alloc` | integer | 해당 월 할당 토큰 수 |
| `cost_krw` | numeric | 사용 비용 (원) |

`data/sample.json`은 동일한 필드 구조의 배열로 구성해 폴백 시 동일한 로직으로 처리한다.

---

## 3. 아키텍처

### 모듈 구조

```
index.html              진입점, 레이아웃 골격 (KPI 카드 슬롯, 차트 캔버스, 필터 바)
scripts/
  app.js                앱 초기화, 필터 이벤트 바인딩, 전체 조율
  supabase.js           Supabase 클라이언트 싱글톤 (VITE_ 환경변수 로드)
  db.js                 데이터 로드 — Supabase 시도 후 실패 시 sample.json 폴백
  chart.js              Chart.js 인스턴스 생성·업데이트 (데이터만 받아 렌더링)
styles/
  main.css              전체 스타일 (KPI 카드, 차트 영역, 필터 바, 폴백 배너)
data/
  sample.json           오프라인 폴백 및 개발용 목업 데이터
```

### 단방향 데이터 흐름

```
app.js 초기화
  → db.loadAll()          전체 데이터 1회 fetch (Supabase or sample.json)
  → rawData 상태 저장      app.js 모듈 스코프 변수
  → filterData(range)     기간 범위 기준 클라이언트 필터링
  → chart.render(data)    차트 업데이트
  → renderKPIs(data)      KPI 카드 4개 DOM 업데이트

필터 변경 시
  → db 재호출 없음
  → filterData(rawData, newRange) → render
```

---

## 4. 기능 명세

### 4-1. KPI 카드 (4개)

| 카드 | 표시 내용 | 계산식 |
|------|-----------|--------|
| 월별 할당량 | 전체 부서 합산 할당 토큰 | `SUM(tokens_alloc)` (현재 월 기준) |
| 사용량 / 사용률 | `XXX,XXX 토큰 (73%)` | `SUM(tokens_used)` / `SUM(tokens_alloc) × 100` |
| 월별·일별 사용량 | 이번 달 합계 / 오늘 합계 | 필터 기간 기준 `date` 그룹 집계 |
| 부서별 비용 | 부서별 비용 목록 | `SUM(cost_krw)` per `department` |

### 4-2. 사용량 추이 차트

- **라이브러리**: Chart.js 4
- **기본 타입**: Line 차트 (부서별 멀티 라인, 색상 구분)
- **X축**: 날짜 / **Y축**: 토큰 수
- **토글**: Line ↔ Bar 전환 버튼 제공

### 4-3. 기간 필터

- **프리셋 버튼**: `1일` `1주` `1달` — 오늘 기준 자동 계산
- **커스텀**: `<input type="date">` 시작일·종료일 2개
- **기본값**: `1달`
- 필터 변경은 Supabase 재호출 없이 `rawData` 재계산으로 처리

---

## 5. 오프라인 폴백 & 에러 처리

### 폴백 전략

```
Supabase fetch 성공  →  실제 데이터 표시
Supabase fetch 실패  →  sample.json fetch → 상단 폴백 배너 표시
sample.json 실패     →  에러 메시지 + 새로고침 버튼
```

### UI 상태

| 상태 | 처리 |
|------|------|
| 로딩 중 | KPI 카드·차트 영역에 스켈레톤 표시 |
| 폴백 동작 | 상단 배너: "⚠ 오프라인 데이터를 표시 중입니다" |
| 완전 실패 | 에러 메시지 + 새로고침 버튼 |

---

## 6. 환경 변수

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

`.env` 파일은 Git에 추가하지 않는다. Vercel 배포 시 환경 변수 패널에 직접 입력한다.

---

## 7. 비기능 요건

- **접근 권한**: 로그인 없이 전 직원 공개
- **반응형**: 데스크톱 우선, 모바일 최소 대응 (카드 1열 스택)
- **브라우저**: 최신 Chromium 계열 (ES Module 지원 환경)
