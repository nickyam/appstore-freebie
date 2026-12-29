<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <base href="/" />
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml" />
  <title>__TITLE__</title>
  <meta name="description" content="__DESC__" />
  <link rel="canonical" href="__CANON__" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="zh_CN" />
  <meta property="og:site_name" content="苹果限免雷达" />
  <meta property="og:title" content="__OG_TITLE__" />
  <meta property="og:description" content="__OG_DESC__" />
  <meta property="og:url" content="__OG_URL__" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="stylesheet" href="assets/css/style.css?v=static" />
  <style>
    .best-head { text-align: center; padding: 34px 0 16px; }
    .best-head h1 { margin: 0 0 10px; font-size: 30px; letter-spacing: -.02em; }
    .best-head p { margin: 0 auto; max-width: 640px; color: var(--muted); font-size: 14px; }
    .best-meta { margin-top: 12px; font-size: 12.5px; color: var(--muted); }
    .best-status { flex: none; font-size: 10.5px; font-weight: 700; line-height: 1.5;
      padding: 1px 6px; border-radius: 6px; }
    .best-status.live { color: var(--free); background: rgba(52, 199, 89, .14); }
    .best-status.ended { color: var(--muted); background: rgba(110, 110, 115, .12); }
    :root[data-theme="dark"] .best-status.ended { background: rgba(152, 152, 157, .22); }
    .best-note { margin: 22px 0 8px; font-size: 12.5px; color: var(--muted); line-height: 1.6; }
    .best-back { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; }
    .region-switch a.region-btn { text-decoration: none; }
    @media (max-width: 720px) { .grid { grid-template-columns: 1fr; } .best-head h1 { font-size: 24px; } }
  </style>
  <!--SHARED_SECURITY_START-->
  <!--SHARED_SECURITY_END-->
  <script>
    try {
      var t = localStorage.getItem('freebie-theme');
      if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
      else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
        document.documentElement.setAttribute('data-theme', 'dark');
    } catch (e) {}
  </script>
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <a class="logo" href="index.html" title="返回首页">
        <svg class="radar" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><line x1="12" y1="12" x2="18.4" y2="5.6"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>
        <span id="brandName">苹果限免雷达</span>
      </a>
      <div class="header-actions"><a class="best-back" href="index.html">← 返回首页</a></div>
    </div>
  </header>

  <main class="container">
    <section class="best-head">
      <h1>✨ 近 30 天内购限免精选</h1>
      <p>7 天窗口内的限免会显示在首页；这里把过去 30 天出现过的高价值内购限免沉淀下来，按原价、评分与评分人数综合排序。</p>
      <div class="region-switch" id="regionSwitch">__REGION_LINKS__</div>
      <div class="best-meta">共 __COUNT__ 项精选 · 数据更新于 __UPDATED__</div>
    </section>

    <div class="iap-hint">精选口径：原价 ≥ ¥50（美区按 $7 折算）且评分 ≥ 4.0，或评分 ≥ 4.3 且 ≥ 50 人评价。已结束的限免可能已恢复原价，价格以 App Store 实际页面为准。</div>
    <div class="grid">__CARDS__</div>

    <p class="best-note">说明：本页为历史促销归档，不代表当前仍免费；点击卡片可查看站内详情与中美两区价格对比。每天四次采集自动滚动更新，仅保留近 30 天记录。</p>
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-bar">
        <span class="copyright">Copyright © <span id="year">2026</span> <a href="index.html">苹果限免雷达</a> · 保留所有权利</span>
        <nav class="footer-nav" aria-label="页脚导航">
          <a href="index.html">今日限免</a><span class="sep">/</span><a href="about.html">关于</a><span class="sep">/</span><a href="privacy.html">隐私政策</a><span class="sep">/</span><a href="terms.html">使用条款</a>
        </nav>
      </div>
    </div>
  </footer>
  <script>
    try {
      var h = location.hostname, b = '苹果限免雷达';
      if (h.indexOf('limzero') >= 0) b = '极零限免';
      else if (h.indexOf('nickyam') >= 0) b = '涯木限免';
      document.getElementById('brandName').textContent = b;
      document.getElementById('year').textContent = new Date().getFullYear();
    } catch (e) {}
  </script>
</body>
</html>
