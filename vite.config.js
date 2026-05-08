import { defineConfig } from 'vite';

// Vite 빌드 도구 설정 파일
// defineConfig는 자동완성과 타입 힌트를 제공하는 도우미 함수
export default defineConfig({
  // 프로젝트 루트 디렉토리 (index.html이 있는 곳)
  root: '.',
  build: {
    // 빌드 결과물이 저장될 폴더
    outDir: 'dist',
  },
});
