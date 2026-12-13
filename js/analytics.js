/*
  FORMEN analytics setup
  1) Create a GA4 web data stream and paste its Measurement ID below (G-XXXXXXXXXX).
  2) Create a Microsoft Clarity project and paste its Project ID below.
  3) Commit and push the changes to GitHub Pages.
  Keep these as your own real IDs; no tracking is sent while they are empty.
*/
const FORMEN_GA_ID = 'G-VTPYQPJB02';
const FORMEN_CLARITY_ID = 'zsmgayxagv';

window.dataLayer = window.dataLayer || [];
function gtag(){ dataLayer.push(arguments); }
window.gtag = gtag;

if (FORMEN_GA_ID && /^G-[A-Z0-9]+$/.test(FORMEN_GA_ID)) {
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${FORMEN_GA_ID}`;
  document.head.appendChild(script);
  gtag('js', new Date());
  gtag('config', FORMEN_GA_ID, { send_page_view: true });
} else {
  console.info('FORMEN: додайте власний GA4 Measurement ID у js/analytics.js для збору статистики.');
}

if (FORMEN_CLARITY_ID && /^[a-z0-9]+$/i.test(FORMEN_CLARITY_ID)) {
  (function(c,l,a,r,i,t,y){ c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments);}; t=l.createElement(r);t.async=1;t.src='https://www.clarity.ms/tag/'+i; y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y); })(window, document, 'clarity', 'script', FORMEN_CLARITY_ID);
} else {
  console.info('FORMEN: додайте власний Microsoft Clarity Project ID у js/analytics.js для теплових карт.');
}

window.trackEvent = function(eventName, parameters = {}) {
  if (typeof window.gtag === 'function' && FORMEN_GA_ID) gtag('event', eventName, parameters);
};
