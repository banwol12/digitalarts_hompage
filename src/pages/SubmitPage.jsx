import React from 'react';
import BASE_CSS from './vanilla/base.css?raw';
import CHROME_CSS from './vanilla/chrome.css?raw';
import { siteHeader, siteFooter } from './vanilla/chrome';
import FORM_CSS from './vanilla/form.css?raw';
import SUBMIT_CSS from './vanilla/submit.css?raw';
import SUBMIT_MARKUP from './vanilla/submit.html?raw';
import SUBMIT_SCRIPT from './vanilla/submit.js?raw';
import { useVanillaPage } from './vanilla/useVanillaPage';
import { installPortfolioAPI } from '../lib/portfolioApi';

/* 작품 게시 — 정적 판 submit.html 의 CSS·마크업·스크립트 그대로 (./vanilla/submit.*, 사용자 디자인). window.PortfolioAPI 를 먼저 채운다 */
const CSS = BASE_CSS + CHROME_CSS + FORM_CSS + SUBMIT_CSS, MARKUP = siteHeader('c3') + SUBMIT_MARKUP + siteFooter();

export default function SubmitPage() {
  useVanillaPage({ title: '작품 게시 · 서울예술대학교 디지털아트전공', css: CSS, script: SUBMIT_SCRIPT, setup: installPortfolioAPI, root: 'cs-inverse' });
  return <div className="submit-vanilla-wrapper" dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
