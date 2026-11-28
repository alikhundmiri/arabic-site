// Google Analytics 4 for arabic.alicodermaker.com (its own property, not the main site's).
// Property "Arabic Typer (arabic.alicodermaker.com)", stream "Arabic Typer web".
export const GA_ID = 'G-FKH5N88Q8M';

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window { dataLayer: unknown[]; gtag?: Gtag }
}

if (GA_ID && location.hostname !== 'localhost') {
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); } as Gtag;
  window.gtag('js', new Date());
  // Share links carry typed text in ?t=…, so never send the query string or hash.
  const strip = (u: string) => u.split(/[?#]/)[0];
  // Links handed out by AI tools carry ref=ai: report those visits as an AI source.
  const ref = new URLSearchParams(location.search).get('ref');
  const campaign = ref && /^[a-z0-9-]{1,32}$/.test(ref) ? `?utm_source=${ref}&utm_medium=referral` : '';
  window.gtag('config', GA_ID, {
    page_location: strip(location.href) + campaign,
    page_referrer: strip(document.referrer),
  });
}

// Sends an event name only. Typed or copied text is never sent anywhere.
export function track(event: string) {
  window.gtag?.('event', event);
}
