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
