const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* ── Sticky Liquid Glass Nav Scroll Elevation ── */
const syncHeaderScroll = () => {
  document.body.classList.toggle('is-scrolled', window.scrollY > 18);
};
window.addEventListener('scroll', syncHeaderScroll, { passive: true });
syncHeaderScroll();

/* ── Subtle Scroll Reveal Choreography (gracefully skipped on reduced-motion) ── */
if (!reduced.matches && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('has-reveal');
  const reveals = [...document.querySelectorAll('[data-reveal]')];
  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      }
    },
    { threshold: 0.01, rootMargin: '120px 0px 120px 0px' },
  );
  for (const el of reveals) revealObserver.observe(el);
  const sweepVisible = () => {
    const vh = window.innerHeight || 900;
    for (const el of reveals) {
      if (el.classList.contains('is-in')) continue;
      if (el.getBoundingClientRect().top <= vh + 120) {
        el.classList.add('is-in');
        revealObserver.unobserve(el);
      }
    }
  };
  window.addEventListener('scroll', sweepVisible, { passive: true });
  window.addEventListener('load', sweepVisible, { once: true });
  sweepVisible();
}

/* ── Cursor-Reactive Specular Sheen on Liquid Glass Cards ── */
if (!reduced.matches && matchMedia('(hover: hover)').matches) {
  for (const card of document.querySelectorAll('.card')) {
    card.addEventListener(
      'pointermove',
      (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      },
      { passive: true },
    );
  }
}

/* ── Mode Segmented Control with Sliding Liquid Capsule Indicator ── */
for (const grid of document.querySelectorAll('.mode-grid')) {
  const tabList = document.querySelector('.mode-tabs');
  const tabs = [...document.querySelectorAll('.mode-tabs [role=tab]')];
  const indicator = tabList?.querySelector('.mode-indicator');

  const positionIndicator = (activeTab) => {
    if (!tabList || !indicator || !activeTab) return;
    const x = activeTab.offsetLeft;
    const w = activeTab.offsetWidth;
    indicator.style.width = `${w}px`;
    indicator.style.transform = `translate3d(${x}px, 0, 0)`;
    tabList.classList.add('has-indicator');
  };

  const select = (tab) => {
    for (const item of tabs) {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      const panel = document.getElementById(item.getAttribute('aria-controls'));
      if (panel) panel.hidden = !active;
    }
    positionIndicator(tab);
  };

  grid.classList.add('enhanced');
  const initialTab = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0];
  select(initialTab);
  window.addEventListener('resize', () => {
    const cur = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true');
    positionIndicator(cur);
  });

  for (const tab of tabs) {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      let i = tabs.indexOf(tab);
      if (e.key === 'ArrowRight') i = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') i = (i + tabs.length - 1) % tabs.length;
      else if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = tabs.length - 1;
      else return;
      e.preventDefault();
      select(tabs[i]);
      tabs[i].focus();
    });
  }
}

/* ── Language Switch Persistence ── */
for (const link of document.querySelectorAll('[data-language]')) {
  link.addEventListener('click', () => {
    try {
      localStorage.setItem('onethu.site.language', link.lang);
    } catch {}
  });
}

/* ── One-Click Terminal Copy Button (Developers Page) ── */
for (const btn of document.querySelectorAll('[data-copy-code]')) {
  btn.addEventListener('click', async () => {
    const code = btn.closest('.terminal-window')?.querySelector('code')?.textContent?.trim();
    if (!code) return;
    const orig = btn.textContent;
    const en = document.documentElement.lang === 'en';
    try {
      await navigator.clipboard.writeText(code);
      btn.textContent = en ? 'Copied' : '已复制';
      setTimeout(() => {
        btn.textContent = orig;
      }, 1800);
    } catch {}
  });
}

/* ── Demo Video Viewport Playback ── */
for (const video of document.querySelectorAll('video[data-demo]')) {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && !reduced.matches) video.play().catch(() => {});
      else video.pause();
    },
    { threshold: 0.2 },
  );
  observer.observe(video);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) video.pause();
  });
}

/* ── Lazy Mount 3D Liquid Glass Studio ── */
const studio = document.querySelector('[data-studio]');
if (studio && !reduced.matches) {
  const watcher = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      try {
        const module = await import('./studio.js');
        await module.mountStudio(studio);
      } catch {
        studio.classList.remove('is-ready');
      }
    },
    { rootMargin: '200px' },
  );
  watcher.observe(studio);
}

/* ── Cached GitHub Star Count Helper (10 min sessionStorage TTL) ── */
const STAR_CACHE_KEY = 'onethu.site.stars.v1';
const STAR_TTL_MS = 10 * 60 * 1000;
const readStarCache = () => {
  try {
    return JSON.parse(sessionStorage.getItem(STAR_CACHE_KEY) || '{}') || {};
  } catch {
    return {};
  }
};
const writeStarCache = (cache) => {
  try {
    sessionStorage.setItem(STAR_CACHE_KEY, JSON.stringify(cache));
  } catch {}
};
const starInflight = new Map();
async function fetchRepoStars(repoSlug) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repoSlug)) return null;
  const cache = readStarCache();
  const hit = cache[repoSlug];
  if (hit && Date.now() - hit.at < STAR_TTL_MS && typeof hit.stars === 'number') {
    return hit.stars;
  }
  if (starInflight.has(repoSlug)) return starInflight.get(repoSlug);
  const task = (async () => {
    try {
      const res = await fetch(`https://api.github.com/repos/${repoSlug}`, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (typeof data?.stargazers_count !== 'number') return null;
      const next = readStarCache();
      next[repoSlug] = { stars: data.stargazers_count, at: Date.now() };
      writeStarCache(next);
      return data.stargazers_count;
    } catch {
      return null;
    } finally {
      starInflight.delete(repoSlug);
    }
  })();
  starInflight.set(repoSlug, task);
  return task;
}

/* ── Live Plugin Market Directory (with GitHub ★ Stars & Tags) ── */
const market = document.querySelector('#market-grid');
if (market) {
  const en = document.documentElement.lang === 'en';
  const status = document.querySelector('#market-status');
  const input = document.querySelector('#market-search');
  const filters = document.querySelector('#market-filters');
  const label = (zh, english) => (en ? english : zh);
  const load = async () => {
    for (const url of [
      'https://api.github.com/repos/smartThise/OneTHU-Market/contents/registry.json',
      'https://raw.githubusercontent.com/smartThise/OneTHU-Market/main/registry.json',
    ]) {
      try {
        const response = await fetch(url, {
          headers: { Accept: 'application/vnd.github.raw' },
          signal: AbortSignal.timeout(10000),
        });
        if (response.ok) return await response.json();
      } catch {}
    }
    throw new Error('Registry unavailable');
  };
  load()
    .then((registry) => {
      const items = (Array.isArray(registry) ? registry : registry.plugins || registry.list || []).map((p) => {
        const repo = String(p.repo || p.repository || '')
          .replace(/^https?:\/\/github\.com\//, '')
          .replace(/\.git$/, '')
          .replace(/\/tree\/.*$/, '')
          .replace(/@.*$/, '');
        const validRepo = /^[\w.-]+\/[\w.-]+$/.test(repo) ? repo : '';
        const category = String(
          p.category ||
            p.kind ||
            ((p.tags || []).includes('主题') || /theme/i.test((p.id || '') + repo)
              ? 'theme'
              : /plugin-hello/i.test(repo)
                ? 'official'
                : 'community'),
        );
        return {
          id: String(p.id || repo || p.name),
          name: String(p.name || p.title || repo),
          description: String(p.description || p.desc || ''),
          author: String(p.author || repo.split('/')[0] || ''),
          version: String(p.version || ''),
          tags: Array.isArray(p.tags) ? p.tags.map((t) => String(t)).filter(Boolean) : [],
          repo: validRepo,
          category,
          url: validRepo
            ? 'https://github.com/' + validRepo
            : 'https://github.com/smartThise/OneTHU-Market',
        };
      });
      let category = 'all';
      const categories = ['all', ...new Set(items.map((p) => p.category))];
      const labels = {
        all: label('全部', 'All'),
        theme: label('主题', 'Themes'),
        official: label('官方示例', 'Official examples'),
        community: label('社区', 'Community'),
        plugin: label('插件', 'Plugins'),
        tool: label('工具', 'Tools'),
      };
      const starBadges = new Map();
      const applyStarCount = (repoSlug, count) => {
        const el = starBadges.get(repoSlug);
        if (!el) return;
        if (typeof count === 'number') {
          el.innerHTML = `<span class="star-icon" aria-hidden="true">★</span><span>${count.toLocaleString('en-US')}</span>`;
          el.classList.add('is-loaded');
          el.hidden = false;
        } else {
          el.hidden = true;
        }
      };

      function render() {
        const query = input.value.trim().toLowerCase();
        const visible = items.filter(
          (p) =>
            (category === 'all' || p.category === category) &&
            `${p.name} ${p.description} ${p.author} ${p.tags.join(' ')}`.toLowerCase().includes(query),
        );
        market.replaceChildren();
        starBadges.clear();
        status.textContent = visible.length
          ? `${visible.length} ${label('个插件', 'plugins')}`
          : label('没有匹配的插件。', 'No matching plugins.');
        for (const p of visible) {
          const card = document.createElement('article');
          card.className = 'card market-card';

          const head = document.createElement('div');
          head.className = 'market-head';
          const title = document.createElement('h3');
          const a = document.createElement('a');
          a.href = p.url;
          a.target = '_blank';
          a.rel = 'noopener';
          a.textContent = p.name;
          title.append(a);
          head.append(title);

          if (p.repo) {
            const stars = document.createElement('a');
            stars.className = 'market-stars';
            stars.href = `${p.url}/stargazers`;
            stars.target = '_blank';
            stars.rel = 'noopener';
            stars.title = 'GitHub Stars';
            stars.setAttribute('aria-label', `${p.name} GitHub Stars`);
            stars.innerHTML = '<span class="star-icon" aria-hidden="true">★</span><span>…</span>';
            head.append(stars);
            starBadges.set(p.repo, stars);
          }

          const description = document.createElement('p');
          description.textContent = p.description || label('暂无描述', 'No description');

          card.append(head, description);

          if (p.tags.length) {
            const tagRow = document.createElement('div');
            tagRow.className = 'market-tags';
            for (const t of p.tags) {
              const chip = document.createElement('span');
              chip.className = 'market-tag';
              chip.textContent = t;
              tagRow.append(chip);
            }
            card.append(tagRow);
          }

          const foot = document.createElement('div');
          foot.className = 'market-foot';
          const meta = document.createElement('small');
          meta.textContent = [p.author, p.version ? 'v' + p.version : '', labels[p.category] || p.category]
            .filter(Boolean)
            .join(' · ');
          const repoLink = document.createElement('a');
          repoLink.className = 'market-repo-link';
          repoLink.href = p.url;
          repoLink.target = '_blank';
          repoLink.rel = 'noopener';
          repoLink.textContent = label('仓库 ↗', 'Repo ↗');
          foot.append(meta, repoLink);

          card.append(foot);
          market.append(card);
        }

        // Fill GitHub star counts concurrently with 10-min sessionStorage cache
        for (const p of visible) {
          if (!p.repo) continue;
          void fetchRepoStars(p.repo).then((count) => applyStarCount(p.repo, count));
        }
      }
      for (const cat of categories) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = labels[cat] || cat;
        b.setAttribute('aria-pressed', String(cat === 'all'));
        b.addEventListener('click', () => {
          category = cat;
          for (const item of filters.children) item.setAttribute('aria-pressed', String(item === b));
          render();
        });
        filters.append(b);
      }
      input.addEventListener('input', render);
      render();
    })
    .catch(() => {
      status.textContent = label(
        '插件目录暂时无法加载（网络或 GitHub 限额），请使用上方注册表入口。',
        'The registry is unavailable (network or GitHub quota). Use the registry link above.',
      );
    });
}

/* ── Live Contributors Sync ── */
const contributorsSection = document.querySelector('#contributors');
if (contributorsSection) {
  const en = document.documentElement.lang === 'en';
  const grid =
    contributorsSection.querySelector('[data-contributors-grid]') ||
    contributorsSection.querySelector('.contributors');
  const meta = contributorsSection.querySelector('[data-contributors-meta]');
  const repoUrl = 'https://github.com/smartThise/OneTHU';
  const srcUrl = contributorsSection.dataset.contributorsRoot || 'assets/contributors.json';
  const cacheKey = 'onethu.contributors.github.v1';
  const ttlMs = 300000;
  const fetchGithubLive = async () => {
    try {
      const raw = sessionStorage.getItem(cacheKey);
      if (raw) {
        const cached = JSON.parse(raw);
        if (Date.now() - cached.ts < ttlMs) return cached.data;
      }
    } catch {}
    const [cRes, bRes] = await Promise.all([
      fetch('https://api.github.com/repos/smartThise/OneTHU/contributors?per_page=100', {
        headers: { Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(8000),
      }),
      fetch('https://api.github.com/repos/smartThise/OneTHU/branches?per_page=20', {
        headers: { Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(8000),
      }),
    ]);
    if (!cRes.ok) throw new Error('GitHub contributors unavailable');
    const data = { contributors: await cRes.json(), branches: bRes.ok ? await bRes.json() : [] };
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data }));
    } catch {}
    return data;
  };
  (async () => {
    let report = null;
    try {
      const res = await fetch(srcUrl, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (res.ok) report = await res.json();
    } catch {}
    let live = null;
    try {
      live = await fetchGithubLive();
    } catch {}
    if (!report && !live) return;
    const list = (report?.contributors || []).map((p) => ({ ...p }));
    const byKey = new Map();
    for (const p of list) {
      if (p.github) byKey.set('gh:' + p.github.split('/').pop().toLowerCase(), p);
      byKey.set('name:' + String(p.name).toLowerCase(), p);
    }
    if (live && Array.isArray(live.contributors)) {
      for (const gh of live.contributors) {
        if (!gh || !gh.login || gh.type === 'Bot') continue;
        const key = 'gh:' + String(gh.login).toLowerCase();
        const existing = byKey.get(key) || byKey.get('name:' + String(gh.login).toLowerCase());
        if (existing) {
          existing.github = existing.github || gh.html_url || 'https://github.com/' + gh.login;
          if (Number.isFinite(gh.contributions) && gh.contributions > existing.commits)
            existing.commits = gh.contributions;
        } else {
          const entry = {
            name: String(gh.login),
            github: gh.html_url || 'https://github.com/' + gh.login,
            commits: Number(gh.contributions) || 1,
            codeAdded: 0,
            codeDeleted: 0,
            major: false,
          };
          list.push(entry);
          byKey.set(key, entry);
        }
      }
    }
    list.sort(
      (a, b) =>
        b.codeAdded - a.codeAdded ||
        b.commits - a.commits ||
        String(a.name).localeCompare(String(b.name), 'en', { sensitivity: 'base' }),
    );
    if (grid && list.length) {
      const cards = list.map((p) => {
        const card = document.createElement('article');
        card.className = 'contributor';
        const strong = document.createElement('strong');
        if (p.github) {
          const a = document.createElement('a');
          a.href = p.github;
          a.textContent = p.name + ' ↗';
          strong.append(a);
        } else strong.textContent = p.name;
        const small = document.createElement('small');
        const linesText = `${Number(p.codeAdded || 0).toLocaleString('en-US')} ${en ? 'added code lines' : '新增代码行'}`;
        const commitsCount = Number(p.commits || 0);
        const commitsText = `${commitsCount.toLocaleString('en-US')} ${en ? (commitsCount === 1 ? 'commit' : 'commits') : '次提交'}`;
        small.textContent = `${linesText} · ${commitsText}`;
        card.append(strong, small);
        if (p.major) {
          const badge = document.createElement('span');
          badge.className = 'badge';
          badge.textContent = en ? 'Major contributor' : '主要贡献者';
          card.append(badge);
        }
        return card;
      });
      grid.replaceChildren(...cards);
    }
    if (meta && (report || live)) {
      let ref = report?.ref || '';
      let dateStr = (report?.generatedAt || '').slice(0, 10);
      if (live && Array.isArray(live.branches) && live.branches.length) {
        const preferred =
          ['web', 'dev3', 'main'].map((n) => live.branches.find((b) => b.name === n)).find(Boolean) ||
          live.branches[0];
        if (preferred?.commit?.sha) {
          ref = preferred.commit.sha;
          dateStr = new Date().toISOString().slice(0, 10);
        }
      }
      if (ref) {
        meta.replaceChildren();
        meta.append(
          (en ? 'Snapshot updated: ' : '统计更新时间: ') +
            (dateStr || '—') +
            (en ? ' · Source commit: ' : ' · 统计提交: '),
        );
        const a = document.createElement('a');
        a.href = `${repoUrl}/commit/${ref}`;
        a.textContent = ref.slice(0, 8);
        meta.append(
          a,
          en
            ? '. Linked GitHub identities merge automatically and sync live with the latest commits.'
            : '. 已关联的同一 GitHub 账号自动合并，页面打开时实时同步最新提交。',
        );
      }
    }
  })();
}
