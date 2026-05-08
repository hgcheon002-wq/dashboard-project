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
