# 사내 부서별 LLM 토큰 대시보드 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 부서별 LLM 토큰 사용량을 실시간 모니터링하는 GA4 스타일의 웹 대시보드를 구현한다.

**Architecture:** Vite 5 + Vanilla JS ES Modules 구조. `db.js`가 Supabase에서 전체 데이터를 1회 로드(실패 시 `sample.json` 폴백)하고, `app.js`가 클라이언트 필터링 후 `chart.js`와 DOM 업데이트를 조율하는 단방향 흐름. KPI 카드는 필터와 무관하게 항상 현재 월 기준으로 집계한다.

**Tech Stack:** Vite 5, Vanilla JS (ES Modules), Supabase JS v2, Chart.js 4, CSS3

---

## 파일 맵

| 파일 | 역할 |
|------|------|
| `package.json` | 의존성 및 스크립트 정의 |
| `vite.config.js` | Vite 빌드 설정 |
| `.env.example` | 환경변수 템플릿 |
| `index.html` | 레이아웃 골격 (KPI 슬롯, 캔버스, 필터 바) |
| `styles/main.css` | 전체 스타일 (GA4 스타일, 반응형) |
| `scripts/supabase.js` | Supabase 클라이언트 싱글톤 |
| `scripts/db.js` | 데이터 로드 + 폴백 + `filterData()` |
| `scripts/chart.js` | Chart.js 인스턴스 관리 (Trend Bar/Line, Doughnut) |
| `scripts/app.js` | 앱 초기화, KPI·테이블 렌더링, 필터 이벤트 |
| `data/sample.json` | 오프라인 폴백 목업 데이터 (70개 레코드) |

---

## Task 1: 프로젝트 초기화

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `.env.example`

- [ ] **Step 1: package.json 생성**

```json
{
  "name": "dashboard-project",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.45.0",
    "chart.js": "^4.4.0"
  },
  "devDependencies": {
    "vite": "^5.0.0"
  }
}
```

- [ ] **Step 2: vite.config.js 생성**

```javascript
import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  build: {
    outDir: 'dist',
  },
});
```

- [ ] **Step 3: .env.example 생성**

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

- [ ] **Step 4: 의존성 설치**

```bash
npm install
```

예상 출력: `node_modules/` 생성, `package-lock.json` 생성

- [ ] **Step 5: 커밋**

```bash
git add package.json vite.config.js .env.example package-lock.json
git commit -m "chore: Vite 5 + Supabase JS + Chart.js 의존성 설정"
```

---

## Task 2: 목업 데이터

**Files:**
- Create: `data/sample.json`

- [ ] **Step 1: 폴더 생성 및 sample.json 작성**

5개 부서(개발팀·마케팅팀·영업팀·인사팀·기획팀) × 14일(2026-04-25 ~ 2026-05-08) = 70개 레코드.
4월 데이터는 전월 트렌드 비교용, 5월 데이터는 현재 월 KPI용이다.

```json
[
  { "id": 1,  "department": "개발팀",   "date": "2026-04-25", "tokens_used": 41200, "tokens_alloc": 1400000, "cost_krw": 6180 },
  { "id": 2,  "department": "마케팅팀", "date": "2026-04-25", "tokens_used": 23400, "tokens_alloc": 750000,  "cost_krw": 3510 },
  { "id": 3,  "department": "영업팀",   "date": "2026-04-25", "tokens_used": 16800, "tokens_alloc": 550000,  "cost_krw": 2520 },
  { "id": 4,  "department": "인사팀",   "date": "2026-04-25", "tokens_used": 9200,  "tokens_alloc": 380000,  "cost_krw": 1380 },
  { "id": 5,  "department": "기획팀",   "date": "2026-04-25", "tokens_used": 19600, "tokens_alloc": 650000,  "cost_krw": 2940 },
  { "id": 6,  "department": "개발팀",   "date": "2026-04-26", "tokens_used": 38900, "tokens_alloc": 1400000, "cost_krw": 5835 },
  { "id": 7,  "department": "마케팅팀", "date": "2026-04-26", "tokens_used": 25100, "tokens_alloc": 750000,  "cost_krw": 3765 },
  { "id": 8,  "department": "영업팀",   "date": "2026-04-26", "tokens_used": 17500, "tokens_alloc": 550000,  "cost_krw": 2625 },
  { "id": 9,  "department": "인사팀",   "date": "2026-04-26", "tokens_used": 8800,  "tokens_alloc": 380000,  "cost_krw": 1320 },
  { "id": 10, "department": "기획팀",   "date": "2026-04-26", "tokens_used": 21300, "tokens_alloc": 650000,  "cost_krw": 3195 },
  { "id": 11, "department": "개발팀",   "date": "2026-04-27", "tokens_used": 43500, "tokens_alloc": 1400000, "cost_krw": 6525 },
  { "id": 12, "department": "마케팅팀", "date": "2026-04-27", "tokens_used": 22800, "tokens_alloc": 750000,  "cost_krw": 3420 },
  { "id": 13, "department": "영업팀",   "date": "2026-04-27", "tokens_used": 18200, "tokens_alloc": 550000,  "cost_krw": 2730 },
  { "id": 14, "department": "인사팀",   "date": "2026-04-27", "tokens_used": 10100, "tokens_alloc": 380000,  "cost_krw": 1515 },
  { "id": 15, "department": "기획팀",   "date": "2026-04-27", "tokens_used": 20400, "tokens_alloc": 650000,  "cost_krw": 3060 },
  { "id": 16, "department": "개발팀",   "date": "2026-04-28", "tokens_used": 40100, "tokens_alloc": 1400000, "cost_krw": 6015 },
  { "id": 17, "department": "마케팅팀", "date": "2026-04-28", "tokens_used": 26300, "tokens_alloc": 750000,  "cost_krw": 3945 },
  { "id": 18, "department": "영업팀",   "date": "2026-04-28", "tokens_used": 15900, "tokens_alloc": 550000,  "cost_krw": 2385 },
  { "id": 19, "department": "인사팀",   "date": "2026-04-28", "tokens_used": 9500,  "tokens_alloc": 380000,  "cost_krw": 1425 },
  { "id": 20, "department": "기획팀",   "date": "2026-04-28", "tokens_used": 18700, "tokens_alloc": 650000,  "cost_krw": 2805 },
  { "id": 21, "department": "개발팀",   "date": "2026-04-29", "tokens_used": 44800, "tokens_alloc": 1400000, "cost_krw": 6720 },
  { "id": 22, "department": "마케팅팀", "date": "2026-04-29", "tokens_used": 24600, "tokens_alloc": 750000,  "cost_krw": 3690 },
  { "id": 23, "department": "영업팀",   "date": "2026-04-29", "tokens_used": 17100, "tokens_alloc": 550000,  "cost_krw": 2565 },
  { "id": 24, "department": "인사팀",   "date": "2026-04-29", "tokens_used": 11200, "tokens_alloc": 380000,  "cost_krw": 1680 },
  { "id": 25, "department": "기획팀",   "date": "2026-04-29", "tokens_used": 22100, "tokens_alloc": 650000,  "cost_krw": 3315 },
  { "id": 26, "department": "개발팀",   "date": "2026-04-30", "tokens_used": 39600, "tokens_alloc": 1400000, "cost_krw": 5940 },
  { "id": 27, "department": "마케팅팀", "date": "2026-04-30", "tokens_used": 23900, "tokens_alloc": 750000,  "cost_krw": 3585 },
  { "id": 28, "department": "영업팀",   "date": "2026-04-30", "tokens_used": 16400, "tokens_alloc": 550000,  "cost_krw": 2460 },
  { "id": 29, "department": "인사팀",   "date": "2026-04-30", "tokens_used": 8600,  "tokens_alloc": 380000,  "cost_krw": 1290 },
  { "id": 30, "department": "기획팀",   "date": "2026-04-30", "tokens_used": 19800, "tokens_alloc": 650000,  "cost_krw": 2970 },
  { "id": 31, "department": "개발팀",   "date": "2026-05-01", "tokens_used": 47200, "tokens_alloc": 1500000, "cost_krw": 7080 },
  { "id": 32, "department": "마케팅팀", "date": "2026-05-01", "tokens_used": 27600, "tokens_alloc": 800000,  "cost_krw": 4140 },
  { "id": 33, "department": "영업팀",   "date": "2026-05-01", "tokens_used": 20300, "tokens_alloc": 600000,  "cost_krw": 3045 },
  { "id": 34, "department": "인사팀",   "date": "2026-05-01", "tokens_used": 10800, "tokens_alloc": 400000,  "cost_krw": 1620 },
  { "id": 35, "department": "기획팀",   "date": "2026-05-01", "tokens_used": 23200, "tokens_alloc": 700000,  "cost_krw": 3480 },
  { "id": 36, "department": "개발팀",   "date": "2026-05-02", "tokens_used": 52400, "tokens_alloc": 1500000, "cost_krw": 7860 },
  { "id": 37, "department": "마케팅팀", "date": "2026-05-02", "tokens_used": 29800, "tokens_alloc": 800000,  "cost_krw": 4470 },
  { "id": 38, "department": "영업팀",   "date": "2026-05-02", "tokens_used": 22100, "tokens_alloc": 600000,  "cost_krw": 3315 },
  { "id": 39, "department": "인사팀",   "date": "2026-05-02", "tokens_used": 11500, "tokens_alloc": 400000,  "cost_krw": 1725 },
  { "id": 40, "department": "기획팀",   "date": "2026-05-02", "tokens_used": 25400, "tokens_alloc": 700000,  "cost_krw": 3810 },
  { "id": 41, "department": "개발팀",   "date": "2026-05-03", "tokens_used": 48900, "tokens_alloc": 1500000, "cost_krw": 7335 },
  { "id": 42, "department": "마케팅팀", "date": "2026-05-03", "tokens_used": 31200, "tokens_alloc": 800000,  "cost_krw": 4680 },
  { "id": 43, "department": "영업팀",   "date": "2026-05-03", "tokens_used": 19800, "tokens_alloc": 600000,  "cost_krw": 2970 },
  { "id": 44, "department": "인사팀",   "date": "2026-05-03", "tokens_used": 10200, "tokens_alloc": 400000,  "cost_krw": 1530 },
  { "id": 45, "department": "기획팀",   "date": "2026-05-03", "tokens_used": 27100, "tokens_alloc": 700000,  "cost_krw": 4065 },
  { "id": 46, "department": "개발팀",   "date": "2026-05-04", "tokens_used": 55600, "tokens_alloc": 1500000, "cost_krw": 8340 },
  { "id": 47, "department": "마케팅팀", "date": "2026-05-04", "tokens_used": 27300, "tokens_alloc": 800000,  "cost_krw": 4095 },
  { "id": 48, "department": "영업팀",   "date": "2026-05-04", "tokens_used": 21400, "tokens_alloc": 600000,  "cost_krw": 3210 },
  { "id": 49, "department": "인사팀",   "date": "2026-05-04", "tokens_used": 12300, "tokens_alloc": 400000,  "cost_krw": 1845 },
  { "id": 50, "department": "기획팀",   "date": "2026-05-04", "tokens_used": 23800, "tokens_alloc": 700000,  "cost_krw": 3570 },
  { "id": 51, "department": "개발팀",   "date": "2026-05-05", "tokens_used": 51200, "tokens_alloc": 1500000, "cost_krw": 7680 },
  { "id": 52, "department": "마케팅팀", "date": "2026-05-05", "tokens_used": 30600, "tokens_alloc": 800000,  "cost_krw": 4590 },
  { "id": 53, "department": "영업팀",   "date": "2026-05-05", "tokens_used": 23700, "tokens_alloc": 600000,  "cost_krw": 3555 },
  { "id": 54, "department": "인사팀",   "date": "2026-05-05", "tokens_used": 9800,  "tokens_alloc": 400000,  "cost_krw": 1470 },
  { "id": 55, "department": "기획팀",   "date": "2026-05-05", "tokens_used": 26500, "tokens_alloc": 700000,  "cost_krw": 3975 },
  { "id": 56, "department": "개발팀",   "date": "2026-05-06", "tokens_used": 49800, "tokens_alloc": 1500000, "cost_krw": 7470 },
  { "id": 57, "department": "마케팅팀", "date": "2026-05-06", "tokens_used": 28900, "tokens_alloc": 800000,  "cost_krw": 4335 },
  { "id": 58, "department": "영업팀",   "date": "2026-05-06", "tokens_used": 20900, "tokens_alloc": 600000,  "cost_krw": 3135 },
  { "id": 59, "department": "인사팀",   "date": "2026-05-06", "tokens_used": 11900, "tokens_alloc": 400000,  "cost_krw": 1785 },
  { "id": 60, "department": "기획팀",   "date": "2026-05-06", "tokens_used": 24600, "tokens_alloc": 700000,  "cost_krw": 3690 },
  { "id": 61, "department": "개발팀",   "date": "2026-05-07", "tokens_used": 53700, "tokens_alloc": 1500000, "cost_krw": 8055 },
  { "id": 62, "department": "마케팅팀", "date": "2026-05-07", "tokens_used": 32100, "tokens_alloc": 800000,  "cost_krw": 4815 },
  { "id": 63, "department": "영업팀",   "date": "2026-05-07", "tokens_used": 22600, "tokens_alloc": 600000,  "cost_krw": 3390 },
  { "id": 64, "department": "인사팀",   "date": "2026-05-07", "tokens_used": 10600, "tokens_alloc": 400000,  "cost_krw": 1590 },
  { "id": 65, "department": "기획팀",   "date": "2026-05-07", "tokens_used": 28300, "tokens_alloc": 700000,  "cost_krw": 4245 },
  { "id": 66, "department": "개발팀",   "date": "2026-05-08", "tokens_used": 44300, "tokens_alloc": 1500000, "cost_krw": 6645 },
  { "id": 67, "department": "마케팅팀", "date": "2026-05-08", "tokens_used": 26800, "tokens_alloc": 800000,  "cost_krw": 4020 },
  { "id": 68, "department": "영업팀",   "date": "2026-05-08", "tokens_used": 18900, "tokens_alloc": 600000,  "cost_krw": 2835 },
  { "id": 69, "department": "인사팀",   "date": "2026-05-08", "tokens_used": 11200, "tokens_alloc": 400000,  "cost_krw": 1680 },
  { "id": 70, "department": "기획팀",   "date": "2026-05-08", "tokens_used": 22400, "tokens_alloc": 700000,  "cost_krw": 3360 }
]
```

- [ ] **Step 2: JSON 유효성 확인**

브라우저 DevTools 콘솔에서:
```javascript
fetch('/data/sample.json').then(r => r.json()).then(d => console.log(d.length))
// 예상 출력: 70
```

- [ ] **Step 3: 커밋**

```bash
git add data/sample.json
git commit -m "feat: 오프라인 폴백용 목업 데이터 추가 (70개 레코드)"
```

---

## Task 3: HTML 골격

**Files:**
- Create: `index.html`

- [ ] **Step 1: index.html 작성**

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>부서별 LLM 토큰 사용 대시보드</title>
  <link rel="stylesheet" href="/styles/main.css">
</head>
<body>

  <header class="app-header">
    <span class="header-logo">🤖</span>
    <h1 class="header-title">부서별 LLM 토큰 사용 대시보드</h1>
  </header>

  <div id="offline-banner" class="offline-banner hidden">
    ⚠ 오프라인 데이터를 표시 중입니다
  </div>
  <div id="error-banner" class="error-banner hidden">
    <span id="error-message"></span>
    <button onclick="location.reload()">새로고침</button>
  </div>

  <main class="dashboard">

    <section class="filter-bar">
      <button class="filter-btn" data-range="1d">1일</button>
      <button class="filter-btn" data-range="1w">1주</button>
      <button class="filter-btn active" data-range="1m">1달</button>
      <button class="filter-btn" data-range="custom">커스텀</button>
      <div id="custom-range" class="custom-range hidden">
        <input type="date" id="date-start">
        <span>~</span>
        <input type="date" id="date-end">
      </div>
    </section>

    <section class="kpi-grid">
      <div class="kpi-card" id="kpi-alloc">
        <div class="kpi-header">
          <span class="kpi-icon">📦</span>
          <span class="kpi-title">월별 할당량</span>
        </div>
        <div class="kpi-value">—</div>
        <div class="kpi-unit">tokens</div>
        <div class="kpi-trend"></div>
      </div>
      <div class="kpi-card" id="kpi-usage">
        <div class="kpi-header">
          <span class="kpi-icon">📊</span>
          <span class="kpi-title">사용량 / 사용률</span>
        </div>
        <div class="kpi-value">—</div>
        <div class="kpi-sub">사용률 —%</div>
        <div class="kpi-trend"></div>
      </div>
      <div class="kpi-card" id="kpi-period">
        <div class="kpi-header">
          <span class="kpi-icon">📅</span>
          <span class="kpi-title">월별·일별 사용량</span>
        </div>
        <div class="kpi-value">—</div>
        <div class="kpi-sub">오늘 —</div>
      </div>
      <div class="kpi-card" id="kpi-cost">
        <div class="kpi-header">
          <span class="kpi-icon">💰</span>
          <span class="kpi-title">부서별 비용</span>
        </div>
        <div class="kpi-value">—</div>
        <div class="kpi-sub">최고: —</div>
        <div class="kpi-trend"></div>
      </div>
    </section>

    <section class="chart-card trend-section">
      <div class="chart-header">
        <h2>사용량 추이</h2>
        <div class="chart-toggle">
          <button class="toggle-btn active" data-type="bar">Bar</button>
          <button class="toggle-btn" data-type="line">Line</button>
        </div>
      </div>
      <canvas id="trend-chart"></canvas>
    </section>

    <section class="bottom-grid">
      <div class="chart-card">
        <h2>부서별 사용 비중</h2>
        <canvas id="doughnut-chart"></canvas>
      </div>
      <div class="chart-card">
        <h2>부서별 상세</h2>
        <table id="dept-table">
          <thead>
            <tr>
              <th>부서</th>
              <th>사용량</th>
              <th>사용률</th>
              <th>비용</th>
            </tr>
          </thead>
          <tbody></tbody>
          <tfoot></tfoot>
        </table>
      </div>
    </section>

  </main>

  <script type="module" src="/scripts/app.js"></script>
</body>
</html>
```

- [ ] **Step 2: 브라우저 확인**

```bash
npm run dev
```

`http://localhost:5173` 접속 → 페이지 로드, 콘솔 에러 없음 확인

- [ ] **Step 3: 커밋**

```bash
git add index.html
git commit -m "feat: 대시보드 HTML 골격 추가"
```

---

## Task 4: 스타일

**Files:**
- Create: `styles/main.css`

- [ ] **Step 1: styles/main.css 작성**

```css
/* ── Reset ──────────────────────────────────────────── */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background: #f5f6fa;
  color: #2d2d2d;
}

/* ── 헤더 ────────────────────────────────────────────── */
.app-header {
  background: #1a3c34;
  color: white;
  padding: 0 24px;
  height: 56px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.header-logo { font-size: 1.4rem; }
.header-title { font-size: 1.05rem; font-weight: 600; }

/* ── 배너 ────────────────────────────────────────────── */
.offline-banner {
  background: #fff3cd;
  color: #856404;
  padding: 10px 24px;
  font-size: 0.875rem;
  border-bottom: 1px solid #ffc107;
}
.error-banner {
  background: #f8d7da;
  color: #721c24;
  padding: 10px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.875rem;
}
.error-banner button {
  padding: 4px 12px;
  border: 1px solid #721c24;
  border-radius: 4px;
  background: transparent;
  color: #721c24;
  cursor: pointer;
}
.hidden { display: none !important; }

/* ── 메인 레이아웃 ────────────────────────────────────── */
.dashboard {
  max-width: 1400px;
  margin: 0 auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* ── 필터 바 ──────────────────────────────────────────── */
.filter-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.filter-btn {
  padding: 6px 18px;
  border: 1px solid #d1d5db;
  border-radius: 20px;
  background: white;
  cursor: pointer;
  font-size: 0.875rem;
  transition: all 0.15s;
}
.filter-btn:hover:not(.active) { background: #f3f4f6; }
.filter-btn.active { background: #1a3c34; color: white; border-color: #1a3c34; }
.custom-range { display: flex; align-items: center; gap: 8px; }
.custom-range input {
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 0.875rem;
}

/* ── KPI 그리드 ───────────────────────────────────────── */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}
.kpi-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.kpi-header { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
.kpi-icon { font-size: 1.2rem; }
.kpi-title { font-size: 0.82rem; color: #6b7280; font-weight: 500; }
.kpi-value { font-size: 2rem; font-weight: 700; color: #111827; line-height: 1.1; }
.kpi-unit { font-size: 0.78rem; color: #9ca3af; margin-top: 2px; }
.kpi-sub { font-size: 0.82rem; color: #6b7280; margin-top: 4px; }
.kpi-trend { margin-top: 12px; font-size: 0.82rem; min-height: 1.2em; }
.trend.up { color: #4285F4; }
.trend.down { color: #EA4335; }

/* ── 차트 카드 공통 ────────────────────────────────────── */
.chart-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.chart-card h2 { font-size: 0.95rem; font-weight: 600; color: #111827; margin-bottom: 16px; }
.chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.chart-header h2 { margin-bottom: 0; }
.chart-toggle { display: flex; gap: 4px; }
.toggle-btn {
  padding: 4px 14px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
  cursor: pointer;
  font-size: 0.8rem;
  transition: all 0.15s;
}
.toggle-btn.active { background: #1a3c34; color: white; border-color: #1a3c34; }
.trend-section canvas { max-height: 300px; }

/* ── 하단 그리드 ──────────────────────────────────────── */
.bottom-grid { display: grid; grid-template-columns: 1fr 2fr; gap: 16px; }
.bottom-grid canvas { max-height: 260px; margin: 0 auto; display: block; }

/* ── 부서별 상세 테이블 ────────────────────────────────── */
#dept-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
#dept-table th {
  text-align: left;
  padding: 8px 12px;
  border-bottom: 2px solid #e5e7eb;
  color: #6b7280;
  font-weight: 500;
  font-size: 0.8rem;
}
#dept-table td { padding: 10px 12px; border-bottom: 1px solid #f3f4f6; }
#dept-table tr.high-usage td { background: #fff5f5; }
#dept-table tfoot td {
  font-weight: 600;
  padding: 10px 12px;
  border-top: 2px solid #e5e7eb;
}

/* ── 반응형 ────────────────────────────────────────────── */
@media (max-width: 1024px) {
  .kpi-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 768px) {
  .bottom-grid { grid-template-columns: 1fr; }
}
@media (max-width: 480px) {
  .kpi-grid { grid-template-columns: 1fr; }
  .dashboard { padding: 16px; }
}
```

- [ ] **Step 2: 브라우저 확인**

`npm run dev` 후 `http://localhost:5173`:
- 헤더 다크그린 배경 확인
- 필터 바 버튼 스타일 확인
- KPI 카드 4개 흰색 박스 격자 확인

- [ ] **Step 3: 커밋**

```bash
git add styles/main.css
git commit -m "feat: GA4 스타일 대시보드 CSS 추가"
```

---

## Task 5: Supabase 클라이언트

**Files:**
- Create: `scripts/supabase.js`

- [ ] **Step 1: scripts/supabase.js 작성**

```javascript
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// 환경변수가 없으면 null 반환 → db.js가 sample.json 폴백으로 처리
export const supabase = url && key ? createClient(url, key) : null;
```

- [ ] **Step 2: .env 없이 동작 확인**

`npm run dev` 후 콘솔에서:
```javascript
import('/scripts/supabase.js').then(m => console.log(m.supabase))
// 예상: null (환경변수 미설정 시)
```

- [ ] **Step 3: 커밋**

```bash
git add scripts/supabase.js
git commit -m "feat: Supabase 클라이언트 싱글톤 추가"
```

---

## Task 6: 데이터 레이어

**Files:**
- Create: `scripts/db.js`

- [ ] **Step 1: scripts/db.js 작성**

```javascript
import { supabase } from './supabase.js';

/**
 * 전체 dashboard_data 로드.
 * Supabase 실패 시 sample.json으로 자동 폴백.
 * @returns {{ data: Array, isOffline: boolean }}
 */
export async function loadAll() {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('dashboard_data')
        .select('*')
        .order('date', { ascending: true });
      if (error) throw error;
      return { data, isOffline: false };
    } catch {
      // Supabase 실패 → 폴백으로 진행
    }
  }
  const res = await fetch('/data/sample.json');
  if (!res.ok) throw new Error('sample.json 로드 실패');
  const data = await res.json();
  return { data, isOffline: true };
}

/**
 * 날짜 범위로 데이터 필터링 (클라이언트 사이드).
 * @param {Array} data - loadAll() 반환 배열
 * @param {string} startDate - 'YYYY-MM-DD'
 * @param {string} endDate   - 'YYYY-MM-DD'
 * @returns {Array}
 */
export function filterData(data, startDate, endDate) {
  return data.filter(r => r.date >= startDate && r.date <= endDate);
}
```

- [ ] **Step 2: 브라우저 콘솔에서 동작 확인**

```javascript
// DevTools 콘솔
const { loadAll } = await import('/scripts/db.js');
const result = await loadAll();
console.log(result.isOffline, result.data.length);
// 예상: true 70  (Supabase 미설정 시)
```

- [ ] **Step 3: 커밋**

```bash
git add scripts/db.js
git commit -m "feat: 데이터 로드 레이어 추가 (Supabase + sample.json 폴백)"
```

---

## Task 7: 차트 모듈

**Files:**
- Create: `scripts/chart.js`

- [ ] **Step 1: scripts/chart.js 작성**

```javascript
import Chart from 'chart.js/auto';

// 부서별 고정 색상 팔레트
const DEPT_COLORS = [
  '#4285F4', '#EA4335', '#FBBC04', '#34A853',
  '#FF6D01', '#46BDC6', '#7B1FA2', '#E91E63',
];

/** 날짜별·부서별 집계 → Chart.js datasets 형태로 변환 */
function buildTrendDatasets(data) {
  const dates = [...new Set(data.map(r => r.date))].sort();
  const depts = [...new Set(data.map(r => r.department))].sort();

  const datasets = depts.map((dept, i) => {
    const values = dates.map(date =>
      data
        .filter(r => r.department === dept && r.date === date)
        .reduce((s, r) => s + r.tokens_used, 0)
    );
    const color = DEPT_COLORS[i % DEPT_COLORS.length];
    return {
      label: dept,
      data: values,
      backgroundColor: color,
      borderColor: color,
      borderWidth: 2,
      fill: false,
    };
  });

  return { labels: dates, datasets };
}

/** 부서별 토큰 합계 → Doughnut 데이터로 변환 */
function buildDoughnutData(data) {
  const depts = [...new Set(data.map(r => r.department))].sort();
  const totals = depts.map(dept =>
    data.filter(r => r.department === dept).reduce((s, r) => s + r.tokens_used, 0)
  );
  return {
    labels: depts,
    datasets: [{
      data: totals,
      backgroundColor: depts.map((_, i) => DEPT_COLORS[i % DEPT_COLORS.length]),
    }],
  };
}

/** 추이 Bar/Line 차트 초기화 */
export function initTrendChart(canvasId) {
  const ctx = document.getElementById(canvasId).getContext('2d');
  return new Chart(ctx, {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: { legend: { position: 'bottom' } },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { callback: v => v.toLocaleString('ko-KR') },
        },
      },
    },
  });
}

/**
 * 추이 차트 데이터 업데이트
 * @param {Chart} chart
 * @param {Array} data
 * @param {'bar'|'line'} type
 */
export function updateTrendChart(chart, data, type = 'bar') {
  const { labels, datasets } = buildTrendDatasets(data);
  chart.config.type = type;
  chart.data.labels = labels;
  chart.data.datasets = datasets;
  chart.update();
}

/** Doughnut 차트 초기화 */
export function initDoughnutChart(canvasId) {
  const ctx = document.getElementById(canvasId).getContext('2d');
  return new Chart(ctx, {
    type: 'doughnut',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: ctx => {
              const total = ctx.dataset.data.reduce((s, v) => s + v, 0);
              const pct = total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : 0;
              return ` ${ctx.label}: ${ctx.parsed.toLocaleString('ko-KR')} (${pct}%)`;
            },
          },
        },
      },
    },
  });
}

/** Doughnut 차트 데이터 업데이트 */
export function updateDoughnutChart(chart, data) {
  const { labels, datasets } = buildDoughnutData(data);
  chart.data.labels = labels;
  chart.data.datasets = datasets;
  chart.update();
}
```

- [ ] **Step 2: 임시 app.js로 차트 렌더링 확인**

`scripts/app.js`에 아래를 임시 작성해 차트가 보이는지 확인:
```javascript
import { initTrendChart, updateTrendChart, initDoughnutChart, updateDoughnutChart } from './chart.js';
import { loadAll, filterData } from './db.js';

const trend = initTrendChart('trend-chart');
const doughnut = initDoughnutChart('doughnut-chart');

const { data } = await loadAll();
updateTrendChart(trend, data, 'bar');
updateDoughnutChart(doughnut, data);
```

`http://localhost:5173` → 추이 Bar 차트, Doughnut 차트 모두 렌더링 확인

- [ ] **Step 3: 커밋**

```bash
git add scripts/chart.js
git commit -m "feat: Chart.js 추이·도넛 차트 모듈 추가"
```

---

## Task 8: 앱 로직 — KPI·테이블·필터·초기화

**Files:**
- Create: `scripts/app.js` (Task 7의 임시 내용을 전체 교체)

- [ ] **Step 1: scripts/app.js 전체 작성**

```javascript
import { loadAll, filterData } from './db.js';
import {
  initTrendChart, updateTrendChart,
  initDoughnutChart, updateDoughnutChart,
} from './chart.js';

// ── 앱 상태 ───────────────────────────────────────────
let rawData = [];
let trendChart = null;
let doughnutChart = null;
let currentChartType = 'bar';

// ── 날짜 유틸리티 ─────────────────────────────────────
function toDateStr(d) {
  return d.toISOString().slice(0, 10); // 'YYYY-MM-DD'
}

function getRangeFromPreset(preset) {
  const today = new Date();
  const end = toDateStr(today);
  if (preset === '1d') return { start: end, end };
  if (preset === '1w') {
    const s = new Date(today);
    s.setDate(s.getDate() - 6);
    return { start: toDateStr(s), end };
  }
  // '1m' 기본값: 최근 30일
  const s = new Date(today);
  s.setDate(s.getDate() - 29);
  return { start: toDateStr(s), end };
}

function getMonthRange(yearMonth) {
  // yearMonth: 'YYYY-MM'
  const [y, m] = yearMonth.split('-').map(Number);
  const start = `${yearMonth}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  const end = `${yearMonth}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

function getMonthStr(monthOffset = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() + monthOffset);
  return d.toISOString().slice(0, 7); // 'YYYY-MM'
}

function getCurrentRange() {
  const activeBtn = document.querySelector('.filter-btn.active');
  if (!activeBtn || activeBtn.dataset.range === 'custom') {
    const s = document.getElementById('date-start').value;
    const e = document.getElementById('date-end').value;
    return s && e ? { start: s, end: e } : getRangeFromPreset('1m');
  }
  return getRangeFromPreset(activeBtn.dataset.range);
}

// ── 숫자 포맷 ─────────────────────────────────────────
function fmt(n) { return n.toLocaleString('ko-KR'); }

function trendHTML(current, previous) {
  if (!previous) return '';
  const pct = ((current - previous) / previous * 100).toFixed(1);
  const up = current >= previous;
  return `<span class="trend ${up ? 'up' : 'down'}">${up ? '↑' : '↓'} ${Math.abs(pct)}% 전월 대비</span>`;
}

// tokens_alloc은 같은 dept-month 내 중복 저장되므로 첫 행만 합산
function sumMonthlyAlloc(data) {
  const seen = new Set();
  return data.reduce((total, row) => {
    const key = `${row.department}-${row.date.slice(0, 7)}`;
    if (seen.has(key)) return total;
    seen.add(key);
    return total + row.tokens_alloc;
  }, 0);
}

// ── KPI 렌더링 ────────────────────────────────────────
function renderKPIs(rawData) {
  const today = toDateStr(new Date());
  const curMonthRange = getMonthRange(getMonthStr(0));
  const prevMonthRange = getMonthRange(getMonthStr(-1));

  const curData  = filterData(rawData, curMonthRange.start, curMonthRange.end);
  const prevData = filterData(rawData, prevMonthRange.start, prevMonthRange.end);
  const todayData = filterData(rawData, today, today);

  const curAlloc  = sumMonthlyAlloc(curData);
  const prevAlloc = sumMonthlyAlloc(prevData);
  const curUsed   = curData.reduce((s, r) => s + r.tokens_used, 0);
  const prevUsed  = prevData.reduce((s, r) => s + r.tokens_used, 0);
  const todayUsed = todayData.reduce((s, r) => s + r.tokens_used, 0);
  const curCost   = curData.reduce((s, r) => s + r.cost_krw, 0);
  const prevCost  = prevData.reduce((s, r) => s + r.cost_krw, 0);
  const usageRate = curAlloc > 0 ? ((curUsed / curAlloc) * 100).toFixed(1) : 0;

  const costByDept = {};
  curData.forEach(r => { costByDept[r.department] = (costByDept[r.department] || 0) + r.cost_krw; });
  const topDept = Object.entries(costByDept).sort((a, b) => b[1] - a[1])[0];

  document.querySelector('#kpi-alloc .kpi-value').textContent = fmt(curAlloc);
  document.querySelector('#kpi-alloc .kpi-trend').innerHTML = trendHTML(curAlloc, prevAlloc);

  document.querySelector('#kpi-usage .kpi-value').textContent = fmt(curUsed);
  document.querySelector('#kpi-usage .kpi-sub').textContent = `사용률 ${usageRate}%`;
  document.querySelector('#kpi-usage .kpi-trend').innerHTML = trendHTML(curUsed, prevUsed);

  document.querySelector('#kpi-period .kpi-value').textContent = fmt(curUsed);
  document.querySelector('#kpi-period .kpi-sub').textContent = `오늘 ${fmt(todayUsed)} tokens`;

  document.querySelector('#kpi-cost .kpi-value').textContent = `₩${fmt(curCost)}`;
  document.querySelector('#kpi-cost .kpi-sub').textContent = topDept ? `최고: ${topDept[0]}` : '—';
  document.querySelector('#kpi-cost .kpi-trend').innerHTML = trendHTML(curCost, prevCost);
}

// ── 테이블 렌더링 ─────────────────────────────────────
function renderTable(data) {
  const depts = [...new Set(data.map(r => r.department))].sort();

  const allocByDept = {};
  const usedByDept  = {};
  const costByDept  = {};

  depts.forEach(dept => {
    const rows = data.filter(r => r.department === dept);
    allocByDept[dept] = sumMonthlyAlloc(rows);
    usedByDept[dept]  = rows.reduce((s, r) => s + r.tokens_used, 0);
    costByDept[dept]  = rows.reduce((s, r) => s + r.cost_krw, 0);
  });

  const tbody = document.querySelector('#dept-table tbody');
  tbody.innerHTML = depts.map(dept => {
    const rate = allocByDept[dept] > 0
      ? ((usedByDept[dept] / allocByDept[dept]) * 100).toFixed(1)
      : 0;
    const highUsage = parseFloat(rate) >= 80;
    return `<tr class="${highUsage ? 'high-usage' : ''}">
      <td>${dept}</td>
      <td>${fmt(usedByDept[dept])}</td>
      <td>${rate}%</td>
      <td>₩${fmt(costByDept[dept])}</td>
    </tr>`;
  }).join('');

  const totalUsed = Object.values(usedByDept).reduce((s, v) => s + v, 0);
  const totalCost = Object.values(costByDept).reduce((s, v) => s + v, 0);
  document.querySelector('#dept-table tfoot').innerHTML = `<tr>
    <td>합계</td>
    <td>${fmt(totalUsed)}</td>
    <td>—</td>
    <td>₩${fmt(totalCost)}</td>
  </tr>`;
}

// ── 화면 전체 업데이트 ────────────────────────────────
function updateView(start, end) {
  const filtered = filterData(rawData, start, end);
  updateTrendChart(trendChart, filtered, currentChartType);
  updateDoughnutChart(doughnutChart, filtered);
  renderTable(filtered);
}

// ── 필터 이벤트 ───────────────────────────────────────
function bindFilterEvents() {
  const presetBtns  = document.querySelectorAll('.filter-btn[data-range]');
  const customRange = document.getElementById('custom-range');
  const dateStart   = document.getElementById('date-start');
  const dateEnd     = document.getElementById('date-end');

  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      presetBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      if (btn.dataset.range === 'custom') {
        customRange.classList.remove('hidden');
        return;
      }
      customRange.classList.add('hidden');
      const { start, end } = getRangeFromPreset(btn.dataset.range);
      updateView(start, end);
    });
  });

  function applyCustom() {
    if (dateStart.value && dateEnd.value) updateView(dateStart.value, dateEnd.value);
  }
  dateStart.addEventListener('change', applyCustom);
  dateEnd.addEventListener('change', applyCustom);
}

// ── Bar/Line 토글 ─────────────────────────────────────
function bindChartToggle() {
  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentChartType = btn.dataset.type;
      const { start, end } = getCurrentRange();
      updateView(start, end);
    });
  });
}

// ── 로딩/에러 UI ──────────────────────────────────────
function showOfflineBanner() {
  document.getElementById('offline-banner').classList.remove('hidden');
}

function showError(msg) {
  document.getElementById('error-message').textContent = msg;
  document.getElementById('error-banner').classList.remove('hidden');
}

// ── 앱 초기화 ─────────────────────────────────────────
async function init() {
  trendChart    = initTrendChart('trend-chart');
  doughnutChart = initDoughnutChart('doughnut-chart');
  bindFilterEvents();
  bindChartToggle();

  try {
    const result = await loadAll();
    rawData = result.data;
    if (result.isOffline) showOfflineBanner();

    renderKPIs(rawData);
    const { start, end } = getRangeFromPreset('1m');
    updateView(start, end);
  } catch (err) {
    showError(`데이터를 불러올 수 없습니다. (${err.message})`);
  }
}

init();
```

- [ ] **Step 2: 브라우저 전체 동작 확인**

`http://localhost:5173` 에서 아래를 순서대로 확인:
1. 오프라인 배너("오프라인 데이터를 표시 중입니다") 노출
2. KPI 카드 4개 숫자 표시 (예: 월별 할당량 `4,000,000`)
3. 추이 Bar 차트에 5개 부서 데이터 렌더링
4. Doughnut 차트에 부서 비중 표시
5. 부서별 상세 테이블 표시, 합계 행 포함
6. `1일` / `1주` 버튼 클릭 시 차트·테이블 변경
7. `커스텀` 버튼 클릭 시 날짜 입력 UI 노출, 범위 적용
8. `Line` 토글 클릭 시 차트 타입 전환

- [ ] **Step 3: 커밋**

```bash
git add scripts/app.js
git commit -m "feat: 앱 초기화, KPI·테이블 렌더링, 필터·차트 토글 완성"
```

---

## Task 9: Vercel 배포

**Files:**
- Modify: GitHub remote (push)

- [ ] **Step 1: 프로덕션 빌드 확인**

```bash
npm run build
```

예상 출력: `dist/` 폴더 생성, 에러 없음

- [ ] **Step 2: GitHub push**

```bash
git push origin master
```

- [ ] **Step 3: Vercel 환경변수 설정**

Vercel 대시보드 → 프로젝트 → Settings → Environment Variables에서 아래 두 값 추가:

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | Supabase 프로젝트 URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon 공개키 |

> Vercel은 Vite 프로젝트를 자동 감지한다. 빌드 명령 `npm run build`, 출력 디렉토리 `dist`가 기본 적용된다. 별도 `vercel.json` 불필요.

- [ ] **Step 4: Vercel 배포 후 동작 확인**

배포된 URL 접속 → 환경변수 정상 설정 시 Supabase 실제 데이터 표시 (오프라인 배너 미노출) 확인.
환경변수 미설정 시 sample.json 폴백 + 오프라인 배너 노출 확인.
