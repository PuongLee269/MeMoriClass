import { mkdir, readFile, writeFile } from 'node:fs/promises';

const works = JSON.parse(await readFile(new URL('works.json', import.meta.url), 'utf8'));
const site = 'https://moriclass.com/anhcuabum/';
const name = 'Lê Hồng Phương';
const message = 'Chúng ta vẫn đang kể chuyện mỗi ngày.';
const description = 'Portfolio của Lê Hồng Phương, đạo diễn và người kể chuyện bằng hình ảnh. Xem các phim ngắn, phân tích video và dự án Me.Mori.';
const channels = [
  ['YouTube', 'Anh của Bum', 'Video ngắn về cách quay, dựng và kể chuyện.', 'https://www.youtube.com/@anhcuabum/shorts'],
  ['Facebook', name, 'Trang cá nhân của Phương.', 'https://www.facebook.com/phuonglhdp/'],
  ['Me.Mori Class', 'Me.Mori Class', 'Workshop và thực hành nghệ thuật kể chuyện.', 'https://moriclass.com/'],
];
const filters = [['all', 'Tất cả'], ['film', 'Phim'], ['video', 'Video ngắn'], ['project', 'Dự án']];
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const workPath = ({ slug }) => `tac-pham/${slug}/`;
const cover = (work, base) => work.image
  ? `${base}${work.image}`
  : `https://i.ytimg.com/vi/${work.youtube}/hqdefault.jpg`;
const output = (path, contents) => writeFile(new URL(path, import.meta.url), contents, 'utf8');

function photo(work, base, index = 0) {
  const priority = index === 0 ? ' fetchpriority="high"' : '';
  const loading = index > 2 ? ' loading="lazy"' : '';
  return `<img src="${escape(cover(work, base))}" alt="${escape(work.alt)}" width="1280" height="720" decoding="async"${priority}${loading}>`;
}

function page({ title, summary, route = '', work, main }) {
  const home = !work;
  const base = home ? './' : '../../';
  const canonical = new URL(route, site).href;
  const image = new URL(cover(work || works[0], '../'), site).href;
  const schema = home ? {
    '@context': 'https://schema.org', '@type': 'ProfilePage', url: canonical,
    mainEntity: { '@type': 'Person', name, jobTitle: 'Đạo diễn', url: canonical, sameAs: channels.slice(0, 2).map((channel) => channel[3]) },
  } : {
    '@context': 'https://schema.org', '@type': 'WebPage', url: canonical,
    name: work.title, description: summary, image, inLanguage: 'vi', isPartOf: { '@type': 'WebSite', url: site, name },
  };
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(summary)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="${home ? 'website' : 'article'}">
  <meta property="og:locale" content="vi_VN">
  <meta property="og:site_name" content="${name}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(summary)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${escape(image)}">
  <meta property="og:image:alt" content="${escape((work || works[0]).alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="stylesheet" href="${base}style.css">
  <script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
  <script src="${base}portfolio.js" defer></script>
</head>
<body>
  <a class="skip-link" href="#noi-dung">Đến nội dung</a>
  <div class="site-shell">
    <header class="site-header">
      <a class="wordmark" href="${base}">${name}</a>
      <nav class="site-nav" aria-label="Điều hướng chính">
        <a href="${home ? '' : base}#tac-pham"${home ? ' aria-current="location"' : ''}>Tác phẩm</a>
        <a href="${home ? '' : base}#kenh">Các kênh</a>
        <a href="${home ? '' : base}#gioi-thieu">Giới thiệu</a>
      </nav>
      <button class="theme-toggle" type="button" aria-label="Giao diện tối" aria-pressed="false" hidden>
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20.3 15.1A8.4 8.4 0 0 1 8.9 3.7a8.6 8.6 0 1 0 11.4 11.4Z"/></svg>
      </button>
    </header>
    <main id="noi-dung">
${main}
    </main>
    <footer class="site-footer">
      <span>${name}</span>
      <nav aria-label="Mạng xã hội"><a href="${channels[0][3]}">YouTube <span aria-hidden="true">↗</span></a><a href="${channels[1][3]}">Facebook <span aria-hidden="true">↗</span></a></nav>
    </footer>
  </div>
</body>
</html>
`;
}

const cards = works.map((work, index) => `        <article class="work-card" data-category="${work.category}">
          <a class="work-link" href="${workPath(work)}">
            <div class="work-image">${photo(work, '../', index)}</div>
            <div class="work-caption"><div><h2>${escape(work.title)}</h2><p>${escape(work.line)}</p></div><span class="work-type">${work.type}</span></div>
          </a>
        </article>`).join('\n');

const home = `      <section class="index-section" id="tac-pham" aria-labelledby="tac-pham-title">
        <div class="index-meta">
          <span>Đạo diễn &amp; kể chuyện</span>
          <div class="view-controls" role="group" aria-label="Kiểu hiển thị" hidden>
            <button type="button" data-set-view="grid" aria-pressed="true">Lưới</button>
            <button type="button" data-set-view="list" aria-pressed="false">Danh sách</button>
          </div>
        </div>
        <div class="index-heading">
          <div class="index-intro"><h1 id="tac-pham-title">Tác phẩm</h1><p>${message}</p></div>
          <div class="filters" role="group" aria-label="Lọc tác phẩm" hidden>
${filters.map(([value, label]) => `            <button type="button" data-filter="${value}" aria-pressed="${value === 'all'}">${label}</button>`).join('\n')}
          </div>
        </div>
        <p class="filter-status" role="status"></p>
        <div class="work-grid" data-view="grid">
${cards}
        </div>
        <p class="empty-state" hidden>Chưa có tác phẩm trong mục này.</p>
      </section>
      <section class="editorial-section" id="kenh" aria-labelledby="kenh-title">
        <div class="section-heading"><h2 id="kenh-title">Các kênh</h2></div>
        <div class="channel-grid">
${channels.map(([platform, title, copy, link]) => `          <a href="${escape(link)}"><span>${platform}</span><h3>${title} <span aria-hidden="true">↗</span></h3><p>${copy}</p></a>`).join('\n')}
        </div>
      </section>
      <section class="editorial-section" id="gioi-thieu" aria-labelledby="about-title">
        <div class="section-heading"><h2 id="about-title">Giới thiệu</h2></div>
        <div class="about-copy"><p>${name} là đạo diễn và đạo diễn hình ảnh, từng điều hành KMM Film và BUM Studio. Phương dẫn dắt Me.Mori Class, nơi thực hành nghệ thuật kể chuyện qua điện ảnh.</p></div>
      </section>`;

await output('index.html', page({ title: `${name} — Phim, video và dự án`, summary: description, main: home }));
for (const [index, work] of works.entries()) {
  const route = workPath(work);
  const previous = works[index - 1];
  const next = works[index + 1];
  const link = work.link || `https://www.youtube.com/shorts/${work.youtube}`;
  const label = work.linkLabel || 'Xem video trên YouTube';
  const embed = work.embed || `https://www.youtube-nocookie.com/embed/${work.youtube}?autoplay=1&playsinline=1`;
  const main = `      <article class="detail-page">
        <div class="detail-heading">
          <a class="back-link" href="../../#tac-pham">← Tất cả tác phẩm</a>
          <p class="eyebrow">${work.type} · ${escape(work.line)}</p>
          <h1>${escape(work.title)}</h1>
          <p>${escape(work.summary)}</p>
        </div>
        <figure class="detail-figure">
          <div class="detail-media${work.portrait ? ' detail-media--portrait' : ''}">
            ${photo(work, '../../../')}
            <button class="play-media" type="button" data-embed="${escape(embed)}" data-title="${escape(work.title)}" hidden><span aria-hidden="true">▶</span> Phát video</button>
          </div>
          <figcaption><a href="${escape(link)}">${label} <span aria-hidden="true">↗</span></a></figcaption>
        </figure>
        <div class="detail-body">
          <aside class="detail-facts" aria-label="Thông tin tác phẩm">
            <dl><dt>Thể loại</dt><dd>${work.type}</dd><dt>Chủ đề</dt><dd>${escape(work.line)}</dd>${work.credit ? `<dt>Thực hiện</dt><dd>${escape(work.credit)}</dd>` : ''}</dl>
          </aside>
          <div class="detail-analysis">
            <h2>${work.category === 'project' ? 'Ghi chú dự án' : 'Góc nhìn phân tích'}</h2>
${work.notes.map(([heading, text]) => `            <section><h3>${escape(heading)}</h3><p>${escape(text)}</p></section>`).join('\n')}
          </div>
        </div>
        <nav class="detail-prev-next" aria-label="Tác phẩm liền kề">
          ${previous ? `<a href="../${previous.slug}/">← ${escape(previous.title)}</a>` : '<a href="../../#tac-pham">← Tất cả tác phẩm</a>'}
          ${next ? `<a href="../${next.slug}/">${escape(next.title)} →</a>` : ''}
        </nav>
      </article>`;
  await mkdir(new URL(route, import.meta.url), { recursive: true });
  await output(`${route}index.html`, page({ title: `${work.title} — ${name}`, summary: work.summary, route, work, main }));
}

await output('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...works.map(workPath)].map((route) => `  <url><loc>${site}${route}</loc></url>`).join('\n')}
</urlset>
`);
