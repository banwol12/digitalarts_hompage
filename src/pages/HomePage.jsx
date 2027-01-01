import React from 'react';
import BASE_CSS from './vanilla/base.css?raw';
import { siteHeader, siteFooter } from './vanilla/chrome';
import HOME_CSS from './vanilla/home.css?raw';
import HOME_MARKUP from './vanilla/home.html?raw';
import HOME_SCRIPT from './vanilla/home.js?raw';
import { useVanillaPage } from './vanilla/useVanillaPage';
import { tieDots } from '../lib/i18n';
import { installAnime } from '../lib/anime';
import { createHomeScene } from '../lib/homeScene';

window.__boot?.stage(0.75);                                           /* 홈 조각(three.js 포함) 도착 — 남은 건 3D 준비 */

/* 홈 — 정적 판 index.html 의 CSS·마크업·스크립트 그대로 (./vanilla/home.*, 사용자 디자인).
   인트로 동안 헤더를 숨기는 booting 클래스는 스크립트가 인트로를 마치면 풀고, 스크립트가 못 돌면 4.5초 뒤에 푼다 */
function setup() {
  const root = document.documentElement;
  root.classList.add('cs-inverse', 'booting');
  const timer = setTimeout(() => root.classList.remove('booting'), 4500);   /* 로딩 로고가 다 찬 뒤 입장이 시작되니 여유를 둔다 */
  installAnime();
  window.__createHomeScene = createHomeScene;                        /* home.js 가 3D 씬을 만든다 (three.js 는 모듈이라 전역으로 넘긴다) */
  return () => {
    delete window.__createHomeScene;
    clearTimeout(timer);
    root.classList.remove('cs-inverse', 'booting', 'js', 'touch-paging');
  };
}

/* 머리 · 발 · 글자 · 단추는 다른 페이지와 같은 것을 쓴다 (vanilla/chrome.js · base.css) */
const CSS = BASE_CSS + HOME_CSS, MARKUP = HOME_MARKUP.replace(/>[^<]+</g, tieDots).replace('<!--@header-->', () => siteHeader()).replace('<!--@footer-->', () => siteFooter(true));

export default function HomePage() {
  useVanillaPage({ title: '서울예술대학교 디지털아트전공', css: CSS, script: HOME_SCRIPT, setup });
  return <div className="home-vanilla-wrapper" dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
