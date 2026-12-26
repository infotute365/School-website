import { safeUrl } from '@/lib/utils.js';

const Svg = ({ children }) => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>;
const ICONS = {
  linkedin: ['LinkedIn', <Svg key="l"><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 11v5M8 8v.01M12 16v-5M12 13a2.5 2.5 0 015 0v3" /></Svg>],
  facebook: ['Facebook', <Svg key="f"><path d="M15 3h-2.5A3.5 3.5 0 009 6.5V9H6.5v3H9v9h3v-9h2.5l.5-3H12V6.5c0-.3.2-.5.5-.5H15z" /></Svg>],
  instagram: ['Instagram', <Svg key="i"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5v.01" /></Svg>],
  youtube: ['YouTube', <Svg key="y"><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10 9.5v5l4.5-2.5z" /></Svg>],
  twitter: ['X / Twitter', <Svg key="x"><path d="M4 4l16 16M20 4L4 20" /></Svg>],
  website: ['Website', <Svg key="w"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></Svg>],
};
export const SOCIAL_KEYS = Object.keys(ICONS);

/** Round social icons for a record that has linkedin/facebook/instagram/youtube/twitter/website fields. */
export default function SocialIcons({ item, name = '', className = '' }) {
  const links = SOCIAL_KEYS.filter((k) => item[k]);
  if (!links.length) return null;
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`}>
      {links.map((k) => (
        <li key={k}>
          <a href={safeUrl(item[k])} target="_blank" rel="noopener noreferrer nofollow" title={`${name ? name + ' on ' : ''}${ICONS[k][0]}`} aria-label={`${name ? name + ' – ' : ''}${ICONS[k][0]} (opens in a new tab)`}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-800 text-white transition hover:bg-gold-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">{ICONS[k][1]}</a>
        </li>
      ))}
    </ul>
  );
}
