import React from 'react';
import BASE_CSS from './vanilla/base.css?raw';
import CHROME_CSS from './vanilla/chrome.css?raw';
import { siteHeader, siteFooter } from './vanilla/chrome';
import FORM_CSS from './vanilla/form.css?raw';
import CONTACT_CSS from './vanilla/contact.css?raw';
import CONTACT_MARKUP from './vanilla/contact.html?raw';
import CONTACT_SCRIPT from './vanilla/contact.js?raw';
import { useVanillaPage } from './vanilla/useVanillaPage';
import { installPortfolioAPI } from '../lib/portfolioApi';

/* 연락 — 작품과 맡은 역할을 보고 온 사람이 그 학생에게 글을 남기는 곳 (./vanilla/contact.*). 머리 · 발 · 폼은 다른 페이지와 같은 것 */
const CSS = BASE_CSS + CHROME_CSS + FORM_CSS + CONTACT_CSS, MARKUP = siteHeader('c3') + CONTACT_MARKUP + siteFooter();

export default function ContactPage() {
  useVanillaPage({ title: '연락하기 · 서울예술대학교 디지털아트전공', css: CSS, script: CONTACT_SCRIPT, setup: installPortfolioAPI, root: 'cs-inverse' });
  return <div className="contact-vanilla-wrapper" dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
