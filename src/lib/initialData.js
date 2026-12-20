export const CATEGORIES = [
  { id: 'all', label: 'ALL', name: '전체' },
  { id: 'installation', label: 'INSTALLATION', name: '인스톨레이션' },
  { id: 'mapping', label: 'MAPPING', name: '프로젝션 맵핑' },
  { id: 'animation', label: 'ANIMATION', name: '3D/2D 애니메이션' },
  { id: 'vfx', label: 'VFX', name: '시각효과 및 합성' },
  { id: 'game', label: 'GAME', name: '인터랙티브 & 게임' },
  { id: 'audio-visual', label: 'AUDIO-VISUAL', name: '오디오 비주얼' }
];

export const RATIOS = ['16:10', '16:9', '4:5', '1:1', '21:9', '9:16'];

/* 예시(가짜) 작품을 두지 않는다 — 작품은 Supabase works 테이블에서만 온다 (2026-12-20) */
export const INITIAL_WORKS = [];

export const INITIAL_SITE = {
  brand: 'Digital Arts Archive',
  tagline: 'for the screen and beyond',
  intro: '서울예술대학교 디지털아트전공 학생들의 작품 아카이브입니다. 코드와 데이터, 센서, 빛과 소리로 만든 작업을 연도와 분야로 정리했습니다.',
  email: 'digitalarts@seoularts.ac.kr',
  instagram: 'https://www.instagram.com/seoularts_digitalarts/',
  youtube: 'https://www.youtube.com/@sia_digitalarts'
};
