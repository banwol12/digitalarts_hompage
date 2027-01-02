import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import { installSiteGlobals } from './lib/siteGlobals';
import { installPortfolioAPI } from './lib/portfolioApi';
import { initLang } from './lib/i18n';
import { installUI } from './lib/ui';

installSiteGlobals();
installPortfolioAPI();
initLang();
installUI();

/* StrictMode 는 쓰지 않는다: 개발 서버에서 effect 를 두 번 돌려, 페이지 스크립트(vanilla/*.js)가 두 번 실행된다.
   홈에서는 같은 캔버스에 3D 엔진이 두 벌 생겨 서로의 WebGL 상태를 망가뜨렸다 (텍스처가 뒤집혀 올라가 알갱이와 칸이 어긋남). 배포본은 원래 한 번만 돈다 */
ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
