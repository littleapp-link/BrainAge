// AdSense standard for every littleapp.link app (D-008): the ids, where the unit may show, and the consent gate rule. Pure, no DOM.
                                       

/** littleapp.link AdSense account. Same ids in every app; tests/ads.test.ts pins them. */
export const ADSENSE = { client: 'ca-pub-7110819276961376', slot: '2924979874' }         ;

/** The exact AdSense code snippet src (injected with async + crossorigin="anonymous" after consent). */
export const ADSENSE_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE.client}`;

/** Screens that show the one ad unit, below their content. Never the main task screen, a form, or a secret/curtain screen. */
export const AD_PLACES = ['home', 'help', 'result']                                   ;
                                                 

/** Pages readable before the user allows ads (the gate links to them). Everything else needs consent. */
export const OPEN_WITHOUT_CONSENT                  = ['privacy'];

                                   

/** The app is usable only after "Allow ads" (owner rule, D-008). */
export const needsConsent = (consent         , page      )          => consent !== 'yes' && !OPEN_WITHOUT_CONSENT.includes(page);

export const showsAd = (page      )                  => (AD_PLACES                   ).includes(page);

/** Local and preview hosts get test ads (data-adtest="on") so real impressions and clicks are never faked. */
export const isTestHost = (host        )          =>
  host === '' || host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local') || !host.includes('.');
