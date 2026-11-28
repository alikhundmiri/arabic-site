// Google Analytics 4 for arabic.alicodermaker.com (its own property, not the main site's).
// TODO: paste the G-… measurement ID here (Admin → Data streams → the web stream).
export const GA_ID = '';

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
  window.gtag('config', GA_ID);
}

// Sends an event name only. Typed or copied text is never sent anywhere.
export function track(event: string) {
  window.gtag?.('event', event);
}
