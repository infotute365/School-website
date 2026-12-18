// Generates neutral placeholder SVG artwork in public/demo. Replace with real photographs from the admin panel.
import fs from 'node:fs';
const out = new URL('../public/demo/', import.meta.url);
const pal = [['#0c2a5c', '#215cb5'], ['#14397a', '#12b76a'], ['#0c2a5c', '#027a48'], ['#1a4d9c', '#32d583'], ['#054f31', '#215cb5'], ['#044029', '#0c2a5c']];
function art(name, w, h, label, i, icon) {
  const [a, b] = pal[i % pal.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${w * 0.82}" cy="${h * 0.2}" r="${h * 0.28}" fill="#fff" opacity=".07"/><circle cx="${w * 0.15}" cy="${h * 0.95}" r="${h * 0.4}" fill="#fff" opacity=".06"/><text x="50%" y="${h * 0.46}" font-size="${Math.min(w, h) * 0.2}" text-anchor="middle" dominant-baseline="middle">${icon}</text><text x="50%" y="${h * 0.78}" font-family="Georgia,serif" font-size="${Math.max(14, Math.min(w / 14, h / 8))}" fill="#fff" text-anchor="middle" opacity=".92">${label}</text></svg>`;
  fs.writeFileSync(new URL(name + '.svg', out), svg);
}
const L = [
  ['banner-1', 1920, 800, 'Welcome to Greenfield Public School', '🏫'], ['banner-2', 1920, 800, 'Admissions Open', '🎓'], ['banner-3', 1920, 800, 'Annual Day Celebrations', '🎭'],
  ['chairman', 600, 700, 'Chairman', '👤'], ['principal', 600, 700, 'Principal', '👤'], ['campus', 1200, 800, 'Our Campus', '🌳'],
];
L.forEach(([n, w, h, l, ic], i) => (n.startsWith('banner') ? art(n, w, h, '', i, '') : art(n, w, h, l, i, ic))); // banners carry no baked-in text: the slider overlays its own headline
for (let i = 1; i <= 8; i++) art('teacher-' + i, 500, 600, 'Teacher ' + i, i, '🧑‍🏫');
for (let i = 1; i <= 4; i++) art('topper-' + i, 500, 600, 'Topper ' + i, i, '🏅');
for (let i = 1; i <= 10; i++) art('gallery-' + i, 1000, 750, 'Photo ' + i, i, ['⚽', '🎨', '🔬', '🎵', '📚', '🏃', '🎭', '🚌', '🇮🇳', '🌱'][i - 1]);
for (let i = 1; i <= 4; i++) art('news-' + i, 1000, 650, 'School news ' + i, i + 2, '📰');
for (let i = 1; i <= 4; i++) art('event-' + i, 1400, 700, 'Event ' + i, i + 1, '🗓️');
console.log('Demo images written to public/demo');
