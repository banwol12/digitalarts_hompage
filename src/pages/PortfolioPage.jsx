import React from 'react';
import BASE_CSS from './vanilla/base.css?raw';
import CHROME_CSS from './vanilla/chrome.css?raw';
import { siteHeader, siteFooter } from './vanilla/chrome';
import PORTFOLIO_CSS from './vanilla/portfolio.css?raw';
import PORTFOLIO_MARKUP from './vanilla/portfolio.html?raw';
import PORTFOLIO_SCRIPT from './vanilla/portfolio.js?raw';
import { useVanillaPage } from './vanilla/useVanillaPage';
import { installSiteGlobals } from '../lib/siteGlobals';
import { installAnime } from '../lib/anime';

/* 포트폴리오 — 정적 판 portfolio.html 의 CSS·마크업·스크립트 그대로 (./vanilla/portfolio.*, 사용자 디자인).
   작품 데이터·Supabase 연결(window.PORTFOLIO_DATA · SITE_CONFIG)과 anime.js 를 먼저 채운다 */
function setup() {
  installSiteGlobals();
  installAnime();
}

/* 머리 · 발은 홈과 같은 것을 함께 쓴다 (vanilla/chrome.js). 작품 목록과 사람들의 하위 메뉴(window.studentsNav)도 이 모듈을 불러올 때 생긴다 */
const CSS = BASE_CSS + CHROME_CSS + PORTFOLIO_CSS, MARKUP = siteHeader('c3') + PORTFOLIO_MARKUP + siteFooter();

export default function PortfolioPage() {
  useVanillaPage({ title: 'Students · 서울예술대학교 디지털아트전공', css: CSS, script: PORTFOLIO_SCRIPT, setup, root: 'cs-inverse' });
  return <div className="portfolio-vanilla-wrapper" dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
