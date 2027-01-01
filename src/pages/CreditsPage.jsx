import React from 'react';
import BASE_CSS from './vanilla/base.css?raw';
import CHROME_CSS from './vanilla/chrome.css?raw';
import { siteHeader, siteFooter } from './vanilla/chrome';
import CREDITS_CSS from './vanilla/credits.css?raw';
import CREDITS_MARKUP from './vanilla/credits.html?raw';
import CREDITS_SCRIPT from './vanilla/credits.js?raw';
import { useVanillaPage } from './vanilla/useVanillaPage';
import { tieDots } from '../lib/i18n';
import { installAnime } from '../lib/anime';

const CSS = BASE_CSS + CHROME_CSS + CREDITS_CSS, MARKUP = siteHeader('') + CREDITS_MARKUP.replace(/>[^<]+</g, tieDots) + siteFooter();

export default function CreditsPage() {
  useVanillaPage({
    title: '제작진 · 서울예술대학교 디지털아트전공',
    css: CSS,
    script: CREDITS_SCRIPT,
    setup: installAnime,
    root: 'cs-inverse'
  });
  return <div className="credits-vanilla-wrapper" dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
