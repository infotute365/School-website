'use client';
import { useEffect, useState } from 'react';
import { api, errorMap } from '@/lib/client.js';
import { useToast } from '@/components/Toast.jsx';
import { PRESETS, FONTS, RADII, HEADER_STYLES, HERO_STYLES, HERO_LOOKS, HERO_FRAMES, THEME_DEFAULTS, resolveTheme, resolveHeader, themeVars, scale } from '@/lib/theme.js';
import { cn } from '@/lib/utils.js';

function Swatch({ p, a }) {
  return <span className="flex h-6 w-14 overflow-hidden rounded-md border border-slate-200"><i className="block flex-1" style={{ background: p }} /><i className="block flex-1" style={{ background: a }} /></span>;
}

function HeaderPreview({ theme }) {
  const h = resolveHeader(theme);
  const links = ['Home', 'About', 'Admissions', 'Gallery', 'Contact'];
  const logo = <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-gold-300 ring-2 ring-gold-400">YS</span>;
  const bar = h.topBar && <div className={cn('bg-navy-950 px-4 py-1.5 text-xs text-white/80', h.style === 'compact' && 'text-right')}>☎ +91 00000 00000 · office@school.example</div>;
  const cta = h.cta && h.ctaText && <span className="btn btn-gold btn-sm">{h.ctaText}</span>;
  if (h.style === 'compact') return (<>{bar}<div className="flex items-center gap-3 border-b border-slate-200 px-4 py-2">{logo}<b className="font-display text-sm text-navy-900">Your School</b><span className="mx-auto flex gap-3 text-xs font-semibold text-navy-900">{links.slice(0, 4).map((l, i) => <span key={l} className={i === 0 ? 'text-gold-700' : ''}>{l}</span>)}</span>{h.search && <span>🔍</span>}{cta}</div></>);
  if (h.style === 'centered') return (<>{bar}<div className="pt-3 text-center"><span className="mx-auto mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-navy-800 text-sm font-bold text-gold-300 ring-2 ring-gold-400">YS</span><p className="font-display text-lg font-bold text-navy-900">Your School Name</p><p className="text-xs text-slate-500">Affiliated to CBSE</p></div><div className="mt-2 flex items-center justify-center gap-3 border-b-4 border-navy-800 border-t border-t-slate-200 px-4 py-2 text-xs font-semibold text-navy-900">{links.map((l) => <span key={l}>{l}</span>)}{h.search && <span>🔍</span>}{cta}</div></>);
  return (<>{bar}<div className="flex items-center justify-between px-4 py-3"><div><p className="font-display text-lg font-bold text-navy-900">Your School Name</p><p className="text-xs text-slate-500">Affiliated to CBSE</p></div><span className="flex items-center gap-2">{h.search && <span>🔍</span>}{cta && <span className="btn btn-outline btn-sm">{h.ctaText}</span>}</span></div><div className="bg-navy-800 px-4 py-2 text-sm font-semibold text-white">{links.join('   ')}</div></>);
}

export function Preview({ theme }) {
  // Same Tailwind classes as the real site, scoped to this box by inline CSS variables.
  const style = { ...themeVars(theme, { all: true }), fontFamily: 'var(--font-body)' };
  return (
    <div style={style} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <HeaderPreview theme={theme} />
      <div className="bg-[linear-gradient(135deg,rgb(var(--c-navy-900)),rgb(var(--c-navy-600)))] px-5 py-8 text-white">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-300">Welcome</p>
        <h3 className="font-display mt-1 text-2xl font-bold">Learning that lasts a lifetime</h3>
        <div className="mt-4 flex gap-2"><span className="btn btn-gold btn-sm">Admissions</span><span className="btn btn-outline-light btn-sm">Contact us</span></div>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <div className="card p-4"><span className="badge bg-gold-100 text-gold-800">Notice</span><p className="font-display mt-2 font-bold text-navy-900">Annual day celebrations</p><p className="mt-1 text-sm text-slate-600">Sample body text in the chosen font. <span className="link">Read more</span></p></div>
        <div className="card p-4"><p className="font-display font-bold text-navy-900">Admission enquiry</p><input className="input mt-2" placeholder="Student name" readOnly /><span className="btn btn-primary btn-sm mt-3">Submit</span></div>
      </div>
    </div>
  );
}

export default function ThemeEditor() {
  const toast = useToast();
  const [v, setV] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api('/api/admin/settings/theme').then((r) => setV({ ...THEME_DEFAULTS, ...r.values })).catch((e) => setMsg(e.message)); }, []);
  if (!v) return <div className="py-10 text-center text-sm text-slate-500">{msg || 'Loading…'}</div>;

  const set = (k, val) => setV((x) => ({ ...x, [k]: val }));
  const pick = (id) => setV((x) => ({ ...x, preset: id, ...(PRESETS[id] ? { primary: PRESETS[id].primary, accent: PRESETS[id].accent } : {}) }));
  const eff = resolveTheme(v);
  const custom = v.preset === 'custom';

  const save = async (body) => {
    setBusy(true); setMsg('');
    try {
      const r = await api('/api/admin/settings/theme', { method: 'PUT', body });
      setV({ ...THEME_DEFAULTS, ...r.values });
      toast('Theme saved. Refresh the website to see it.');
    } catch (e) { setMsg(Object.values(errorMap(e)).join(' ') || e.message); } finally { setBusy(false); }
  };
  const hd = resolveHeader(v);
  const full = { preset: v.preset, primary: eff.primary, accent: eff.accent, headingFont: eff.headingFont, bodyFont: eff.bodyFont, radius: eff.radius, heroStyle: HERO_STYLES[v.heroStyle] ? v.heroStyle : 'classic', heroLook: HERO_LOOKS[v.heroLook] ? v.heroLook : 'clear', heroFrame: HERO_FRAMES[v.heroFrame] ? v.heroFrame : 'standard', headerStyle: hd.style, headerSticky: hd.sticky, headerTopBar: hd.topBar, headerSearch: hd.search, headerCta: hd.cta, headerCtaText: hd.ctaText, headerCtaLink: hd.ctaLink };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-6">
        {msg && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{msg}</p>}
        <section>
          <h3 className="mb-2 font-semibold text-slate-800">Colour scheme</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(PRESETS).map(([id, p]) => (
              <button key={id} type="button" onClick={() => pick(id)} className={cn('flex items-center gap-3 rounded-xl border p-3 text-left text-sm transition', v.preset === id ? 'border-navy-700 bg-navy-50 ring-2 ring-navy-200' : 'border-slate-200 hover:border-slate-400')}>
                <Swatch p={p.primary} a={p.accent} /><span className="font-medium">{p.label}</span>
              </button>
            ))}
            <button type="button" onClick={() => pick('custom')} className={cn('flex items-center gap-3 rounded-xl border p-3 text-left text-sm transition', custom ? 'border-navy-700 bg-navy-50 ring-2 ring-navy-200' : 'border-slate-200 hover:border-slate-400')}>
              <Swatch p={eff.primary} a={eff.accent} /><span className="font-medium">Custom colours</span>
            </button>
          </div>
          {custom && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[['primary', 'Primary colour'], ['accent', 'Accent colour']].map(([k, l]) => (
                <label key={k} className="block text-sm"><span className="label">{l}</span>
                  <span className="flex items-center gap-2"><input type="color" className="h-10 w-14 cursor-pointer rounded border border-slate-300" value={eff[k]} onChange={(e) => set(k, e.target.value)} /><code className="text-xs text-slate-500">{eff[k]}</code></span>
                </label>
              ))}
              <p className="text-xs text-slate-500 sm:col-span-2">Lighter and darker shades are generated automatically. Choose a fairly dark primary colour so white text stays readable.</p>
            </div>
          )}
          <div className="mt-3 flex gap-0.5 overflow-hidden rounded-lg">{Object.values(scale(eff.primary, 'primary')).map((h, i) => <i key={i} className="block h-4 flex-1" style={{ background: h }} />)}</div>
          <div className="mt-0.5 flex gap-0.5 overflow-hidden rounded-lg">{Object.values(scale(eff.accent, 'accent')).map((h, i) => <i key={i} className="block h-4 flex-1" style={{ background: h }} />)}</div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          {[['headingFont', 'Heading font'], ['bodyFont', 'Body font']].map(([k, l]) => (
            <label key={k} className="block"><span className="label">{l}</span>
              <select className="input" value={eff[k]} onChange={(e) => set(k, e.target.value)}>{Object.entries(FONTS).map(([id, f]) => <option key={id} value={id}>{f.label}</option>)}</select>
            </label>
          ))}
        </section>

        <section>
          <span className="label">Corner style</span>
          <div className="flex flex-wrap gap-2">
            {Object.entries(RADII).map(([id, r]) => <button key={id} type="button" onClick={() => set('radius', id)} className={cn('btn btn-sm', eff.radius === id ? 'btn-primary' : 'btn-outline')}>{r.label}</button>)}
          </div>
        </section>

        <section>
          <h3 className="mb-2 font-semibold text-slate-800">Header menu design</h3>
          <div className="grid gap-2">
            {Object.entries(HEADER_STYLES).map(([id, st]) => (
              <button key={id} type="button" onClick={() => set('headerStyle', id)} className={cn('rounded-xl border p-3 text-left text-sm transition', hd.style === id ? 'border-navy-700 bg-navy-50 ring-2 ring-navy-200' : 'border-slate-200 hover:border-slate-400')}>
                <span className="font-medium">{st.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {[['headerSticky', 'Keep the menu visible while scrolling'], ['headerTopBar', 'Show the top contact bar'], ['headerSearch', 'Show the search button'], ['headerCta', 'Show the call-to-action button']].map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={hd[{ headerSticky: 'sticky', headerTopBar: 'topBar', headerSearch: 'search', headerCta: 'cta' }[k]]} onChange={(e) => set(k, e.target.checked)} />{l}</label>
            ))}
          </div>
          {hd.cta && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block text-sm"><span className="label">Button text</span><input className="input" maxLength={30} value={hd.ctaText} onChange={(e) => set('headerCtaText', e.target.value)} /></label>
              <label className="block text-sm"><span className="label">Button link</span><input className="input" value={hd.ctaLink} onChange={(e) => set('headerCtaLink', e.target.value)} placeholder="/admission-enquiry" /></label>
            </div>
          )}
          <p className="mt-2 text-xs text-slate-500">The menu items themselves are edited under Navigation.</p>
        </section>

        <section>
          <h3 className="mb-2 font-semibold text-slate-800">Homepage hero banner design</h3>
          <div className="grid gap-2">
            {Object.entries(HERO_STYLES).map(([id, st]) => (
              <button key={id} type="button" onClick={() => set('heroStyle', id)} className={cn('rounded-xl border p-3 text-left text-sm transition', (v.heroStyle || 'classic') === id ? 'border-navy-700 bg-navy-50 ring-2 ring-navy-200' : 'border-slate-200 hover:border-slate-400')}>
                <span className="font-medium">{st.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm"><span className="mb-1 block font-medium">Banner look</span>
              <select className="input" value={v.heroLook || 'clear'} onChange={(e) => set('heroLook', e.target.value)}>{Object.entries(HERO_LOOKS).map(([id, o]) => <option key={id} value={id}>{o.label}</option>)}</select></label>
            <label className="block text-sm"><span className="mb-1 block font-medium">Frame height</span>
              <select className="input" value={v.heroFrame || 'standard'} onChange={(e) => set('heroFrame', e.target.value)}>{Object.entries(HERO_FRAMES).map(([id, o]) => <option key={id} value={id}>{o.label}</option>)}</select></label>
          </div>
          <p className="mt-2 text-xs text-slate-500">This is the default for the homepage hero. Any hero section can use a different design from its own settings in Edit mode. Tag, paragraph and second button are set per banner under Banners.</p>
        </section>

        <div className="sticky bottom-0 flex flex-wrap gap-2 border-t border-slate-200 bg-white/95 py-3 backdrop-blur">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => save(full)}>{busy ? 'Saving…' : 'Save theme'}</button>
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => { if (confirm('Reset colours, fonts, corners and header to the default theme?')) save(THEME_DEFAULTS); }}>Reset to default</button>
        </div>
      </div>
      <div><h3 className="mb-2 font-semibold text-slate-800">Live preview</h3><Preview theme={full} /></div>
    </div>
  );
}
