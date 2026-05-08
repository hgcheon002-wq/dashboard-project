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
