# AGENTS.md — 苹果限免雷达（appstore-freebie）

> 最后复核：2026-11-22。本文件是**索引与红线清单**，权威细节以各脚本头部 docstring 为准；当铁律 7 的播种班 limit、监控池规模或判定阈值变更时，必须同步回顾本文件。

纯静态站点：抓苹果中国区/美国区官方价格，识别「限时免费」App 与降价特价。
架构 = Cloudflare Pages（静态托管）+ GitHub Actions（每日比价）+ 阿里云 ECS（准点触发 CI）。
改任何代码前，先读相关脚本的头部 docstring——项目大量设计决策和踩坑记录写在那里。

## 不可违反的铁律（违反 = 线上事故）

1. **generate.py 是全站唯一写页人（D 架构，2026-10-23）**
   - app/*.html 独立页、sitemap.xml、资源戳 ?v=、安全头注入（sync_includes）、IAP 页清理、根级 `iap-best-{region}.html`（近 30 天内购精选页），全部收口在 `scripts/generate.py`。
   - 其它脚本（seed_*、iap_collector、probe_iap_presence）**不得**写 HTML、改 sitemap、改根级静态页。
   - 反斗限免种子器已退化为纯 history 播种，第三方 API 脱离页面生产关键路径。
   - **只写变化页（2026-11-21）**：`write_app_pages` / `write_iap_pages` 一律经 `write_if_changed()`
     写前比对，内容相同即跳过，日志打印「共 N 页 / 本次写入 M 页」。同日内后 3 班产物逐字节相同
     （价格序列 `h` 按北京日去重），所以这是常态零写入。**加新的写页路径也必须走它**，否则又会
     退回无条件全量刷 mtime。注意 `prune_app_pages` 读页面内容里的 `data-page-date` 而非 mtime，
     不依赖"每班重写续命"，两者可以并存。

2. **data JSON 的 schema 是三方契约，改前必须同步**
   以下文件的结构被 generate.py 和前端 assets/js/app.js 读取，改动前必须三方同步：
   - `history-{region}.json`：永久 App 库，条目含 h(每日快照)/ec(曾收费)/mx/anchor/first/last/miss。
   - `iap-history-{region}.json`：复合键 `app_id::iap_name`；changes 仅记变价日；可选 `same_day_paid = [[date, price], ...]` 存「同日付费→0 被 changes[date] 覆盖」的付费价（2026-12-02 A 修复，detect_events 与 changes 同等采信；存量无该字段仍拒绝，不回填）；2026-12-24 B 修复起，`seed_iap_from_apprcn.py` 播种改为合并保留既有 changes/same_day_paid/free_since（不再整键删除重建），且播种日/告警日统一北京日，同日碰撞也走 same_day_paid；2026-12-29 起：① 播种每班都跑（daily.yml，4 次/天，紧跟其后的采集器/生成同班出结果）；② 反斗合成条目「限时内购限免」及其告警**不是真实内购**——当前免费项跳过它、告警只作 App 级促销信号（key=`__app__`）匹配该 App 真实免费内购；③ 告警缺原价时用自家 iap-history 的历史付费价补证（`paid_from_alert=False`，不重复写付费证据）；④ 可选 `became_free_dates = [date, ...]`（近 30 天）记录反斗 `iap_became_free` 告警日，**即使告警缺原价且自家未观测到付费价，也作为「曾付费→0」的独立证据**供 `detect_events` 采信（要求告警日落在 7 天窗口内；不伪造原价，`last_paid_price` 为「—」时卡片不显示省 ¥ 徽章）。meta 里写播种心跳 seed_last_ok/seed_last_fail（check_seed_health 依赖）。
   - `iap-free-{region}.json`：events 数组（付费→0 事件，≤7 天窗口）；**page 字段由 generate.py 回写**，采集器不要自己写 page（时序会导致首页卡片回退 App Store 外链）。2026-12-24 A 修复：首页「内购限免」板块只展示本文件事件，IAP 独立页与 page 回填同口径。
   - `iap-current-free-{region}.json`：items 数组（当前所有免费内购快照，含 permanent_free 标记）；**不再直接驱动首页板块**（窗口外非永久条目是僵尸，2026-12-24 A 修复后前端不合并），`since` 取真实 free_since（缺失回退 last_date）；残留 page 指针由 generate 清理。
   - `iap-archive-{region}.json`（2026-12-29 方案 3）：updated/region/window_days=30/count/items，按 `app_id::iap` 去重，含 `free_since`/`first_seen`/`last_seen`/`last_paid_price` + iTunes 富化字段（rating/rating_count/icon/dev/genre/app_price/url/page）。**由 `iap_collector.run()` 写完 iap-free 后调用 `scripts/iap_archive.update_archive()` 独写**（7 天窗口外事件在此沉淀 30 天；冷启动回填用 `python3 scripts/iap_archive.py --backfill`，只在人工初始化时跑）；`generate.py` 只读它，按与前端 `iapIsFeatured` 同口径筛选并出 `iap-best-{region}.html`，卡片标「进行中 / 已结束」。
   - `iap-presence-{region}.json`：items = {app_id: {has_iap, checked}}。
   - `free-today-{region}.json`：date/country/generated_at/freebies/deals；每条含 rel/series/phistory/has_iap/page。

3. **时间一律以北京时间（UTC+8）翻日**
   generate.py 用 `bj_today()`、iap_collector 用 `UTC+8` 计算"今天"、seed_iap_from_apprcn 用 `BJ_TZ`（2026-12-24 B 修复，告警日期也按北京日）；不能用 runner 的 UTC（否则用户在北京时间下午才看到"今天"更新）。历史日期键切到北京日后用绝对重算，不损坏数据。

4. **判定规则不可改坏**
   - 限免：当前价=0 且 曾收费(ec) 且 连续免费天数 ≤ 7（LONG_FREE_DAYS）。
   - 降价：当前价 < 历史最高价 且 降幅 ≥ 50%（DEAL_DROP_PCT）。
   - 永久免费（全程 0）不收录；**无评分（rating≤0）一律不收录**（本体与内购统一规则）。本体限免另需评分 ≥ 3.0（MIN_FREE_RATING），特价打折另需评分 ≥ 3.9（MIN_DEAL_RATING）（2026-12-15）。
   - 内购限免：仅「付费→0」跳变算事件；ever_paid=False 的永久免费内购归入"常驻免费"，不进事件 feed。**试用 / 试玩 / 体验版 / 体验卡 / 体验券 / trial / free trial 类内购一律不算内购限免**（只是免费试用，不是真·促销限免；Apple 常把试用期标成 免费/Free，故在 `iap_probe.is_trial_iap` 按名字剔除，且 `FREE_TOKENS` 不含 free trial/免费试用）。
   - 首页内购限免板块排序（2026-12-29，前端 `assets/js/app.js` 纯展示层，不动后端判定）：价值分 = 原价(归一到人民币,¥70 封顶 35 分) + 评分(3.5~5.0→0~20) + 评分人数(对数,5000 封顶 25) + 终身/永久买断(15) + 新鲜度(今天+6/2天内+3)；分「✨ 精选」（评分≥4.3 且 ≥50 人评，或原价≥¥50 且评分≥4.0）与「更多」两档，精选同开发者最多 2 款（多出的降入更多、不隐藏），更多按开发者交错排列防矩阵刷屏。卡片补评分人数与「省 ¥X」徽章。
   - **订阅的「免费试用 intro offer」同样不算限免**（2026-10-28 修，勿回退）：Apple 会把订阅的每个档位连同试用期价格一起列在 IAP 列表里，表现为**同一内购名出现多个价格、其中一条是 ¥0.00/$0.00**（实测：Currency Pro ¥148+¥0、Offline Pages Pro ¥38/¥22/¥15/¥0、永久会员 ¥98/¥158/¥0、Bonus Workout Pack 1~4）。真·限免在页面上只会剩**单独一条** ¥0.00（如 PDF Scanner Pro ¥8→¥0、Unlock All Rhymes ¥38→¥0）。故：① `iap_probe.parse_iap` 同名归并时丢弃 0 价、保留最贵在售价；② `iap_collector.detect_events` 对 ever_paid 条目做**付费轨迹校验**——`changes` / `same_day_paid` 中查不到付费价、且 7 天窗口内无反斗 `became_free_dates` 告警证据的一律不认（订阅试用会让同批次两次写入同一复合键、付费价被 0 覆盖，导致 changes 全 0 而 first_price 残留付费价，这是误报的指纹；2026-12-29 起反斗明确 `iap_became_free` 告警可独立作为付费→免费信号，不伪造原价）。

5. **CI 铁律：PATHS 必须覆盖所有被改写文件**
   daily.yml / daily-full.yml 的 `git add $PATHS` 必须包含 generate.py 与采集器会写到的全部文件（6 个根级 html、app/、sitemap.xml、全部 data/ 产物、.seed_iap_apprcn_manifest.json）。
   漏加任何一项 → "已改未暂存" → git pull --rebase 拒绝 → **整班红**。IAP 采集的 4 个 iap-*.json 由 daily.yml 负责 add，不要拆分到别的 workflow。

6. **资源版本号机制**
   HTML 里的 `?v=` 由 generate.py 的 stamp_asset_version() 按 assets/js/app.js 与 assets/css/style.css 的内容哈希自动生成。
   不要手工改 HTML 里的 ?v=。改了 JS/CSS 后要重跑 generate（或手动刷新资源戳），否则缓存不失效、线上发旧版。
   - **🔴 本地改 JS/CSS 时，严禁本地人工批量 bump 全站 HTML 的版本号（2026-10-29 事故）**：
     本地若把 530 个 HTML 的 `?v=` 全部改掉并提交，必然与 CI 的 `daily: App Store 限免更新` 提交
     改在同一行 → **每次 pull 都是 530 个冲突文件**，GitHub Desktop 直接卡死（实测 2026-10-29）。
   - 正确做法：**本地只提交源码**（scripts/、assets/、README、index.html 等静态源文件），
     版本号交给 CI 跑批时自动 bump。若急需线上生效，手动 dispatch 一次 daily 即可。
   - `app/*.html` 是 CI 生成产物，本地无论怎么改都会被 CI 下次跑批覆盖，**永远不要提交它们**。
   - index.html / about.html / 404.html / privacy.html / terms.html / app-page.html 是静态源文件
     （stamp 只改写 `?v=` 行，其余内容保留），功能开关要改在这里而不是产物里。

7. **分级调度的 limit 是安全阀，必须随池增长回顾（2026-10-27）**
   - 主池按"最近变价日"降序；播种班(UTC 22/23) limit=5000、其余班 2000。
   - 该值的安全前提是"**有 IAP 的 app 数 < 5000**"。一旦监控池扩大使有 IAP 的 app 数接近/超过 5000，播种班会开始裁掉"变价日期较旧但有 IAP"的 app；极端情况下一个"从未被扫过、无记录但有 IAP 且恰好限免"的 app 会被挤出漏检。
   - 新候选经 `seed_iap_from_apprcn.py` 的 bootstrap 打 `today` 日期、排最前，已大幅缓解盲区；但 limit 不是越大越好（更大 = 更长单班时长、更易与下一班串行抢推 main）。
   - **约定：监控池规模变更时，一并回顾并把 limit 调大。** 改 `scripts/iap_collector.py` 的 `SEED_LIMIT` + `daily.yml` 三处 `LIMIT=` 必须同步，漏一处会出现"告警阈值"与"实际扫描量"不一致。
   - 调整记录：2026-10-27 设 4500（cn≈3574 / us≈3780）→ **2026-11-22 调至 5000**（us 4207，距 4500 仅 293，触发 `POOL_WARN_HEADROOM=300` 的 `::warning::`）。

8. **校验脚本只读：发现失效 ≠ 可以自己下架（2026-10-30 新增）**
   - `scripts/verify_live_freebies.py`（+ `scripts/render_verify_summary.py`）是**纯只读**的：
     只读 data/ 与 iTunes lookup 接口，把「在架但已恢复收费 / 折扣已结束」的条目列成清单。
     **绝不写 `data/`、绝不写 `app/`、不生成任何 HTML、不改 git。**
   - 下架动作**一律**由 `scripts/generate.py` 执行（见铁律 1：全站唯一写页人）。
     校验（verify_and_trigger.sh 每 2h 跑 verify_live_freebies.py）→ 发现失效 →
     dispatch `takedown.yml` → `generate.py --takedown-report` 走 `takedown_mode`
     （只移除失效条目 + 删对应 app 页 + 重写 sitemap，**秒级，不重跑全量流水线**）；
     下一轮 `daily.yml` 全量重算时以当前真实价格为准自然收敛。
     轻量下架仍由 generate.py 执行，**不引入第二个写页方**（早期「为下架而拉起 3h 全量
     daily」的浪费已废弃：2026-10-31 起 verify 改 dispatch takedown.yml）。
   - `scripts/verify_and_trigger.sh`（部署在 ECS `/root/freebie-deploy/`）只做
     「读 + dispatch」两件事，同样不碰站点数据文件。
   - 判定口径必须与 generate.py 对齐（见铁律 4）：限免看现价是否 ≠0；
     特价看现价是否已回到历史最高价(history 的 `mx`)或降幅跌破 50%。
     **单方面放宽口径 = 误下架 = 事故。**
   - 两个必须保留的误报防护（勿删）：
     ① **整批 lookup 0 命中** → 判为接口异常，该区**跳过**，绝不当成「全部失效」；
     ② **区域自检**（currency 与 trackViewUrl 区域段须与所查地区一致）→
        不一致则该区跳过，防地理劫持导致误判。
   - 校验的**数据源**在 ECS 上是「站点部署目录里的 data/」（用户此刻正在看的那份），
     不是从 GitHub clone —— 大陆→GitHub 链路不稳会拖垮校验时效，
     且 main 可能还没同步到站点，验的不是用户看到的东西。
   - 🔴 **`data/history-*.json` 必须留在部署目录**：特价失效判定靠 `max_price_of()`
     读它的 `mx`（历史最高价），文件缺失时不报错、直接 `continue`，
     等于**静默关掉特价失效检测**。`deploy/sync.sh` 因此只排除
     `data/iap-history-*.json`（前端不 fetch、verify 不读）；想再排除 history，
     必须先把 verify 的 history 源改指向 `/root/.freebie-repo-cache/data`。

9. **防静默失败：带 continue-on-error 的步骤必须自带产出闸门（2026-11-21）**
   - 背景：`daily.yml` 里 seed / iap_collector / probe 都带 `continue-on-error`，
     失败不阻断跑批——2026-10-24/25 播种死了两天、2026-11-19 播种心跳停滞两天，
     都是人工核查才发现；同期 `iap_collector` 若整池失败，会把 `iap-free-*`
     冲成空数组、页面照常生成、CI 全绿。
   - 两道防线（**改任一侧都要同步另一侧**）：
     - `iap_collector.run()` 的**产出闸门**：处理率 < `--min-ok-ratio`（默认 0.5）
       就**不写盘**并 `exit 2`，旧数据保留；0.5~0.8 打 `::warning::` 但照常写。
     - `check_seed_health.py`（daily.yml **末步、不带 continue-on-error**）：
       ① 播种心跳 `seed_last_ok` 陈旧 > 33h 或 fail > ok → 红；
       ② 采集新鲜度 `collected_at` 陈旧 > 15h → 红（班际间隔 6h）。
   - 新增任何 `continue-on-error` 步骤时，必须同时给一道「产出合理性」判定，
     否则该步骤的失败永远看不见。

## 常见坑（踩过的，别再踩）

- **US 商品页必须在美国 IP 跑，但 lookup 接口不用**（2026-10-30 实测更正）：
  旧表述「US 商品页/itunes 接口在大陆 IP 会被 301 跳 cn 落地页」过宽——**301 只发生在商品页**
  （`apps.apple.com/us/app/...`，iap_collector / probe_iap_presence 抓的就是它，必须走境外 runner）。
  而 **`itunes.apple.com/lookup` 接口本身实测不受影响**：在大陆 ECS（121.40.250.144）与本地跑 us 区，
  返回的 `currency` 均为 USD、`trackViewUrl` 均为 `/us/` 路径、价格正确。
  故 `verify_live_freebies.py` 可以在 ECS（大陆 IP）上校验 us 区；
  脚本内仍保留「区域自检」（currency + trackViewUrl 区域段）作为兜底，
  一旦接口行为变化则该区跳过而非误报下架。
- **itunes lookup 的 features 字段不含内购信息**：探测内购只能抓商品页的 `hasInAppPurchases` 字段，且该字段在页面出现几十次（含"相关推荐"里别的 App），必须归属到它**前面最近**的 id（owner_map 窗口 900/4000 字符），直接取第一个匹配会串味。
- **苹果图标/截图走官方 CDN，不转存**（商标与 AdSense 合规）。
- **限速**：lookup 100 id/批 + time.sleep 限速；商品页遇到 429/403 要指数退避重试，失败不写缓存、下轮再试，绝不把"未知"当 false。
- **保底池**（iap_collector load_pool）：iap-history 仍免费 ∪ iap-current-free 在挂 的 App 排最前、不被 limit 裁掉——这是"恢复付费"检测的关键，保证僵尸条目不超过 7 天。
- **分级调度**（详见铁律 7）：主池按"最近变价日"降序；播种班(UTC 22/23) limit=5000、其余班 2000；有 IAP 的 App 数接近/超过 5000 时同步调大。
- **Cloudflare Pages 单文件 25 MiB 硬上限（2026-11-17 线上静默停更事故）**：
  `data/history-us.json` 用 `indent=2` 写到 26.7 MiB 后，CF 部署在**校验阶段**就失败
  （`Error: Pages only supports files up to 25 MiB in size`），线上一直停在最后一次成功的版本。
  这类故障最阴险的地方是**全链路看起来都正常**：Actions 全绿、ECS 镜像照常同步、站点还返回 200，
  只有 CF 主站数据冻住 —— 排查时先比 `data/free-today-cn.json` 里的 `generated_at`，
  再比两站 `sitemap.xml` 的 `<loc>` 条数，能立刻看出 CF 落后多少。
  已把所有 `data/*.json` 写入统一改成紧凑格式（`separators=(",", ":")`）：
  us 26.7→12.3 MiB、全量 71.8→40.3 MiB（省 44%）。**但紧凑只是延缓**，app 池仍在涨、
  `HISTORY_CAP=120` 天的窗口还没走满。
  根治（在 CF 后台改，不在仓库里）：Pages 项目 → Settings → Build configuration →
  Build command 填 `rm -f data/history-*.json data/iap-history-*.json`，输出目录留空。
  **✅ 2026-11-21 已确认线上配置生效**（截图核对：构建命令如上、输出目录/根目录留空、
  生产分支 main、自动部署已启用）。
  依据：前端（`assets/js/app.js`）只 fetch `free-today-*` / `iap-free-*` / `iap-current-free-*`
  / `iap-presence-*`，**从不读 `history-*`**，那 4 个 history 文件纯属 Actions 内部状态，
  排除后对站点零影响。另注：Pages 的 Git 集成**不认 `.assetsignore`**（那是 Workers Static
  Assets 的机制），别试图用文件排除。
  ECS 侧不同步排除 —— `deploy/sync.sh` 只排除 `data/iap-history-*.json`（省 18MB），
  **`history-*.json` 必须留着**（verify 判特价失效要用，见铁律 8 末尾）。

- **ECS vhost 的源在仓库**：`deploy/nginx-appstore.limzero.com.conf` 是线上
  `conf.d/appstore.limzero.com.conf` 的模板（缓存头、TLS 1.2/1.3、HSTS、`.git` 拦截）。
  两个坑：① 1Panel 面板里对该站点「保存」会用面板模板覆盖它，缓存头与 TLS 设置会丢，
  改完要 `openresty -T | grep` 复核；② nginx 的 `add_header` 不继承——location 里出现
  一条 `add_header`，server 级 HSTS 就失效，所以每个带 header 的 location 都要重复 HSTS。
  改线上配置：备份 → `cat >` 覆盖（`conf.d` 是整目录挂载，可直接写）→ `openresty -t` → `-s reload`。

## 验证与运行

- 改 iap_collector 后：`python3 scripts/iap_collector.py --selftest`（合成历史验证付费→免费判定）。
- **查数据健康（只读，秒级）**：`python3 scripts/check_seed_health.py`
  ——播种心跳 + 采集新鲜度，与 daily.yml 末步同一份逻辑，本地就能复现红 X 的原因。
- 改 daily*.yml / verify-freebies.yml 后：校验 YAML 语法。
- 改 generate 相关：谨慎跑 `python3 scripts/generate.py --country cn --full`（会写 data 与 app/，确认在可回滚环境或 CI 验证）。
- 本地预览：`python3 -m http.server 8080`。
- 手动全量采集：`python3 scripts/iap_collector.py --region cn --limit 0 --delay 0.3`。
- **查限免是否还有效（只读，随时可跑）**：`python3 scripts/verify_live_freebies.py`
  （实测两区 6.6 秒；加 `--report /tmp/v.json` 出 JSON，`--data-dir` 指定数据目录）。
  退出码 0=无失效 / 1=有失效 / 2=异常。**它不会改任何数据**，下架由 generate.py 负责。
- **校验脚本部署到 ECS**（改了 `verify_live_freebies.py` 后需重新复制，否则 ECS 跑的还是旧版）：
  `scp -i ~/.ssh/id_aliyun scripts/verify_live_freebies.py root@121.40.250.144:/root/freebie-deploy/`
  ECS 上 `bash /root/freebie-deploy/verify_and_trigger.sh` 可手动跑一轮（约 10 秒）。
  cron：`/etc/cron.d/freebie-verify`，每 2 小时的 :10 分（避开跑批 dispatch 点与 :30 同步）。

## 哪些改动要等 CI、哪些不用（速查表）

> 一句话：改"会重新生成站点的源头" → 等 CI；改"纯静态源文件" → 不等 CI。
> "改完不生效"的三连根因：① 旧 HTML 没重新生成；② `?v=` 戳没变、浏览器用 7 天缓存里的旧 JS/CSS；③ CI 串行排队要 1~2h。这三件都由 Actions 串起来做，所以"改代码=等 CI"。

**必须走 CI 重新生成（改完要 dispatch daily + 硬刷新才生效）：**
- `scripts/generate.py`、`scripts/iap_collector.py` 等采集/生成逻辑、算法判定阈值
- 任何 `data/*.json` schema 或判定规则
- 前端 `assets/js/app.js`、`assets/css/style.css`（→ generate 的 `stamp_asset_version` 自动 bump 戳）
- `data/*.json` 内容变化、新增/删除 App 卡片、sitemap

**不用等 CI（改完 push、CF Pages 部署即可，几秒~几分钟生效）：**
- 纯静态源文件：`index.html`、`about.html`、`404.html`、`privacy.html`、`terms.html`、`app-page.html`
  （stamp 只改写它们里的 `?v=` 行，其余内容原样保留；功能开关、广告代码位都改这里）

**永远不要手动改/不要提交：**
- `app/*.html`（CI 生成产物，下次跑批会被覆盖）
- 任何 HTML 里的 `?v=`（交 `stamp_asset_version` 自动算，手刷 530 个 = 530 冲突事故，见铁律 6）

**校验类脚本（只读，不影响线上）：**
- `scripts/verify_live_freebies.py`、`scripts/render_verify_summary.py`、`scripts/verify_and_trigger.sh`
  —— 改动它们**不影响**任何线上页面（不改 data/、不改 app/），push 即生效；
  但改完 `verify_live_freebies.py` 后**必须重新 scp 到 ECS**（见「验证与运行」一节），
  否则 ECS cron 跑的仍是旧版。`.github/workflows/verify-freebies.yml` 改的是 CI 行为，需 push 后生效。

**想提前生效**：push 后 SSH 跑 `/root/freebie-deploy/trigger_daily.sh`（或 curl dispatch daily），仍受串行排队延迟约束。
**验证生效**：`Cmd+Shift+R` 硬刷新，看源码里 `app.js?v=` 是否等于本地算的 `sha256(sha256(app.js)+sha256(style.css))[:10]`。

## 修改守则

- 先读被改脚本的头部 docstring（决策依据都在里面）。
- 小步改动、保留已有注释里的设计理由；不要为了"更简洁"重写已验证的判定/采集逻辑。
- 动 data schema / generate 输出 / 前端读取 三者之一时，必须同步另外两者。
