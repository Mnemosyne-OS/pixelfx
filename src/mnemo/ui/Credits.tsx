/**
 * Credits — who made the effects, and the licence they come under.
 *
 * The MIT notice must travel with the code (LICENSE at the repository root):
 * this screen shows it whole, as it is, next to who each part comes from.
 * The counts are read from provenance.json, the record checked by
 * src/mnemo/provenance.test.ts against the upstream files' own headers.
 */
import { useEffect, useRef } from 'react';
import licenceText from '../../../LICENSE?raw';
import provenance from '../provenance.json';
import { openLink } from '../host';
import type { Lang, Translate } from '../i18n/strings';
import { LINKS } from './constants';
import { keep, useEscape } from './dismiss';
import { Close, External } from './icons';

function SourceLink({ url, t }: { url: string; t: Translate }) {
  return (
    <button
      type="button"
      title={url}
      onClick={(e) => {
        keep(e);
        openLink(url).catch((err: unknown) => console.error('[pixel-fx] link not opened', url, err));
      }}
    >
      <External />
      {t('credits.source')}
    </button>
  );
}

/** The credits screen: the three sources, their links, and the MIT licence in full. */
export function Credits({ onClose, t, lang }: { onClose: () => void; t: Translate; lang: Lang }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus(), []);
  useEscape(onClose);

  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'long' }).format(new Date(`${provenance.commitDate}T12:00:00Z`));
  const { counts } = provenance;

  return (
    <div className="pfx-full pfx-credits" role="dialog" aria-modal="true" aria-label={t('credits.title')} onClick={onClose}>
      <button ref={closeRef} type="button" className="icon-btn full-close" title={t('view.close')} aria-label={t('view.close')} onClick={onClose}>
        <Close />
      </button>
      <div className="full-bar"><h1 className="credits-title">{t('credits.title')}</h1></div>
      <div className="credits-body">
        <section className="credit-card">
          <h2>{t('credits.effects')}</h2>
          <p>{t('credits.effectsBy')} · {t('credits.licence')}</p>
          <p className="lab">{t('credits.copied', { commit: provenance.commit.slice(0, 7), date, n: counts.files })}</p>
          <p className="lab">{t('credits.left')}</p>
          <div className="links"><SourceLink url={LINKS.pixelfx} t={t} /></div>
        </section>
        <section className="credit-card">
          <h2>{t('credits.adapted')}</h2>
          <p>{t('credits.duprez', { n: counts.duprez })}</p>
          <div className="links"><SourceLink url={LINKS.spriteFusion} t={t} /></div>
          <p>{t('credits.hollow', { n: counts.hollowCrown })}</p>
          <div className="links"><SourceLink url={LINKS.hollowCrown} t={t} /></div>
        </section>
        <section className="credit-card full">
          <h2>{t('credits.licence')}</h2>
          {/* The licence is read and copied here: selecting it must not close the view. */}
          <pre className="licence-text" lang="en" onClick={keep}>{licenceText}</pre>
        </section>
      </div>
    </div>
  );
}
