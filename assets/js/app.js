// 苹果限免雷达前端：地区数据渲染 + 中英双语 i18n + 日/夜主题切换 + 搜索/分类筛选
(function () {
  'use strict';

  // ===== 双语字典 =====
  var I18N = {
    zh: {
      logo: '苹果限免雷达',
      nav_about: '关于',
      hero_title: '今日 App Store 限免清单',
      hero_sub: '昨天还收费、今天免费领——每天挑出 App Store 里正在限免和降价的好应用，帮你盯住每一次捡漏机会。',
      region_cn: '🇨🇳 中国区',
      region_us: '🇺🇸 美国区',
      sec_free: '🔓 本体限免',
      sec_deal: '💰 特价打折（降价未免费）',
      sec_iap: '🎮 内购限免',
      region_cn: '中国区',
      region_us: '美国区',
      iap_empty: '内购限免正在累积数据，需连续观察数日才能捕捉「付费→免费」的跳变。',
      iap_nodata: '该区暂无内购限免数据。',
      iap_perm_note: '个常驻免费内购（不计入限免）',
      iap_days: '已免费',
      iap_original: '原价',
      iap_today: '今日起免费',
      iap_perm_tag: '常驻免费(赠品)',
      iap_cur_free: '当前免费',
      iap_app_price: 'App 本体价',
      iap_hint: '按原价、评分人数、评分与「是否终身买断」综合排序；✨ 精选 = 评分 ≥ 4.3 且 ≥ 50 人评价，或原价 ≥ ¥50 且评分 ≥ 4.0（同开发者最多精选 2 款）。',
      iap_best_link: '近 30 天精选 →',
      iap_featured: '✨ 精选',
      iap_more: '更多内购限免',
      iap_all: '全部内购限免',
      iap_past_featured: '✨ 往期精选（已结束）',
      iap_past_ended: '已结束',
      iap_past_hint: '近 30 天出现过的其他高价值内购限免，可能已恢复原价，价格以 App Store 为准。',
      iap_past_more: '查看全部 →',
      iap_reviews: '人评价',
      iap_save: '省',
      dt_iap_title: '🎁 内购限时免费',
      back_top: '返回顶部',
      loading: '加载中…',
      free_empty: '今天没有检出限免 App，明天再来看看～',
      deal_empty: '今天没有降价的特价 App。',
      filter_empty: '没有符合当前筛选条件的 App。',
      search_ph: '搜索 App 名称 / 开发者…',
      genre_all: '全部分类',
      footer_copyright: '苹果限免雷达 · 数据每日自动更新 · 非苹果官方站点',
      card_store: 'App Store',
      card_free_price: '免费',
      date_prefix: '更新时间：',
      err_line: '数据暂时无法加载，请稍后刷新',
      err_box: '数据暂时无法加载，请稍后刷新重试。',
      about_badge: '🍎 关于本站',
      about_h1: '关于苹果限免雷达',
      about_lead: '苹果限免雷达把中国区与美国区 App Store 的限免和降价好应用整理成每日清单，附上原价、评分和近 30 天价格走势。看到喜欢的，点进去就能去 App Store 领取。',
      about_q_h2: '常见问题',
      about_q1: '<b>限免下载的 App，以后还收费吗？</b>不会。限免期间用 Apple ID 下载后会永久绑定你的账户，以后再下载也免费；卸载重装同样免费。',
      about_q2: '<b>为什么列表里有些 App 标着原价？</b>那是为了方便你判断省了多少——「¥98 ← 免费」表示该 App 原价 ¥98、当前限时免费。',
      about_q3: '<b>清单多久更新一次？</b>每天更新多次，页面顶部会显示当前这批结果的更新时间；加载失败时点左上角站名即可重新加载。',
      about_note: '⚠️ 本站为非官方独立站点，与 Apple Inc. 无任何隶属关系。所有价格与可用性以 App Store 实时显示为准，本页不构成购买建议。',
      about_dis_h: '免责声明',
      about_dis_p: '本站价格与可用性来自 App Store 公开信息，可能随时变动；限免/特价活动由开发者设定，本站不构成购买建议。请以下单时 App Store 内显示为准。本站为非官方独立站点，与 Apple Inc. 无任何隶属关系。',
      ab_what_h: '我们做什么',
      ab_what_p1: '「苹果限免雷达」是一份每天更新的 App 限免清单。原本收费的 App 正在免费送、或者降到了很划算的价格，都会出现在这里，并附上原价对比、用户评分和近 30 天价格走势，帮你少花时间、少花冤枉钱。',
      ab_what_p2: '无论你习惯用中国区还是美国区 Apple ID，都能在顶部一键切换，列表、价格与货币会自动刷新——两个商店的好货，一个页面尽收眼底。',
      ab_guide_h: '怎么看这张清单',
      ab_guide_li1: '「本体限免」：原本收费的 App 现在免费下载，领过之后就一直归你的 Apple ID；',
      ab_guide_li2: '「特价打折」：价格降了但还没免费，适合种草已久、现在入手划算的应用；',
      ab_guide_li3: '「内购限免」：App 本体可以免费下载，里面的付费项目正在限时免费；',
      ab_guide_li4: '点开任意 App，能看到原价、用户评分和近 30 天价格走势，方便判断是不是好时机；',
      ab_guide_li5: '活动随时可能结束，领取前请以 App Store 里显示的价格为准。',
      ab_update_h: '清单什么时候更新',
      ab_update_p: '清单每天更新多次，页面顶部的「更新时间」就是当前这批结果的时间。页面偶尔加载失败时，点左上角站名即可重新加载。',
      home_intro_text: '中国区与美国区的限免、特价清单都在这里。看到喜欢的，点进详情看原价和价格走势，再去 App Store 领取。',
      home_intro_link: '限免是什么 →',
      stat_free: '本体限免',
      stat_deal: '特价打折',
      stat_iap: '内购限免',
      stat_saved: '今日可省',
      badge_new: 'NEW',
      badge_iap: '含内购',
      badge_pure: '纯买断',
      foot_privacy: '隐私政策',
      foot_terms: '使用条款',
      foot_rights: '保留所有权利',
      dt_screenshots: '应用截图',
      dt_about: '应用介绍',
      dt_no_desc: '暂无官方介绍。',
      dt_price_history: '近 30 天价格走势',
      dt_cross: '中美两区现价对比',
      dt_qr: '扫码前往 App Store',
      dt_mt_note: '· 内容由机器翻译，仅供参考',
      dt_qr_btn: '手机扫码',
      back_home: '← 返回首页',
      dt_close_hint: '点击任意处关闭',
      dt_genre_link: '查看该分类的今日限免',
      dt_same_period: '同时期的其他限免',
      dt_go: '在 App Store 打开',
      dt_ver: '版本',
      dt_size: '大小',
      dt_age: '年龄分级',
      dt_rating_count: '个评分',
      no_rating: '暂无评分',
      dt_loading: '详情加载中…',
      dt_loadfail: '详情加载失败，请稍后重试或直接前往 App Store。',
      dt_not_in: '该区暂未上架',
      dt_none: '无',
      dt_fullpage: '查看完整页面',
      pv_badge: '📋 隐私政策',
      pv_h1: '隐私政策',
      pv_lead: '「苹果限免雷达」（下称「本站」）非常重视你的隐私。本政策说明本站收集哪些信息、如何使用，以及你拥有的选择权。',
      pv_s1h: '一、我们不收集个人信息',
      pv_s1: '本站无需注册、无需登录，不设账号系统，不主动收集你的姓名、邮箱、手机号等任何个人信息。',
      pv_s2h: '二、服务器日志',
      pv_s2: '与绝大多数网站一样，托管与 CDN 服务商会记录访问日志（如 IP 地址、浏览器类型、访问时间、所请求页面），仅用于安全防护（防盗链、防攻击、速率限制）与必要的流量统计，不用于用户画像，也不会与第三方共享用于营销目的。',
      pv_s3h: '三、Cookie 与本地存储',
      pv_s3: '本站仅在你的浏览器 localStorage 中保存偏好设置（界面语言、深色模式、地区选择），以便下次访问时保持你的选择。这些数据只存在你自己的设备上，不含任何跟踪标识；清除浏览器数据即可删除。',
      pv_s4h: '四、第三方服务',
      pv_s4a: '<b>Apple</b>：价格信息来自 App Store 公开页面；点击 App 卡片会跳转到 Apple 的页面，后续受 Apple 隐私政策约束。',
      pv_s4b: '<b>Google AdSense</b>：本站展示 Google 提供的广告。Google 及其合作伙伴可能使用 Cookie 根据你的访问投放广告；你可以在「Google 广告设置」中关闭个性化广告。',
      pv_s4c: '<b>Cloudflare / 阿里云</b>：为本站提供 CDN 加速与托管服务。',
      pv_s4d: '<b>翻译与二维码</b>：在 App 详情页，若界面语言与 App 原始语言不同，本站会调用 Google 翻译 / MyMemory 接口实时翻译介绍文案；分享用的二维码由 api.qrserver.com 生成。这些请求仅在你查看详情时从你的浏览器发出，本站不留存任何文本或链接。',
      pv_s5h: '五、数据安全',
      pv_s5: '本站全站强制 HTTPS 加密传输；不设任何用户数据上传通道。',
      pv_s6h: '六、未成年人',
      pv_s6: '本站不面向未成年人收集任何数据。',
      pv_s7h: '七、政策更新',
      pv_s7: '本政策如有修订，将在本页发布并更新「最后更新」日期；继续使用本站即视为接受修订后的政策。',
      pv_s8h: '八、联系我们',
      pv_s8: '如对本政策有任何疑问或建议，欢迎通过运营者的博客站点与我们联系。',
      pv_s9h: '九、你的权利',
      pv_s9: '你对自己的个人信息享有访问、更正与删除等权利。由于本站不存储任何个人信息、也不设账号系统，通常无需专门操作；如你希望查询或删除由托管 / CDN 服务商记录的、与本站相关的服务器访问日志，可通过下方联系方式向我们提出请求，我们将在合理范围内配合处理。',
      pv_s10h: '十、数据保留',
      pv_s10: '服务器访问日志由托管与 CDN 服务商按各自策略留存，仅用于安全防护与必要的运维审计，留存期限不超过实现该等目的所必需的期间；你浏览器中的 localStorage 偏好数据在你清除浏览器数据时即被删除。',
      pv_updated: '最后更新：2026-10-20',
      tm_badge: '📋 使用条款',
      tm_h1: '使用条款',
      tm_lead: '访问或使用「苹果限免雷达」（下称「本站」）即表示你已阅读并同意本条款；如不同意，请停止使用本站。',
      tm_s1h: '一、服务性质',
      tm_s1: '本站是免费的 App 信息聚合站点，整理 App Store（中国区 / 美国区）公开的价格信息，供个人参考使用。',
      tm_s2h: '二、信息准确性',
      tm_s2: '限免与特价活动由 App 开发者自行设定，价格与可用性随时可能变动。本站尽力保证数据及时、准确，但不承诺实时无误；<b>一切请以 App Store 内实际显示为准</b>。',
      tm_s3h: '三、非官方声明',
      tm_s3: '本站为独立站点，与 Apple Inc. 及其关联公司无任何隶属或合作关系；App Store、iPhone 等商标归 Apple Inc. 所有。',
      tm_s4h: '四、知识产权',
      tm_s4: 'App 名称、图标、开发者信息等归其权利人所有，本站仅作信息引用。本站自行撰写的文字与站点设计版权归本站所有，未经书面许可不得转载、镜像或批量抓取。',
      tm_s5h: '五、广告',
      tm_s5: '本站通过 Google AdSense 等方式展示广告以维持运营；广告内容由广告主负责，不代表本站立场，本站不对广告中的产品或服务作担保。',
      tm_s6h: '六、责任限制',
      tm_s6: '在适用法律允许的最大范围内，本站不对因使用或依赖本站信息而产生的任何直接或间接损失（包括但不限于误购、错过促销）承担责任。',
      tm_s7h: '七、条款变更',
      tm_s7: '本条款可能随时修订，修订后在本页公布；修订后继续使用本站即视为接受新条款。',
      tm_s8h: '八、法律适用与争议解决',
      tm_s8: '本条款的解释、效力及争议解决均适用中华人民共和国法律（不含冲突法规则）。因使用本站而产生的任何争议，双方应首先友好协商解决；协商不成的，任何一方均可向本站运营者所在地有管辖权的人民法院提起诉讼。',
      tm_updated: '最后更新：2026-10-20',
      nf_badge: '🧭 页面不存在',
      nf_h1: '404',
      nf_lead: '你访问的页面不存在，或内容已被移动 / 下架。',
      nf_tip: '可以试试下面这些：',
      nf_home: '回到首页',
      nf_about: '了解本站',
      nf_updated: '最后更新：2026-10-21'
    },
    en: {
      logo: 'Apple Freebie Radar',
      nav_about: 'About',
      hero_title: "Today's App Store Freebies",
      hero_sub: 'Paid yesterday, free today — a daily pick of the best App Store freebies and price drops, so you never miss a steal.',
      region_cn: '🇨🇳 China',
      region_us: '🇺🇸 United States',
      sec_free: '🔓 App Freebies',
      sec_deal: '💰 Price Drops (reduced price)',
      sec_iap: '🎮 In-App Freebies',
      region_cn: 'China',
      region_us: 'US',
      iap_empty: 'IAP freebie data is still accumulating — it takes several days of observation to catch a paid→free flip.',
      iap_nodata: 'No IAP freebies for this region yet.',
      iap_perm_note: 'permanently free IAPs (not counted as freebies)',
      iap_days: 'free for',
      iap_original: 'was',
      iap_today: 'Free since today',
      iap_perm_tag: 'Permanent free (gift)',
      iap_cur_free: 'Currently free',
      iap_app_price: 'App price',
      iap_hint: 'Ranked by original price, number of ratings, rating score and lifetime-unlock value; ✨ Featured = rated ≥ 4.3 with ≥ 50 ratings, or originally ≥ US$7 with rating ≥ 4.0 (max 2 per developer).',
      iap_best_link: '30-day picks →',
      iap_featured: '✨ Featured',
      iap_more: 'More IAP freebies',
      iap_all: 'All IAP freebies',
      iap_past_featured: '✨ Past picks (ended)',
      iap_past_ended: 'Ended',
      iap_past_hint: 'Other high-value IAP freebies seen in the past 30 days; prices may have reverted.',
      iap_past_more: 'View all →',
      iap_reviews: 'ratings',
      iap_save: 'Save',
      dt_iap_title: '🎁 IAP Limited-Time Free',
      back_top: 'Back to top',
      loading: 'Loading…',
      free_empty: 'No limited-time free apps found today. Check back tomorrow.',
      deal_empty: 'No price-drop deals found today.',
      filter_empty: 'No apps match the current filter.',
      search_ph: 'Search app name or developer…',
      genre_all: 'All categories',
      footer_copyright: 'Freebie Radar · updated daily · not an official Apple site',
      card_store: 'App Store',
      card_free_price: 'Free',
      date_prefix: 'Updated: ',
      err_line: 'Data temporarily unavailable, please refresh later',
      err_box: 'Data temporarily unavailable, please refresh and retry.',
      about_badge: '🍎 About',
      about_h1: 'About Apple Freebie Radar',
      about_lead: 'Apple Freebie Radar turns the day’s App Store freebies and price drops in China and the US into one easy list, with original prices, ratings and 30-day price trends. See something you like? Tap through and grab it.',
      about_q_h2: 'FAQ',
      about_q1: '<b>Will an app I claimed during a freebie cost money later?</b> No. Downloading during the free window binds it to your Apple ID permanently — future downloads and re-installs stay free.',
      about_q2: '<b>Why do some apps show a struck-through price?</b> So you can see the saving — “$9.99 → Free” means the regular price is $9.99 and it’s free right now.',
      about_q3: '<b>How often is the list updated?</b> Several times a day — the update time at the top of the page shows when the current list was prepared. If loading fails, tap the site name at the top-left to reload.',
      about_note: '⚠️ This is an independent, unofficial site with no affiliation to Apple Inc. All prices and availability are subject to the App Store. This page is not purchase advice.',
      about_dis_h: 'Disclaimer',
      about_dis_p: 'Prices and availability on this site come from publicly available App Store information and may change anytime; free/deal events are set by developers and this site is not purchase advice. Always rely on what shows in the App Store at checkout. This is an independent, unofficial site with no affiliation to Apple Inc.',
      ab_what_h: 'What we do',
      ab_what_p1: 'Apple Freebie Radar is a daily list of App Store freebies and price drops. Apps that normally cost money but are free right now — or simply cheaper than usual — all show up here, with original prices, user ratings and a 30-day price trend so you can spot a good deal quickly.',
      ab_what_p2: 'Whether you use a China or US Apple ID, switch with one tap at the top — the list, prices and currency refresh automatically. The best picks from both stores, in one place.',
      ab_guide_h: 'How to read the list',
      ab_guide_li1: '"App freebies": apps that normally cost money are free to download now — once claimed, they stay with your Apple ID;',
      ab_guide_li2: '"Price drops": cheaper than usual but not free — good if you had your eye on one;',
      ab_guide_li3: '"In-app freebies": the app itself is free to download and its paid extras are on offer;',
      ab_guide_li4: 'Open any app to see its original price, user ratings and 30-day price trend before deciding;',
      ab_guide_li5: 'Promos can end anytime — always check the price shown in the App Store before you claim.',
      ab_update_h: 'When the list is updated',
      ab_update_p: 'The list is refreshed several times a day. The update time at the top of the page tells you when the current batch was prepared. If a page fails to load, tap the site name at the top-left to reload.',
      home_intro_text: 'Freebies and price drops from the China and US App Stores, all in one place. Open an app to see its original price and price trend, then grab it in the App Store.',
      home_intro_link: 'What is a freebie →',
      stat_free: 'App freebies',
      stat_deal: 'Price drops',
      stat_iap: 'IAP freebies',
      stat_saved: 'You save',
      badge_new: 'NEW',
      badge_iap: 'With IAP',
      badge_pure: 'No IAP',
      foot_privacy: 'Privacy Policy',
      foot_terms: 'Terms of Use',
      foot_rights: 'All rights reserved',
      dt_screenshots: 'Screenshots',
      dt_about: 'About this app',
      dt_no_desc: 'No official description available.',
      dt_price_history: 'Price trend (last 30 days)',
      dt_cross: 'CN vs US current price',
      dt_qr: 'Scan to open in App Store',
      dt_mt_note: '· Machine translation, for reference only',
      dt_qr_btn: 'Scan to download',
      back_home: '← Back to home',
      dt_close_hint: 'Tap anywhere to close',
      dt_genre_link: 'Browse today\u2019s deals in this category',
      dt_same_period: 'More free right now',
      dt_go: 'Open in App Store',
      dt_ver: 'Version',
      dt_size: 'Size',
      dt_age: 'Age rating',
      dt_rating_count: ' ratings',
      no_rating: 'No ratings yet',
      dt_loading: 'Loading details…',
      dt_loadfail: 'Failed to load details. Please retry or open the App Store directly.',
      dt_not_in: 'Not available in this store',
      dt_none: 'None',
      dt_fullpage: 'Full page',
      pv_badge: '📋 Privacy Policy',
      pv_h1: 'Privacy Policy',
      pv_lead: 'Apple Freebie Radar ("this site") takes your privacy seriously. This policy explains what information we collect, how it is used, and the choices you have.',
      pv_s1h: '1. We do not collect personal information',
      pv_s1: 'This site requires no sign-up and no login, and has no account system. We do not collect your name, email, phone number, or any other personal information.',
      pv_s2h: '2. Server logs',
      pv_s2: "Like most websites, our hosting and CDN providers record access logs (such as IP address, browser type, time of visit, and requested pages), used solely for security protection (anti-hotlinking, anti-abuse, rate limiting) and essential traffic statistics — never for user profiling, and never shared with third parties for marketing.",
      pv_s3h: '3. Cookies and local storage',
      pv_s3: "We only store your preferences (language, dark mode, region) in your browser's localStorage so your choices persist. This data lives on your own device, contains no tracking identifiers, and can be removed anytime by clearing browser data.",
      pv_s4h: '4. Third-party services',
      pv_s4a: "<b>Apple</b>: price information comes from publicly available App Store pages; tapping an app card takes you to Apple's pages, which are governed by Apple's privacy policy.",
      pv_s4b: '<b>Google AdSense</b>: this site shows ads served by Google. Google and its partners may use cookies to serve ads based on your visits; you can opt out of personalized ads in Google Ads Settings.',
      pv_s4c: '<b>Cloudflare / Aliyun</b>: provide CDN acceleration and hosting for this site.',
      pv_s4d: '<b>Translation &amp; QR code</b>: on an app detail page, if your interface language differs from the app\'s original language, this site calls the Google Translate / MyMemory API to translate the description on the fly; the share QR code is generated by api.qrserver.com. These requests are sent only from your browser when you view the detail page, and this site stores none of the text or links.',
      pv_s5h: '5. Data security',
      pv_s5: 'This site enforces HTTPS for all traffic and provides no channel for uploading user data.',
      pv_s6h: '6. Minors',
      pv_s6: 'This site does not knowingly collect any data from minors.',
      pv_s7h: '7. Updates to this policy',
      pv_s7: 'If this policy is revised, it will be published on this page with an updated "Last updated" date. Continued use of the site constitutes acceptance of the revised policy.',
      pv_s8h: '8. Contact us',
      pv_s8: "If you have any questions or suggestions about this policy, feel free to reach us via the operator's blog.",
      pv_s9h: '9. Your rights',
      pv_s9: 'You have rights to access, correct and delete your personal information. Since this site stores no personal information and has no account system, no action is usually required. If you wish to query or delete server access logs related to this site held by our hosting/CDN providers, contact us via the details below and we will cooperate within reasonable limits.',
      pv_s10h: '10. Data retention',
      pv_s10: 'Server access logs are retained by our hosting and CDN providers under their own policies, solely for security and essential operational audit, for no longer than necessary. The localStorage preferences on your device are removed as soon as you clear your browser data.',
      pv_updated: 'Last updated: 2026-10-20',
      tm_badge: '📋 Terms of Use',
      tm_h1: 'Terms of Use',
      tm_lead: 'By accessing or using Apple Freebie Radar ("this site"), you agree to these terms. If you do not agree, please stop using the site.',
      tm_s1h: '1. Nature of the service',
      tm_s1: 'This site is a free app information aggregator that compiles publicly available App Store (China / US) pricing information for personal reference only.',
      tm_s2h: '2. Accuracy of information',
      tm_s2: 'Freebie and deal events are set by app developers and may change at any time. We strive for timely, accurate data but do not guarantee real-time correctness — <b>always rely on what the App Store actually shows</b>.',
      tm_s3h: '3. Unofficial declaration',
      tm_s3: 'This site is independent and has no affiliation or partnership with Apple Inc. or its subsidiaries. App Store, iPhone and related trademarks belong to Apple Inc.',
      tm_s4h: '4. Intellectual property',
      tm_s4: "App names, icons and developer info belong to their respective owners and are cited for informational purposes only. This site's original text and design are copyrighted; reproduction, mirroring or bulk scraping without written permission is prohibited.",
      tm_s5h: '5. Advertising',
      tm_s5: "This site displays ads (e.g., Google AdSense) to sustain operations. Ad content is the responsibility of advertisers, does not represent this site's views, and is not warranted by this site.",
      tm_s6h: '6. Limitation of liability',
      tm_s6: 'To the maximum extent permitted by applicable law, this site is not liable for any direct or indirect losses arising from the use of or reliance on its information (including but not limited to mistaken purchases or missed promotions).',
      tm_s7h: '7. Changes to these terms',
      tm_s7: 'These terms may be revised at any time and will be published on this page. Continued use after revision constitutes acceptance of the new terms.',
      tm_s8h: '8. Governing law and dispute resolution',
      tm_s8: 'These terms are governed by the laws of the People’s Republic of China (excluding conflict-of-law rules). Any dispute arising from the use of this site shall first be resolved through friendly negotiation; if negotiation fails, either party may bring a lawsuit in the competent court located in the place where the operator is based.',
      tm_updated: 'Last updated: 2026-10-20',
      nf_badge: '🧭 Page Not Found',
      nf_h1: '404',
      nf_lead: 'The page you are looking for does not exist, or the content has been moved or removed.',
      nf_tip: 'You can try one of these:',
      nf_home: 'Back to Home',
      nf_about: 'About this site',
      nf_updated: 'Last updated: 2026-10-21'
    }
  };

  var CURRENT_LANG = 'zh';
  var state = { search: '', genre: '' };        // 筛选状态
  var currentData = { free: [], deals: [], iap: [], iapArchive: [] };  // 当前区已加载数据（含内购限免与近30天归档）
  var iapLoaded = false;   // 内购数据是否已加载（未加载前不渲染，避免覆盖「加载中…」）
  var iapNoData = false;   // 该区是否无内购数据（由 loadIap 的 no-data 分支处理）

  // ===== 地区配置 =====
  // 数据文件路径用【相对路径】data/...，配合各页 <base href="/">：
  // 首页在 / 下、详情页在 /app/ 下都能正确解析为 /data/...，避免「详情页相对路径 404」导致推荐区消失。
  var REGIONS = {
    cn: { file: 'data/free-today-cn.json', label: '中国区', label_en: 'China' },
    us: { file: 'data/free-today-us.json', label: '美国区', label_en: 'United States' }
  };
  // App Store 中文分类 → 英文（数据里 genre 存的是中文，英文界面显示时转换）
  var GENRE_EN = {
    '工具': 'Utilities', '健康健美': 'Health & Fitness', '旅游': 'Travel', '教育': 'Education',
    '游戏': 'Games', '财务': 'Finance', '摄影与录像': 'Photo & Video', '效率': 'Productivity',
    '社交': 'Social Networking', '音乐': 'Music', '娱乐': 'Entertainment', '生活': 'Lifestyle',
    '新闻': 'News', '购物': 'Shopping', '图书': 'Books', '美食佳饮': 'Food & Drink',
    '导航': 'Navigation', '商务': 'Business', '天气': 'Weather', '体育': 'Sports',
    '参考资料': 'Reference', '医疗': 'Medical', '商品指南': 'Catalogs', '杂志报刊': 'Magazines & Newspapers',
    '开发者工具': 'Developer Tools', '图形和设计': 'Graphics & Design', '公用程序': 'Utilities'
  };
  function genreLabel(g) {
    if (!g) return g;
    return (CURRENT_LANG === 'en' && GENRE_EN[g]) ? GENRE_EN[g] : g;
  }
  var REGION_KEY = 'freebie-region';
  var LANG_KEY = 'freebie-lang';
  var THEME_KEY = 'freebie-theme';

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // ===== 语言 =====
  function getLang() {
    var s = lsGet(LANG_KEY);
    return (s === 'en' || s === 'zh') ? s : 'zh';
  }
  function applyLang(lang) {
    CURRENT_LANG = I18N[lang] ? lang : 'zh';
    var dict = I18N[CURRENT_LANG];
    document.documentElement.lang = CURRENT_LANG === 'en' ? 'en' : 'zh-CN';
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (dict[key] != null) nodes[i].innerHTML = dict[key];
    }
    var phNodes = document.querySelectorAll('[data-i18n-ph]');
    for (var j = 0; j < phNodes.length; j++) {
      var pk = phNodes[j].getAttribute('data-i18n-ph');
      if (dict[pk] != null) phNodes[j].setAttribute('placeholder', dict[pk]);
    }
    // 品牌名按域名 + 语言统一由 applyBrand() 处理（见该函数），此处不再重复替换
    applyBrand();   // 让 logo / 页脚 / 标题 在切语言时同步为对应语言品牌名
    var bt = document.getElementById('backTop');   // 返回顶部按钮（JS 注入，跟随语言）
    if (bt) bt.setAttribute('aria-label', dict.back_top);
    var y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
    var lb = document.getElementById('langBtn');
    if (lb) {
      var ll = document.getElementById('langLabel');
      var tgt = CURRENT_LANG === 'en' ? '中文' : 'EN';   // 按钮显示「点击后切换到的语言」
      if (ll) ll.textContent = tgt; else lb.textContent = tgt;
    }
    var allOpt = document.querySelector('#genreFilter option[value=""]');
    if (allOpt) allOpt.textContent = dict.genre_all;
    var og = document.querySelector('meta[property="og:locale"]');
    if (og) og.setAttribute('content', CURRENT_LANG === 'en' ? 'en' : 'zh_CN');
  }

  // ===== 主题 =====
  function systemPrefersDark() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function isDarkNow() {
    var t = document.documentElement.dataset.theme;
    if (t === 'dark') return true;
    if (t === 'light') return false;
    return systemPrefersDark();
  }
  function applyTheme(theme) {
    if (theme === 'dark') document.documentElement.dataset.theme = 'dark';
    else if (theme === 'light') document.documentElement.dataset.theme = 'light';
    else delete document.documentElement.dataset.theme; // 跟随系统
    var dark = isDarkNow();
    var tb = document.getElementById('themeBtn');
    if (tb) {
      tb.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式');
      tb.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }
  }
  function getTheme() { return lsGet(THEME_KEY); }

  // ===== 渲染辅助 =====
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments, c = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(c, a); }, ms);
    };
  }

  // 从格式化价格串（如 "¥98.00" / "$9.99" / "免费"）中提取数值；免费/无法解析返回 null
  function parsePrice(s) {
    if (s == null) return null;
    var cleaned = String(s).replace(/[^0-9.,]/g, '').replace(/,/g, '');
    if (cleaned === '') return null;
    var v = parseFloat(cleaned);
    return isNaN(v) ? null : v;
  }

  // 聚合金额格式化：用地区货币符号 + 千分位、取整（用于「今日可省」大数展示）
  function formatMoney(country, v) {
    var sym = country === 'us' ? '$' : '¥';
    return sym + Math.round(v || 0).toLocaleString('en-US');
  }

  // 把相对站根的页路径（如 "app/cn-123.html"）解析为最终跳转地址。
  // 优先用 <base> 的 href（子路径部署时指向 /freebie/），否则退回 origin 根——
  // 这样即便详情页（/app/ 目录下）缺少 <base> 兜底，也不会叠成 /app/app/... 导致 404。
  function resolvePageUrl(p) {
    if (!p) return p;
    var b = document.querySelector('base');
    var root = (b && b.getAttribute('href')) || (location.origin + '/');
    if (root.slice(-1) !== '/') root += '/';
    return root + String(p).replace(/^\//, '');
  }

  function appCard(app, kind) {
    var dict = I18N[CURRENT_LANG];
    var card = app.page ? el('a', 'card') : el('div', 'card');
    if (app.page) {
      card.href = resolvePageUrl(app.page);
      card.setAttribute('aria-label', (app.name || '') + ' · ' + dict.card_store);
    }
    if (app.icon) {
      var img = el('img');
      img.src = app.icon;
      img.alt = app.name || 'app';
      img.loading = 'lazy';
      card.appendChild(img);
    } else {
      card.appendChild(el('div', null, '📱'));
    }
    var info = el('div', 'info');
    var nameRow = el('div', 'name-row');
    nameRow.appendChild(el('span', 'name', esc(app.name || '—')));
    if (app.is_new) nameRow.appendChild(el('span', 'new-badge', esc(dict.badge_new)));
    info.appendChild(nameRow);
    info.appendChild(el('div', 'dev', esc(app.dev || '')));
    if (app.genre) info.appendChild(el('div', 'genre', esc(app.genre)));
    // 评分行：★ 分数 + 「含内购 / 纯买断」徽章（徽章放这一行而非名称行——
    // 名称行右侧被 NEW 徽章和长名称挤占，且橙色徽章会与橙色评分星撞色）。
    // 本体限免（free）与特价（deal）都带徽章；has_iap 由后端探测
    // （data/iap-presence-*.json）给出，缺失时不显示徽章（不把「未知」误标成
    // 「纯买断」）。
    var ratingRow = el('div', 'rating');
    if (app.rating && app.rating > 0) {
      ratingRow.textContent = '★ ' + (Math.round(app.rating * 10) / 10).toFixed(1);
    } else {
      ratingRow.className = 'rating norate';
      ratingRow.textContent = dict.no_rating;
    }
    if ((kind === 'free' || kind === 'deal') && typeof app.has_iap === 'boolean') {
      ratingRow.appendChild(el('span', app.has_iap ? 'iap-badge' : 'pure-badge',
        esc(app.has_iap ? dict.badge_iap : dict.badge_pure)));
    }
    info.appendChild(ratingRow);
    var price = el('div', 'price');
    if (app.normal) price.appendChild(el('span', 'old', esc(app.normal)));
    var newCls = kind === 'free' ? 'new free' : 'new deal';
    // 限免标签必须用当前语言的文案（dict.card_free_price），不能用后端烤进 JSON 的
    // app.current —— 那个是按「区域」写死的（cn='免费' / us='Free'），
    // 于是英文站看国区卡片显示中文「免费」、中文站看美区卡片显示英文「Free」。
    // 特价卡仍用 app.current（真实价格数字，货币符号随区域正确）。
    var newText = kind === 'free' ? dict.card_free_price : (app.current || '');
    price.appendChild(el('span', newCls, esc(newText)));
    info.appendChild(price);
    card.appendChild(info);
    // 卡片整体可点：用 <a> 直出链接（键盘 / 读屏 / 搜索引擎均可访问）；无独立页时退化为 div + click
    card.classList.add('card-click');
    if (!app.page) {
      card.addEventListener('click', function () {
        if (app.page) location.href = resolvePageUrl(app.page);
      });
    }
    return card;
  }

  function renderList(containerId, data, kind, emptyText) {
    var box = document.getElementById(containerId);
    if (!box) return;   // 非首页（关于/隐私/条款页）无列表容器，直接跳过
    box.innerHTML = '';
    if (!data || data.length === 0) {
      box.appendChild(el('div', 'empty', emptyText));
      return;
    }
    var grid = el('div', 'grid');
    var cards = [];
    data.forEach(function (a, i) {
      var c = appCard(a, kind);
      grid.appendChild(c);
      cards.push(c);
    });
    box.appendChild(grid);
    schedulePromoCards(grid, cards);
    // 列表中部按固定间隔插入「自家站点推荐卡」，取代原 In-feed 谷歌广告。
  }

  // ===== 内购限免（P2，已上线 main）=====
  // 数据源：data/iap-free-{region}.json（真·限免事件，付费→0 跳变，≤7 天窗口，已排除永久免费）
  var lastAppSaved = 0;   // 本体限免/特价的可省金额（load 时算好，loadIap 追加 IAP 部分）

  // 内购价值分（2026-12-29）：解决"内购推荐又少又一般"的排序问题。
  //   原价（归一到人民币，¥70 封顶 35 分） + 评分（3.5→5.0 线性 0~20）
  //   + 评分人数（对数，5000 人封顶 25 分） + 终身/永久买断属性（15 分）
  //   + 新鲜度（今天刚限免 6 分 / 2 天内 3 分）
  // 仅用于前端排序与分层，不改后端数据；US 按 7.2 汇率归一到人民币便于同口径比较。
  function iapPriceCny(s, region) {
    var v = parsePrice(s);
    if (!v) return 0;
    return region === 'us' ? v * 7.2 : v;
  }
  // 该 App 各免费内购中最高的原价（同时给出原始货币串用于展示，如 "¥128.00"）
  function iapOrig(it, region) {
    var best = { cny: 0, raw: '' };
    function consider(s) {
      var c = iapPriceCny(s, region);
      if (c > best.cny) best = { cny: c, raw: String(s || '') };
    }
    (it.iaps || []).forEach(function (x) { consider(x.last_paid_price); });
    if (!best.cny) consider(it.last_paid_price);
    return best;
  }
  function iapIsLifetime(it) {
    var names = (it.iaps && it.iaps.length) ? it.iaps.map(function (x) { return x.name || ''; }).join(' ')
      : (it.iap || '');
    if (/月订阅|年订阅|周订阅|monthly|annual|yearly|weekly|subscription/i.test(names)) return false;
    return /终身|永久|lifetime|forever|unlock all|解锁全部|买断/i.test(names);
  }
  function iapScore(it, region) {
    var orig = iapOrig(it, region).cny;
    var priceScore = Math.min(orig / 2, 35);
    var rating = it.rating || 0;
    var ratingScore = Math.max(0, Math.min((rating - 3.5) / 1.3, 1)) * 20;
    var rc = it.rating_count || 0;
    var countScore = Math.max(0, Math.min(Math.log(Math.max(rc, 1)) / Math.log(5000), 1)) * 25;
    var lifeScore = iapIsLifetime(it) ? 15 : 0;
    var days = (it.__days != null ? it.__days : 999);
    var freshScore = days === 0 ? 6 : (days <= 2 ? 3 : 0);
    return priceScore + ratingScore + countScore + lifeScore + freshScore;
  }
  // 精选门槛：评分 ≥4.3 且 ≥50 人评价，或原价 ≥¥50 且评分 ≥4.0
  function iapIsFeatured(it, region) {
    var orig = iapOrig(it, region).cny;
    var rating = it.rating || 0, rc = it.rating_count || 0;
    return (rating >= 4.3 && rc >= 50) || (orig >= 50 && rating >= 4.0);
  }
  // 同开发者交错排列：避免矩阵开发者（同一人名下十几款）连成一片霸屏
  function interleaveByDev(list) {
    var buckets = {}, order = [];
    list.forEach(function (it) {
      var d = it.dev || ('__' + it.app_id);
      if (!buckets[d]) { buckets[d] = []; order.push(d); }
      buckets[d].push(it);
    });
    var out = [], total = list.length;
    while (out.length < total) {
      for (var i = 0; i < order.length; i++) {
        if (buckets[order[i]].length) out.push(buckets[order[i]].shift());
      }
    }
    return out;
  }
  // 分层 + 排序：按价值分降序；精选里同开发者最多 2 款（多出的降入「更多」而非隐藏），
  // 「更多」里同开发者交错排列。
  function arrangeIap(list, region) {
    var feats = [], rest = [];
    list.forEach(function (it) {
      it.__score = iapScore(it, region);
      (iapIsFeatured(it, region) ? feats : rest).push(it);
    });
    function byScore(a, b) {
      return (b.__score - a.__score) || (a.__days - b.__days) ||
             ((b.rating || 0) - (a.rating || 0)) ||
             (a.app_name || '').localeCompare(b.app_name || '');
    }
    feats.sort(byScore);
    rest.sort(byScore);
    var capped = [], devCount = {};
    feats.forEach(function (it) {
      var d = it.dev || '';
      if (d && (devCount[d] || 0) >= 2) { rest.push(it); return; }
      if (d) devCount[d] = (devCount[d] || 0) + 1;
      capped.push(it);
    });
    rest.sort(byScore);
    return { featured: capped, more: interleaveByDev(rest) };
  }

  function iapCard(it, region, isEvent) {
    var dict = I18N[CURRENT_LANG];
    var storeUrl = it.url || ('https://apps.apple.com/' + region + '/app/id' + it.app_id);
    // 一个 App 可能同时有多个免费内购：优先用聚合后的 iaps 数组（来自 loadIap 按 app_id 分组），
    // 单内购（旧数据/外部直接调用）回退到 it.iap 自身字段。
    var iaps = (it.iaps && it.iaps.length) ? it.iaps :
      [{ name: it.iap, price: it.price, days_free: it.days_free, last_paid_price: it.last_paid_price,
         permanent_free: it.permanent_free, isEvent: it.__isEvent, since: it.since || it.free_since }];
    var card = el('a', 'card');
    if (it.page) {
      card.href = resolvePageUrl(it.page);   // 站内独立详情页（与本体限免卡片一致）
    } else {
      card.href = storeUrl;                  // 无独立页（无评分等）→ 回退 App Store 外链
      card.target = '_blank';
      card.rel = 'noopener';
    }
    card.setAttribute('aria-label', (it.app_name || '') + ' · ' + (iaps.map(function (x) { return x.name || ''; }).join(' / ') || '') + ' · ' + dict.card_store);
    if (it.icon) {
      var img = el('img');
      img.src = it.icon;
      img.alt = it.app_name || 'app';
      img.loading = 'lazy';
      img.onerror = function () {           // 图标加载失败 → 退回 📱 占位（与本体卡片一致）
        var d = el('div', 'iap-ico', '📱');
        if (img.parentNode) img.parentNode.replaceChild(d, img);
      };
      card.appendChild(img);
    } else {
      card.appendChild(el('div', 'iap-ico', '📱'));
    }
    var info = el('div', 'info');
    var nameRow = el('div', 'name-row');
    nameRow.appendChild(el('span', 'name', esc(it.app_name || '—')));
    var hasNew = iaps.some(function (x) { return x.isEvent && x.days_free === 0; });
    if (hasNew) nameRow.appendChild(el('span', 'new-badge', esc(dict.badge_new)));
    if (it.__past) nameRow.appendChild(el('span', 'past-badge', esc(dict.iap_past_ended)));
    info.appendChild(nameRow);
    info.appendChild(el('div', 'dev', esc(it.dev || '')));            // 开发者
    if (it.genre) info.appendChild(el('div', 'genre', esc(it.genre)));  // 分类标签
    if (it.rating && it.rating > 0) {
      var ratingRow = el('div', 'rating');
      ratingRow.appendChild(el('span', null, '★ ' + (Math.round(it.rating * 10) / 10).toFixed(1)));
      if (it.rating_count > 0) {
        // 评分人数：借鉴 App Store 展示习惯（≥1 万显示「1.2万」），帮助判断是不是刷评小号
        var rc = it.rating_count;
        var rcTxt = (CURRENT_LANG === 'zh')
          ? (rc >= 10000 ? (Math.round(rc / 1000) / 10).toFixed(1).replace(/\.0$/, '') + '万' : String(rc))
          : (rc >= 1000 ? (Math.round(rc / 100) / 10).toFixed(1).replace(/\.0$/, '') + 'k' : String(rc));
        ratingRow.appendChild(el('span', 'reviews', rcTxt + ' ' + dict.iap_reviews));
      }
      // 立省金额：一眼看出这次内购能省多少钱（原价取该 App 免费内购里最高的一个）
      var origSaved = iapOrig(it, region).raw;
      if (origSaved) {
        ratingRow.appendChild(el('span', 'save-badge',
          dict.iap_save + ' ' + origSaved.replace(/\.00$/, '')));
      }
      info.appendChild(ratingRow);
    } else {
      info.appendChild(el('div', 'rating norate', esc(dict.no_rating)));
    }
    // 本体价格（可 0=免费 或非 0）：与内购限免并列展示，让「内购限免板块」同时呈现 App 本体价与内购限免
    if (it.app_price) {
      info.appendChild(el('div', 'app-price', esc(dict.iap_app_price + ' ' + it.app_price)));
    }
    // 末行：列出该 App 的免费内购项（同一 App 多个内购合并到一张卡，不再重复成多张卡）
    var metaBox = el('div', 'iap-meta');
    iaps.forEach(function (x) {
      var line;
      if (it.__past) {
        line = esc(x.name || '') + ' · ' + dict.iap_past_ended;
      } else if (x.isEvent && x.days_free != null) {
        // 原价已由评分行的「省 ¥X」徽章展示，这里不再重复，避免长名称把行尾截断
        line = esc(x.name || '') + ' · ' +
          (x.days_free === 0 ? dict.iap_today :
            dict.iap_days + ' ' + x.days_free + ' ' + (CURRENT_LANG === 'en' ? 'days' : '天'));
      } else {
        line = esc(x.name || '') + (x.permanent_free ? (' · ' + dict.iap_perm_tag) : (' · ' + dict.iap_cur_free));
      }
      metaBox.appendChild(el('div', 'iap-line', line));
    });
    info.appendChild(metaBox);
    card.appendChild(info);
    return card;
  }

  // 按 app_id 聚合：同一 App 的多个免费内购合并成「一张卡 + 它的多个内购」，
  // 而不是逐内购渲染成重复卡片（修复 7 Minute Workout 之类一个 App 多内购限免被拆成 N 张卡）。
  // 当期事件与近 30 天归档共用，保证卡片形态一致。
  function groupIapItems(feed) {
    var iapMap = {}, iapOrder = [];
    feed.forEach(function (it) {
      var aid = it.app_id;
      if (!iapMap[aid]) { iapMap[aid] = { app: it, iaps: [], _days: 999, _evt: false }; iapOrder.push(aid); }
      var g = iapMap[aid];
      g.iaps.push({
        name: it.iap, price: it.price, days_free: it.days_free,
        last_paid_price: it.last_paid_price, permanent_free: it.permanent_free,
        isEvent: it.__isEvent, since: it.since || it.free_since
      });
      if (it.__days != null && it.__days < g._days) g._days = it.__days;
      if (it.__isEvent) g._evt = true;
    });
    return iapOrder.map(function (aid) {
      var g = iapMap[aid], rep = g.app;
      rep.iaps = g.iaps;
      rep.__days = g._days;        // 取该 App 最新内购的状态天，用于排序（NEW 优先）
      rep.__isEvent = g._evt;      // 任一内购是限免事件 → 卡片角标
      return rep;
    });
  }

  function loadIap(region) {
    var dict = I18N[CURRENT_LANG];
    var box = document.getElementById('iapFreeList');
    if (!box) return;   // 非首页无容器则跳过
    var fUrl = resolvePageUrl('data/iap-free-' + region + '.json');
    var aUrl = resolvePageUrl('data/iap-archive-' + region + '.json');
    function getJson(url) {
      return fetch(url, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    }
    Promise.all([getJson(fUrl), getJson(aUrl)]).then(function (res) {
      var evData = res[0], archData = res[1];
      // 近 30 天归档：仅供「往期精选（已结束）」档，不混进当期 7 天事件统计
      var archItems = ((archData && archData.items) || []).filter(function (e) { return e.rating > 0; });
      archItems.forEach(function (it) { it.__past = true; });
      currentData.iapArchive = groupIapItems(archItems);

      if (!evData) {
        box.innerHTML = ''; box.appendChild(el('div', 'empty', dict.iap_nodata));
        var si0 = document.getElementById('statIap'); if (si0) si0.textContent = '0';
        var ss0 = document.getElementById('statSaved');
        if (ss0) ss0.textContent = formatMoney(region, lastAppSaved);   // 无 IAP 数据 → 回退本体金额
        currentData.iap = [];
        iapNoData = true;
        iapLoaded = true;
        renderIapFiltered();
        return;
      }
      // 只展示 7 天窗口内的「付费→0」限免事件（采集器 FREE_WINDOW=7 已过滤）。
      // 2026-12-24 A 修复：不再合并 iap-current-free 的非永久条目——窗口外条目
      // 本就全是过期/长期免费的僵尸（且 since 曾是每日刷新的 last_date，会被算成
      // 0 天排到最前），导致板块被 27~49 天的老面孔占满、新事件被挤下去。
      var feed = (evData.events || []).filter(function (e) { return e.rating > 0; });
      // 标记为限免事件（卡片角标）；已免费天数直接用 days_free（0 = 今天刚限免）
      feed.forEach(function (it) {
        it.__isEvent = true;
        it.__days = (it.days_free != null ? it.days_free : 999);
      });
      feed.sort(function (a, b) {
        return a.__days - b.__days || (b.rating || 0) - (a.rating || 0) ||
               (a.app_name || '').localeCompare(b.app_name || '');
      });
      var grouped = groupIapItems(feed);
      currentData.iap = grouped;
      iapNoData = false;
      iapLoaded = true;
      // 内购原价计入「今日可省」（基于全量 grouped，遍历每个 App 的多个内购累加；不随搜索变化）
      var iapSaved = 0;
      grouped.forEach(function (it) {
        (it.iaps || []).forEach(function (x) {
          if (x.last_paid_price) { var p = parsePrice(x.last_paid_price); if (p) iapSaved += p; }
        });
      });
      var ss = document.getElementById('statSaved');
      if (ss) ss.textContent = formatMoney(region, lastAppSaved + iapSaved);
      // 渲染交给 renderIapFiltered：统一应用当前的搜索/分类筛选（与本体/特价列表行为一致）
      renderIapFiltered();
    });
  }

  // 内购限免列表的筛选（搜索 + 分类）：与 filterApps 行为一致，避免搜索时内购区不跟着过滤
  function filterIap(list) {
    if (!list || !list.length) return [];
    var q = state.search.trim().toLowerCase();
    return list.filter(function (it) {
      if (state.genre && it.genre !== state.genre) return false;
      if (q) {
        var iapHay = (it.iaps ? it.iaps.map(function (x) { return x.name || ''; }).join(' ') : (it.iap || ''));
        var hay = ((it.app_name || '') + ' ' + (it.dev || '') + ' ' + (it.genre || '') + ' ' + iapHay).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  // 按当前筛选渲染内购限免列表（搜索/分类变化时由 renderFiltered 调用；数据加载完成由 loadIap 调用）
  function renderIapFiltered() {
    var box = document.getElementById('iapFreeList');
    if (!box) return;                       // 非首页无容器则跳过
    var bestLink = document.getElementById('iapBestLink');
    if (bestLink) bestLink.href = 'iap-best-' + getRegion() + '.html';
    if (!iapLoaded) return;                 // 数据尚未加载，保留「加载中…」，避免闪烁
    var dict = I18N[CURRENT_LANG];
    var region = getRegion();
    var feed = filterIap(currentData.iap);
    var activeIds = {};
    feed.forEach(function (it) { activeIds[it.app_id] = true; });
    // 往期精选：近 30 天归档里符合精选口径、且不在当期 7 天事件中的高价值条目。
    // 明确标「已结束」，仅用于补内容厚度，不混入当期统计与「今日可省」。
    var past = filterIap(currentData.iapArchive || []).filter(function (it) {
      return !activeIds[it.app_id] && iapIsFeatured(it, region);
    });
    var pastTop = arrangeIap(past, region).featured.slice(0, 6);
    var countEl = document.getElementById('iapFreeCount');
    if (countEl) countEl.textContent = feed.length;
    var si = document.getElementById('statIap');   // 统计条「内购限免」格同步筛选后条数
    if (si) si.textContent = feed.length;
    box.innerHTML = '';
    if (feed.length === 0 && pastTop.length === 0) {
      // 区分「该区真没有任何内购数据」与「被当前筛选过滤空」：前者提示累积中，后者提示无匹配
      box.appendChild(el('div', 'empty',
        (currentData.iap.length === 0 && (currentData.iapArchive || []).length === 0)
          ? dict.iap_empty : dict.filter_empty));
      return;
    }
    // 2026-12-29：价值分层 —— 精选（高评分/高人数/高价值买断）+ 更多（其余达标项），
    // 各档内部按价值分排序；同开发者限流防止矩阵开发者刷屏。
    var tiers = arrangeIap(feed.slice(), region);
    function renderTier(title, list, showTitle) {
      if (!list.length) return;
      if (showTitle) {
        var head = el('div', 'iap-tier');
        head.appendChild(el('span', null, title));
        head.appendChild(el('span', 'tier-count', String(list.length)));
        box.appendChild(head);
      }
      var grid = el('div', 'grid');
      var cards = [];
      list.forEach(function (it) {
        var c = iapCard(it, region, it.__isEvent);
        grid.appendChild(c);
        cards.push(c);
      });
      box.appendChild(grid);
      schedulePromoCards(grid, cards);
    }
    if (tiers.featured.length) {
      renderTier(dict.iap_featured, tiers.featured, true);
      renderTier(dict.iap_more, tiers.more, tiers.more.length > 0);
    } else {
      // 没有够格进精选的：不硬分档，整块用「全部内购限免」呈现
      renderTier(dict.iap_all, tiers.more, false);
    }
    // 往期精选（已结束）：补内容厚度，明确与当期 7 天事件分区并标注「已结束」
    if (pastTop.length) {
      var pHead = el('div', 'iap-tier past-tier');
      pHead.appendChild(el('span', null, dict.iap_past_featured));
      pHead.appendChild(el('span', 'tier-count', String(past.length)));
      var moreLink = el('a', 'tier-more-link', dict.iap_past_more);
      moreLink.href = 'iap-best-' + region + '.html';
      pHead.appendChild(moreLink);
      box.appendChild(pHead);
      box.appendChild(el('div', 'iap-past-hint', dict.iap_past_hint));
      var pGrid = el('div', 'grid');
      pastTop.forEach(function (it) {
        pGrid.appendChild(iapCard(it, region, false));
      });
      box.appendChild(pGrid);
    }
  }

  // 注：列表中部已改由固定间隔插入「自家站点推荐卡」（见 schedulePromoCards / PROMO_INTERVAL），不再嵌谷歌广告。

  // ===== 筛选 =====
  // 计算条目已处于当前状态（限免/现价）的天数：series 为每日末价序列（旧→新，末位=今天）。
  // 限免数末尾连续 0 的个数；特价数末尾连续等于现价的个数。1 = 今天刚触发（NEW），越大越旧。
  function stateDays(a) {
    var s = a.series || [];
    if (!s.length) return a.is_new ? 1 : 999;   // 无历史数据：新条目当 1 天，其余排末尾
    var cur = a.type === 'free' ? 0 : (parsePrice(a.current) || 0);
    var n = 0;
    for (var i = s.length - 1; i >= 0; i--) {
      var v = s[i] || 0;
      if (Math.abs(v - cur) < 0.005) n++; else break;
    }
    return Math.max(n, 1);
  }

  // 列表排序：NEW（今天刚触发）最先，其余按已持续天数从新到旧，再按评分
  function sortApps(list) {
    return (list || []).slice().sort(function (a, b) {
      return (b.is_new ? 1 : 0) - (a.is_new ? 1 : 0) ||
             stateDays(a) - stateDays(b) ||
             (b.rating || 0) - (a.rating || 0) ||
             (a.name || '').localeCompare(b.name || '');
    });
  }

  function filterApps(list) {
    if (!list || !list.length) return [];
    var q = state.search.trim().toLowerCase();
    return list.filter(function (a) {
      if (state.genre && a.genre !== state.genre) return false;
      if (q) {
        var hay = ((a.name || '') + ' ' + (a.dev || '') + ' ' + (a.genre || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function fillGenres() {
    var sel = document.getElementById('genreFilter');
    if (!sel) return;
    var set = {};
    currentData.free.concat(currentData.deals).forEach(function (a) { if (a.genre) set[a.genre] = 1; });
    var genres = Object.keys(set).sort();
    var keep = sel.querySelector('option[value=""]');
    sel.innerHTML = '';
    if (keep) sel.appendChild(keep);
    genres.forEach(function (g) {
      var o = el('option', null, esc(genreLabel(g)));
      o.value = g;
      sel.appendChild(o);
    });
    if (state.genre && !set[state.genre]) state.genre = ''; // 当前区无此分类则重置
    sel.value = state.genre;
  }

  function renderFiltered() {
    var dict = I18N[CURRENT_LANG];
    var free = sortApps(filterApps(currentData.free));
    var deals = sortApps(filterApps(currentData.deals));
    var freeEmpty = currentData.free.length === 0 ? dict.free_empty : dict.filter_empty;
    var dealEmpty = currentData.deals.length === 0 ? dict.deal_empty : dict.filter_empty;
    renderList('freeList', free, 'free', freeEmpty);
    renderList('dealList', deals, 'deal', dealEmpty);
    renderIapFiltered();   // 内购限免同步受搜索/分类筛选影响（与本体、特价列表一致）
  }

  function showError(region) {
    var dict = I18N[CURRENT_LANG];
    ['freeList', 'dealList'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.innerHTML = '<div class="empty">' + esc(dict.err_box) + '</div>';
    });
    var dl = document.getElementById('dateLine');
    if (dl) dl.textContent = dict.err_line;
    var sf = document.getElementById('statFree'); if (sf) sf.textContent = '0';
    var sd = document.getElementById('statDeal'); if (sd) sd.textContent = '0';
    var si = document.getElementById('statIap'); if (si) si.textContent = '0';
    var ss = document.getElementById('statSaved'); if (ss) ss.textContent = formatMoney(region || 'cn', 0);
  }

  function load(region) {
    var meta = REGIONS[region];
    if (!meta) region = 'cn', meta = REGIONS.cn;

    var dict = I18N[CURRENT_LANG];
    var btns = document.querySelectorAll('#regionSwitch .region-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-region') === region;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    fetch(resolvePageUrl(meta.file), { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (d) {
        var dl = document.getElementById('dateLine');
        if (dl) {
          var stamp = d.generated_at ? fmtBjTime(d.generated_at) : (d.date || '—');
          dl.textContent = dict.date_prefix + stamp;
        }
        var free = d.freebies || [];
        var deals = d.deals || [];
        currentData.free = free;
        currentData.deals = deals;
        var fc = document.getElementById('freeCount'); if (fc) fc.textContent = free.length;
        var dc = document.getElementById('dealCount'); if (dc) dc.textContent = deals.length;
        // 统计条：限免/特价条数 + 今日可省总额（限免按原价计，特价按差额计）
        var sf = document.getElementById('statFree'); if (sf) sf.textContent = free.length;
        var sd = document.getElementById('statDeal'); if (sd) sd.textContent = deals.length;
        var saved = 0;
        free.forEach(function (a) { var p = parsePrice(a.normal); if (p) saved += p; });
        deals.forEach(function (a) {
          var anc = parsePrice(a.normal), cur = parsePrice(a.current);
          if (anc != null && cur != null) saved += (anc - cur);
          else if (anc != null) saved += anc;
        });
        lastAppSaved = saved;   // 本体部分可省金额（IAP 数据到账后在此基础上累加，见 loadIap）
        var ss = document.getElementById('statSaved'); if (ss) ss.textContent = formatMoney(region, saved);
        fillGenres();
        renderFiltered();
        loadIap(region);   // 内购限免：双区切换联动
        // 推荐区块兜底渲染
        if (detailApp) {
          var ex = document.getElementById('dtExtra');
          if (ex && !ex.querySelector('.dt-related')) renderRecommend(detailApp, ex);
        }
      })
      .catch(function () { showError(region); });
  }

  function bindControls() {
    var langBtn = document.getElementById('langBtn');
    if (langBtn) langBtn.addEventListener('click', function () {
      var next = (CURRENT_LANG === 'en') ? 'zh' : 'en';
      lsSet(LANG_KEY, next);
      applyLang(next);
      // 独立页模式：语言切换后重渲染详情（文案随语言变）
      if (window.__APP__ && document.getElementById('detailBody')) {
        renderDetail(window.__APP__, document.getElementById('detailBody'), null);
        return;
      }
      load(getRegion());
    });
    var themeBtn = document.getElementById('themeBtn');
    if (themeBtn) themeBtn.addEventListener('click', function () {
      var next = isDarkNow() ? 'light' : 'dark';
      lsSet(THEME_KEY, next);
      applyTheme(next);
    });

    var rb = document.querySelectorAll('#regionSwitch .region-btn');
    for (var i = 0; i < rb.length; i++) {
      rb[i].addEventListener('click', function () {
        var r = this.getAttribute('data-region');
        if (r === getRegion()) return;
        lsSet(REGION_KEY, r);
        load(r);
      });
    }

    // 搜索 + 分类筛选（纯前端过滤已加载数据，不发网请求）
    var si = document.getElementById('searchInput');
    if (si) {
      var runFilter = debounce(function () { renderFiltered(); }, 160);
      si.addEventListener('input', function () {
        state.search = this.value;
        runFilter();
      });
    }
    var gf = document.getElementById('genreFilter');
    if (gf) gf.addEventListener('change', function () {
      state.genre = this.value;
      renderFiltered();
    });

    // 搜索图标 → 弹出搜索/分类面板（图标位于语言胶囊前）
    var searchTrigger = document.getElementById('searchTrigger');
    var searchPop = document.getElementById('searchPop');
    if (searchTrigger && searchPop) {
      searchTrigger.addEventListener('click', function (e) {
        e.stopPropagation();
        if (searchPop.hasAttribute('hidden')) {
          searchPop.removeAttribute('hidden');
          searchTrigger.setAttribute('aria-expanded', 'true');
          var si = document.getElementById('searchInput');
          if (si) si.focus();
        } else {
          searchPop.setAttribute('hidden', '');
          searchTrigger.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('click', function (e) {
        if (!searchPop.hasAttribute('hidden') && e.target !== searchTrigger && !searchPop.contains(e.target)) {
          searchPop.setAttribute('hidden', '');
          searchTrigger.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !searchPop.hasAttribute('hidden')) {
          searchPop.setAttribute('hidden', '');
          searchTrigger.setAttribute('aria-expanded', 'false');
          searchTrigger.focus();
        }
      });
    }

    // 点击站名「苹果限免雷达」：首页=刷新数据；关于页=回首页
    var logo = document.getElementById('logoHome');
    if (logo) logo.addEventListener('click', function () {
      if (!document.getElementById('freeList')) {
        location.href = resolvePageUrl('index.html');
        return;
      }
      var dict = I18N[CURRENT_LANG];
      var dl = document.getElementById('dateLine');
      if (dl) dl.textContent = dict.loading;
      ['freeList', 'dealList'].forEach(function (id) {
        var b = document.getElementById(id);
        if (b) b.innerHTML = '<div class="loading">' + dict.loading + '</div>';
      });
      load(getRegion());
    });
  }

  function getRegion() {
    var saved = lsGet(REGION_KEY);
    if (saved && REGIONS[saved]) return saved;
    return 'cn';
  }

  // 站点品牌：按域名 + 语言区分（同仓库部署到 limzero / nickyam 两套域名）
  function brandName() {
    var h = location.hostname;
    var en = CURRENT_LANG === 'en';
    if (h.indexOf('limzero') >= 0) return en ? 'Lim Freebies' : '极零限免';
    if (h.indexOf('nickyam') >= 0) return en ? 'Yam Freebies' : '涯木限免';
    // 本地预览（localhost/127.0.0.1）按主镜像品牌显示，预览即所见即所得
    if (h === 'localhost' || h === '127.0.0.1' || h === '') return en ? 'Lim Freebies' : '极零限免';
    return en ? 'Apple Freebie Radar' : '苹果限免雷达';
  }
  var lastBrand = null;

  // 把 ISO 时间戳（UTC，如 "2026-11-29T10:59:45Z"）转成北京时间 "MM-DD HH:mm" 显示（2026-11-30 审计 P2）
  function fmtBjTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      var bj = new Date(d.getTime() + 8 * 3600 * 1000);   // UTC+8，与后端 bj_today 口径一致
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return (bj.getUTCMonth() + 1) + '-' + p(bj.getUTCDate()) + ' ' + p(bj.getUTCHours()) + ':' + p(bj.getUTCMinutes());
    } catch (e) { return iso; }
  }

  // 把品牌名写进可见文案 + SEO 元信息（按当前域名自动取值，兼容首页/关于页）
  function applyBrand() {
    var name = brandName();
    function swap(s) {
      if (!s) return s;
      if (lastBrand) s = s.split(lastBrand).join(name);
      return s.split('苹果限免雷达').join(name).split('Apple Freebie Radar').join(name);
    }
    var logo = document.getElementById('siteLogo');
    if (logo) logo.textContent = name;
    var fs = document.getElementById('footerSiteName');
    if (fs) fs.textContent = name;
    document.title = swap(document.title || '');
    ['og:site_name', 'og:title', 'twitter:title', 'og:description', 'twitter:description', 'description'].forEach(function (key) {
      var m = document.querySelector('meta[property="' + key + '"]') ||
              document.querySelector('meta[name="' + key + '"]');
      if (!m) return;
      m.setAttribute('content', swap(m.getAttribute('content') || ''));
    });
    // canonical / og:url / JSON-LD url 不再按访问域名覆盖（2026-11-30 审计 P0-3 / P1-6）：
    // 保持 HTML 硬编码的 appstore.limzero.com 主域名 canonical（双域名镜像收敛权重，
    // 避免各自声明 canonical 造成重复内容）；详情页 JSON-LD 的 url 保留 App Store 外链
    // （generate.py 内联），不再被本站详情页 URL 顶掉。
    // 正文里带品牌名的 data-i18n 节点（页脚版权、hero 文案等）也要按域名替换，
    // logo / 标题 / 页脚名之外的地方不能漏（#8 把这部分从 applyLang 收拢到此处）
    var inodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < inodes.length; i++) {
      inodes[i].innerHTML = swap(inodes[i].innerHTML || '');
    }
      try {
        var ld = document.querySelector('script[type="application/ld+json"]');
        if (ld) {
          var o = JSON.parse(ld.textContent);
          // 独立页的 JSON-LD 是 App 级 SoftwareApplication，不能被站点品牌覆盖
          if (!window.__APP__ && o.name) o.name = name;
          ld.textContent = JSON.stringify(o);
        }
      } catch (e) {}
    lastBrand = name;
  }

  // ===== 应用详情浮层 =====
  var detailSetup = false;
  function curSym(region) { return region === 'us' ? '$' : '¥'; }
  function fmtCur(currency, price) {
    if (price == null) return '—';
    if (price === 0) return I18N[CURRENT_LANG].card_free_price;
    var sym = currency === 'USD' ? '$' : (currency === 'CNY' ? '¥' : (currency || ''));
    return sym + (Math.round(price * 100) / 100).toFixed(2);
  }
  function fmtSize(bytes) {
    if (!bytes) return '';
    var mb = bytes / (1024 * 1024);
    return mb >= 1024 ? (mb / 1024).toFixed(2) + ' GB' : mb.toFixed(1) + ' MB';
  }

  var jsonpSeq = 0;
  // 查询 App Store 实时信息
  // 返回：结果对象 / 'NOT_IN_STORE' / null
  function fetchLookup(id, country) {
    return new Promise(function (resolve) {
      var lang = country === 'cn' ? 'zh_cn' : 'en_us';
      var cb = 'dtCbp' + (++jsonpSeq) + '_' + Date.now();
      var url = 'https://itunes.apple.com/lookup?id=' + encodeURIComponent(id) +
                '&country=' + country + '&entity=software&lang=' + lang + '&callback=' + cb;
      var script = document.createElement('script');
      var done = false;
      function cleanup() {
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      window[cb] = function (data) {
        done = true;
        cleanup();
        var r = (data && data.results && data.results.length) ? data.results[0] : null;
        resolve(r || 'NOT_IN_STORE');
      };
      script.onerror = function () { if (!done) { done = true; cleanup(); resolve(null); } };
      setTimeout(function () { if (!done) { done = true; cleanup(); resolve(null); } }, 8000);
      script.src = url;
      document.head.appendChild(script);
    });
  }

  // 价格历史大图：每个节点标价格（上方）+ 日期（下方旋转，避免多节点重叠），
  // 最低价节点高亮（实心大点 + 彩色加粗价格），渐变面积 + 底部轴线。
  // viewBox 固定 760x240、等比缩放（不再 preserveAspectRatio="none" 拉伸文字）；
  // 窄屏由 .pc-wrap 提供横向滚动，保证每个日期/价格都可读。
  function priceChart(phistory, kind, region) {
    if (!phistory || phistory.length < 2) return '';
    var W = 760, H = 240, padL = 26, padR = 26, padT = 20, padB = 58;
    var pts = phistory.map(function (x) { return x.p; });
    var min = Math.min.apply(null, pts), max = Math.max.apply(null, pts);
    var range = (max - min) || 1;
    var color = kind === 'free' ? '#34c759' : '#ff9f0a';
    var sym = curSym(region);
    var n = phistory.length;
    function fmt(v) { return sym + (Math.round(v * 100) / 100); }
    function xy(i, v) {
      var x = padL + (W - padL - padR) * (i / (n - 1));
      var y = (H - padB) - (H - padT - padB) * ((v - min) / range);
      return [x, y];
    }
    var line = phistory.map(function (x, i) { var p = xy(i, x.p); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var area = 'M' + padL + ',' + (H - padB) + ' L' + line.split(' ').join(' L') + ' L' + (W - padR) + ',' + (H - padB) + ' Z';
    var minIdx = pts.indexOf(min);
    var axisY = H - padB;
    var s = '<svg class="pc-chart" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    s += '<defs><linearGradient id="pcg" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + color + '" stop-opacity="0.16"/>' +
      '<stop offset="1" stop-color="' + color + '" stop-opacity="0.02"/></linearGradient></defs>';
    s += '<line x1="' + padL + '" y1="' + axisY + '" x2="' + (W - padR) + '" y2="' + axisY + '" stroke="var(--border)" stroke-width="1"/>';
    s += '<path d="' + area + '" fill="url(#pcg)"/>';
    s += '<polyline points="' + line + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    for (var i = 0; i < n; i++) {
      var p = xy(i, pts[i]);
      var cx = p[0].toFixed(1), cy = p[1].toFixed(1);
      var isMin = i === minIdx;
      // 圆点：最低价实心放大，其余空心
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (isMin ? 4.5 : 3) + '" fill="' + (isMin ? color : 'var(--surface)') + '" stroke="' + color + '" stroke-width="' + (isMin ? 2 : 1.5) + '"/>';
      // 价格：节点上方，白描边光晕保证压在面积上也可读
      s += '<text x="' + cx + '" y="' + (p[1] - 9).toFixed(1) + '" font-size="11" font-weight="' + (isMin ? '700' : '600') + '" fill="' + (isMin ? color : 'var(--ink)') + '" text-anchor="middle" style="paint-order:stroke" stroke="var(--surface)" stroke-width="3" stroke-linejoin="round">' + fmt(pts[i]) + '</text>';
      // 日期：轴下旋转 52°，text-anchor=end 让文字末端对准节点
      var d = phistory[i].d.slice(5);
      var dy = axisY + 14;
      s += '<text x="' + cx + '" y="' + dy + '" font-size="10" fill="var(--muted)" text-anchor="end" transform="rotate(-52 ' + cx + ' ' + dy + ')">' + d + '</text>';
    }
    s += '</svg>';
    return s;
  }

  // 同时期的其他限免：当区当前清单里除本 App 外的限免/特价（新触发优先、评分次之），
  // 复用首页同款卡片（自带跳独立页点击）
  function samePeriodHTML(app) {
    var dict = I18N[CURRENT_LANG];
    var pool = currentData.free.concat(currentData.deals).filter(function (a) {
      return a.id !== app.id;
    });
    if (!pool.length) return { html: '', items: [] };
    pool.sort(function (x, y) {
      return (y.is_new ? 1 : 0) - (x.is_new ? 1 : 0) || (y.rating || 0) - (x.rating || 0);
    });
    pool = pool.slice(0, 18);   // 交由 renderRecommend 随机抽 6（若这里就截到 6，洗牌后仍是同一批）
    return { html: '<div class="dt-related dt-period"><h3>' + esc(dict.dt_same_period) + '</h3><div class="grid" id="dtSameGrid"></div></div>', items: pool };
  }

  // 固定广告位 HTML 构造（仅用于顶部/头部手动位 7735913921）。
  // 说明：innerHTML 插入的 <script> 不会自动执行，所以这里只输出 <ins>，
  // 由 renderDetail 在插入 DOM 后手动 push 一次触发广告请求。
  // 其余广告位（列表中部、独立页尾部等）已交由 Auto Ads 页面级自动广告托管。
  function adSlotHTML(slot, cls) {
    return '<div class="ad-slot ' + (cls || 'dt-ad') + '">' +
      '<ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-7114121088728794" ' +
      'data-ad-slot="' + slot + '" data-ad-format="auto" data-full-width-responsive="true"></ins>' +
      '</div>';
  }
  function pushAd(container, cls) {
    var ins = container.querySelector('.' + cls + ' ins.adsbygoogle');
    if (ins) {
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); }
      catch (e) { /* 广告脚本未就绪时静默跳过，不影响正文 */ }
    }
  }

  // ===== 自家站点推荐卡（取代原 In-feed 信息流广告位）=====
  // 原 In-feed 谷歌广告位（卡片网格每 10 张插 1 张）改为推荐自家站点，
  // 既保留原页面节奏，又把流量导回自有资产。
  // 推荐卡片
  // 顺序即轮播顺序：按 PROMO_INTERVAL 依次取用，加/删条目直接改这个数组即可。
  var PROMO_ITEMS = [
    {
      icon: '🤖',
      title: '凌零集 · 免费 AI 资源导航',
      desc: '150+ 官方原生免费 AI 工具与学习资源，一站直达。',
      url: 'https://ai.limzero.com',
      tag: '本站推荐'
    },
    {
      icon: '📺',
      title: 'LibreTV · 免费在线视频',
      desc: '多源视频搜索与在线观看，无需注册、无广告。',
      url: 'https://tv.nickyam.com',
      tag: '本站推荐'
    },
    {
      icon: '🍎',
      title: '美区 Apple ID 指南',
      desc: '想装美区限免 App？先备一个美区 Apple ID。',
      url: 'https://nickyam.com/apple/',
      tag: '实用教程'
    },
    {
      icon: '✍️',
      title: '极限零点 · 实用软件与技术教程',
      desc: 'WordPress、开发者工具与日常神器推荐。',
      url: 'https://www.limzero.com',
      tag: '本站推荐'
    }
  ];
  var PROMO_INTERVAL = 18;   // 每 18 张内容卡插 1 张推荐卡（10→18 是为降低自家推荐卡的密度：自家卡比广告块显眼）

  function buildPromoCard(item) {
    var card = el('a', 'card promo-card');
    card.href = item.url;
    card.target = '_blank';
    card.rel = 'noopener';
    card.setAttribute('aria-label', item.title);
    var badge = el('div', 'promo-badge', esc(item.tag || '本站推荐'));
    var row = el('div', 'promo-row');
    var icon = el('div', 'promo-ico', item.icon || '🔗');
    var info = el('div', 'info');
    info.appendChild(el('div', 'promo-title', esc(item.title)));
    info.appendChild(el('div', 'promo-desc', esc(item.desc || '')));
    info.appendChild(el('div', 'promo-url', esc(item.url.replace(/^https?:\/\//, '')) + ' →'));
    row.appendChild(icon);
    row.appendChild(info);
    card.appendChild(badge);
    card.appendChild(row);
    return card;
  }

  // 按固定间隔把推荐卡插入网格：复用原 In-feed 的锚点节奏（每 PROMO_INTERVAL 张内容卡前插 1 张），
  // 按 PROMO_ITEMS 顺序轮播。
  function schedulePromoCards(grid, cards) {
    if (PROMO_INTERVAL <= 0 || !cards.length) return;
    var k = 0;
    for (var i = 0; i < cards.length; i++) {
      if (i > 0 && i % PROMO_INTERVAL === 0) {
        var item = PROMO_ITEMS[k % PROMO_ITEMS.length];
        k++;
        grid.insertBefore(buildPromoCard(item), cards[i]);
      }
    }
  }

  // 「同时期的其他限免」区块（独立页最底部）。
  // 独立页渲染时数据到达顺序不固定；
  // 若详情先到，currentData 还是空的，这里就会渲染出空区块。
  // 因此 load() 拿到数据后会再调一次本函数补渲染（内部先清掉旧区块，不会重复）。
  // 独立页尾部广告位已交由 Auto Ads 托管，本函数不再插入手动广告。
  var detailApp = null;   // 当前独立页正在展示的 App
  function renderRecommend(app, extra) {
    if (!app || !extra) return;
    // 同一页生命周期内只随机一次并缓存：
    // 每次重新洗牌会导致推荐列表跳动。
    var picked = app.__relPicked;
    if (!picked) {
      var items;
      if (app.rel && app.rel.length) {
        items = app.rel.slice();   // 使用已内联的推荐数据
      } else {
        items = samePeriodHTML(app).items;
      }
      // 随机洗牌后取前 6：避免每个详情页都显示同一批固定推荐（用户反馈"固定不合理"），
      // 每次访问都随机，但始终来自同区同期的限免/特价池，保持相关性。
      for (var i = items.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = items[i]; items[i] = items[j]; items[j] = t;
      }
      picked = items.slice(0, 6);
      if (picked.length) app.__relPicked = picked;
    }
    // 池子为空（多为 IAP 页：详情先于列表数据返回）时**一根 DOM 都不插**。
    // 否则会留下一个空的 .dt-related，而 load() 的补渲染以「已有 .dt-related」
    // 为跳过条件 → 那个空块永远填不上（IAP 独立页底部没有推荐的根因）。
    if (!picked || !picked.length) return;
    var box = document.createElement('div');
    box.innerHTML = '<div class="dt-related dt-period"><h3>' + esc(I18N[CURRENT_LANG].dt_same_period) +
      '</h3><div class="grid" id="dtSameGrid"></div></div>';
    var olds = extra.querySelectorAll('.dt-related');
    for (var k = 0; k < olds.length; k++) extra.removeChild(olds[k]);
    while (box.firstChild) extra.appendChild(box.firstChild);
    // 独立页尾部广告位已交由 Auto Ads 托管，不再手动插入。
    var sg = extra.querySelector('#dtSameGrid');
    if (sg) picked.forEach(function (a) { sg.appendChild(appCard(a, a.type === 'deal' ? 'deal' : 'free')); });
  }

  // 渲染详情内容（独立详情页；panel 为空表示独立页模式）
  function renderDetail(app, body, panel) {
    var dict = I18N[CURRENT_LANG];
    if (!body) return;
    if (!panel) detailApp = app;   // 独立页模式：记住当前 App，供 load() 补渲染推荐区块

    // 基础信息（价格随后更新）
    var ratingStr = (app.rating && app.rating > 0) ? ('★ ' + (Math.round(app.rating * 10) / 10).toFixed(1)) : '';
    var genreHref = app.genre ? resolvePageUrl('index.html?genre=' + encodeURIComponent(app.genre) + '&region=' + esc(app.region || 'cn')) : '';
    var isIapPage = app.type === 'iap';   // IAP 限免详情页：头部「免费」指内购而非 App 本体
    var base = '<div class="dt-head">' +
      (app.icon ? '<img class="dt-icon" src="' + esc(app.icon) + '" alt="' + esc(app.name || '') + '"/>' : '<div class="dt-icon dt-ic">📱</div>') +
      '<div class="dt-hinfo"><' + (panel ? 'h2' : 'h1') + ' class="dt-name">' + esc(app.name || '') + '</' + (panel ? 'h2' : 'h1') + '>' +
      '<div class="dt-dev">' + esc(app.dev || '') + '</div>' +
      '<div class="dt-meta">' +
      (app.genre ? '<a class="dt-chip chip-link" href="' + esc(genreHref) + '" title="' + esc(dict.dt_genre_link) + '">' + esc(genreLabel(app.genre)) + '</a>' : '') +
      ((ratingStr || true) ? '<span class="dt-chip' + (ratingStr ? '' : ' norate') + '">' + esc(ratingStr ? '⭐ ' + ratingStr.replace('★ ', '') : dict.no_rating) + '</span>' : '') +
      (isIapPage && app.iap ? '<span class="dt-chip">' + esc(app.iap) + '</span>' : '') +
      // 本体限免 / 特价详情页：标明该 App 本身是否还有内购（与首页卡片徽章同源）
      (!isIapPage && (app.type === 'free' || app.type === 'deal') && typeof app.has_iap === 'boolean' ?
        '<span class="dt-chip dt-chip-' + (app.has_iap ? 'iap' : 'pure') + '">' +
        esc(app.has_iap ? dict.badge_iap : dict.badge_pure) + '</span>' : '') +
      '</div>' +
      '<div class="dt-price"><span class="dt-cur ' + ((app.type === 'free' || isIapPage) ? 'free' : 'deal') + '" id="dtPrice">' + esc((app.type === 'free' || isIapPage) ? dict.card_free_price : (app.current || '')) + '</span>' +
      (app.normal ? '<span class="dt-old" id="dtOld">' + esc(app.normal) + '</span>' : '') + '</div>' +
      '</div>' +
      '<div class="dt-side">' +
      '<button type="button" class="dt-qr-btn" id="dtQrBtn" aria-label="' + esc(dict.dt_qr_btn) + '">' +
        '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
        '<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/>' +
        '<path stroke-linecap="round" d="M14 14h3v3h-3zM20 14h1M14 20h1M17.5 20H21M20 17v1.5"/></svg>' +
        '<span>' + esc(dict.dt_qr_btn) + '</span></button>' +
      '<a class="dt-go-sm" href="' + esc(app.url || '#') + '" target="_blank" rel="noopener">' + esc(dict.dt_go) + '</a>' +
      '</div>' +
      '</div>' +
    // 独立页：App 头部卡片（dt-head）正下方插入固定广告位；首页弹窗内不放广告
    (panel ? '' : adSlotHTML('7735913921', 'dt-ad')) +
      '<div class="dt-section" id="dtExtra"><div class="dt-loading">' + esc(dict.dt_loading) + '</div></div>';
    body.innerHTML = base;

    // 触发广告请求
    if (!panel) pushAd(body, 'dt-ad');

    // 独立页面包屑
    var crumb = document.getElementById('appCrumb');
    if (crumb) crumb.textContent = (app.name || '') + (app.genre ? ' · ' + genreLabel(app.genre) : '');

    // 拉取当前区与对区的实时信息
    var other = app.region === 'cn' ? 'us' : 'cn';
    Promise.all([fetchLookup(app.id, app.region), fetchLookup(app.id, other)])
      .then(function (res) {
        var self = res[0], ot = res[1];
        var extra = document.getElementById('dtExtra');
        if (!extra) return;

        // 更新头部价格显示
        // IAP 详情页跳过：头部「免费」指内购，App 本体价格在下方两区对比里看
        var pe = document.getElementById('dtPrice'), oe = document.getElementById('dtOld');
        var live = (self && typeof self.price === 'number') ? self.price : null;
        var liveCur = (self && self.currency) || null;
        var normalNum = app.normal ? parseFloat(String(app.normal).replace(/[^0-9.]/g, '')) : NaN;
        if (pe && app.type !== 'iap') {
          if (live === 0) {
            pe.textContent = dict.card_free_price; pe.className = 'dt-cur free';
            if (oe && app.normal) { oe.textContent = app.normal; oe.style.display = ''; }
          } else if (live != null) {
            if (!isNaN(normalNum) && normalNum > 0 && live >= normalNum - 0.005) {
              // 已恢复原价：现价=原价，只显示现价，不再划线
              pe.textContent = esc(fmtCur(liveCur, live)); pe.className = 'dt-cur';
              if (oe) oe.style.display = 'none';
            } else {
              pe.textContent = esc(fmtCur(liveCur, live)); pe.className = 'dt-cur deal';
              if (oe && app.normal) { oe.textContent = app.normal; oe.style.display = ''; }
            }
          }
        }

        var html = '';

        // 中美两区现价对比
        html += '<div class="dt-section"><h3>' + esc(dict.dt_cross) + '</h3><div class="dt-cross">';
        html += crossRow('🇨🇳 ' + (CURRENT_LANG === 'en' ? 'China' : '中国区'), self, app.region === 'cn');
        html += crossRow('🇺🇸 ' + (CURRENT_LANG === 'en' ? 'United States' : '美国区'), ot, app.region === 'us');
        html += '</div></div>';

        // 价格历史曲线
        var chart = priceChart(app.phistory, app.type, app.region);
        if (chart) html += '<div class="dt-section"><h3>' + esc(dict.dt_price_history) + '</h3><div class="pc-wrap">' + chart + '</div></div>';

        // 内购限免信息（type=iap 专属）
        if (app.type === 'iap') {
          html += '<div class="dt-section"><h3>' + esc(dict.dt_iap_title) + '</h3><div class="dt-metarow dt-iap-list">';
          var iapItems = (app.iap_items && app.iap_items.length) ? app.iap_items
            : [{ name: app.iap || '', last_paid_price: app.normal || '', free_since: app.free_since || '', days_free: app.days_free || 0 }];
          iapItems.forEach(function (x) {
            var line = esc(x.name || '—');
            if (x.last_paid_price && x.last_paid_price !== '—') line += '<span class="dt-dot">·</span>' + esc(dict.iap_original) + ' ' + esc(x.last_paid_price);
            line += '<span class="dt-dot">→</span><span class="free">' + esc(dict.card_free_price) + '</span>';
            if (x.free_since) line += '<span class="dt-dot">·</span>' + esc(dict.iap_days) + ' ' + esc(String(x.days_free || 0)) + (CURRENT_LANG === 'en' ? ' days' : ' 天');
            html += '<div>' + line + '</div>';
          });
          html += '</div></div>';
        }

        // 截图
        var shots = (self && self.screenshotUrls) ? self.screenshotUrls.slice(0, 6) : [];
        if (shots.length) {
          html += '<div class="dt-section"><h3>' + esc(dict.dt_screenshots) + '</h3><div class="dt-shots">';
          shots.forEach(function (s) { html += '<img src="' + esc(s) + '" alt="" loading="lazy"/>'; });
          html += '</div></div>';
        }

        // 基本信息（版本/大小/分级）
        var metaBits = [];
        if (self && self.version) metaBits.push(esc(dict.dt_ver) + ' ' + esc(self.version));
        if (self && self.fileSizeBytes) metaBits.push(esc(dict.dt_size) + ' ' + esc(fmtSize(self.fileSizeBytes)));
        if (self && self.trackContentRating) metaBits.push(esc(dict.dt_age) + ' ' + esc(self.trackContentRating));
        if (self && self.userRatingCount) metaBits.push(esc(String(self.userRatingCount)) + esc(dict.dt_rating_count));
        if (metaBits.length) html += '<div class="dt-metarow">' + metaBits.join('<span class="dt-dot">·</span>') + '</div>';

        // 介绍
        var desc = (self && self.description) ? self.description : '';
        html += '<div class="dt-section"><h3>' + esc(dict.dt_about) + '</h3>' +
          '<div class="dt-desc">' + (desc ? esc(desc).replace(/\n/g, '<br/>') : esc(dict.dt_no_desc)) + '</div></div>';

        // 同类推荐 + 同时期的其他限免（后者复用首页卡片，置于页面最底部）
        extra.innerHTML = html;
        renderRecommend(app, extra);
        // 介绍语言与页面语言不一致时翻译，失败保留原文
        var descEl = extra.querySelector('.dt-desc');
        if (descEl && desc) {
          var needTr = (CURRENT_LANG === 'en' && cjkRatio(desc) > 0.15) ||
                       (CURRENT_LANG === 'zh' && cjkRatio(desc) <= 0.15);
          if (needTr) {
            translateDesc(desc, CURRENT_LANG).then(function (r) {
              if (!r || !r.text || r.text === desc || !document.contains(descEl)) return;
              descEl.innerHTML = esc(r.text).replace(/\n/g, '<br/>');
              if (r.ok) {
                var note = document.createElement('div');
                note.className = 'dt-mt-note';
                note.textContent = I18N[CURRENT_LANG].dt_mt_note;
                descEl.appendChild(note);
              }
            });
          }
        }
        if (panel) panel.scrollTop = 0;
      })
      .catch(function () {
        var extra = document.getElementById('dtExtra');
        if (extra) extra.innerHTML = '<div class="dt-section"><div class="dt-loading">' + esc(dict.dt_loadfail) + '</div></div>';
      });
  }

  function crossRow(label, info, isCurrent) {
    var dict = I18N[CURRENT_LANG];
    var price;
    if (info === 'NOT_IN_STORE') price = esc(dict.dt_not_in);
    else if (info && typeof info.price === 'number') price = esc(fmtCur(info.currency, info.price));
    else price = '—';   // 查询失败（网络等），不误标「未上架」
    return '<div class="dt-cross-row' + (isCurrent ? ' cur' : '') + '">' +
      '<span class="dt-cr-label">' + label + (isCurrent ? ' <span class="dt-cur-tag">' + (CURRENT_LANG === 'en' ? 'current' : '当前') + '</span>' : '') + '</span>' +
      '<span class="dt-cr-price">' + price + '</span></div>';
  }

  // ===== 应用介绍自动翻译 =====
  function cjkRatio(s) {
    var cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length;
    return cjk / Math.max(1, s.replace(/\s/g, '').length);
  }
  function hashStr(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  function trGet(key) {
    try { var c = lsGet(key); return c ? JSON.parse(c).v : null; } catch (e) { return null; }
  }
  function trSet(key, val) {
    try { lsSet(key, JSON.stringify({ t: Date.now(), v: val })); } catch (e) {}
  }
  function translateChunk(text, sl, tl) {
    // Google 质量更好但大陆网络不可达；失败自动切 MyMemory 兜底
    var g = fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=' + sl + '&tl=' + tl + '&dt=t&q=' + encodeURIComponent(text))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j[0]) throw new Error('bad');
        var out = j[0].map(function (seg) { return seg[0]; }).join('');
        if (!out) throw new Error('empty');
        return out;
      });
    var m = fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + sl + '|' + tl)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var t = j && j.responseData && j.responseData.translatedText;
        if (!t || /MYMEMORY WARNING/i.test(t)) throw new Error('bad');
        return t;
      });
    return g.catch(function () { return m; });
  }
  // 按 UTF-8 字节切分，避免在多字节字符中途截断
  function splitByBytes(text, maxBytes) {
    var pieces = [], cur = '', curBytes = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      var b = encodeURIComponent(ch).replace(/%[0-9A-F]{2}/g, 'U').length; // ASCII=1，CJK≈3
      if (curBytes + b > maxBytes && cur) { pieces.push(cur); cur = ''; curBytes = 0; }
      cur += ch; curBytes += b;
    }
    if (cur) pieces.push(cur);
    return pieces;
  }

  // 按段落拆分后翻译，失败保留原文
  function translateDesc(text, targetLang) {
    var sl = cjkRatio(text) > 0.15 ? 'zh' : 'en';
    var tl = targetLang === 'en' ? 'en' : 'zh';
    if (sl === tl) return Promise.resolve(null);
    var MAX_BYTES = 450;   // 留余量以低于 MyMemory 的 500 字节上限
    var paras = text.split('\n');
    var out = {};
    var failed = false;
    var tasks = [];
    paras.forEach(function (p, idx) {
      if (!p.trim()) return;
      splitByBytes(p, MAX_BYTES).forEach(function (seg) {
        var key = 'freebie-tr:' + tl + ':' + hashStr(seg);
        var cached = trGet(key);
        if (cached) { (out[idx] = out[idx] || []).push(cached); return; }
        tasks.push(translateChunk(seg, sl, tl).then(function (v) {
          trSet(key, v);
          (out[idx] = out[idx] || []).push(v);
        }).catch(function () {
          failed = true;
          (out[idx] = out[idx] || []).push(seg);   // 回退原文
        }));
      });
    });
    return Promise.all(tasks).then(function () {
      var result = [];
      paras.forEach(function (p, idx) { result.push((out[idx] || []).join('')); });
      return { text: result.join('\n'), ok: !failed };
    });
  }

  // 灯箱：应用截图放大 / 二维码浮层 共用（点击任意处或 Esc 关闭）
  var lbEl = null;
  function openLightbox(html) {
    if (!lbEl) {
      lbEl = document.createElement('div');
      lbEl.className = 'dt-lightbox';
      lbEl.innerHTML = '<div class="dt-lb-inner"></div>';
      lbEl.addEventListener('click', closeLightbox);
      document.body.appendChild(lbEl);
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && lbEl && !lbEl.hidden) closeLightbox();
      });
    }
    lbEl.firstChild.innerHTML = html;
    lbEl.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    if (!lbEl) return;
    lbEl.hidden = true;
    lbEl.firstChild.innerHTML = '';
    document.body.style.overflow = '';
  }

  // 独立页事件委托：同类推荐跳页 / 截图点击放大 / 二维码按钮弹浮层
  function setupDetailEvents() {
    if (detailSetup) return;
    detailSetup = true;
    var body = document.getElementById('detailBody');
    if (body) body.addEventListener('click', function (e) {
      // 截图放大
      var shot = e.target.closest('.dt-shots img');
      if (shot) {
        openLightbox('<img class="dt-lb-img" src="' + shot.getAttribute('src') + '" alt=""/>');
        return;
      }
      // 二维码浮层
      if (e.target.closest('#dtQrBtn')) {
        var dict = I18N[CURRENT_LANG];
        var ap = window.__APP__;
        if (ap && ap.url) {
          var qrCap = esc(dict.dt_qr);
          var qrHint = esc(dict.dt_close_hint);
          var qrImg = '';
          // 优先本地生成二维码；库不可用时回退
          if (window.QRCode) {
            try {
              var qrHolder = document.createElement('div');
              new QRCode(qrHolder, { text: ap.url, width: 220, height: 220, colorDark: '#1c1c1e', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
              var qrCv = qrHolder.querySelector('canvas');
              if (qrCv) qrImg = qrCv.toDataURL('image/png');
            } catch (e) {}
          }
          if (!qrImg) {
            qrImg = 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=10&data=' + encodeURIComponent(ap.url);
          }
          openLightbox('<div class="dt-lb-card">' +
            '<img src="' + qrImg + '" alt="QR"/>' +
            '<div class="dt-lb-cap">' + qrCap + '</div>' +
            '<div class="dt-lb-hint">' + qrHint + '</div></div>');
        }
        return;
      }
    });
  }

  // 返回顶部（苹果风：毛玻璃圆形 + 雪佛龙箭头；滚动 400px 后淡入）
  // JS 注入而非写死 HTML：所有加载 app.js 的页面（首页/详情页）自动获得，单一信源
  function setupBackTop() {
    if (document.getElementById('backTop')) return;
    var dict = I18N[CURRENT_LANG] || I18N.zh;
    var btn = document.createElement('button');
    btn.id = 'backTop';
    btn.type = 'button';
    btn.className = 'back-top';
    btn.setAttribute('aria-label', dict.back_top);
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
      'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M6 14l6-6 6 6"/></svg>';
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.body.appendChild(btn);
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        btn.classList.toggle('show', (window.scrollY || window.pageYOffset || 0) > 400);
        ticking = false;
      });
    }, { passive: true });
    btn.classList.toggle('show', (window.scrollY || window.pageYOffset || 0) > 400);
  }

  function init() {
    applyTheme(getTheme());   // 主题（null=跟随系统）
    applyLang(getLang());     // 语言
    applyBrand();             // 站点品牌（域名自适应）
    bindControls();
    setupDetailEvents();      // 独立页同类推荐跳页事件
    setupBackTop();           // 返回顶部按钮（首页 + 详情页通用）
    // 顶部吸附广告条已移除：全站广告交由 Google Auto Ads 自动托管
    // 独立详情页模式：页面 URL 形如 app/{region}-{id}.html，数据内联于 window.__APP__
    if (window.__APP__ && document.getElementById('detailBody')) {
      var ap = window.__APP__;
      if (!ap.rel || !ap.rel.length) load(ap.region || 'cn');  // 旧页无内联推荐时才拉整份清单
      renderDetail(ap, document.getElementById('detailBody'), null);
      return;
    }
    // 首页支持 URL 参数：/index.html?genre=工具&region=cn（独立页分类标签跳转过来）
    if (!window.__APP__ && typeof URLSearchParams === 'function') {
      var qs = new URLSearchParams(location.search);
      var qRegion = qs.get('region'), qGenre = qs.get('genre');
      if (qRegion && REGIONS[qRegion]) lsSet(REGION_KEY, qRegion);
      if (qGenre) state.genre = qGenre;
    }
    load(getRegion());        // 拉数据
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
