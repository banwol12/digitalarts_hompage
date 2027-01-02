import React from 'react';
import BASE_CSS from './vanilla/base.css?raw';
import CHROME_CSS from './vanilla/chrome.css?raw';
import { siteHeader, siteFooter } from './vanilla/chrome';
import FORM_CSS from './vanilla/form.css?raw';
import ACCOUNT_CSS from './vanilla/account.css?raw';
import ACCOUNT_MARKUP from './vanilla/account.html?raw';
import ACCOUNT_SCRIPT from './vanilla/account.js?raw';
import { useVanillaPage } from './vanilla/useVanillaPage';
import { installPortfolioAPI } from '../lib/portfolioApi';

/* 로그인 · 가입 · 내 페이지 — 재학생과 졸업생이 포트폴리오와 작품, 받은 연락, 건의를 다루는 곳 (./vanilla/account.*). 검색에 잡히지 않게 한다 */
function setup() {
  installPortfolioAPI();
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex';
  document.head.appendChild(robots);
  return () => robots.remove();
}

const CSS = BASE_CSS + CHROME_CSS + FORM_CSS + ACCOUNT_CSS, MARKUP = siteHeader('c3') + ACCOUNT_MARKUP + siteFooter();

export default function AccountPage() {
  useVanillaPage({ title: '내 페이지 · 서울예술대학교 디지털아트전공', css: CSS, script: ACCOUNT_SCRIPT, setup, root: 'cs-inverse' });
  return <div className="account-vanilla-wrapper" dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
