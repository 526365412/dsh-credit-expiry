window.__ModuleLoader__.load({
  id: 'dsh-credit-expiry',
  factory: function (require) {
    'use strict';
    var React = require('react');
    var h = React.createElement;

    /* Ask for a wider slice than the panel shows so the session and model
       filters search a real window, not the first page of it. The host clamps
       both numbers. */
    var API = '/credit-expiry/api/data?prov=120&sess=200';
    var UPDATE_API = '/credit-expiry/api/update';
    var EXPORT_API = '/credit-expiry/api/export';
    var KEYS_API = '/credit-expiry/api/keys';
    var NOTIFY_API = '/credit-expiry/api/notify';
    var PANEL_ID = 'credit-expiry';
    var PANEL_ROOT_ID = 'cxe-panel-root';
    var REFRESH_MS = 120000;
    var BUCKET_LIMIT = 8;

    /* Design tokens. The first name is what the host theme actually defines;
       the literal is only a fallback for a theme that predates it. */
    var C = {
      text: 'var(--dsw-alias-label-primary,#1c1c1e)',
      dim: 'var(--dsw-alias-label-secondary,#5c5c60)',
      /* 三级灰在 10–11px 上只有 3.5:1，小字读不清；小字一律用二级灰，
         三级灰只留着给真正可省略的辅助信息（此时它已和二级灰同色）。 */
      faint: 'var(--dsw-alias-label-secondary,#5c5c60)',
      line: 'var(--dsw-alias-border-l2,rgba(127,127,127,0.18))',
      soft: 'var(--dsw-alias-bg-layer-2,rgba(127,127,127,0.10))',
      bg: 'var(--dsw-alias-bg-layer-1,#17181b)',
      hover: 'var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,0.08))',
      accent: 'var(--dsw-alias-brand-primary,#d97757)',
      red: 'var(--dsw-alias-state-error-primary,#e5484d)',
      orange: 'var(--dsw-alias-state-warn-primary,#f5a524)',
      green: 'var(--dsw-alias-state-success-primary,#2f9e5e)',
      blue: 'var(--dsw-alias-state-business-primary,#3b82f6)',
      yellow: '#d4a017'
    };

    /* 字号 / 间距 / 圆角三套刻度：新写的界面只从这三张表取数，别再逐个手填 px。 */
    var FS = { xxs: 10, xs: 11, sm: 12, base: 13, md: 15, lg: 20, xl: 30 };
    var SP = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24 };
    var R = { sm: 6, md: 8, lg: 10, xl: 12, pill: 999 };

    /* Text comes from the call sites, so a missing key falls back to the
       Chinese literal itself rather than an empty string. Only the two languages
       this tool is actually used in are carried; anything else stays Chinese. */
    var LOCALE = { zh: null, en: {
       "其他": "Other",
       "紧": "Tight",
       "标准": "Standard",
       "宽": "Loose",
       "已过期": "Expired",
       "今天到期": "Expires today",
       " 天内": " days",
       " 天以上": " days+",
       "长期有效": "No expiry",
       "1 分钟": "1 min",
       "2 分钟": "2 min",
       "5 分钟": "5 min",
       "10 分钟": "10 min",
       "长期": "Long-term",
       "今天": "Today",
       " 天": " days",
       "日期未知": "unknown date",
       "积分包": "Credit pack",
       "积分账户": "Credit account",
       "MiniMax 积分 ": "MiniMax credits ",
       "MiniMax 积分": "MiniMax credits",
       "Qoder 积分": "Qoder credits",
       "0 · 15天": "0 · 15 days",
       "已过重置日": "Reset date passed",
       "今天重置": "Resets today",
       " 天后重置": " days until reset",
       "刷新": "Refresh",
       "免费模型": "Free models",
       "无公开价": "No public price",
       "智谱": "Zhipu",
       "目录（models.dev）": "Catalog (models.dev)",
       "金额按各模型官方 token 单价估算（含缓存命中价）。": "Amounts are estimated from each model's official per-token price, cache-hit price included.",
       "官网实时": "Live from vendor pages",
       "上次成功抓取": "Last successful fetch",
       "内置快照": "Bundled snapshot",
       "官方价目 · ": "Official price list · ",
       "缓存价目（": "Cached price list (",
       "内置价目（尚未联网抓取）": "Bundled price list (never fetched online)",
       " · 抓取于 ": " · fetched at ",
       " 分/元": " pts",
       " 积分按各平台自己的消耗数分摊到模型（": " credits are prorated to models using each platform's own usage counts (",
       " 未返回消耗数，该平台的积分分摊与金额换算不可用，只统计 token。": " returned no usage counts, so credit proration and money conversion are unavailable for it; only tokens are counted.",
       "官方价目": "Official price list",
       " 其余模型取自 ": " · other models from ",
       " 条，": " rows, ",
       "本次联网抓到": " fetched live this run",
       "上次抓取留存": " retained from the last fetch",
       "，美元价按 1 USD = ": ", USD prices converted at 1 USD = ",
       " CNY 换算": " CNY",
       "（内置汇率，未取到实时报价）": " (bundled rate; no live quote available)",
       "金额按各模型官方 token 单价估算（分输入、缓存命中、输出三档），": "Amounts are estimated from each model's official per-token price (input, cache hit and output tiers), ",
       "没有公开价的模型（": "models with no public price (",
       "）只计 token，不计金额。": ") count tokens only, not money.",
       "无公开价多见于平台内部模型别名（例如 Qoder 的 dfmodel / qmodel_latest）：调用真实存在，只是公开价目表查不到对应单价，不是识别错误。": "No public price is common for a platform's internal model aliases (e.g. Qoder's dfmodel / qmodel_latest): the calls really happened, only the public price list has no matching unit price - not a recognition error.",
       "WorkBuddy 其他账号": "Other WorkBuddy accounts",
       " 个 · 共 ": " accounts · ",
       " 积分": " credits",
       "未命名账号": "Unnamed account",
       "登录": "Sign-in",
       "访问令牌": "Access token",
       "刷新令牌": "Refresh token",
       "登录凭据快到期：": "Sign-in credentials expire soon: ",
       "。过期后这一栏会整片读取失败。": ". Once it expires this whole section fails to read.",
       " · 有新版本 v": " · new version v",
       "，去 Releases 看看": " available — check Releases",
       " · 已是最新": " · up to date",
       " · 无法检查更新": " · cannot check for updates",
       " · 检查中": " · checking",
       "重新检查更新": "Check again",
       "检查": "Check",
       "峰谷用量": "Peak / off-peak usage",
       "高峰 ": "Peak ",
       "% · 空闲 ": "% · off-peak ",
       "空闲 ": "Off-peak ",
       "高峰 = 北京时间工作日 ": "Peak = Beijing working days ",
       "（法定节假日除外的全天空闲），DeepSeek 高峰价是空闲价的 2 倍；智谱与 MiniMax 不分峰谷。": " (all-day off-peak on public holidays). DeepSeek peak costs 2x off-peak; Zhipu and MiniMax have no peak pricing.",
       "积分到期 · 点击查看完整面板": "Credits expiring · click to open the full panel",
       "积分到期": "Credits expiring",
       "读取失败": "Read failed",
       "读取中…": "Loading…",
       " 积分会在用掉前过期": " credits will expire before they are spent",
       "暂无临期积分": "Nothing expiring soon",
       "返回会话": "Back to session",
       "WorkBuddy、Trae、MiniMax 与 Qoder 的积分余额、到期节奏与消耗": "Credit balances, expiry schedule and consumption for WorkBuddy, Trae, MiniMax and Qoder",
       "更新于 ": "Updated ",
       "显示设置": "Display settings",
       "本次读取失败，显示上次成功的数据": "This read failed; showing the last successful data",
       "剩余积分合计": "Total remaining credits",
       " 积分 · ": " credits · ",
       "付费模型": "Paid models",
       " 天内没有到期积分": " days with no credit expiry",
       " 天内有 ": " days: ",
       "优先消耗": "Use first:",
       "还没有足够的历史来计算消耗速度（需要至少一天的用量记录）": "Not enough history to estimate the burn rate yet (needs at least one day of usage).",
       " 余额 ": " balance ",
       " · 每天花 ": " · spends ",
       "套餐额度": "Plan allowance",
       "其中周期额度 ": "of which plan allowance ",
       " · 最近 ": " · no usage in the last ",
       " 天没用过，无法估算": " days, cannot estimate",
       " · 还没有用量记录，无法估算": " · no usage recorded yet, cannot estimate",
       " · 约 ": " · about ",
       " 天后用光": " days left",
       " · 每天 ": " · per day ",
       "无消耗记录": "No usage recorded",
       "90 天以上": "90+ days",
       " 到期": " expires",
       "还没有配置 API 密钥。在设置里加一个，就能在这里看到对应的账户余额。": "No API keys yet. Add one in settings to see the matching account balance here.",
       "赠送 ": "Granted ",
       "充值 ": "Topped up ",
       "已用 ": "Used ",
       "不可用（余额为零或被冻结）": "Unavailable (zero or frozen)",
       "先填密钥": "Enter a key first",
       "保存失败": "Save failed",
       "已保存": "Saved",
       "删除": "Delete",
       "备注（可空）": "Label (optional)",
       "粘贴 API 密钥": "Paste an API key",
       "添加": "Add",
       "密钥写在本机 ": "Keys are stored locally at ",
       "storages/credit-expiry/keys.json（权限 600），不会被页面读回，也不会进仓库。": "storages/credit-expiry/keys.json (mode 600). The page never reads them back and they never enter the repo.",
       "已保存推送地址": "Webhook saved",
       "已清除推送地址": "Webhook cleared",
       "推送中…": "Sending…",
       "已推送到 ": "Sent to ",
       "推送失败": "Send failed",
       "企业微信": "WeCom",
       "钉钉": "DingTalk",
       "飞书": "Feishu",
       "已配置（重新填写可替换，留空并保存可清除）": "Configured (fill in again to replace, save empty to clear)",
       "粘贴群机器人 Webhook 地址（https://…）": "Paste the group bot webhook URL (https://…)",
       "保存": "Save",
       "推送一条": "Send one",
       "当前已配置：": "Currently configured: ",
       "自定义": "Custom",
       " 机器人": " bot",
       "支持企业微信 / 钉钉 / 飞书群机器人与 Slack Incoming Webhook，按域名自动识别格式。": "Supports WeCom, DingTalk and Feishu group bots plus Slack incoming webhooks; the format is picked by domain.",
       "按近 7 天的消耗速度，没有积分会烂在到期日上": "At the last 7 days' burn rate, nothing is wasted on its expiry date",
       "按当前速度，": "At the current rate, ",
       "建议先用 ": "Spend first: ",
       "（约 ¥": " (about ¥",
       " 会作废）": " will expire)",
       "暂无积分包": "No credit packs",
       "平台 / 积分包": "Platform / pack",
       "剩余（积分）": "Remaining (credits)",
       "总量": "Total",
       "已用": "Used",
       "到期日": "Expires",
       "剩余天数": "Days left",
       " 年 ": "/",
       " 月": "",
       "本月到期 ": "Expiring this month: ",
       "本月无到期": "Nothing expires this month",
       "一": "Mon",
       "二": "Tue",
       "三": "Wed",
       "四": "Thu",
       "五": "Fri",
       "六": "Sat",
       "日": "Sun",
       " 积分到期": " credits expiring",
       " · 无到期": " · none expiring",
       "没有带有效期的积分": "No credits with an expiry date",
       " 项": " items",
       " 项 · ": " items · ",
       "积分": "Credits",
      "未读到额度": "no quota read",
       " 次 · ": " calls · ",
       " · 命中 ": " · cache hit ",
       "暂无积分消耗": "No credit usage yet",
       " 个模型未列出": " models not listed",
       "暂无积分会话": "No credit sessions yet",
       "会话": "Session",
       "有积分会在用掉前过期": "Credits will expire before being spent",
       " 积分按当前速度用不完 · ": " credits will go unspent at this rate · ",
       "到期提醒已开启": "Expiry alerts on",
       "系统通知被浏览器拒绝": "Browser notifications blocked",
       "此环境不支持系统通知": "Notifications unsupported here",
       "开启到期提醒": "Enable expiry alerts",
       "积分到期 · ": "Credits expiring · ",
       "合计": "Total",
       "合计 ": "Total ",
       "无明确到期日 ": "No known expiry date ",
       " 积分 ≈¥": " credits ≈¥",
       " 到期 ": " expires ",
       "已复制": "Copied",
       "把整页摘要复制成文本": "Copy the whole page as text",
       "复制失败": "Copy failed",
       "复制摘要": "Copy summary",
       "把本次读到的数据下载成文件": "Download this read as a file",
       "临期档位": "Expiry thresholds",
       "到期预测": "Expiry forecast",
       "按当前消耗速度推算哪些积分会用不完": "Which credits will go unspent at the current burn rate",
       "消耗速度 / 可用天数": "Burn rate / days left",
       "每个平台的余额还够用几天": "How many days each platform's balance lasts",
       "周期额度与重置日": "Cycle quotas and reset dates",
       "按月发放、会刷新的额度及其重置时间": "Monthly quotas that refresh, and when they reset",
       "按平台": "By platform",
       "每个平台的余额、构成与最近到期": "Balance, composition and next expiry per platform",
       "按到期日": "By expiry date",
       "把同一天到期的积分并成一行": "Groups credits expiring the same day into one row",
       "积分账本": "Credit ledger",
       "每个积分包的剩余 / 总量 / 已用 / 到期": "Remaining / total / used / expiry for each credit pack",
       "到期日历": "Expiry calendar",
       "按月看每天有多少积分到期": "How many credits expire each day, by month",
       "日柱图、峰谷占比与模型用量": "Daily bars, peak share and model usage",
       "模型用量": "Model usage",
       "每个模型的 token、命中率与金额": "Tokens, cache-hit rate and money per model",
       "积分会话": "Credit sessions",
       "最近用过积分的会话": "Sessions that spent credits recently",
       "API 密钥余额": "API key balances",
       "用自己 API 密钥读到的现金余额（密钥只存在本机）": "Cash balances read with your own API keys (keys stay on this machine)",
       "其他账号与凭据": "Other accounts and credentials",
       "WorkBuddy 其他账号、登录凭据倒计时": "Other WorkBuddy accounts, credential countdown",
       "余额合计": "Total balance",
       "会用不完的积分": "Credits that will go unspent",
       "各平台的分项余额": "Per-platform balances",
       "返回积分面板": "Back to the credits panel",
       "只影响这台机器上的这一套面板，改动立刻生效并存进浏览器本地。": "Affects only this panel on this machine; changes apply immediately and are stored in the browser.",
       "页面区块": "Page sections",
       " 个已显示": " shown",
       "侧栏卡片": "Sidebar card",
      "侧栏版式": "Sidebar layout",
      "三种版式用同一份数据，只是排法不同；下面每项都能单独关掉": "All three read the same model; every block below can be turned off",
      "焦点": "Focus",
      "清单": "List",
      "网格": "Grid",
      "近 7 天走势线": "7-day trend line",
      "底部「打开面板」入口": "Open-panel entry",
       "不打开页面时能看到的全部信息": "Everything you see without opening the page",
       "刷新频率": "Refresh interval",
       "每次刷新要打一次上游": "Each refresh hits the upstream once",
       "面板开着时的轮询间隔": "Polling interval while the panel is open",
       "标签页在后台时不轮询；读取失败会按间隔翻倍退避，最长 10 分钟。": "No polling while the tab is in the background; failures back off by doubling, up to 10 minutes.",
       "密钥只存本机，不写仓库": "Keys stay on this machine, never in the repo",
       "IM 推送": "IM push",
       "把摘要推到群里": "Push the summary to a group chat",
       "决定多少天算「快到期」": "How many days counts as “expiring soon”",
       "颜色分档": "Color tiers",
       "紧 3/7/30 · 标准 7/30/90 · 宽 14/60/180 天": "Tight 3/7/30 · Standard 7/30/90 · Loose 14/60/180 days",
       "恢复默认": "Reset to defaults",
      "，": ", ",
      "。": ".",
      "；": "; ",
      "：": ": ",
      "）。": ").",
      "9:00-12:00、14:00-18:00": "9:00-12:00, 14:00-18:00",
      "）": ")",
      "（": " (",
      "、": ", ",
      "语言": "Language",
      "界面文案": "Interface text",
      "显示语言": "Display language",
      "切换后整页立即重绘，设置存在本机。": "The whole page repaints on switch; the choice is stored on this machine.",
       "看效果": "Preview",
       "设置存在浏览器的 localStorage 里（键 ": "Settings live in the browser's localStorage (key ",
       "），不上传、不写磁盘。换浏览器或清缓存后会回到默认。": "), never uploaded or written to disk. A different browser or a cleared cache returns to defaults.",
       "消耗速度 · 还能用几天": "Burn rate · days left",
       "收起": "Collapse",
       "展开全部 ": "Show all ",
       " 个到期日": " expiry dates",
       " 个积分包": " credit packs",
       "上个月": "Prev month",
       "下个月": "Next month",
       "用量统计暂未加载：宿主半改动需要重启一次 DSH 才会生效。": "Usage stats not loaded yet: host-side changes need a DSH restart to take effect.",
       "共 ": "Total ",
       " 条": " rows",
       "现金余额，不会过期，和上面的积分分开算": "Cash balance, no expiry, counted separately from credits above",
       "积分余额与到期来自 WorkBuddy / Trae / MiniMax / Qoder 账号接口；消耗来自本机 cost-meter 账本，只统计这四个积分池。": "Balances and expiries come from the WorkBuddy / Trae / MiniMax / Qoder account APIs; usage comes from the local cost-meter ledger and only covers these four credit pools.",
       "余额靠本机装的对应平台连接插件读取：没装或没登录的那家不显示，不影响其他家。Codex 额度靠 codex-subscription 插件，魔搭魔粒靠本机 DSH 凭据里的 MODELSCOPE_API_KEY 实时读取、不落盘。": "Balances are read from the platform connector plugins installed on this machine: a platform without its plugin or login is simply hidden and does not affect the others. Codex quota needs the codex-subscription plugin; ModelScope magicubes are read live from the MODELSCOPE_API_KEY in this machine's DSH credentials and are never written to disk.",
       "Qoder 基础订阅配额随套餐日刷新；个人资源包优先按本机签到批次（30 天有效期、先进先出）推算，未覆盖部分显示为未知到期。": "Qoder base subscription quota follows the plan refresh date; personal resource packs are estimated FIFO from local check-in batches (30-day validity), with uncovered balances marked as unknown expiry.",
       " 刷新": " resets",
       "个人资源包": "Personal packs",
       "未知到期": "Unknown expiry",
       "平台未单列": "Not itemised by platform",
       "将要过期的积分 · ": "Expiring credits · ",
        "把当前设置存成 JSON 文件": "Save the current settings as a JSON file",
        "导出设置": "Export settings",
        "从 JSON 文件恢复设置": "Restore settings from a JSON file",
        "导入设置": "Import settings",
        "豆包": "Doubao",
        "豆包额度 · 赠送会过期，订阅会刷新": "Doubao quota: bonus grants expire, subscription quota refreshes",
        "豆包额度": "Doubao quota",
        "赠送额度到期作废，订阅额度到点刷新；重置日由平台估算": "Bonus grants expire, subscription quota refreshes on schedule; reset dates are estimated by the platform",
        "从首次使用起算": "Counted from first use",
        " 小时后刷新": "h until refresh",
        " 天后刷新": " days until refresh",
        " 小时后过期": "h until expiry",
        " 天后过期": " days until expiry",
        "活动赠送": "Bonus grant",
        "已用完": "Used up",
        "豆包额度暂未读上来": "Doubao quota not loaded yet",
        "套餐积分": "Package credits",
        "订阅额度 · 到点补满": "Subscription quota - refills on schedule",
        "赠送额度 · 到期作废": "Bonus grants - expire if unused",
        "总览": "Overview",
        "余额与到期": "Balances & expiry",
        "用量与消耗": "Usage & burn",
        "账号与密钥": "Accounts & keys",
        "余额有多少、什么时候过期、先用哪家": "How much is left, when it expires, which to use first",
        "每个积分包的明细、按天和按月看到期": "Every credit pack in detail, expiry by day and by month",
        "花得多快、花在哪些模型和会话上": "How fast credits are spent, on which models and sessions",
        "其他账号、登录凭据与现金余额": "Other accounts, login credentials and cash balances",
        "暂无消耗数据": "No spend data yet",
        "指标": "Metric",
        "调用次数": "Calls",
        "图表": "Chart",
        "柱状图": "Bar",
        "折线图": "Line",
        "饼图": "Pie",
        "时间范围": "Period",
        "近 7 天": "Last 7 days",
        "近 14 天": "Last 14 days",
        "近 30 天": "Last 30 days",
        "侧栏显示平台": "Platforms in sidebar",
        "魔搭": "ModelScope",
        "额度": "Quota",
        "约 ": "about ",
        "没有读到 GPT / Codex 额度。需要装 codex-subscription 插件，并用 ChatGPT 账号登录 Codex 订阅后刷新。": "GPT / Codex quota not loaded. Install the codex-subscription plugin, sign in to Codex with your ChatGPT account, then refresh.",
        "暂无限速窗口数据": "No rate-limit window data yet",
        "积分余额": "Credit balance",
        "到期 ": "expires ",
        "没有读到魔搭魔粒余额。需要在 DSH 凭据里配置 MODELSCOPE_API_KEY（不是本面板设置页）。": "ModelScope magicube balance not loaded. Set MODELSCOPE_API_KEY in the DSH credentials store (not in this panel's settings).",
        "今日可用魔粒": "Magicubes available today",
        "魔粒每天重置，不是可以攒的资产。": "Magicubes reset daily - they are not a balance you can save.",
        "ChatGPT 订阅的限速窗口与积分": "ChatGPT subscription rate-limit windows and credits",
        "魔搭魔粒": "ModelScope magicubes",
        "今天还能用多少魔粒，每天重置": "How many magicubes are left today; resets daily",
        "GPT / Codex 额度": "GPT / Codex quota",
        "风险": "Risk",
        "节奏": "Pace",
        "要先处理": "Deal with first",
        " 天的消耗速度推算": " days' burn rate",
        "按近 7 天的消耗速度推算": "projected from the last 7 days' burn rate",
        "订阅与额度": "Subscriptions & quotas",
        "额度与订阅": "Quotas & subscriptions",
        "点击卡片看详情 · 完整配置在「订阅与额度」": "Click a card for details - full setup in Subscriptions & quotas",
        "没有读到任何平台的额度信息": "No quota info loaded for any platform",
        " 个平台要处理，其余在「订阅与额度」里": " platform(s) need action; the rest live in Subscriptions & quotas",
        " 个平台的套餐与刷新日都还宽裕": " platforms are well inside their plan and reset dates",
        "高峰价是空闲价的 2 倍": "peak price is 2x the off-peak price",
        " 个模型": " models",
        " 家": " pools",
        "最多的一天 ": "busiest day ",
        " 天有到期": " days have expiries",
        "按月翻，看哪天到期最多": "page by month to find the heaviest expiry day",
        "底色深浅 = 当天金额，色相 = 离现在多远": "shade = amount that day, hue = how near",
        "今": "today",
        "显示": "Display",
        "数据": "Data",
        "集成": "Integrations",
        "其它": "Other",
        "全部开启": "turn all on",
        "全部关闭": "turn all off",
        "各平台的订阅套餐与到期 / 刷新一览，一眼看出哪个要处理": "Every platform's subscription plan and expiry/reset at a glance - see which one needs attention",
        "没有读取到订阅信息": "No subscription info loaded",
        "套餐：": "Plan: ",
        "订阅套餐": "Subscription plan",
        "每天重置": "Resets daily",
        "按月刷新": "Refills monthly",
        "未订阅": "Not subscribed",
        "快到期": "Expiring soon",
        "需刷新": "Reset soon",
        " 天后到期": " days until expiry",
        "其他模型": "other models",
        " · 含 ": " · includes ",
        " · 数据覆盖 ": " · covers ",
        "（窗口内不足的天数没有数据）": " (days beyond the window carry no data)",
        "近 7 天消耗": "last 7 days spend",
      "打开面板": "open panel",
      "7 天内": "within 7 days",
      "30 天内": "within 30 days",
        "近 7 天用了 ": "last 7 days: ",
        "最近到期 ": "next expiry ",
        "全部平台": "all platforms",
        "全部状态": "all states",
        "30 天内到期": "expiring within 30 days",
        "即将作废": "about to lapse",
        "7 天内到期": "expiring within 7 days",
        "安全": "safe",
        "30 天以上或长期": "over 30 days or long-lived",
        "按到期": "by expiry",
        "按剩余": "by remaining",
        "按已用": "by used",
        "显示 ": "showing ",
        "没有匹配的积分包": "no matching credit pack",
        "按模型名筛选": "filter by model name",
        "归并家族": "merge families",
        "把同一家的模型合成一行": "collapse one vendor family into one row",
        "，只读到前 ": ", read only the first ",
        " 个": " items",
        "没有匹配的模型": "no matching model",
        " 个匹配未列出": " matching models not listed",
        "按会话标题筛选": "filter by session title",
        "全部": "all",
        "不限标签": "any label",
        "没有匹配的会话": "no matching session",
        "＋标签": "+ label",
        "点一下给这个会话打标签，只存在本浏览器": "click to label this session; stored in this browser only",
        "标签只存在本浏览器，会话滚出最近一段就失效。": "Labels live in this browser and disappear once a session leaves the recent window.",
        "积分消耗": "Credit usage",
        "界面密度": "Interface density",
        "行距与留白，只影响这一页": "spacing and whitespace, this page only",
        "密度": "density",
        "紧凑：一屏多看几行；舒适：保持原来的留白": "Compact: more rows per screen. Comfortable: keep the current spacing.",
        "舒适": "comfortable",
        "紧凑": "compact",
        "指标、图表与时间窗都可切换": "metric, chart and window all switch here",
        "跳到": "jump to",
        "面板渲染出错": "Panel failed to render",
        "刷新页面可以再试一次；如果每次都这样，把下面这行发给我。": "Refresh the page to try again; if it keeps happening, send me the line below.",
        "平台都隐藏了，点上面的图例恢复": "all platforms hidden - click a legend chip to bring one back",
        "点一下显示 ": "click to show ",
        "点一下隐藏 ": "click to hide ",
        "收起数据口径与依赖说明": "hide the data notes",
        "数据口径与依赖说明": "how these numbers are measured",
        "按近 ": "At the last ",
        " 天日均速度推算余额归零需要几天，不是余额比例。": " days' daily rate this many days remain, not a share of the balance.",
        "按近 7 天日均速度推算余额归零需要几天，不是余额比例。": "days until the balance runs out at the last 7 days' daily rate, not a share of the balance",
        "模型": "model",
        "次": "calls",
        " 笔临期": " expiring",
        "近 ": "Last ",
        "近 7 天日均": "last 7 days' daily average",
        " 天日均": " days' daily average",
        " · 横条按 90 天满格": " · bar spans 90 days",
        "积分 · 折合": "credits / value",
        "时间": "time",
        "（点击筛选当天会话）": " (click to filter sessions)",
        " · 日均 ": " · avg/day ",
        "已筛选 ": "Filtered ",
        "周期额度": "Cycle quota",
        "暂无已连接的额度平台": "No quota platform connected",
        "额度速览": "Quota glance",
        " · 先用 ": " · use ",
        " 今日未签到": " check-in pending",
        "上一条": "Previous",
        "下一条": "Next",
        "未读到平台：": "Unreachable platforms: ",
        " 条连接或计价提示（点开查看详情）": " notices (click to expand)",
        "详情": "Details",
        "今日已签": "Checked in",
        "今日未签": "Not checked in",
        " · 连签 ": " · streak ",
        " 今日未签": " not checked in",
        " 今日已签": " checked in",
        " 今日无可领签到": " nothing claimable today",
        "今日无可领": "Nothing today",
        /* ---- 签到引擎（v0.19.0）：登录、领取、自动签到 ---- */
        "签到与每日免费额度": "Daily check-ins & free quotas",
        "四家的每日签到状态、登录与一键领取": "Check-in status, sign-in and one-click claim for all four pools",
        "四家的每日签到由本插件自己完成：不依赖任何连接插件，没装连接插件也能签。下面这份是直接问平台拿到的。": "This plugin performs all four check-ins itself: no connector plugin is needed, and this list comes straight from the platforms.",
        "签到引擎已经装好，但 DSH 还没重启，宿主这一半还没生效。重启 DSH 后这里会直接可用。": "The check-in engine is installed, but DSH has not restarted yet so the host half is not live. Restart DSH and this works immediately.",
        "读不到签到状态": "Check-in status unavailable",
        "签到引擎这次读失败了：": "The check-in engine failed this time: ",
        " 未登录": " not signed in",
        " 读不到": " unreadable",
        "上游今日没有下发可领的签到": "the platform published no claimable activity today",
        " 登录": " sign-in",
        "用 MiniMax 官方设备码：点下面的按钮，浏览器里确认一下就行，密码不经过这里。": "Uses MiniMax's official device code: press the button, confirm in your browser, and no password ever passes through here.",
        "用 WorkBuddy 官方授权：点下面的按钮，浏览器里登录并同意，这里会自动收到令牌。": "Uses WorkBuddy's official authorization: press the button, sign in and approve in your browser, and the token arrives here automatically.",
        "Trae 的登录态由 Trae IDE 自己维护：先在 IDE 里登录一次，本插件直接读它的凭据。也可以把 accessToken 贴进来。": "Trae maintains its own sign-in: sign in once in the Trae IDE and this plugin reads its credential. You can also paste an accessToken.",
        "Qoder 没有扫码登录：在 qoder.com.cn 后台生成一个 Personal Access Token（pt- 开头），贴到下面。": "Qoder has no QR sign-in: generate a Personal Access Token (starting with pt-) in the qoder.com.cn console and paste it below.",
        "发起登录失败": "could not start the sign-in",
        "正在发起…": "starting…",
        "在浏览器授权": "Authorize in browser",
        "获取设备码": "Get device code",
        "在打开的页面里输入这个码：": "Enter this code on the page that opens:",
        "打开授权页面 ›": "Open the authorization page ›",
        "授权二维码": "Authorization QR code",
        "在打开的页面里登录并同意，这里会自动收到令牌。": "Sign in and approve on the page that opens; the token arrives here automatically.",
        "已登录": "signed in",
        "登录没有完成": "the sign-in did not complete",
        "已保存：": "saved: ",
        "这个令牌用不了": "that token does not work",
        "领取中…": "claiming…",
        "领 +": "Claim +",
        "领取": "Claim",
        "换账号": "Switch account",
        "领取失败": "the claim failed",
        "：今天已经领过了": ": already claimed today",
        "：领到 ": ": claimed ",
        "没有领到": "nothing claimed",
        "签到失败": "check-in failed",
        "领到 ": "claimed ",
        "已领 ": "already ",
        "没活动 ": "no activity ",
        "未登录 ": "signed out ",
        "失败 ": "failed ",
        "今天没有可领的": "nothing to claim today",
        "今日还有 ": "still ",
        " 件事": " left today",
        "清掉这一家的登录状态": "Clear this platform's sign-in",
        "每天自动签到": "Automatic daily check-in",
        "到点": "at ",
        " 自动跑": " ",
        "上次 ": "Last ",
        " · 正常": " · ok",
        "还没跑过": "never run",
        "签到中…": "checking in…",
        "立即全部签到": "Check in all now",
        "自动签到每天只跑一轮；已经领到的不会再问平台，出错的那家下一轮会重试。": "The automatic check-in runs one round per day; claims already made are not re-queried, and a failing platform is retried next round.",
        " 今日未领（周期 ": " unclaimed (cycle ",
        " 今日已签": " checked in",
        "今日未签 +": "Not checked in +",
        "今日已签 +": "Checked in +",
        " · 周期 ": " · cycle ",
        " · 按设备去重": " · deduped by device",
        " 个号都签了": " accounts signed",
        " 个号签了": " accounts signed",
        "成长值领取": "Growth credits",
        "成长活动": "Growth activity",
        "还有 ": "Also ",
        "上游：": "Upstream: ",
        "本月已用 ": "This month: ",
        "% 较上月": "% vs last mo",
        "已更新自动推送设置": "Auto-push settings updated",
        "每日自动临期提醒": "Daily auto expiry alert",
        "推送时段": "Send hour",
        "提前天数": "Warn days",
        "开启后仅在未来几天存在到期积分时每天自动提醒一次": "Sends once per day only if credits expire within warn days",
        " 到期明细 · 共 ": " expiries · total ",
        "日期 ": "Date ",
        "标签名": "Tag",
        "侧栏与提醒": "Sidebar & alerts",
        "密钥与推送": "Keys & push",
        "界面与数据": "UI & data",
        "侧栏到期提醒条数": "Sidebar expiring rows",
        "0 = 关闭到期提醒；1–3 会在焦点卡片后展示更多近期到期行": "0 = off; 1-3 shows up to 3 upcoming expiry items",
        "0（关闭）": "0 (Off)",
        "提醒": "Alerts",
        "魔粒": "magicubes",
        "美元余额": "USD balance",
        "月度账单归档": "Monthly archive",
        "本机留存 · 含已过期作废记录": "Local history including expired credits",
        "已过期 ": "Expired ",
        "本月": "This month",
        "配额窗口": "Quota window",
        "硅基流动、智谱 Coding Plan、小米 MiMo、DeepSeek、Kimi、OpenRouter、Grok 及阿里云/火山/百度云支持通过只读 API Key 或子账号 AK/SK 实时查询；Google Antigravity 暂未开放公开账单与配额 API，故不包含在内。": "SiliconFlow, Zhipu GLM Coding Plan, Xiaomi MiMo, DeepSeek, Kimi, OpenRouter, Grok, Aliyun, Volcengine, and Baidu BCE are queried live via read-only API Key or IAM AK/SK; Google Antigravity has no public billing/quota API and is excluded.",
        "支持 DeepSeek · Kimi · 硅基流动 · 智谱 Coding · 小米 MiMo · OpenRouter · Grok · 阿里云 · 火山方舟 · 百度千帆": "Supports DeepSeek · Kimi · SiliconFlow · GLM Coding · Xiaomi MiMo · OpenRouter · Grok · Aliyun · Volcengine · Baidu Qianfan",
        "去设置添加密钥 ›": "Add key in Settings ›",
        "管理密钥": "Manage keys",
        "余 ": "Left ",
        "授信 ": "Credit ",
        "冻结 ": "Frozen ",
        "到期续费：": "Renews: ",
        "去控制台获取 ↗": "Get in console ↗",
        "请填写 ": "Enter ",
        "检测到插件但未登录，请先在对应连接插件内登录": "Connector installed but signed out — please sign in via the connector plugin",
        "未装或未启用插件：": "Plugin missing or disabled: ",
        "已复制安装命令": "Install command copied",
        "复制安装命令": "Copy install command",
        "请在 DSH 凭据里配置 ": "Set in DSH credentials: ",
        "获取 Token ↗": "Get token ↗",
        "现金充值与赠金余额": "Cash top-up & bonus balance",
        "硅基流动": "SiliconFlow",
        "硅基": "SF",
        "总余额与赠金/抵扣余额（支持 cn/com）": "Total, cash & bonus balance (.cn / .com)",
        "智谱 GLM Coding": "GLM Coding Plan",
        "会员套餐状态与 5h/周/工具配额": "Membership plan & 5h/weekly/tool quotas",
        "现金余额与代金券余额": "Cash & voucher balance",
        "小米 MiMo": "Xiaomi MiMo",
        "现金、赠金、授信与冻结余额": "Cash, gift, credit & frozen balance",
        "美元充值总额与已用消耗": "USD top-up & usage",
        "团队预付美元余额（Management Key + Team ID）": "Team prepaid USD balance (Management Key + Team ID)",
        "阿里云百炼 / 千问": "Aliyun Bailian / Qwen",
        "阿里云": "Aliyun",
        "账户余额与百炼资源包余量/到期": "Account balance & resource packs w/ expiry",
        "火山引擎 / 方舟": "Volcengine / Ark",
        "火山": "Volc",
        "可用余额、现金与赠金": "Available, cash & bonus balance",
        "百度智能云 / 千帆": "Baidu Qianfan",
        "百度": "Baidu",
        "现金账户余额": "Cash balance",
        "读取报错": "Read error",
        "暂未配置开放平台 / 云厂商 API（支持 DeepSeek、硅基流动、智谱 Coding Plan、Kimi、小米 MiMo、Grok、阿里云、火山、百度等）": "No API or cloud keys configured yet (DeepSeek, SiliconFlow, GLM Coding Plan, Kimi, Xiaomi MiMo, Grok, Aliyun, Volcengine, Baidu, etc.)",
        "前往接入 ›": "Connect ›",
        "测试失败": "Test failed",
        "测试通过：": "Test OK: ",
        "测试中…": "Testing…",
        "测试": "Test",
        "连接插件": "Connector",
        "云账号": "Cloud IAM",
        "按住卡片左侧 ⋮⋮ 拖动即可调整展示顺序，或用右侧开关隐藏不需要的平台（同时作用于主界面、订阅页与侧栏）。": "Drag ⋮⋮ on the left to reorder cards, or toggle switches to hide platforms across Overview, Subscriptions, and Sidebar.",
        "恢复默认顺序": "Reset order",
        "拖动调整顺序": "Drag to reorder",
        "已连接": "Connected",
        "未配置": "Unset",
        "上移": "Move up",
        "下移": "Move down",
        "全部平台开关与拖拽排序 ›": "All platforms & drag order ›",
        "平台": "Platforms",
        "平台显示与卡片排序": "Platform visibility & card order",
        "支持拖拽调整顺序": "Drag & drop ordering",
        "已保存，正在刷新…": "Saved, refreshing…",
        "保存并接入": "Save & connect",
        "取消": "Cancel",
        "未接入": "Not connected",
        "配置密钥后实时查看": "Configure key to view live",
        "登录 / 获取密钥 ↗": "Sign in / Get key ↗",
        "立即填入密钥": "Enter key now",
        "连接异常": "Error",
        "+ 添加": "+ Add",
        "管理 ›": "Manage ›",
        "接口": "API & Cloud",
        "API 与云平台余额": "API & Cloud Balances",
        "已配置的开放平台与套餐 · 点卡片进「订阅与额度」": "Configured APIs & plans · click a card for details",
        "开放平台 & 云厂商 API 接入": "API & Cloud Platform Integrations",
        " 个已连接": " connected",
        "支持硅基流动（含赠金/抵扣余额）、智谱 Coding Plan、小米 MiMo、Kimi、DeepSeek、OpenRouter、Grok、阿里云百炼、火山方舟、百度千帆。": "Supports SiliconFlow (incl. bonus balance), GLM Coding Plan, Xiaomi MiMo, Kimi, DeepSeek, OpenRouter, Grok, Aliyun Bailian, Volcengine Ark, and Baidu Qianfan.",
        "前往配置密钥 ›": "Configure keys ›",
        "待连接": "Not connected",
        "无有效积分": "No active credits",
        "每日免费额度": "Daily free quota",
        " 个有效包": " active packs",
        " 批积分": " credit lots",
        "预计过期 ": "Est. waste ",
        "首笔 ": "First ",
        " 分 · ": " pts · ",
        " 个平台，共 ": " platforms, ",
        "登记余额": "Set balance",
        "输入当前余额（元）": "Current balance (CNY)",
        "点击切换平台": "Click to switch platform",
        "近 7 天各平台消耗占比": "7-day usage share by platform",
        "点击切换查看该平台近 7 天消耗走势": "Click to view this platform's 7-day usage trend",
        "关掉的平台不出现在左边侧栏（含积分、额度与 API 余额）": "Switched-off platforms are hidden from the left sidebar (credits, quotas, and API balances)",
        "悬停柱子查看当日详情 · 点击柱子直接筛选当天会话": "Hover bars for daily details · click a bar to filter sessions",
        "悬停柱子查看当日详情": "Hover bars for daily details",
        " 当日明细": " daily details",
        " 次": " calls",
        "跳到完整会话列表 ↓": "Jump to full session list ↓",
        "清除筛选 ×": "Clear filter ×",
        "当日共有 ": "On this day: ",
        " 条会话，此处展示前 6 条；下方「积分会话」已同步筛选。": " sessions (showing top 6; full list below filtered).",
        "当日共 ": "That day: ",
        " 次调用，未关联到最近 200 条独立会话记录（多为早期记录或后台汇总）。": " calls (outside latest 200 standalone session records).",
        "当日没有会话记录": "No session records on this day",
        "点击展开详情": "Click for details",
        "收起 ▴": "Collapse ▴",
        "详情 ▾": "Details ▾",
        "前往「订阅与额度」 ›": "Open Subscriptions & Quotas ›",
        " 个有效积分包": " active packs",
        "点击查看积分包明细": "Click to view pack details",
        "收起明细 ▴": "Hide details ▴",
        "点开看明细 ▾": "Show details ▾",
        "只看有消耗": "With usage only",
        "隐藏仅调用免费模型且未花积分的会话": "Hide free-only sessions with zero credits & cost",
        "该平台连接插件未返回历史消耗积分，仅展示官方单价折合金额": "Connector didn't report historical credits spent; showing list-price estimate only",
        "未返积分": "Unreported",
        "可用通用积分": "General available",
        "总授信额度": "Granted quota",
        "已消耗 ": "Consumed ",
        "下次刷新 ": "Next reset ",
        " 个资源包": " resource packs",
        "已消耗积分": "Credits consumed",
        "Work 专项": "Work bonus",
        "积分包 ": "Pack ",
        "订阅周期": "Billing cycle",
        "平台未单列的余额": "Balance the platform did not itemise",
        "无到期日": "no expiry date",
        "批次 ": "Lot ",
        "当前余额": "Current balance",
        "输入栏行内积分提示": "Inline composer credit hint",
        "将最紧迫的消耗/签到提示并入输入框工具栏同一行，不单独占行": "Merged inline inside the composer toolbar instead of taking a separate row",
        "优先 ": "Use ",
        "积分与额度速览": "Credit & quota glance",
        "总余 ": "Total ",
        "今日待领：": "Daily claim: ",
        "近7日日均 ": "7d avg/day ",
        "点击查看完整看板": "Open full credit panel",
        "每天用多少才不浪费": "Daily spend to avoid waste",
        "按到期日倒推：每天至少用多少，才能把这一家的积分花完": "Worked backwards from the expiry date: the daily spend that clears this balance",
        "选一个平台，拖滑块改「每天用多少」，看它的钱还剩多少": "Pick one platform, drag the daily-spend slider, watch what is left over",
        "要一点都不浪费，每天至少用 ": "To use it all, spend at least ",
        "每天用 ": "Spend ",
        " 积分/天": " credits/day",
        "（这家还没测到消耗速度）": " (no measured rate for this platform)",
        "（现在基本没在用）": " (barely used right now)",
        "（现在约 ": " (now about ",
        "按这个速度，这一家的积分到到期日都能用完": "At this pace every pack in this platform is spent before it expires",
        "按这个速度，会作废 ": "At this pace ",
        "（比现在少作废 ": " will expire unused (",
        " 积分/天）": " credits/day)",
        " · 会作废 ": " · waste ",
        "滑块只改这一个平台；其余平台的数字不动": "The slider only moves this platform; every other platform stays put",
        "另有 ": "Also ",
        " 积分平台没给到期日，不参与这一步推算": " credits have no expiry date from the platform and are left out of this simulation",
        "未测到速度": "no rate yet",
        "会作废 ": "waste ",
        "没测到消耗速度": "no measured rate",
        "现在每天约 ": "now about ",
        "可用完": "all spent",
        "剩 ": "left ",
        "MiniMax 其余余额": "MiniMax unlisted balance",
        "和侧栏、订阅页是同一个平台开关，关掉就全部隐藏": "Same platform switch as the sidebar and subscription tab; off hides it everywhere",
        "暂无有明确到期日的积分包": "No credit packs with a known expiry date",
        "签到与每日免费额度巡检": "Daily check-ins & free quotas",
        "签到与每日额度巡检": "Daily check-ins & quotas",
        "积分池合计": "Credit pool",
        "其中 ": "of which ",
        " 积分 ": " credits ",
        " 天内到期": " days",
        "每日额度": "Daily allowance",
        "现金余额": "Cash",
        " 个密钥": " keys",
        " 个平台在册": " platforms configured",
        "每天重置，攒不起来": "resets daily, cannot be saved up",
        "7 天内没有到期": "nothing due within 7 days",
        "还没读到数据": "No data yet",
        "面板取数被 DSH 登录校验拒绝，刷新页面即可": "Panel read was refused by DSH sign-in; refresh the page",
        "点这里重试": "click to retry",
        "本次刷新失败，下面是上次的数据": "Refresh failed; showing the last successful data",
        "在侧栏显示这一块": "Show this block in the sidebar",
        "关掉后侧边栏底部不再占位置；面板仍可从插件页或快捷键打开": "Off removes it from the sidebar entirely; the panel still opens from the plugin page or shortcuts",
        " 在 ": " due in ",
        " 天后到期": " days",
        " 今天到期": " today",
        "自定义开关与排序 ›": "Customize switches & order ›",
        "顶部、侧栏与订阅页显示四家签到（WorkBuddy / Trae / MiniMax / Qoder）、WorkBuddy 每日任务与魔粒巡检": "Show check-ins for all four pools (WorkBuddy / Trae / MiniMax / Qoder), WorkBuddy daily tasks and the magicube strip in Overview, sidebar and Subscriptions",
        "顶部本月消耗与环比徽章": "Monthly spend & MoM badge",
        "总览顶部显示本月累计消耗与上月对比环比": "Show current month spend & MoM delta badge in Overview",
        "折叠未接入平台卡片": "Collapse unconnected platform cards",
        "订阅与额度页默认将未接入或待配置平台收纳进折叠区": "Group unconnected or unconfigured platforms into an expandable drawer",
        "增强功能与快捷组件": "Enhanced features & widgets",
        "未接入平台": "Unconnected platforms",
        "展开配置": "Expand to setup",
        "已开启 DSH 设置密钥同步": "DSH key sync enabled",
        "已关闭 DSH 设置密钥同步": "DSH key sync disabled",
        "同步 DSH 设置中的密钥": "Sync keys from DSH Settings",
        "默认开启：自动读取 DSH 设置密钥并同步新增；在 DSH 设置删除后不再自动复写回去": "Enabled by default: imports keys from DSH Settings and syncs new additions without overwriting keys removed in DSH.",
        "今日待领": "Pending today",
        "今日已齐": "All done today",
        "今日魔粒 ": "Today's magicubes ",
        "每日重置，当天用完不亏": "Resets daily; use before reset",
        "保存手动余额失败": "Failed to save balance",
        "删除失败": "Delete failed",
        "复制失败，请手动复制": "Copy failed; please copy manually",
        "样本不足": "Low sample",
        "重试": "Retry",
        "网络波动，正在重试": "Network hiccup, retrying"
      } };
    /* Read before any module-level t() runs, so a stored choice is in effect
       for the constants defined above the preference store. */
    var LANG = (function () {
      try {
        var raw = window.localStorage.getItem('dsh-credit-expiry:prefs');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.lang === 'en') return 'en';
        }
      } catch (e) { /* private mode, first run */ }
      return 'zh';
    })();
    function t(zh) {
      if (LANG !== 'en') return zh;
      var v = LOCALE.en[zh];
      return v === undefined ? zh : v;
    }

    /* Everything animated here is decoration: the numbers are readable with the
       motion disabled, and prefers-reduced-motion turns all of it off. A panel
       that jitters under someone's eyes while they read a deadline is worse
       than a static one. */
    var CSS = [
      '@keyframes cxeFadeUp{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}',
      '@keyframes cxeGrow{from{transform:scaleX(.001)}to{transform:scaleX(1)}}',
      '@keyframes cxePulse{0%,100%{opacity:1}50%{opacity:.5}}',
      '@keyframes cxeSpin{to{transform:rotate(360deg)}}',
      '.cxe-in{animation:cxeFadeUp 320ms cubic-bezier(.22,.61,.36,1) both}',
      '.cxe-track>div{transform-origin:left center;animation:cxeGrow 560ms cubic-bezier(.22,.61,.36,1) both}',
      '.cxe-card{transition:transform 160ms ease,box-shadow 160ms ease,border-color 160ms ease}',
      '.cxe-row{transition:background 110ms ease}',
      '.cxe-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.045))}',
      '.cxe-card:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,.10)}',
      /* 日历格子比旧版大了一圈：整块放大 7% 会压到邻居，改成轻微上浮 + 投影。 */
      '.cxe-cell{transition:transform 120ms ease,box-shadow 120ms ease}',
      '.cxe-cell:hover{transform:translateY(-1px);box-shadow:0 4px 12px rgba(0,0,0,.10)}',
      '.cxe-spin{display:inline-block;animation:cxeSpin 900ms linear infinite}',
      '.cxe-pulse{animation:cxePulse 2.6s ease-in-out infinite}',
      /* Filter chips: pressed state is carried by aria-pressed, so a chip is one
         button and reads as one control to a screen reader. */
      '.cxe-chip{border:1px solid rgba(127,127,127,.24);background:transparent;border-radius:999px;padding:2px 9px;font-size:10px;line-height:14px;cursor:pointer;color:inherit;font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.cxe-chip:hover{background:rgba(127,127,127,.10)}',
      '.cxe-chip[aria-pressed="true"]{background:rgba(127,127,127,.16);font-weight:600}',
      '@keyframes cxePopUp{from{opacity:0;transform:translateY(4px) scale(.985)}to{opacity:1;transform:none}}',
      '.cxe-inline-chip{appearance:none;-webkit-appearance:none;border:none;outline:none;background:transparent;border-radius:var(--dsw-radius-sm,6px);padding:0 8px;height:28px;margin:0;display:inline-flex;align-items:center;gap:5px;font-family:inherit;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,#5c5c60);cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums;transition:background 140ms ease,color 140ms ease}',
      '.cxe-inline-chip:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.10));color:var(--dsw-alias-label-primary,#1c1c1e)}',
      '.cxe-inline-chip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-alias-state-business-primary,#3b82f6);outline-offset:-1px}',
      '.cxe-inline-pop{animation:cxePopUp 160ms cubic-bezier(.22,.61,.36,1) both}',
      '.cxe-acc-body{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows 260ms cubic-bezier(.22,.61,.36,1),opacity 200ms ease}',
      '.cxe-acc-body[data-open="true"]{grid-template-rows:1fr;opacity:1}',
      '.cxe-acc-inner{overflow:hidden;min-height:0}',
      '.cxe-acc-caret{display:inline-block;transition:transform 220ms cubic-bezier(.22,.61,.36,1)}',
      '.cxe-acc-caret[data-open="true"]{transform:rotate(180deg)}',
      /* Printing is a real output path for this panel (a monthly report), so the
         controls that only make sense on screen are dropped and the ink-heavy
         fills fall back to hairlines. */
      '@media print{.cxe-noprint{display:none!important}.cxe-in,.cxe-track>div,.cxe-pulse,.cxe-spin{animation:none!important}section{break-inside:avoid;background:#fff!important}}',
      '@media (prefers-reduced-motion:reduce){.cxe-in,.cxe-track>div,.cxe-pulse,.cxe-spin,.cxe-inline-chip,.cxe-inline-pop,.cxe-acc-body,.cxe-acc-caret{animation:none!important;transition:none!important}.cxe-card:hover,.cxe-cell:hover{transform:none;box-shadow:none}}'
    ].join('');

    /* Injected once per page mount rather than into document.head: a plugin
       should not leave global styles behind after it unloads. */
    function Styles() {
      return h('style', { dangerouslySetInnerHTML: { __html: CSS } });
    }

    /* Official brand marks, inlined so the panel never depends on a CDN and
       keeps working offline. 48x48 PNGs, 1.7-4 KB each. */
    var ICON = {
      wb: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAADAFBMVEVMaXFjTfJpS/pnSvNMds1WWtJqS/tmYuxmS/ZJh8tqTP9pS/pqTPzRyvlpSvhUWNRPadBMdc5lSPJMe85nSfZmSvNnSfVoSfdSXdFRWs9lSfBVV9dYWtpsTP9sTf+4vu1sTP9Od85rTf9TZddObNFOas1UYNaupPNRW89RW87LyfRZU9xbUd9dSuFfTOdfTOdNd8uyt+lJgcmor+bi5ffLwfnAw+yqqutWWtDBtvd2Yejr5/zd1vpiSuloVelfT+NYV9tiR+tnSvZjTO9mSfR8jdr///9oS/ZpS/ppSvhrTP5mSvNmSvRPd9P19P5lSvJlS/BqTPthT+trTPzw7f7s6P5QdNPy7/77+/9kTO9jTe7w8fz19v3t7fzv7/38/P9OdtJjSOzx8/zz8f74+f7n5vtlTPJIjMtJicxgUulnS/Tz8/3u7P5Sbtbz9f1iR+pKg83+/v9RctRUa9leT+VRdNXs7Pzt7/xhSOjp6ftMgc9MfdDt6v5WZNvr6vzk4/teVOhKhs708v5PctHy8f5VaNtgSufo4/5dVeNQYtBOetJHj8pYXd5eUuVXYdxiSer2+P1Ob8/49v5QZtDm4f5fTOZbU99gSOfi3/tiTOxiUO1bWOJaWeBeTePq5f5kS+5PaM5cUeNZV95UaNdPddFYYN1Kfszu6v5Pa85RX9BXXNpgTuhWZNhTbdhUcddNcs5fSeXFu/nd1/ysvOpLgM5aXeDY0fxPb9Hk3v5Qa9Hq5v5iTOlvUfibjPTp6/tWedRRbtdTb9dXatp0Z+teS+NcTuBWYNhSW8+pmPmHcfW6vfF0ceSdlfHU0/jW3/RYg9O0pfl6mNyer+dzjdp5buvDwfJgcdtpWurd3Pm/svx3XPh+i+K8zO5nTu6NpeKNiexnktaSgfJrhtu1xOyMevHM1vKQevqEavyttutvVu6WgfO2rvSzsPJiXeS6tfPHzvKio+7LxfiftuZgYd5rYOne5PdnbuGKj+V3geR/otvQ1PWPnOiDnOBndNbI0/Btdt4FXNyDAAAA1nRSTlMAE25T/hr0Bhr+kFvN/SZgL4D1/WnO83nbxpCX9vruqNtkufTXoYMp+vDQcsyUu+6aj99K9+q4M3mQv/rq3vne0P32aP4r///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+jtbVYAAAAAlwSFlzAAA9hAAAPYQB1ayvdAAABUpJREFUSMeFlndYE3cYgE8UkKEIinvvbfce//hcpGkSqnASk0CAIDQhEBlKGEEIICJKoChQEAQOpBHZqwwpopThnrj3Hq3dtfP77hIUCfrmeXiSh/e9fLnL734hiBcZbmM9c/rUKVOmTp9pbTOceAVDzGw/64et2ZCX6MOtLVYNwMJ6sLexNDOhr1p157bFOEtT/kjbL0xxp6rhXLPtyIH+UIsVpmiua2hIr2y2GPqib8Mx6a/obEhPT990boXTmP7+GCfTnGf8TY2dTk5m/ebhDMIx1HMbG3O7OJznpho5dhD/fAPouY2urpFVzZyxfZ/c0tGkLZdzOvHwoO/e7X+Ow3E0nt1xcrmcC3xuAJ9z5UgVTOMaGbnb38XFpWv58nGG6+uArtGRMzWb3c416qtXe9fJl49lr/lEAZcrEDgL1vYBLwCuoLIRp0F9dWwsv4XLnch83xzgn87AWmcDa/GZQHCvBX328LF8fprLsWYH/CaasZbQWSgUrgGEiLNz17F01NFHnZ+WJpM13sfL5yjME+at6c+lljo4N5Hs0ZnDo+/m4fE2fOS8PIP+dR/X6lw18GFdXNyZ4Q06+OvWzSNs8rKy1mRlrXxG+xO1RoPDu7PD+4+orKzzRp0kyfeJiVlZrP6lgUPRas16f9RF3t58/oiblzyBS9eq0CcXEksZHc2NyNlKjWa9RIJ6nCKWX3UzJSXFMxAenp4taRB8RHzcdLb91Kn2Xxh9Y/thjUYicXd3F8XFKRTqQyubIEgJBDw9A7v4JPkhsexBb2ZmZnR05uHTDw9d6cXDgw+2wvvB2T17mpoSwtgCuE+S3sQnmYzv4+OjVsPw4ItEItD5T05t3bp1D5KQkJARlhEWFhZYSboR26tAj2b0fWBL3EUiL4VC3HslMRGCkJCQ7QkYYBEYdo/vRix7bNQ1fbpC8uOj7OzsRGjyQ7ABKioygM444tMWZpp9OPwG0L0UAYru32pra3NyMMlnkp3YVCRkVDSNIJY+yvTB4Q06+E//iCoqKko2Jj29/NOJO4EDFcAHxJL8h2o1qzOH9/krPj4+KmrbtqLk5OSc7IIcHzj7j/MBSA5ULCHsdvSo2VPj5RUQIO4+Exy8f78hweZnvL4ePTuAg5AMJcx3FHQbpgkQi0/sBYKDg5l3gQaqXiyeFhQUYHLQnCAWF/RImMOLxbrqtrayMuXeNowKC0vjS6NKoy5gQP6u12OyGNbDIr2+G4cX63S/lgWFhoYGBUGk/A4aJiv8AQN11DZMFuESnaz/T4S6TnYZdIqisAlSAm34R3ndDYsLhaUd+snMZjFJ33EXfJnMq5WieTQVSoX+feJ6kBaqIAr7agxOKqGYxN5mJnec0eGKukVRtFTK49FgeByHGJAmJSUdPUKSFylKWTjLnL0xze04wyzAGxRN86S0lIcz7GuV8kCOiIgIDw8/fjUiiUcp5xpvleP3Mwu2WisFeFJeAM7wk9GOAVSq8Ajp7L6NaNQsXN/kDS1NY0IzQ+uOoq6KifFDYlTho0c9u33byXDBHtHS8JDSdOsGLC5G1NSorPz8fBE/K9WM5zeIaWi4tWrLtQBNX8aX667WqCDw9d0C+PrZ99+CpnmAcqI+tb6+PjVVW34Eiz/ZYAuD/Yub3OtiktxQ9i1QAslJ6MVHi5kCZ7KaMXAbffMtkrz7FbKrpKTk+K1/Tw4bNrq4GBIrqzdGmdzY39HJ/tkMYANRank5kxSrXrMc5LfAuwtPfwNgs7kvGTbH/CW/Nua9N+F7gKl2QZM62978VT9ozO0mTRi/YP78BeMnzLEbaP8PbZs7ZcnTSNgAAAAASUVORK5CYII=',
      tr: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAAAMFBMVEUKCw0y8Iwjml0ZYT0PKB0jmlwMGRUt03wNGRUrxXQefUwefkwqxXQlqGUmqWUURC13+a/8AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAeUlEQVRIx+3USQ6AIAxA0RZBJof739YAboyQlgQSTfpXXfQtRBRAkga3EL0AEv0FHLra3gSqfoBqPFjhMZBA23jvb4YDtEWMZR/R0CDtZ5H2s2CBAOA8D2QR0pCE4T10KIPzpvNY3awXNwfkz7Tnen8UnKqd/Iil0V3ptgPv4rhglQAAAABJRU5ErkJggg==',
      mm: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAADAFBMVEX///8Arv8Acv8Ae/8As//8/v8AsP/+//8ArP/9/v8AgP/9//8Adv8Agv8AeP8Aff/8/f8Amv8AmP902/8Asf8BuP8Atv8Auv8B4P8ApP8Bhf/7//8AjP8Atf8Aof8Aqv8Alf8Ao/8Aif8Ak/8Ad/8AvP8AkP8AdP8Agf8Apv8Ahv8Ah/8Anf8Ap/8Anv8AtP8AqP8AfP8MwP+P5/8Am/8A4v9l1v/+/v8Akf8Ac/8AlP8/yf+c7f943v+f7/+I5P+W6v+k9/8Ajf8Uwv8Bvf9c0/9Dy/8Cv/9GzP/5/v9t2f+4+v+2+/+F4/+y+v/W+/+B4f+o+P967/8n4/9T6P9E5f8AiP8Ajv8Aov8Be/8hxP9T0P9Lzv8uxP9+4f+0+P/2/f9X0v+s9v+q8/8lxv+Y7P8Bw/+M5v+K8P8A3f+Z9P8Byf+s+f+L9P8/5v9z8P8axP9e6v/u+v/V9P973v8umf8Oif80xv9JzP82yP9i1P9Qzv+k8f9r2f+T6f+A3//k8v9+3v+r6f+U8/+87f9e1P/x/f+w9v+D8P/q/f9u3P/e+/8G4v+f9f+A8f9p7v8A0P9Z7P9u6/9Q4f+E8/+c9v+Q9P/R+v/i9//R8v/m+P+dz/8Jh/+/9/+O4P9T7f9g1P9esv+i5v+07f/N+P+v+f+g8/+79/+78f8z5/+b7/+C7v+F5v965P8o5/+h9/+R8P8dlP9K6f9x4/8U4/9j7P9R2f8e5P803v9Q6/9k4P8e4f9F3P8W3v9h5/884v8P3/8I3v993P932P8Ytv9hz/8etv8asf/X7P+Y4//J5P+Ewf9Kpf/I5f8Wjf/b7f9Zr/8CiP/U6v8oxf/A+v8Uvf8HxP9j1f+13f+U7f+m8/+n9P8zzP8h4/+N6/+G6f8Wyv9f2f995/8A2v8/0/946v8p0f8P0f90wv8V1/811/+W9f8Civ/T7f+p2v8Is/9jw/941f9Jt/+Z3P9Iuv8Kpv+05/990f+Q0v8xt//Q9P85wf+c3//Y9v9Hv/+j5f9+QMpEAAAACXBIWXMAAAsTAAALEwEAmpwYAAAE40lEQVRIx9VVd1STVxx9kB3Il/ARssggEFYYYQQIWzZh76EgW4aCgIjiAmWLIIIMcdRtXXXVWffsbq3de0+6W7trf1/gQBLLaf2rp/ecnPMl5953733vy/sh9D8BjUGA9i/JFA5j8pEz9TQz/DjEupyWx194rp74TuHMvLKOyUCMJ596+ljjli2Nzy7esbkFJH/vwqD4QQIKKty8ONcRI3kyAWwSqfH5Z8CUw2AYh4PlKVrkh15djJnnstm58GE6sUQiFlu0owV+B4aZAR+NXfvtl2++/FTEZuZiGKbASCRPNpMlUt6+zTr21c/f/fDTGNLbNAb6tZYqk+P4uIuIjSkcAQoFkUukdBE7ZGcH4K7ym5vQdCoKalCprt9ytwlXOnkqHP1NQWGOYSQmy2U8W4Pjrj/eort9C7Rphz9879X/qbYRK51I5v6mAH9HBYnNFGWJNTa4Wir8/u6NRcigNwX9LgQHFxbJ3FQHfxA4iWyz7XALd6Hw5pghHfij192keLYtRNI5mDpinkyWUqyxw12lzjLZDcQxElyl0nMsNOMiJgYdoIQCGijBwMbCXe4mM/l6k4EFDXWU8qhurkQmNmYOwHT8cAfYIKnQg841uabXmTDYNS9SRReqA8RKFpvkSYL8LBdxNjSGBmBA5uZr9Q+Cgg7Pn8fnyuRqu/AsEYvpBHRbHV/tLneW0alkHl8/E7wYg/3zYwiFRYCDeDwry1YM9ABYXpoDgUy4KivJGr1M4HWmv1/nIXTFbew0DhpNAKRxlUqFzh4yEEisJNsMBJT0Dz77BBQqupvUXY3juIUa2HKhsxvBp3J5VrzVBgKz9AtnPv/43ZcjeVy6h7M8J0cOZGege8gIA3DgNRtGqrlw6fz5D9+c7cWXkKkmdAKySRAOZJ7kCf19paC6y5mDg6dO5QWWRkTyrXhkMpdLNTGhTylUqjZDwdErmRkXz517r2h5bNOdCC8+n8eTkLlgJQMvQvDSqP5Rm6GRy5cyLg6cOLHWN2rO0sD82V72hA9hMpko1ujVQJmPZZwc+Oj9w8ETkiWzvSL5PAgGIEus+PydBq8GskYlVzLrBtIOvnNobnCcb9Ty2MD8iBg+uMD+8O1jvGILEQ3dZ7E+ravi7fJEkCwryosGk5hIe3v7SK/a/CW7jP4P0CI5vaZuYV/F0ddWeSfOtVy5fU5eYFNpbURE7Z2m2OhtxnxCcDodLCpaqw6UTUigS15sdGD00uVFRTtpRhctDXWnVz5as2HhxuGq3r0hQbO8Q1MaQLOsPap9+zLfuFfuGlaA0hWVAp+3jp9Mq/6iN+yN11eElBGa5tXBlhO4Wm+ggGvtIYFAsG7/2fV9w0NhqcXFJSUrwGeVd3loaGJKc0ODpeGlQQh8BAIfXajqodQFewoKOotLVgQFBYFTeWjK6jijW8YaVfusE/j4pB/fsLAz7MiCpIT4+PiC4q0Ph0z0sbSsNz6H7kcERKjTdSNoZDhVp0jYp0W7D5TNKk8Mbl9jVJrY1v2CykrB2W6EejYOhYEiIelFMxrqCTkUvHblGsr98wQVdh7s2mcN6bQVfVVHUvckpSYjUBQuamsb1d34xkfnN1mfhpLTulp7w8K2anXWU+Pp/mkIoOnMeva2VhXv1k5P1H8apIjW0aFFtAeY07SZYsyseCD6f4u/ALgmS0ixUxJxAAAAAElFTkSuQmCC',
      qd: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAADAFBMVEVMaXH///8h1GL9/f3///+9x73+/v7////U2dlDiGLv//////////8p2Vsp21v9/f0cOhwp3l3///8j22QADwAp21wp21sKIB305+c3sjc7ajsq2Vsq21v////r6+uBjYRna2cf2VMs213///8QHRCrzrjc6+COtJf1+vZ5lYK5ubmdnZ/s7OyZtqLw9vLa2tskrUh1dXUmylYq2Vzm++0r4V4ozldmj3A6X0b8/vwehjwaWy4q2lsnxlQhgj4p0Fgny1Yluk8bdDggmEIbYzF/f3/19fVmf2vKysrS49jv8/G/1MUp2lxaWlq+vr65ubmmpqjs7OzCwsUksEwgi0G9vb0ktU4ozlbk5OS6urqhoaEjn0fJycknwlN6enodUCvS0tLS1dPU5tjO3NEoylbAwMHJycny8vLL2s/BwcHPz88o5F3X19fg4OD7+/tOyHAxoFEjrkvf398lu1C8vLwt4mDKysrZ2dkdcjf5+fm8vLyrq67m5ubT09NaWmLv7+/W1tbk5OSwx7jc3NxG5nMq1lvE2MnM6dMx22ImwVOu8cEz3GMq2lwkokhz54vW2dj6+fko2lqnn6fo6OjX19dMblb1/ffI3c7L2c/x9vSyxrc13GTw//XB3MhNhWOvy7ce3lXm7uityLSe8rbN59QX2E3p9Owx2mHY5duftaTl8ugomUoOrzwnxFSL0IsnvVIgkEAr4F4nzVYbczclvlIlsEwjqUk4tFsksU1a3H5V/1WGmoYkrEsp11smwVIkpUgnt1AdfDgikEQluE8koUckrkwnylYp3VwjoUYq21z///8q2Vsq2lsjoEcr5mAr4F4r5WD8/Pwr2127u7z+//8jokct62L+/v8j2lcs52Er3l0s2177+/v8/Pz8/vwt6WL9//0r5V8s6WEn2lor418p3Fz9/f33/Pkt4GBE33Ab2FGT7awp01nz8/Pp6en5+fld8Ye8vL22traO7Kkc3VPy//jj7eZf44Sm9Ly+9M7J9tZP4Xjg+ud++KAf5Fcx6WXWox8oAAAAyXRSTlMA/QL9/gT9/AIBA/oB/vv+A/yGBwn85wYEBAL+/fn6MSb9/QUONLc1/Wdwb+dn/PJCEvPy/fv9DBT8Q0T44hr39tcoRi4k9jK1svKy6CJDmnnebmFdabxe5pxKXcXQMCPW37Lc0eim2N1kYP3WuvrtYY6ix0X+Or48kpVPu6sfoqP7e5T+9rLs+6H95+hVC5D16UO5vDX7g3zps/39Zxee/Pdn/LD73/7foNx+tPcL+F/9+lKO9oOer/YDJu6Ts5R1Xh62/t+N/v4wx3xjAAAACXBIWXMAAAPoAAAD6AG1e1JrAAADqklEQVRIx42Wd5QTVRTG7yQzeQkbJxvJmk1ZtkjvHZZeFMQGiCBVivSmgAioCCjVQlHsFRQpUqR3FBQ8c3che5awm2SXBNiwVFk6goK+SQIhMy/E7+Tkr/t735377p07ABHp9SCMGFOBR1l82cBaFhD0EF96sI4chjyStOLS0uI0jseXqiVDOX38+PTRyBNiKsSwRTHh/JUrhYxZSoUaF3iiw/vk1hI8NagKGFku5eC5Mk5biLFyEw6rzk4Ho2BXnV+9mBxFtdw6grW/+FiJCND7zyQTMlVKCF7/tAloBMO9eCM80xW1GEfu7GwOP/+sHhg00QI9gSRO+DG//P/JV9fmvF0PbLZI/LNlXCEznNe58dStczfOfDl35sWXXwFNxGRAnIS0HDa8csZzNtNTUuLJHDVxwmQIebxWxjMNtLhwwXtXPflFRfmynCmB1nVDxFTUMeP5Oh/CotNZ0j2JwVnNQANNayKrpEn4UROY/74rNwpIDm/LigBvIMfMZ7EVjOUfiQEkMfArwOusmmrxTQutnxJwBqnFFAZgwjpv0XgVIDl97WGSuqg8jn2VNoxBDYjeX+ASqtpOh0NpA8vA00qgYDccVgEmrJkBdmA5pAT2MACCnWnHA2Uea+xzxgA5eUfUgAkvvCgb0Ft93mfOTQzosC+EptIGLwREKTFAsDstEZUGenhTEgM8dng8lJEd+td3ORIDHPa00CmUM+qWpzBgAkdxiIVWlP6s/bwOBnBZARAcL98aNejjUhqEgGmKXkrCh+FR+ZGTB6sMKHAQ3mEDNhjnVRlIOYcOQg0mYIO6LRS3fBfImIGFSiDVBs3bBFUJhQGYHtvfMrAWmq/Le0iKA6RX4E0KAJqtyWOcHwYEqI5ppljgpwZB1vkRBz30wiTCR8f5h9X/NmLHhwEDJHd5EsldxI9/3clySA8A5Pd9x6dqI0fcYeDdzCLpwQAIRqjSqSpP5CXkx5ue/ERAaPVVquzniBaP4T9xDaIARQSwVhvupi7o/zuuxX0A3YwCWGqtQD6bO3e26P8AYLDpwbJ0FfINl5coLZy5kW79PWadGuhOtn79I36/LCs2XvSZU8Lv7/2KDSwj36xccvs7MdqqDtEcaNDIaxadzhYFBxhbXg8Z324/sV4M3V6OaHYV5M9r9UFbX8D1R0HrdozvCGOqEXZu3RA4flKSTgYDrvrbNtIZT977W5vGbduzP1XsdKjbbdl1XpLOb970c1M77NBoaAe12lcRDP8BJOPGOxBSuPoAAAAASUVORK5CYII=',
      db: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAABamlDQ1BJQ0MgUHJvZmlsZQAAeJx1kL1Lw1AUxU+rUtA6iA4dHDKJQ9TSCnZxaCsURTBUBatTmn4JbXwkKVJxE1cp+B9YwVlwsIhUcHFwEEQHEd2cOim4aHjel1TaIt7H5f04nHO5XMAbUBkr9gIo6ZaRTMSktdS65HuDh55TqmayqKIsCv79u+vz0fXeT4hZTbt2ENlPXJfOLpd2ngJTf/1d1Z/Jmhr939RBjRkW4JGJlW2LCd4lHjFoKeKq4LzLx4LTLp87npVknPiWWNIKaoa4SSynO/R8B5eKZa21g9jen9VXl8Uc6lHMYRMmGIpQUYEEBeF//NOOP44tcldgUC6PAizKREkRE7LE89ChYRIycQhB6pC4c+t+D637yW1t7xWYbXDOL9raQgM4naGT1dvaeAQYGgBu6kw1VEfqofbmcsD7CTCYAobvKLNh5sIhd3t/DOh74fxjDPAdAnaV868jzu0ahZ+BK/0HFylqvLiAv9gAAADAUExURZyWmpVrYiYgIGxXVMnj/8ji/8yIeMra/9umm+DV2CEhIbGGe2xFPCMjIyUlJbrP5LLu+1o0LX9//818a3h8hHiCjsG6xKCww3///wD//4F+gL+//z1AQm94g39/f6qqqjs/Qcrl/gAAAEk2MTAnJffXze/Fuue5rf////PNwhoZGEItKMbZ7VNHRda0rFNBPcnj/86YitXx/9WmlycaF/vi2VdUV8nj/qm4yjMhHbfG1snj/mtmaHd0d8nm/6qq/717YIgAAABAdFJOU///+P+jWP8c//8g//+kbv4J/wL//////wIB/wT/vgID/P0A//7///8B//7//v///3L////9///M/v//Mf//DwMqqF6yAAADvUlEQVR42nWW2WKjOgyGZUMSsrRpO53OcrbBmDVASmEgJJC+/1sdeQNCp7ppY+tDvyQjA2xi0V+MXVcLu2lctMa2F5crrkZTH5i448bl1XYn9ubarzNkBHDxaqML2v4EAKfUMCu5OQce2MOreuyp97iwDEwgjPI+ByJ2UWL2PTfW9vD1LKM0lyGGBt7ZQj++9rQdEPF4rcMsDCGBaMWMnC7zbglunZUstopGgL2+KT0w+nsiE8Ra7yRlvbIBGPSkYCnX4/GoI3gHJM5a1bsC3tnFHeoj3bPMKJJ/2k5tXwQB7On7tTEBpKCjlUm3FgEVSIlymyt2EAGTgAmQHaV6si1zopKnulQiDYjYyjUBaqXfE+5l/BsNjgeRvGnhKvqBgDk9ZzhKwOOH3Tbw0d33fwcWx7R1Eq7NIpgE6HQ1D9Yy8BXg+7El9J210wUBk4FOGQXsSB4Lfwn4gdV6rdaEzQBTIvfcHxXwSEoM4Gv/2A93nD9rwL6C6YGrm8arw46Q0tcWB4FfcG6ScC+weDOAOnbtI/oTa6v8S/wfQlLV5o1agO3epMAPZBkGcego/YRsEdlyA7j2CPQK8IRDHhg9wsrCGoAGhpw7mTNvOaWJVwSxCBCEgPkEodWPgHsDcG9X17yivROLALlVJZlHQvJtmAsjYBlFlFIPcglAltGuJzl5+Qw4eAQySq21yhkLQa08yCFcfwQ6DRQFIbnKOY4tygGV5UGQGmCW9CMpnMCPdZP9sCjCMMyx0OknVcJzjbuxrGko6ir8MUD8hz5MAJlAGMjCIoBL6QCYo6Eb9ygbrVJWYcIc1ut0PBqX204f8M0UmkLHWTphICIQmIznC1ztt9lZKkoMETvLL18c4Q/VBGiuwwuU/lSAIMRREuJRUE7a6jSOf3yBIqMJ8OnekVdVtds66vDhUbKqqh0Bd8XGIbCH3vLa43PX1WRZSPlgtQk+YATEEPgRrYbf6fmb2ExflmhFAc91XWd1dp4EwCEQmck92npZLDHnl9kyZvCEky+KhjlgzCnKsiiW+Wy5uX5/uh3GRllRYonKwpkBehhPxr32d8SBQ6IUV+PeNHkc95MLRUzkr+CEokbYiBKSitb6nptcKOOVtYea0yzXL4O/hkQYPc2vLBFDqIK/2yThCYXcX6/X6M8xAufJr1Trub12G9yX122V8LrrO4siTbmI8c9qfu2KzB/uq+GKllIETgVxz9h/Hz8dHhjb3PGPRu82f/x0wMV/EbmfMXf3G8Y++ZpRtkHmjspHU/TezPf/B1UjMXjXExc7AAAAAElFTkSuQmCC'
    
    };

    /* Platform identity is deliberately NOT theme-driven: indigo is always
       CodeBuddy/WorkBuddy, emerald is always Trae, cyan is always MiniMax,
       lime is always Qoder, in every skin. `color` paints bars and dots; `ink` is the darker variant
       that stays legible as small text on the light tint pill.
       Trae and Qoder are both green by brand, so Trae takes the cool emerald
       and Qoder the warm lime - far enough apart to tell at 11px. */
    function makePlatform() {
      return {
        wb: { id: 'wb', label: 'WorkBuddy', short: 'WB', color: '#6C4DFF', ink: '#5B3EE8', tint: 'rgba(108,77,255,0.14)' },
        tr: { id: 'tr', label: 'Trae', short: 'Trae', color: '#12B76A', ink: '#0B8A55', tint: 'rgba(18,183,106,0.14)' },
        mm: { id: 'mm', label: 'MiniMax', short: 'MM', color: '#00A8F0', ink: '#0A7DB4', tint: 'rgba(0,168,240,0.14)' },
        qd: { id: 'qd', label: 'Qoder', short: 'Qoder', color: '#84CC16', ink: '#4D7C0F', tint: 'rgba(132,204,22,0.16)' },
        /* Doubao sells two different things. Subscription windows refill, so
           they are not expiring balances and never enter the money math. Bonus
           grants expire within about a month, so those DO count in the remaining
           total, the ledger and the calendar, through BALANCE_ORDER below. */
        db: { id: 'db', label: t('豆包'), short: 'DB', color: '#F04438', ink: '#C4322A', tint: 'rgba(240,68,56,0.14)' },
        cx: { id: 'cx', label: 'GPT / Codex', short: 'GPT', color: '#10A37F', ink: '#0C7A5F', tint: 'rgba(16,163,127,0.14)' },
        ms: { id: 'ms', label: t('魔搭'), short: 'MS', color: '#1D6FE0', ink: '#1557B0', tint: 'rgba(29,111,224,0.14)' }
      };
    }
    var PLATFORM = makePlatform();
    var PLATFORM_ORDER = ['wb', 'tr', 'mm', 'qd'];

    /* Display grouping for expiring balances: the four priced pools plus the
       Doubao bonus grants, which expire and therefore belong in the remaining
       total, the ledger, the calendar and the sidebar row. Anything that turns
       credits into money - burn rate, forecast, missing-platform notes, the
       cost split - must keep using PLATFORM_ORDER: Doubao has no measured
       spend history, so it cannot produce a rate. */
    var BALANCE_ORDER = ['wb', 'tr', 'mm', 'qd', 'db'];

    var ALL_CARD_ORDER = [
      'wb', 'tr', 'mm', 'qd', 'db', 'cx', 'ms',
      'deepseek', 'siliconflow', 'zhipu', 'moonshot', 'xiaomi',
      'openrouter', 'grok', 'aliyun', 'volcengine', 'baidu'
    ];

    /* 合计带里算「积分池」的那几家。豆包不并进来：它没有计价、也不进消耗
       口径，读者嘴里的「积分」是能算钱的那四家；豆包在自己的卡里单独出现。 */
    var TOTAL_POOL_ORDER = ['wb', 'tr', 'mm', 'qd'];

    function makeVendorMeta() {
      return {
        deepseek: { id: 'deepseek', label: 'DeepSeek', short: 'DS', color: '#4D6BFE', ink: '#3451D1', tint: 'rgba(77,107,254,0.13)', desc: t('现金充值与赠金余额'), keysUrl: 'https://platform.deepseek.com/api_keys', category: 'api' },
        siliconflow: { id: 'siliconflow', label: t('硅基流动'), short: t('硅基'), color: '#7C3AED', ink: '#5B21B6', tint: 'rgba(124,58,237,0.13)', desc: t('总余额与赠金/抵扣余额（支持 cn/com）'), keysUrl: 'https://cloud.siliconflow.cn/account/ak', category: 'api' },
        zhipu: { id: 'zhipu', label: t('智谱 GLM Coding'), short: t('智谱'), color: '#2563EB', ink: '#1D4ED8', tint: 'rgba(37,99,235,0.13)', desc: t('会员套餐状态与 5h/周/工具配额'), keysUrl: 'https://bigmodel.cn/usercenter/proj-mgmt/apikeys', category: 'api', authType: 'bearer', keyLabel: 'Coding Plan Key' },
        moonshot: { id: 'moonshot', label: 'Kimi / Moonshot', short: 'Kimi', color: '#0EA5E9', ink: '#0369A1', tint: 'rgba(14,165,233,0.13)', desc: t('现金余额与代金券余额'), keysUrl: 'https://platform.moonshot.cn/console/api-keys', category: 'api' },
        xiaomi: { id: 'xiaomi', label: t('小米 MiMo'), short: 'MiMo', color: '#F97316', ink: '#C2410C', tint: 'rgba(249,115,22,0.13)', desc: t('现金、赠金、授信与冻结余额'), keysUrl: 'https://platform.xiaomimimo.com/#/console/api-keys', category: 'api' },
        openrouter: { id: 'openrouter', label: 'OpenRouter', short: 'OR', color: '#64748B', ink: '#334155', tint: 'rgba(100,116,139,0.14)', desc: t('美元充值总额与已用消耗'), keysUrl: 'https://openrouter.ai/settings/keys', category: 'api' },
        grok: { id: 'grok', label: 'Grok / xAI', short: 'Grok', color: '#3F3F46', ink: '#27272A', tint: 'rgba(127,127,127,0.14)', desc: t('团队预付美元余额（Management Key + Team ID）'), keysUrl: 'https://console.x.ai/', category: 'cloud', authType: 'teamkey', keyLabel: 'Management Key', secretLabel: 'Team ID' },
        aliyun: { id: 'aliyun', label: t('阿里云百炼 / 千问'), short: t('阿里云'), color: '#FF6A00', ink: '#C2410C', tint: 'rgba(255,106,0,0.13)', desc: t('账户余额与百炼资源包余量/到期'), keysUrl: 'https://ram.console.aliyun.com/users', category: 'cloud', authType: 'aksk', keyLabel: 'AccessKey ID', secretLabel: 'AccessKey Secret' },
        volcengine: { id: 'volcengine', label: t('火山引擎 / 方舟'), short: t('火山'), color: '#3370FF', ink: '#1E40AF', tint: 'rgba(51,112,255,0.13)', desc: t('可用余额、现金与赠金'), keysUrl: 'https://console.volcengine.com/iam/keymanage/', category: 'cloud', authType: 'aksk', keyLabel: 'Access Key (AK)', secretLabel: 'Secret Key (SK)' },
        baidu: { id: 'baidu', label: t('百度智能云 / 千帆'), short: t('百度'), color: '#2932E1', ink: '#1D24B2', tint: 'rgba(41,50,225,0.13)', desc: t('现金账户余额'), keysUrl: 'https://console.bce.baidu.com/iam/#/iam/accesslist', category: 'cloud', authType: 'aksk', keyLabel: 'Access Key (AK)', secretLabel: 'Secret Key (SK)' }
      };
    }
    var VENDOR_META = makeVendorMeta();

    /* One switch per platform, one meaning everywhere.
       Before this, a platform had three independent off-switches - the sidebar
       `platforms` bit, the subscription card `cardHidden` bit, and the calendar
       `cal` layer - so turning Doubao off in one place left its credits in the
       total, its card on the subscription tab and its dot in the calendar. The
       reader's mental model is simpler: off means gone from every surface.
       The per-block switches for 豆包/Codex/魔搭 are the same statement about the
       same source, so they gate the platform too instead of only hiding a box. */
    var SECTION_PLATFORM_GATE = { db: 'doubao', cx: 'codex', ms: 'modelscope' };

    function isCardVisible(prefs, id) {
      var p = prefs || PREFS;
      if (BALANCE_ORDER.indexOf(id) >= 0 && p.platforms && p.platforms[id] === false) return false;
      if (p.cardHidden && p.cardHidden[id]) return false;
      var gate = SECTION_PLATFORM_GATE[id];
      if (gate && p.sections && p.sections[gate] === false) return false;
      return true;
    }

    /* ---------- 每日签到 / 每日免费额度 ---------- */

    /* 四家的签到在宿主侧已经是同一个结构，这里只负责「谁今天还有事没做」。
       三种状态必须分开，因为读者要做的事不一样：
         pending  —— 今天能领还没领，去点一下（红/绿醒目）
         done     —— 已经领完，不用管（灰）
         blocked  —— 上游今天根本没下发可领的活动，点也没用（灰，附上游原话）
       把 blocked 说成「未签」是最容易写出来的谎话：它会让读者每天去点一个
       不存在的按钮。 */
    var CHECKIN_PLATFORMS = ['wb', 'tr', 'mm', 'qd'];

    /* 本插件自己的签到引擎（宿主 lib/signin.js）报上来的四家状态。它直接问上游，
       不经过连接插件，所以即使一家连接插件都没装，这里也有数。连接插件在的时候
       两边都有值，取「引擎」这份：它带 claimable / noActivity，能分清「能领」和
       「平台今天没给」。 */
    function engineRows(data, prefs) {
      var p = prefs || PREFS;
      var box = data && data.signin ? data.signin : null;
      var list = box && Array.isArray(box.providers) ? box.providers : [];
      var out = [];
      list.forEach(function (raw) {
        if (!raw || !raw.id) return;
        if (!isCardVisible(p, raw.id)) return;
        var meta = PLATFORM[raw.id] || null;
        var state;
        if (raw.status !== 'ok') state = raw.needsLogin ? 'signed-out' : 'error';
        else if (raw.checkedIn) state = 'done';
        else if (raw.noActivity) state = 'blocked';
        else state = 'pending';
        out.push({
          id: raw.id,
          label: meta ? meta.label : (raw.label || raw.id),
          short: meta ? meta.short : raw.id,
          color: meta ? meta.color : C.dim,
          state: state,
          checkedIn: !!raw.checkedIn,
          amount: raw.amount || 0,
          cycleAmount: 0,
          cycleDone: raw.cycleDone === undefined ? null : raw.cycleDone,
          cycleTotal: raw.cycleTotal === undefined ? null : raw.cycleTotal,
          streakDays: raw.streakDays || 0,
          autoCheckin: null,
          scopeDone: null,
          scopeTotal: null,
          lastError: state === 'blocked' ? t('上游今日没有下发可领的签到') : (raw.message || null),
          deviceBlocked: !!raw.deviceCheckedIn,
          accountName: raw.accountName || '',
          claimable: !!raw.claimable,
          engine: true
        });
      });
      return out;
    }

    function checkinRows(data, prefs) {
      var p = prefs || PREFS;
      var out = [];
      /* 连接插件那份先算：它只在装了连接插件、而且真的问到了数的时候才有行。
         引擎那份随后覆盖它 —— 但**未登录的引擎行不覆盖有数据的连接插件行**，
         否则「引擎没找到凭据」会被显示成「这家未登录」，而其实连接插件好好的。 */
      var connector = {};
      CHECKIN_PLATFORMS.forEach(function (id) {
        if (!isCardVisible(p, id)) return;
        var node = data ? data[id] : null;
        var ck = node && node.checkin ? node.checkin : null;
        if (!ck || ck.supported === false) return;
        var meta = PLATFORM[id] || null;
        /* 宿主侧改动要重启 DSH 才生效，在此之前页面拿到的还是老结构
           （todayCheckedIn / todayClaimed / dailyCredit）。回落读这些名字，
           免得「还没重启」被显示成「今天没签到」。 */
        var checkedIn = typeof ck.checkedIn === 'boolean'
          ? ck.checkedIn
          : (typeof ck.todayCheckedIn === 'boolean'
            ? ck.todayCheckedIn
            : !!ck.todayClaimed);
        var amount = ck.amount || ck.todayCredit || ck.dailyCredit || ck.todayPoints || 0;
        var state = ck.state || (checkedIn ? 'done' : 'pending');
        connector[id] = {
          id: id,
          label: meta ? meta.label : id,
          short: meta ? meta.short : id,
          color: meta ? meta.color : C.dim,
          state: state,
          checkedIn: checkedIn,
          amount: amount,
          cycleAmount: ck.cycleAmount || ck.cyclePoints || 0,
          cycleDone: ck.cycleDone,
          cycleTotal: ck.cycleTotal,
          streakDays: ck.streakDays || 0,
          autoCheckin: ck.autoCheckin,
          scopeDone: ck.scopeDone,
          scopeTotal: ck.scopeTotal,
          lastError: ck.lastError || null,
          deviceBlocked: !!ck.deviceBlocked,
          accountName: '',
          claimable: state === 'pending',
          engine: false
        };
      });

      var engine = {};
      engineRows(data, p).forEach(function (row) {
        /* 未登录 + 连接插件有数据 → 留连接插件那份（它至少知道今天签没签）。 */
        if (row.state === 'signed-out' && connector[row.id]) return;
        engine[row.id] = row;
      });

      CHECKIN_PLATFORMS.forEach(function (id) {
        var row = engine[id] || connector[id];
        if (row) out.push(row);
      });
      return out;
    }

    function checkinPendingIds(rows) {
      return (rows || []).filter(function (r) { return r.state === 'pending'; })
        .map(function (r) { return r.id; });
    }

    /* WorkBuddy 除了签到还有两个每天可领的任务。它们不签也一样在倒计时，
       所以并进同一条巡检，但只在真的没做完时说话。 */
    function dailyTaskRows(data, prefs) {
      var p = prefs || PREFS;
      if (!isCardVisible(p, 'wb')) return [];
      var wb = data ? data.wb : null;
      var daily = wb && wb.daily ? wb.daily : null;
      if (!daily) return [];
      var out = [];
      if (daily.growthRedeem && daily.growthRedeem.enabled && !daily.growthRedeem.complete) {
        out.push({ id: 'wb-task-redeem', label: t('成长值领取'), done: daily.growthRedeem.done, total: daily.growthRedeem.total });
      }
      if (daily.growthActivity && daily.growthActivity.enabled && !daily.growthActivity.complete) {
        out.push({ id: 'wb-task-activity', label: t('成长活动'), done: daily.growthActivity.done, total: daily.growthActivity.total });
      }
      return out;
    }

    /* 一行签到怎么念给人听。每家的证据不一样，就说各自有的那一句：
       WorkBuddy 有连签、MiniMax 是一个 7 天周期、Qoder 只按批次知道拿了多少、
       Trae 只报签到成没成。 */
    function checkinText(row, omitName) {
      if (!row) return '';
      var name = omitName ? '' : row.label;
      if (row.state === 'signed-out') return name + t(' 未登录');
      if (row.state === 'error') return name + t(' 读不到');
      if (row.state === 'blocked') return name + t(' 今日无可领签到');
      if (row.state === 'pending') {
        if (row.cycleTotal && row.cycleDone !== null && row.cycleDone !== undefined) {
          return name + t(' 今日未领（周期 ') + row.cycleDone + '/' + row.cycleTotal + t('）');
        }
        return name + t(' 今日未签') + (row.amount > 0 ? ' (+' + fmtAmount(row.amount) + ')' : '')
          + scopeTail(row);
      }
      /* done */
      var tail = '';
      if (row.amount > 0) tail = ' (+' + fmtAmount(row.amount) + ')';
      if (row.streakDays > 0) tail += t(' · 连签 ') + row.streakDays + t(' 天');
      if (row.cycleTotal && row.cycleDone !== null && row.cycleDone !== undefined) {
        tail += t(' · 周期 ') + row.cycleDone + '/' + row.cycleTotal;
      }
      if (row.deviceBlocked) tail += t(' · 按设备去重');
      return name + t(' 今日已签') + tail + scopeTail(row);
    }

    /* 一家有多个号时，「签了 1/2」和「签了」是两件事。只在真的有多个号时
       才补这一句，单号平台不啰嗦。 */
    function scopeTail(row) {
      if (!row || !(row.scopeTotal > 1)) return '';
      var done = row.scopeDone;
      if (done === null || done === undefined) return '';
      if (done >= row.scopeTotal) return t(' · ') + done + '/' + row.scopeTotal + t(' 个号都签了');
      return t(' · ') + done + '/' + row.scopeTotal + t(' 个号签了');
    }

    /* 巡检条要不要显示「今日已齐」，取决于有没有真的还有事没做。上游没下发
       活动（blocked）不算没做完 —— 那是平台今天没给，不是读者欠的。未登录算
       没做完：那件事读者确实能做（登一下）。 */
    function checkinOutstanding(rows, tasks) {
      var n = 0;
      (rows || []).forEach(function (r) {
        if (r.state === 'pending' || r.state === 'signed-out') n += 1;
      });
      return n + (tasks ? tasks.length : 0);
    }

    /* ---------- 签到：本插件自己的引擎 ---------- */

    var SIGNIN_API = '/credit-expiry/api/signin';

    function postSignin(body, query) {
      return postJson(SIGNIN_API + (query ? '?' + query : ''), body || {});
    }

    /* 一家的登录怎么走，决定弹层里画什么：
         device-code —— MiniMax 的设备码：显示 user code + 一个跳转按钮
         browser     —— WorkBuddy 的 state 授权：显示「在浏览器授权」+ 轮询
         manual      —— Trae / Qoder：贴令牌
       没有「假装能扫码」这一档：Trae 的令牌由 IDE 写盘，Qoder 要后台生成 PAT。 */    function LoginBox(props) {
      var id = props.id;
      var meta = PLATFORM[id] || { label: id, color: C.dim };
      var startPair = React.useState(null);
      var start = startPair[0], setStart = startPair[1];
      var busyPair = React.useState(false);
      var busy = busyPair[0], setBusy = busyPair[1];
      var msgPair = React.useState(null);
      var msg = msgPair[0], setMsg = msgPair[1];
      var tokenPair = React.useState('');
      var token = tokenPair[0], setToken = tokenPair[1];
      var pollRef = React.useRef(null);
      var mountedRef = React.useRef(true);
      var pollBusyRef = React.useRef(false);

      var stopPoll = function () {
        if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
        pollBusyRef.current = false;
      };
      React.useEffect(function () {
        mountedRef.current = true;
        return function () {
          mountedRef.current = false;
          stopPoll();
        };
      }, []);

      var begin = function () {
        if (busy) return;
        setBusy(true); setMsg(null);
        postSignin({ id: id }, 'action=login-start').then(function (res) {
          if (!mountedRef.current) return;
          setBusy(false);
          if (!res.ok) { setMsg({ tone: C.red, text: (res.body && res.body.error) || t('发起登录失败') }); return; }
          var login = res.body && res.body.login ? res.body.login : null;
          setStart(login);
          if (login && (login.kind === 'device-code' || login.kind === 'browser')) {
            stopPoll();
            pollRef.current = setInterval(function () {
              if (!mountedRef.current || pollBusyRef.current) return;
              pollBusyRef.current = true;
              postSignin({ id: id }, 'action=login-poll').then(function (polled) {
                pollBusyRef.current = false;
                if (!mountedRef.current) return;
                var info = polled.body && polled.body.login ? polled.body.login : {};
                var st = info.state || 'pending';
                if (st === 'signed-in') {
                  stopPoll();
                  setMsg({ tone: C.green, text: t('已登录') });
                  setStart(null);
                  if (props.onDone) props.onDone();
                } else if (st === 'pending' || st === 'slow-down') {
                  if (info.transientError) {
                    setMsg({ tone: C.orange, text: info.transientError });
                  }
                } else {
                  stopPoll();
                  setMsg({ tone: C.orange, text: info.message || t('登录没有完成') });
                }
              }, function () {
                pollBusyRef.current = false;
                if (!mountedRef.current) return;
                setMsg({ tone: C.orange, text: t('网络波动，正在重试') });
              });
            }, 3000);
          }
        }, function (e) {
          if (!mountedRef.current) return;
          setBusy(false);
          setMsg({ tone: C.red, text: String((e && e.message) || e) });
        });
      };

      var saveToken = function () {
        if (busy) return;
        setBusy(true); setMsg(null);
        postSignin({ id: id, token: token }, 'action=login-manual').then(function (res) {
          if (!mountedRef.current) return;
          setBusy(false);
          if (!res.ok) { setMsg({ tone: C.red, text: (res.body && res.body.error) || t('这个令牌用不了') }); return; }
          var saved = res.body && res.body.saved ? res.body.saved : {};
          setMsg({ tone: C.green, text: saved.accountName ? (t('已保存：') + saved.accountName) : t('已保存') });
          setToken('');
          if (props.onDone) props.onDone();
        }, function (e) {
          if (!mountedRef.current) return;
          setBusy(false);
          setMsg({ tone: C.red, text: String((e && e.message) || e) });
        });
      };

      var kind = start ? start.kind : null;
      /* 授权链接的二维码：宿主算好一个 data: URI 送过来，这里只画 <img>。
         手机扫码比在这台机器上手输 user code 快得多，而这是唯一需要「另一台
         设备」的一步。取不到就退回链接本身，不挡路。 */
      var qrPair = React.useState(null);
      var qrUri = qrPair[0], setQrUri = qrPair[1];
      var qrTarget = start && (start.verificationUriComplete || start.verificationUri)
        ? (start.verificationUriComplete || start.verificationUri)
        : null;
      React.useEffect(function () {
        if (!qrTarget) { setQrUri(null); return; }
        var alive = true;
        postSignin({ text: qrTarget }, 'action=qr').then(function (res) {
          if (!alive) return;
          setQrUri(res.ok && res.body && res.body.dataUri ? res.body.dataUri : null);
        }, function () { if (alive) setQrUri(null); });
        return function () { alive = false; };
      }, [qrTarget]);

      return h('div', {
        style: {
          marginTop: 8, padding: '10px 12px', borderRadius: R.md,
          border: '1px solid ' + C.line, background: C.soft, fontSize: 11.5, lineHeight: '17px'
        }
      },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 } },
          PlatformIcon({ id: id, size: 13, gap: 2 }),
          h('span', { style: { fontWeight: 600, color: C.text } }, meta.label + t(' 登录'))),
        !start ? h('div', null,
          h('div', { style: { color: C.dim, marginBottom: 8 } },
            id === 'mm' ? t('用 MiniMax 官方设备码：点下面的按钮，浏览器里确认一下就行，密码不经过这里。')
              : id === 'wb' ? t('用 WorkBuddy 官方授权：点下面的按钮，浏览器里登录并同意，这里会自动收到令牌。')
                : id === 'tr' ? t('Trae 的登录态由 Trae IDE 自己维护：先在 IDE 里登录一次，本插件直接读它的凭据。也可以把 accessToken 贴进来。')
                  : t('Qoder 没有扫码登录：在 qoder.com.cn 后台生成一个 Personal Access Token（pt- 开头），贴到下面。')),
          id === 'tr' || id === 'qd' ? h('div', { style: { display: 'flex', gap: 6, marginBottom: 8 } },
            h('input', {
              type: 'password',
              value: token,
              placeholder: id === 'tr' ? t('accessToken') : t('pt-…'),
              onChange: function (e) { setToken(e.target.value); },
              style: {
                flex: 1, minWidth: 0, padding: '5px 8px', borderRadius: R.sm,
                border: '1px solid ' + C.line, background: C.bg, color: C.text,
                fontSize: 11, fontFamily: 'inherit', outline: 'none'
              }
            }),
            h('button', {
              type: 'button',
              onClick: saveToken,
              disabled: busy || !token,
              style: {
                border: '1px solid ' + (token ? C.accent : C.line), background: token ? C.soft : 'transparent',
                color: token ? C.accent : C.faint, borderRadius: R.sm, padding: '4px 10px',
                fontSize: 11, cursor: token ? 'pointer' : 'default', fontFamily: 'inherit', flex: 'none'
              }
            }, t('保存'))) : null,
          id === 'mm' || id === 'wb' ? h('button', {
            type: 'button',
            onClick: begin,
            disabled: busy,
            style: {
              border: '1px solid ' + C.accent, background: C.soft, color: C.accent,
              borderRadius: R.sm, padding: '4px 10px', fontSize: 11,
              cursor: busy ? 'default' : 'pointer', fontFamily: 'inherit'
            }
          }, busy ? t('正在发起…') : (id === 'wb' ? t('在浏览器授权') : t('获取设备码'))) : null
        ) : null,
        kind === 'device-code' ? h('div', null,
          h('div', { style: { color: C.dim, marginBottom: 6 } }, t('在打开的页面里输入这个码：')),
          h('div', {
            style: {
              fontFamily: 'ui-monospace, monospace', fontSize: 18, fontWeight: 700,
              letterSpacing: 2, color: C.text, marginBottom: 8
            }
          }, start.userCode || '—'),
          qrUri ? h('img', {
            src: qrUri, alt: t('授权二维码'), width: 132, height: 132,
            style: { display: 'block', borderRadius: 6, marginBottom: 8, background: '#fff' }
          }) : null,
          start.verificationUriComplete ? h('a', {
            href: start.verificationUriComplete, target: '_blank', rel: 'noreferrer',
            style: { color: C.accent, fontSize: 11 }
          }, t('打开授权页面 ›')) : null) : null,
        kind === 'browser' ? h('div', null,
          h('div', { style: { color: C.dim, marginBottom: 8 } }, t('在打开的页面里登录并同意，这里会自动收到令牌。')),
          qrUri ? h('img', {
            src: qrUri, alt: t('授权二维码'), width: 132, height: 132,
            style: { display: 'block', borderRadius: 6, marginBottom: 8, background: '#fff' }
          }) : null,
          start.verificationUri ? h('a', {
            href: start.verificationUri, target: '_blank', rel: 'noreferrer',
            style: { color: C.accent, fontSize: 11 }
          }, t('打开授权页面 ›')) : null) : null,
        kind === 'manual' ? h('div', null,
          h('div', { style: { color: C.dim, marginBottom: 8 } }, start.message || '')) : null,
        msg ? h('div', { style: { marginTop: 8, color: msg.tone } }, msg.text) : null
      );
    }

    /**
     * 签到面板：四家一行一个，状态 / 今天能领多少 / 一个「领」按钮 / 一个登录入口。
     *
     * 这里是**唯一**会代读者点「领」的地方，而且只在读者按下按钮时发生；自动
     * 签到由宿主的定时器负责（每天一次，默认 8 点），面板只显示它昨天干了什么。
     */
    function CheckinPanel(props) {
      var data = props.data;
      var prefs = usePrefs();
      var busyPair = React.useState(null);
      var busy = busyPair[0], setBusy = busyPair[1];
      var msgPair = React.useState(null);
      var msg = msgPair[0], setMsg = msgPair[1];
      var loginPair = React.useState(null);
      var loginFor = loginPair[0], setLoginFor = loginPair[1];
      var tickPair = React.useState(0);
      var tick = tickPair[0], setTick = tickPair[1];

      var box = data && data.signin ? data.signin : null;
      var rows = checkinRows(data, prefs);
      var tasks = dailyTaskRows(data, prefs);
      var outstanding = checkinOutstanding(rows, tasks);
      var auto = box && box.auto ? box.auto : null;
      /* 宿主侧是这次才加的，页面可能先拿到新前端、后重启 DSH。那种时候 data 里
         还没有 signin 区块：下面这些按钮会静默 404，所以如实说一句「重启后可用」，
         而不是让读者点一个注定失败的按钮。 */
      var engineReady = !!box;
      /* 宿主那边整个引擎抛了（不是某一家失败）：providers 会是空的。这时候
         「今日已齐」是句谎话——没人真的问过上游。 */
      var engineBroken = !!(box && box.error && !(box.providers || []).length);

      var claim = function (id) {
        if (busy) return;
        setBusy(id); setMsg(null);
        postSignin({ id: id }, 'action=claim').then(function (res) {
          setBusy(null);
          if (!res.ok) { setMsg({ tone: C.red, text: (res.body && res.body.error) || t('领取失败') }); return; }
          var r = res.body && res.body.result ? res.body.result : {};
          if (r.ok && r.already) setMsg({ tone: C.dim, text: (PLATFORM[id] ? PLATFORM[id].label : id) + t('：今天已经领过了') });
          else if (r.ok) setMsg({ tone: C.green, text: (PLATFORM[id] ? PLATFORM[id].label : id) + t('：领到 ') + fmtAmount(r.amount || 0) + t(' 积分') });
          else setMsg({ tone: C.orange, text: (PLATFORM[id] ? PLATFORM[id].label : id) + t('：') + (r.error || t('没有领到')) });
          setTick(tick + 1);
          if (props.onRefresh) props.onRefresh();
        }, function (e) {
          setBusy(null);
          setMsg({ tone: C.red, text: String((e && e.message) || e) });
        });
      };

      var claimAll = function () {
        if (busy) return;
        setBusy('all'); setMsg(null);
        postSignin({}, 'action=claim-all').then(function (res) {
          setBusy(null);
          if (!res.ok) { setMsg({ tone: C.red, text: (res.body && res.body.error) || t('签到失败') }); return; }
          var run = res.body && res.body.run ? res.body.run : {};
          var results = run.results || {};
          var claimed = 0, already = 0, failed = 0, noAct = 0, out2 = 0;
          Object.keys(results).forEach(function (k) {
            var s = results[k].status;
            if (s === 'claimed') claimed += 1;
            else if (s === 'already') already += 1;
            else if (s === 'no-activity') noAct += 1;
            else if (s === 'signed-out') out2 += 1;
            else failed += 1;
          });
          var parts = [];
          if (claimed) parts.push(t('领到 ') + claimed + t(' 家'));
          if (already) parts.push(t('已领 ') + already + t(' 家'));
          if (noAct) parts.push(t('没活动 ') + noAct + t(' 家'));
          if (out2) parts.push(t('未登录 ') + out2 + t(' 家'));
          if (failed) parts.push(t('失败 ') + failed + t(' 家'));
          setMsg({ tone: failed ? C.orange : C.green, text: parts.join(' · ') || t('今天没有可领的') });
          setTick(tick + 1);
          if (props.onRefresh) props.onRefresh();
        }, function (e) {
          setBusy(null);
          setMsg({ tone: C.red, text: String((e && e.message) || e) });
        });
      };

      var setAuto = function (next) {
        postSignin({ enabled: next.enabled === undefined ? auto && auto.enabled : next.enabled, hour: next.hour === undefined ? (auto && auto.hour) : next.hour }, 'action=config')
          .then(function () { setTick(tick + 1); if (props.onRefresh) props.onRefresh(); });
      };

      var signOut = function (id) {
        postSignin({ id: id }, 'action=logout').then(function () { setLoginFor(id); setTick(tick + 1); if (props.onRefresh) props.onRefresh(); });
      };

      return Section({
        id: 'checkin',
        title: t('签到与每日免费额度'),
        extra: h('span', { style: { fontSize: 11, color: engineBroken ? C.red : (outstanding ? C.orange : C.green) } },
          engineBroken ? t('读不到签到状态') : (outstanding ? t('今日还有 ') + outstanding + t(' 件事') : t('今日已齐'))),
        children: h('div', null,
          h('div', { style: { fontSize: 11, color: C.faint, marginBottom: 10 } },
            t('四家的每日签到由本插件自己完成：不依赖任何连接插件，没装连接插件也能签。下面这份是直接问平台拿到的。')),
          !engineReady ? h('div', {
            style: {
              marginBottom: 10, padding: '7px 9px', borderRadius: R.sm,
              background: 'rgba(245,165,36,0.10)', color: C.orange, fontSize: 11, lineHeight: '16px'
            }
          }, t('签到引擎已经装好，但 DSH 还没重启，宿主这一半还没生效。重启 DSH 后这里会直接可用。')) : null,
          engineBroken ? h('div', {
            style: {
              marginBottom: 10, padding: '7px 9px', borderRadius: R.sm,
              background: 'rgba(229,72,77,0.10)', color: C.red, fontSize: 11, lineHeight: '16px'
            }
          }, t('签到引擎这次读失败了：') + String(box.error)) : null,
          rows.map(function (row) {
            var meta = PLATFORM[row.id] || null;
            var tone = row.state === 'pending' ? C.green
              : row.state === 'signed-out' ? C.orange
                : row.state === 'error' ? C.red
                  : C.dim;
            return h('div', {
              key: row.id,
              style: {
                display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
                padding: '7px 0', borderTop: '1px solid ' + C.line, fontSize: 11.5
              }
            },
              h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 118 } },
                PlatformIcon({ id: row.id, size: 14, gap: 2 }),
                h('span', { style: { color: C.text, fontWeight: 550 } }, row.label)),
              h('span', { style: { color: tone, display: 'inline-flex', alignItems: 'center', gap: 4, flex: 1, minWidth: 0 } },
                Dot({ color: tone, size: 6, gap: 0 }),
                t(checkinText(row, true).trim())),
              row.accountName ? h('span', { style: { color: C.faint, fontSize: 10.5 } }, row.accountName) : null,
              h('span', { style: { display: 'flex', gap: 6, flex: 'none' } },
                row.state === 'pending' ? h('button', {
                  type: 'button',
                  onClick: function () { claim(row.id); },
                  disabled: !!busy,
                  style: {
                    border: '1px solid ' + C.accent, background: C.soft, color: C.accent,
                    borderRadius: R.sm, padding: '2px 9px', fontSize: 10.5,
                    cursor: busy ? 'default' : 'pointer', fontFamily: 'inherit'
                  }
                }, busy === row.id ? t('领取中…') : (row.amount > 0 ? t('领 +') + fmtAmount(row.amount) : t('领取'))) : null,
                h('button', {
                  type: 'button',
                  onClick: function () { setLoginFor(loginFor === row.id ? null : row.id); },
                  style: {
                    border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
                    borderRadius: R.sm, padding: '2px 9px', fontSize: 10.5,
                    cursor: 'pointer', fontFamily: 'inherit'
                  }
                }, row.state === 'ok' ? t('换账号') : t('登录'))
              ),
              loginFor === row.id ? h('div', { style: { flexBasis: '100%' } },
                h(LoginBox, {
                  id: row.id,
                  onDone: function () { setLoginFor(null); setTick(tick + 1); if (props.onRefresh) props.onRefresh(); }
                }),
                h('button', {
                  type: 'button',
                  onClick: function () { signOut(row.id); },
                  style: {
                    marginTop: 6, border: 'none', background: 'transparent', color: C.faint,
                    fontSize: 10.5, cursor: 'pointer', padding: 0, fontFamily: 'inherit', textDecoration: 'underline'
                  }
                }, t('清掉这一家的登录状态'))) : null
            );
          }),
          msg ? h('div', { style: { marginTop: 10, color: msg.tone, fontSize: 11 } }, msg.text) : null,
          h('div', {
            style: {
              marginTop: 12, paddingTop: 10, borderTop: '1px solid ' + C.line,
              display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 11
            }
          },
            h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, color: C.dim } },
              Switch({
                on: !!(auto && auto.enabled),
                onClick: function () { setAuto({ enabled: !(auto && auto.enabled) }); }
              }),
              t('每天自动签到')),
            h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, color: C.faint } },
              t('到点'),
              h('select', {
                value: String(auto && Number.isFinite(Number(auto.hour)) ? Number(auto.hour) : 8),
                onChange: function (e) { setAuto({ hour: Number(e.target.value) }); },
                style: {
                  fontFamily: 'inherit', fontSize: 10.5, color: C.dim,
                  background: C.bg, border: '1px solid ' + C.line, borderRadius: 5,
                  padding: '1px 4px', cursor: 'pointer'
                }
              }, [0, 6, 7, 8, 9, 10, 12, 18, 20, 22, 23].map(function (hh) {
                return h('option', { key: hh, value: String(hh) }, String(hh).padStart(2, '0') + ':00');
              })),
              t(' 自动跑')),
            h('span', { style: { color: C.faint } },
              auto && auto.lastRunDay
                ? t('上次 ') + auto.lastRunDay + (auto.lastError ? t(' · ') + auto.lastError : t(' · 正常'))
                : t('还没跑过')),
            h('span', { style: { flex: 1 } }),
            h('button', {
              type: 'button',
              onClick: claimAll,
              disabled: !!busy,
              style: {
                border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
                borderRadius: R.sm, padding: '3px 10px', fontSize: 10.5,
                cursor: busy ? 'default' : 'pointer', fontFamily: 'inherit'
              }
            }, busy === 'all' ? t('签到中…') : t('立即全部签到'))
          ),
          h('div', { style: { marginTop: 6, fontSize: 10.5, color: C.faint } },
            t('自动签到每天只跑一轮；已经领到的不会再问平台，出错的那家下一轮会重试。'))
        )
      });
    }

    function orderedCardIds(prefs) {
      var p = prefs || PREFS;
      var raw = Array.isArray(p.cardOrder) ? p.cardOrder : [];
      var out = [];
      var seen = {};
      raw.forEach(function (id) {
        if (ALL_CARD_ORDER.indexOf(id) >= 0 && !seen[id]) { seen[id] = true; out.push(id); }
      });
      ALL_CARD_ORDER.forEach(function (id) {
        if (!seen[id]) { seen[id] = true; out.push(id); }
      });
      return out;
    }

    function sortCardsByOrder(list, getId, prefs) {
      var order = orderedCardIds(prefs);
      var rank = {};
      order.forEach(function (id, idx) { rank[id] = idx; });
      return (list || []).slice().sort(function (a, b) {
        var ia = rank[getId(a)];
        var ib = rank[getId(b)];
        return (ia === undefined ? 999 : ia) - (ib === undefined ? 999 : ib);
      });
    }

    /* Only the credit pools. Cash providers (DeepSeek direct, CLI proxies,
       ModelScope) are out of scope: they never touch an expiring balance. */
    function makeProvider() {
      return {
        'workbuddy': PLATFORM.wb,
        'trae': PLATFORM.tr,
        'minimaxcode': PLATFORM.mm,
        'qoder': PLATFORM.qd
      };
    }
    var PROVIDER = makeProvider();

    /* The ledger speaks provider ids ('trae'), the palette speaks pool ids
       ('tr'). One normaliser keeps both call sites honest. */
    function platformIdOf(id) {
      return PROVIDER[id] ? PROVIDER[id].id : id;
    }

    function providerMeta(id) {
      return PROVIDER[id] || { label: id || t('其他'), color: C.accent, ink: C.accent };
    }

    /* The real brand mark, not a coloured dot: three pools in one column are
       otherwise indistinguishable at 12px. */
    /* Codex and ModelScope have no PNG in the vendored ICON table; this panel
       draws their quota blocks, so it carries two small inline SVG marks. */
    var ICON_CX = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCIgdmlld0JveD0iMCAwIDI0IDI0Ij48cGF0aCBmaWxsPSIjMTBBMzdGIiBkPSJNMjIuMjgxOSA5LjgyMTFhNS45ODQ3IDUuOTg0NyAwIDAgMC0uNTE1Ny00LjkxMDggNi4wNDYyIDYuMDQ2MiAwIDAgMC02LjUwOTgtMi45QTYuMDY1MSA2LjA2NTEgMCAwIDAgNC45ODA3IDQuMTgxOGE1Ljk4NDcgNS45ODQ3IDAgMCAwLTMuOTk3NyAyLjkgNi4wNDYyIDYuMDQ2MiAwIDAgMCAuNzQyNyA3LjA5NjYgNS45OCA1Ljk4IDAgMCAwIC41MTEgNC45MTA3IDYuMDUxIDYuMDUxIDAgMCAwIDYuNTE0NiAyLjkwMDFBNS45ODQ3IDUuOTg0NyAwIDAgMCAxMy4yNTk5IDI0YTYuMDU1NyA2LjA1NTcgMCAwIDAgNS43NzE4LTQuMjA1OCA1Ljk4OTQgNS45ODk0IDAgMCAwIDMuOTk3Ny0yLjkwMDEgNi4wNTU3IDYuMDU1NyAwIDAgMC0uNzQ3NS03LjA3Mjl6bS05LjAyMiAxMi42MDgxYTQuNDc1NSA0LjQ3NTUgMCAwIDEtMi44NzY0LTEuMDQwOGwuMTQxOS0uMDgwNCA0Ljc3ODMtMi43NTgyYS43OTQ4Ljc5NDggMCAwIDAgLjM5MjctLjY4MTN2LTYuNzM2OWwyLjAyIDEuMTY4NmEuMDcxLjA3MSAwIDAgMSAuMDM4LjA1MnY1LjU4MjZhNC41MDQgNC41MDQgMCAwIDEtNC40OTQ1IDQuNDk0NHptLTkuNjYwNy00LjEyNTRhNC40NzA4IDQuNDcwOCAwIDAgMS0uNTM0Ni0zLjAxMzdsLjE0Mi4wODUyIDQuNzgzIDIuNzU4MmEuNzcxMi43NzEyIDAgMCAwIC43ODA2IDBsNS44NDI4LTMuMzY4NXYyLjMzMjRhLjA4MDQuMDgwNCAwIDAgMS0uMDMzMi4wNjE1TDkuNzQgMTkuOTUwMmE0LjQ5OTIgNC40OTkyIDAgMCAxLTYuMTQwOC0xLjY0NjR6TTIuMzQwOCA3Ljg5NTZhNC40ODUgNC40ODUgMCAwIDEgMi4zNjU1LTEuOTcyOFYxMS42YS43NjY0Ljc2NjQgMCAwIDAgLjM4NzkuNjc2NWw1LjgxNDQgMy4zNTQzLTIuMDIwMSAxLjE2ODVhLjA3NTcuMDc1NyAwIDAgMS0uMDcxIDBsLTQuODMwMy0yLjc4NjVBNC41MDQgNC41MDQgMCAwIDEgMi4zNDA4IDcuODcyem0xNi41OTYzIDMuODU1OEwxMy4xMDM4IDguMzY0IDE1LjExOTIgNy4yYS4wNzU3LjA3NTcgMCAwIDEgLjA3MSAwbDQuODMwMyAyLjc5MTNhNC40OTQ0IDQuNDk0NCAwIDAgMS0uNjc2NSA4LjEwNDJ2LTUuNjc3MmEuNzkuNzkgMCAwIDAtLjQwNy0uNjY3em0yLjAxMDctMy4wMjMxbC0uMTQyLS4wODUyLTQuNzczNS0yLjc4MThhLjc3NTkuNzc1OSAwIDAgMC0uNzg1NCAwTDkuNDA5IDkuMjI5N1Y2Ljg5NzRhLjA2NjIuMDY2MiAwIDAgMSAuMDI4NC0uMDYxNWw0LjgzMDMtMi43ODY2YTQuNDk5MiA0LjQ5OTIgMCAwIDEgNi42ODAyIDQuNjZ6TTguMzA2NSAxMi44NjNsLTIuMDItMS4xNjM4YS4wODA0LjA4MDQgMCAwIDEtLjAzOC0uMDU2N1Y2LjA3NDJhNC40OTkyIDQuNDk5MiAwIDAgMSA3LjM3NTctMy40NTM3bC0uMTQyLjA4MDVMOC43MDQgNS40NTlhLjc5NDguNzk0OCAwIDAgMC0uMzkyNy42ODEzem0xLjA5NzYtMi4zNjU0bDIuNjAyLTEuNDk5OCAyLjYwNjkgMS40OTk4djIuOTk5NGwtMi41OTc0IDEuNDk5Ny0yLjYwNjctMS40OTk3WiIvPjwvc3ZnPg==';
    var ICON_MS = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCIgdmlld0JveD0iMCAwIDQ4IDQ4Ij48cmVjdCB4PSIyIiB5PSIyIiB3aWR0aD0iNDQiIGhlaWdodD0iNDQiIHJ4PSIxMiIgZmlsbD0iIzFENkZFMCIvPjxwYXRoIGQ9Ik0yNCA5IEwzNi41IDE2LjUgTDM2LjUgMzEuNSBMMjQgMzkgTDExLjUgMzEuNSBMMTEuNSAxNi41IFoiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz48Y2lyY2xlIGN4PSIyNCIgY3k9IjI0IiByPSI1IiBmaWxsPSIjZmZmIi8+PC9zdmc+';

    function PlatformIcon(props) {
      var pid = platformIdOf(props.id);
      var meta = PLATFORM[pid];
      var src = ICON[pid] || (pid === 'cx' ? ICON_CX : pid === 'ms' ? ICON_MS : null);
      var size = props.size || 14;
      var gap = props.gap === undefined ? 6 : props.gap;
      if (!meta || !src) return Dot({ color: meta ? meta.color : C.faint, size: size, gap: gap });
      return h('img', {
        src: src,
        alt: meta.label,
        title: meta.label,
        style: {
          width: size,
          height: size,
          borderRadius: Math.max(3, Math.round(size / 3)),
          objectFit: 'contain',
          flex: 'none',
          display: 'inline-block',
          marginRight: gap
        }
      });
    }

    /* The colour scale is a judgement about what "soon" means, and that is a
       per-person setting: someone burning 100/day cares about 7 days, someone
       on a slow plan cares about 60. Presets beat a number input here - three
       choices fit on one line and each one has a reason. */
    function makeThresholdPresets() {
      return [
        { id: 'tight', label: t('紧'), l7: 3, l30: 7, l90: 30 },
        { id: 'std', label: t('标准'), l7: 7, l30: 30, l90: 90 },
        { id: 'loose', label: t('宽'), l7: 14, l30: 60, l90: 180 }
      ];
    }
    var THRESHOLD_PRESETS = makeThresholdPresets();
    var THRESHOLD_KEY = 'dsh-credit-expiry:threshold';

    function readThreshold() {
      var id = null;
      try { id = window.localStorage.getItem(THRESHOLD_KEY); } catch (e) { id = null; }
      for (var i = 0; i < THRESHOLD_PRESETS.length; i++) {
        if (THRESHOLD_PRESETS[i].id === id) return THRESHOLD_PRESETS[i];
      }
      return THRESHOLD_PRESETS[1];
    }

    var ACTIVE = readThreshold();

    function levelsOf(active) {
      return [
        { id: 'expired', label: t('已过期'), color: '#8B8B8B' },
        { id: 'today', label: t('今天到期'), color: '#E5484D' },
        { id: 'l7', label: active.l7 + t(' 天内'), color: '#E5484D' },
        { id: 'l30', label: active.l30 + t(' 天内'), color: '#F97316' },
        { id: 'l90', label: active.l90 + t(' 天内'), color: '#FACC15' },
        { id: 'later', label: active.l90 + t(' 天以上'), color: '#94A3B8' },
        { id: 'never', label: t('长期有效'), color: C.faint }
      ];
    }

    var LEVELS = levelsOf(ACTIVE);

    /* The expiry scale is module state, and the sidebar row is mounted while
       the page is not: a change made on the page has to reach the row too, or
       the row keeps yesterday's colours until its next poll. */
    var SCALE_SUBS = [];

    function scaleEmit() {
      SCALE_SUBS.slice().forEach(function (fn) {
        fn();
      });
    }

    /* ---------- display preferences ---------- */

    /* Which parts of this panel someone actually uses is a personal question:
       a reader watching one pool does not need a calendar, and an auditor does
       not want the sidebar row to say anything but a number. Both surfaces read
       the same preferences, and both repaint when they change. */
    var SETTINGS_ID = 'credit-expiry-settings';
    var PREFS_KEY = 'dsh-credit-expiry:prefs';
    function makeRefreshChoices() {
      return [
        { ms: 60000, label: t('1 分钟') },
        { ms: 120000, label: t('2 分钟') },
        { ms: 300000, label: t('5 分钟') },
        { ms: 600000, label: t('10 分钟') }
      ];
    }
    var REFRESH_CHOICES = makeRefreshChoices();

    var DEFAULT_PREFS = {
      sections: {
        forecast: true, burndown: true, subscription: true, platforms: true,
        buckets: true, ledger: true, calendar: true, daily: true, providers: true,
        sessions: true, accounts: true, keys: true, doubao: true, codex: true, modelscope: true,
        checkin: true
      },
      /* layout picks one of three sidebars over the same model: 'focus' the
         soonest pack as a card, 'list' one row per pool, 'grid' a 2×2 board.
         `hidden` is the master switch: false (default) mounts the row, true
         removes it from the sidebar entirely instead of greying it out - the
         row is ~136px of a narrow column and a reader who does not want it
         should not have to keep paying for it. */
      mini: {
        hidden: false,
        total: true, waste: true, platforms: true, soon: true, modelscope: true,
        rows: 2, layout: 'focus', spark: true, open: true, composerPill: false
      },
      features: {
        timeline: true,
        checkinStrip: true,
        momBadge: true,
        collapseUnconnected: true
      },
      platforms: { wb: true, tr: true, mm: true, qd: true, db: true },
      cardHidden: {},
      cardOrder: ALL_CARD_ORDER.slice(),
      /* Kept only so an old settings blob still loads: v0.17.0 folded this into
         the single `platforms` switch, and any saved `cal: false` is migrated
         into it below. Nothing reads `cal` for rendering any more. */
      cal: { wb: true, tr: true, mm: true, qd: true, db: true },
      /* 'comfort' keeps the 0.11.0 spacing; 'compact' trades air for rows. */
      density: 'comfort',
      refreshMs: 120000,
      lang: 'zh'
    };

    /* A stored preference is a claim about a shape this build may no longer have:
       fill missing keys from the defaults instead of trusting the blob. */
    function clonePrefs(source) {
      var out = { sections: {}, mini: {}, features: {}, platforms: {}, cardHidden: {}, cardOrder: ALL_CARD_ORDER.slice(), cal: {}, density: DEFAULT_PREFS.density, refreshMs: DEFAULT_PREFS.refreshMs, lang: DEFAULT_PREFS.lang };
      Object.keys(DEFAULT_PREFS.sections).forEach(function (k) {
        out.sections[k] = source && source.sections && typeof source.sections[k] === 'boolean'
          ? source.sections[k]
          : DEFAULT_PREFS.sections[k];
      });
      Object.keys(DEFAULT_PREFS.mini).forEach(function (k) {
        var fallback = DEFAULT_PREFS.mini[k];
        var value = source && source.mini ? source.mini[k] : undefined;
        if (k === 'layout') {
          out.mini[k] = (value === 'focus' || value === 'list' || value === 'grid') ? value : fallback;
        } else if (typeof fallback === 'boolean') out.mini[k] = typeof value === 'boolean' ? value : fallback;
        else out.mini[k] = (typeof value === 'number' && isFinite(value)) ? value : fallback;
      });
      Object.keys(DEFAULT_PREFS.features).forEach(function (k) {
        out.features[k] = source && source.features && typeof source.features[k] === 'boolean'
          ? source.features[k]
          : DEFAULT_PREFS.features[k];
      });
      Object.keys(DEFAULT_PREFS.platforms).forEach(function (k) {
        out.platforms[k] = source && source.platforms && typeof source.platforms[k] === 'boolean'
          ? source.platforms[k] : DEFAULT_PREFS.platforms[k];
      });
      if (source && source.cardHidden && typeof source.cardHidden === 'object') {
        Object.keys(source.cardHidden).forEach(function (k) {
          if (source.cardHidden[k] === true) out.cardHidden[k] = true;
        });
      }
      if (source && Array.isArray(source.cardOrder)) {
        out.cardOrder = orderedCardIds({ cardOrder: source.cardOrder });
      }
      Object.keys(DEFAULT_PREFS.cal).forEach(function (k) {
        out.cal[k] = source && source.cal && typeof source.cal[k] === 'boolean'
          ? source.cal[k] : DEFAULT_PREFS.cal[k];
        /* v0.17.0 folded the calendar layer into the one platform switch. An old
           blob that had a layer switched off means "hide this platform", so carry
           that intent over instead of quietly turning the layer back on. */
        if (source && source.cal && source.cal[k] === false) out.platforms[k] = false;
        if (source && source.cal && source.cal[k] === false) out.cardHidden[k] = true;
      });
      out.density = source && source.density === 'compact' ? 'compact' : 'comfort';
      var ms = source ? Number(source.refreshMs) : NaN;
      var known = false;
      REFRESH_CHOICES.forEach(function (c) { if (c.ms === ms) known = true; });
      out.refreshMs = known ? ms : DEFAULT_PREFS.refreshMs;
      out.lang = source && source.lang === 'en' ? 'en' : 'zh';
      return out;
    }

    function readPrefs() {
      var raw = null;
      try { raw = window.localStorage.getItem(PREFS_KEY); } catch (e) { raw = null; }
      var parsed = null;
      if (raw) { try { parsed = JSON.parse(raw); } catch (e) { parsed = null; } }
      return clonePrefs(parsed);
    }

    var PREFS = readPrefs();
    var PREFS_SUBS = [];

    function prefsEmit() {
      PREFS_SUBS.slice().forEach(function (fn) { fn(); });
    }

    function savePrefs(next) {
      PREFS = clonePrefs(next);
      try { window.localStorage.setItem(PREFS_KEY, JSON.stringify(PREFS)); } catch (e) { /* private mode */ }
      prefsEmit();
    }

    function setPrefsBatch(mutator) {
      var next = clonePrefs(PREFS);
      mutator(next);
      savePrefs(next);
    }

    function showSection(id) {
      return PREFS.sections[id] !== false;
    }

    function showFeature(id) {
      return !(PREFS.features && PREFS.features[id] === false);
    }

    /* Settings live in this browser's localStorage only. Clearing cache or
       switching machine silently resets everything, so give the reader a way
       to carry the choices across: a plain JSON file they own, no account. */
    function exportPrefs() {
      try {
        var blob = new Blob([JSON.stringify(PREFS, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'credit-expiry-settings.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      } catch (e) { /* private mode / disabled downloads */ }
    }

    function importPrefs(file) {
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(String(reader.result));
          savePrefs(clonePrefs(parsed));
          setLang(parsed && parsed.lang === 'en' ? 'en' : 'zh');
        } catch (e) { /* malformed file: leave settings untouched */ }
      };
      reader.readAsText(file);
    }

    function setLang(next) {
      PREFS.lang = next === 'en' ? 'en' : 'zh';
      try { window.localStorage.setItem(PREFS_KEY, JSON.stringify(PREFS)); } catch (e) { /* private mode */ }
      LANG = PREFS.lang;
      rebuildLocalized();
      prefsEmit();
    }

    /* t() reads LANG at call time, but label tables were computed once at
       module load while the UI was still in its startup language. Rebuilding
       them here makes a switch repaint every label, not only inline t() JSX.
       Every factory contains only t() calls already present in LOCALE.en. */
    function rebuildLocalized() {
      PLATFORM = makePlatform();
      VENDOR_META = makeVendorMeta();
      PROVIDER = makeProvider();
      THRESHOLD_PRESETS = makeThresholdPresets();
      LEVELS = levelsOf(ACTIVE);
      REFRESH_CHOICES = makeRefreshChoices();
      VENDOR_LABEL = makeVendorLabel();
      CATALOG_NOTE = makeCatalogNote();
      SECTION_META = makeSectionMeta();
      FEATURE_META = makeFeatureMeta();
      MINI_META = makeMiniMeta();
    }

    /* The store ticks faster than any allowed interval and decides per tick
       whether a refresh is due, so changing the preference needs no timer
       restart and an aggressive setting cannot outrun the backoff clock. */
    function usePrefs() {
      var pair = React.useState(0);
      var bump = pair[1];
      React.useEffect(function () {
        var fn = function () { bump(function (n) { return n + 1; }); };
        PREFS_SUBS.push(fn);
        return function () {
          var i = PREFS_SUBS.indexOf(fn);
          if (i >= 0) PREFS_SUBS.splice(i, 1);
        };
      }, []);
      return PREFS;
    }

    /* ---------- helpers ---------- */

    /* Expiry is a calendar question, not a stopwatch one: a pack that dies at
       23:59 tonight and one that dies at 00:01 tomorrow are both "today" to a
       human, but ceil() rendered the first as "1 天" and the second as "0 天".
       Round on midnight instead, so the label matches the calendar. */
    var SANITY_MS = 365 * 86400000;

    function startOfDay(ms) {
      var d = new Date(ms);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    }

    function daysLeft(ms) {
      if (typeof ms !== 'number' || !isFinite(ms)) return null;
      /* A date outside [-1y, +3y] is a parsing accident, not a deadline:
         "14,600 天" is worse than no date at all. */
      var now = Date.now();
      if (ms < now - SANITY_MS || ms > now + SANITY_MS * 3) return null;
      return Math.round((startOfDay(ms) - startOfDay(now)) / 86400000);
    }

    function levelOf(exp) {
      var d = daysLeft(exp);
      if (d === null) return 'never';
      if (d < 0) return 'expired';
      if (d === 0) return 'today';
      if (d <= ACTIVE.l7) return 'l7';
      if (d <= ACTIVE.l30) return 'l30';
      if (d <= ACTIVE.l90) return 'l90';
      return 'later';
    }

    /* "0 天" is wrong twice: it reads as expired when the pack is live until
       midnight, and it hides that there are hours left to spend it. */
    function countdownLabel(days) {
      /* Three ways this arrives without a usable number: undefined from a
         missing field, NaN from an arithmetic slip, Infinity from a divide by
         zero. "undefined 天" and "NaN 天" were printed verbatim; both read as a
         broken panel, so an unknown countdown says so once, plainly. */
      if (days === null || days === undefined) return t('长期');
      if (typeof days !== 'number' || isNaN(days)) return t('日期未知');
      if (!isFinite(days)) return t('长期');
      if (days < 0) return t('已过期');
      /* A pack that dies before the next midnight still has hours to spend, but
         it is not "0.4 天" - the reader counts in whole days. */
      var whole = Math.round(days);
      if (whole === 0) return t('今天');
      return whole + t(' 天');
    }

    /* How much of today is still ahead, as a fraction of a day. A pack that dies
       tonight can still be spent for the rest of today, not for zero days. */
    function todayLeftFraction() {
      var now = new Date();
      var minutes = now.getHours() * 60 + now.getMinutes();
      var left = (1440 - minutes) / 1440;
      return left > 0 ? left : 0;
    }

    function levelColor(id) {
      for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return LEVELS[i].color;
      return C.faint;
    }

    /* A timestamp outside the range Date can represent prints as "NaN/NaN",
       which is not a date in any language. The upstream sometimes sends
       nanoseconds or a 1e18 sentinel; treat those as "no date" instead. */
    var MAX_DATE_MS = 8.64e15;

    function fmtDate(ms) {
      if (typeof ms !== 'number' || !isFinite(ms) || Math.abs(ms) > MAX_DATE_MS) return t('长期');
      var d = new Date(ms);
      if (isNaN(d.getTime())) return t('长期');
      return (d.getMonth() + 1) + '/' + d.getDate();
    }

    function fmtFull(ms) {
      if (typeof ms !== 'number' || !isFinite(ms) || Math.abs(ms) > MAX_DATE_MS) return t('长期有效');
      var d = new Date(ms);
      if (isNaN(d.getTime())) return t('长期有效');
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    }

    function pad2(n) { return n < 10 ? '0' + n : String(n); }

    /* 积分永远取整：「每天 76.29」和「每天 61」并排时读者会以为两处口径不同，
       而积分本来就是整数。金额一律走 fmtPrecise（恒两位小数），两者不再混用。 */
    function fmtAmount(n) {
      if (typeof n !== 'number' || !isFinite(n)) return '0';
      var rounded = Math.round(n);
      var head = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return (rounded < 0 ? '-' : '') + head;
    }

    /* For per-session / per-model usage credits, sub-1 positive spends (e.g. 0.42)
       must not collapse to '0' and look identical to a free call. */
    function fmtCredits(n) {
      if (typeof n !== 'number' || !isFinite(n) || n <= 0) return '0';
      if (n < 1) return n.toFixed(2);
      return fmtAmount(n);
    }

    function fmtPrecise(n) {
      if (typeof n !== 'number' || !isFinite(n)) return '0.00';
      var parts = n.toFixed(2).split('.');
      return parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + parts[1];
    }

    function fmtCompact(n) {
      if (typeof n !== 'number' || !isFinite(n)) return '0';
      if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(1) + 'B';
      if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1) + 'M';
      if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(1) + 'k';
      return fmtAmount(n);
    }

    function fmtClock(ms) {
      if (typeof ms !== 'number' || !isFinite(ms)) return '--:--';
      var d = new Date(ms);
      return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }

    /* A platform whose payload is missing is NOT a platform with zero credits:
       one failed upstream would otherwise make the sidebar state, confidently,
       that nothing is expiring anywhere. */
    function missingPlatforms(data) {
      var out = [];
      if (!data) return out;
      var statusMap = data.sourceStatus || {};
      PLATFORM_ORDER.forEach(function (id) {
        /* A platform the reader switched off is not a read failure: warning
           about it would nag them to fix something they hid on purpose. */
        if (!isCardVisible(PREFS, id)) return;
        if (statusMap[id] && statusMap[id].state === 'not-installed') return;
        if (!data[id]) out.push(id);
      });
      return out;
    }

    /* Flatten both platforms into one comparable list of credit buckets. */
    function collect(data) {
      var items = [];
      if (data && data.wb && Array.isArray(data.wb.packages)) {
        data.wb.packages.forEach(function (p) {
          items.push({
            platform: 'wb', name: p.name || t('积分包'), remain: p.remain || 0, size: p.size || 0,
            exp: p.expiresAtMs, reset: p.resetAtMs || null
          });
        });
      }
      if (data && data.tr && Array.isArray(data.tr.accounts)) {
        data.tr.accounts.forEach(function (a) {
          items.push({ platform: 'tr', name: a.desc || t('积分账户'), remain: a.remain || 0, size: a.size || 0, exp: a.expiresAtMs });
        });
      }
      if (data && data.mm) {
        var mm = data.mm;
        var lots = Array.isArray(mm.lots) ? mm.lots : [];
        if (lots.length) {
          lots.forEach(function (lot, i) {
            items.push({
              platform: 'mm',
              /* 平台只列最近 5 个批次，差额单独成一条：说清楚它是「平台没列明细的
                 余额」而不是又一批积分，否则账本总数会跟订阅页对不上。 */
              name: lot.unlisted
                ? t('MiniMax 其余余额')
                : (lots.length > 1 ? t('MiniMax 积分 ') + (i + 1) : t('MiniMax 积分')),
              remain: lot.amount || 0,
              size: lot.amount || 0,
              exp: lot.expiresAtMs,
              unlisted: !!lot.unlisted
            });
          });
        } else if (mm.total > 0) {
          /* No lot list at all: one balance, one known expiry date. */
          items.push({ platform: 'mm', name: t('MiniMax 积分'), remain: mm.total, size: mm.total, exp: mm.expiresAtMs });
        }
      }
      if (data && data.qd && Array.isArray(data.qd.packages)) {
        data.qd.packages.forEach(function (p) {
          items.push({ platform: 'qd', name: p.name || t('Qoder 积分'), remain: p.remain || 0, size: p.size || 0, exp: p.expiresAtMs });
        });
      }
      /* 豆包的「套餐积分」和「活动赠送」都是能花的积分，两者都并进余额合计与侧栏。
         区别在到期语义：活动赠送是硬到期，过期作废；套餐积分是随订阅周期「补满」，
         那个日期是刷新日、不是作废日——把它当作废日挂进到期日历和临期提醒，会让
         一个每月都在回来的额度看起来像马上要亏掉。所以只有赠送带 exp。 */
      if (data && data.db && Array.isArray(data.db.windows)) {
        data.db.windows.forEach(function (w) {
          if (!w) return;
          if (w.kind === 'incentive') {
            items.push({
              platform: 'db', name: w.label || t('活动赠送'), remain: w.remain || 0,
              size: w.size || 0, exp: typeof w.resetsAtMs === 'number' ? w.resetsAtMs : null
            });
          } else if (w.kind === 'package') {
            items.push({
              platform: 'db', name: w.label || t('套餐积分'), remain: w.remain || 0,
              size: w.size || 0, exp: null, resetsAtMs: typeof w.resetsAtMs === 'number' ? w.resetsAtMs : null
            });
          }
        });
      }
      /* A drained pack is not an expiring balance: Trae keeps the account row
         after the credits are spent, and a t('0 · 15天') line reads as if there
         were something left to use. Drop drained and already-expired packs. */
      var nowMs = Date.now();
      return items.filter(function (item) {
        if (!(item.remain > 0)) return false;
        if (typeof item.exp === 'number' && isFinite(item.exp) && item.exp > 0 && item.exp <= nowMs) return false;
        return true;
      });
    }

    function sumOf(items, key) {
      var total = 0;
      items.forEach(function (item) { total += item[key] || 0; });
      return total;
    }

    /* Group by calendar day, not by exact timestamp: five packages expiring on
       the same date at different hours are one bucket with one countdown. */
    function dayKey(ms) {
      if (typeof ms !== 'number' || !isFinite(ms) || Math.abs(ms) > MAX_DATE_MS) return 'never';
      var d = new Date(ms);
      if (isNaN(d.getTime())) return 'never';
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    }

    function bucketize(items) {
      var map = {};
      items.forEach(function (item) {
        var key = dayKey(item.exp);
        if (!map[key]) {
          var exp = key === 'never' ? null : new Date(key + 'T23:59:59').getTime();
          map[key] = { key: key, exp: exp, total: 0, count: 0, byPool: {}, names: [] };
        }
        var bucket = map[key];
        bucket.total += item.remain || 0;
        bucket.count += 1;
        bucket.byPool[item.platform] = (bucket.byPool[item.platform] || 0) + (item.remain || 0);
        if (item.name && bucket.names.indexOf(item.name) < 0) bucket.names.push(item.name);
      });
      var list = Object.keys(map).map(function (k) { return map[k]; });
      list.sort(function (a, b) {
        if (a.exp === null && b.exp === null) return 0;
        if (a.exp === null) return 1;
        if (b.exp === null) return -1;
        return a.exp - b.exp;
      });
      return list;
    }

    /* Which pools contribute to this bucket, in a stable order. */
    function bucketPools(bucket) {
      return BALANCE_ORDER.filter(function (id) { return (bucket.byPool[id] || 0) > 0; });
    }

    /* ---------- burn rate ---------- */

    /* Credits a pool has been spending per day, measured from the platform's
       own credit totals. null when the host has no week of history yet - an
       unknown rate must never render as "0 per day". */
    function burnOf(usage, pool) {
      if (!usage || !usage.burn) return null;
      var v = usage.burn[pool];
      /* A measured zero is information - 'this pool is never used' is exactly
         how a free grant expires untouched - so only a missing number is null. */
      return typeof v === 'number' && isFinite(v) && v >= 0 ? v : null;
    }

    /* Days until `remain` is gone at `burnPerDay`. A single pack shares its
       pool's measured rate in proportion to its balance: the pool figure is
       observed, only the split inside the pool is an assumption. */
    function exhaustIn(remain, burnPerDay) {
      if (!(remain > 0) || !(burnPerDay > 0)) return null;
      var days = remain / burnPerDay;
      /* Infinity/Infinity is NaN, and a NaN runway would print as "NaN 天". */
      return isFinite(days) ? days : null;
    }

    /* Credits back to money, using the rate this pool was actually measured at
       (platform credits per yuan). null when the pool has no priced call yet. */
    function cnyOf(usage, pool, credits) {
      var info = usage && usage.pools ? usage.pools[pool] : null;
      if (!info || !(info.rate > 0)) return null;
      return credits / info.rate;
    }

    /**
     * The number no balance widget shows, and the reason this page exists:
     * how much of today's balance will evaporate before it can be spent.
     *
     * A pack is doomed when its expiry arrives sooner than its own burn would
     * drain it; whatever is left at that moment is wasted. Everything else -
     * "expires in 12 days", "burning 40/day" - is already visible elsewhere.
     */
    function simulatePoolFifo(poolList, burnRate) {
      var cumRemain = 0;
      var wasted = 0;
      var packWaste = [];
      (poolList || []).forEach(function (x) {
        var rem = x && x.item ? (x.item.remain || 0) : (x && x.remain ? x.remain : 0);
        cumRemain += rem;
        if (burnRate === null || burnRate === undefined) {
          packWaste.push(null);
          return;
        }
        var days = x.days !== undefined ? x.days : Math.max(0, daysLeft(x.exp) || 0);
        var left = typeof x.budgetDays === 'number' && isFinite(x.budgetDays)
          ? Math.max(0, x.budgetDays)
          : (days === 0 ? todayLeftFraction() : days);
        var maxSpend = (burnRate || 0) * left;
        var unspent = Math.max(0, cumRemain - maxSpend - wasted);
        wasted += unspent;
        packWaste.push(unspent);
      });
      return { wasted: wasted, packWaste: packWaste };
    }

    function foresee(items, usage) {
      var byPlat = {};
      var order = [];
      /* A pack with no expiry date is real credits that can never "expire": it
         must count in the pool's balance, but it must not be fed to the FIFO -
         it would look like waste at someone else's deadline. MiniMax produces
         exactly this (the platform lists five lots and no date for the rest). */
      var undated = {};
      var nowMs = Date.now();
      (items || []).forEach(function (item) {
        if (!item || !(item.remain > 0)) return;
        var pid0 = item.platform;
        if (!byPlat[pid0]) {
          byPlat[pid0] = [];
          order.push(pid0);
        }
        var days = daysLeft(item.exp);
        if (days === null || days < 0) {
          if (days === null) undated[pid0] = (undated[pid0] || 0) + (item.remain || 0);
          return;
        }
        var budgetDays = item.exp && item.exp > nowMs ? (item.exp - nowMs) / 86400000 : 0;
        byPlat[pid0].push({ item: item, days: days, budgetDays: budgetDays });
      });
      var rows = [];
      order.forEach(function (pid) {
        var list = byPlat[pid];
        list.sort(function (a, b) { return a.budgetDays - b.budgetDays; });
        if (!list.length) return; /* only undated balance: nothing to predict */
        var totalRemain = 0;
        list.forEach(function (x) { totalRemain += x.item.remain || 0; });
        totalRemain += undated[pid] || 0;
        var first = list[0];
        var firstDays = first.days;
        var firstExp = first.item.exp;
        var firstRemain = 0;
        list.forEach(function (x) {
          if (x.days === firstDays) firstRemain += x.item.remain || 0;
        });
        var poolBurn = burnOf(usage, pid);
        var fifo = poolBurn !== null ? simulatePoolFifo(list, poolBurn) : { wasted: 0, packWaste: [] };
        var wasted = fifo.wasted;
        var firstWasteDays = null;
        var firstWasteAmount = 0;
        list.forEach(function (x, idx) {
          var pw = (fifo.packWaste && typeof fifo.packWaste[idx] === 'number') ? fifo.packWaste[idx] : 0;
          if (!(pw > 0.5)) return;
          if (firstWasteDays === null || x.days < firstWasteDays) {
            firstWasteDays = x.days;
            firstWasteAmount = pw;
          } else if (x.days === firstWasteDays) {
            firstWasteAmount += pw;
          }
        });
        var exhaust = exhaustIn(totalRemain, poolBurn);
        var willWaste = poolBurn !== null && wasted > 0.5;
        var poolDays = usage && usage.burnDaysByPool && typeof usage.burnDaysByPool[pid] === 'number'
          ? usage.burnDaysByPool[pid]
          : null;
        var insufficient = !!(usage && usage.burnInsufficientByPool && usage.burnInsufficientByPool[pid]);
        rows.push({
          item: {
            platform: pid,
            name: PLATFORM[pid] ? PLATFORM[pid].label : pid,
            remain: totalRemain,
            firstRemain: firstRemain,
            exp: firstExp,
            packCount: list.length
          },
          days: firstDays,
          burn: poolBurn,
          burnDays: poolDays,
          insufficient: insufficient,
          exhaust: exhaust,
          willWaste: willWaste,
          wasted: willWaste ? wasted : 0,
          firstWasteDays: willWaste ? firstWasteDays : null,
          firstWasteAmount: willWaste ? firstWasteAmount : 0
        });
      });
      rows.sort(function (a, b) {
        if (a.days !== b.days) return a.days - b.days;
        return b.wasted - a.wasted;
      });
      return rows;
    }

    /**
     * Burn-down: every pool spends from a balance that does not refill, so the
     * honest question is not "how much is left" but "how many days of ordinary
     * use is that". The line is drawn from today's balance at the measured
     * 7-day burn rate, and it stops at zero - the point where the pool is
     * exhausted - rather than pretending credits regenerate.
     */
    function burndown(usage) {
      if (!usage || !usage.burn) return null;
      var rate = 0;
      var parts = [];
      PLATFORM_ORDER.forEach(function (id) {
        var b = burnOf(usage, id);
        if (b !== null && b > 0) { rate += b; parts.push({ id: id, burn: b }); }
      });
      if (!(rate > 0)) return null;
      /* The window the host actually averaged over, so the copy can say "近 N 天"
         instead of claiming seven on a two-day-old ledger. */
      var days = typeof usage.burnDays === 'number' && usage.burnDays >= 1 ? usage.burnDays : null;
      return { rate: rate, parts: parts, days: days };
    }

    /* A cycle countdown in the sidebar's terms: days, because "12 天后重置" is a
       decision and "1796054400000" is not. */
    function resetLabel(ms) {
      var days = daysLeft(ms);
      if (days === null) return null;
      if (days < 0) return t('已过重置日');
      if (days === 0) return t('今天重置');
      return days + t(' 天后重置');
    }

    function byPlatform(items) {
      return BALANCE_ORDER.filter(function (id) {
        /* A platform the reader switched off has no items left after collect()
           filtering, and a card with zero packs is an empty frame that says
           "this platform exists" while every other surface has hidden it. */
        return isCardVisible(PREFS, id);
      }).map(function (id) {
        var mine = items.filter(function (item) { return item.platform === id; });
        var byLevel = {};
        mine.forEach(function (item) {
          var lv = levelOf(item.exp);
          byLevel[lv] = (byLevel[lv] || 0) + (item.remain || 0);
        });
        return { id: id, items: mine, total: sumOf(mine, 'remain'), byLevel: byLevel, buckets: bucketize(mine) };
      });
    }

    /* ---------- data ---------- */

    /* One payload for every surface. The sidebar row and the full page mount
       together, and with a hook-local fetch each of them polls the host on its
       own timer: four upstream calls every two minutes become eight, and the
       page reopening after the row already fetched just starts a third copy.
       One store, one in-flight request, one backoff clock. */
    var store = {
      state: { data: null, error: null, loading: true },
      subs: [],
      busy: false,
      fails: 0,
      nextAt: 0,
      at: 0,
      timer: null,
      onVis: null,
      seq: 0,
      ctrl: null,
      poolCtrls: {}
    };

    function abortCtrl(ctrl) {
      if (ctrl && typeof ctrl.abort === 'function') {
        try { ctrl.abort(); } catch (e) { /* ignore */ }
      }
    }

    function abortAllPools() {
      Object.keys(store.poolCtrls).forEach(function (k) {
        abortCtrl(store.poolCtrls[k]);
        delete store.poolCtrls[k];
      });
    }

    function storeEmit(next) {
      store.state = next;
      store.subs.slice().forEach(function (fn) {
        fn(next);
      });
    }

    function ensureStorePolling() {
      if (store.timer || !store.subs.length) return;
      store.timer = setInterval(function () { loadShared(false); }, 15000);
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        store.onVis = function () {
          if (!document.hidden && (!store.at || Date.now() - store.at >= PREFS.refreshMs)) {
            loadShared(false);
          }
        };
        document.addEventListener('visibilitychange', store.onVis);
      }
    }

    function stopStorePolling() {
      if (store.subs.length) return;
      if (store.timer) { clearInterval(store.timer); store.timer = null; }
      if (store.onVis && typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', store.onVis);
        store.onVis = null;
      }
      abortCtrl(store.ctrl);
      store.ctrl = null;
      store.busy = false;
      abortAllPools();
    }

    function storeSubscribe(fn) {
      store.subs.push(fn);
      ensureStorePolling();
      return function () {
        var i = store.subs.indexOf(fn);
        if (i >= 0) store.subs.splice(i, 1);
        stopStorePolling();
      };
    }

    function loadShared(force) {
      if (store.busy && !force) return;
      if (!force && typeof document !== 'undefined' && document.hidden) return;
      if (store.nextAt && Date.now() < store.nextAt && !force) return;
      /* The poll interval is a preference, so the timer only ticks: whether
         this tick is due is decided here, against the interval in force now. */
      if (!force && store.at && Date.now() - store.at < PREFS.refreshMs) return;
      if (force) {
        abortCtrl(store.ctrl);
        abortAllPools();
      }
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      store.ctrl = ctrl;
      var mySeq = ++store.seq;
      store.busy = true;
      if ((force || !store.state.data) && !store.state.loading) {
        storeEmit({ data: store.state.data, error: store.state.error, loading: true });
      }
      var reqUrl = force ? (API + '&force=1') : API;
      var opts = { headers: { accept: 'application/json' }, credentials: 'same-origin' };
      if (ctrl) opts.signal = ctrl.signal;
      var timedOut = false;
      var timeoutId = setTimeout(function () {
        timedOut = true;
        abortCtrl(ctrl);
      }, 25000);
      fetch(reqUrl, opts)
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          clearTimeout(timeoutId);
          if (mySeq !== store.seq) return;
          store.ctrl = null;
          store.busy = false;
          store.fails = 0;
          store.nextAt = 0;
          store.at = Date.now();
          storeEmit({ data: data, error: null, loading: false });
        })
        .catch(function (err) {
          clearTimeout(timeoutId);
          if (mySeq !== store.seq) return;
          /* Only an external stop (newer request or unsubscribe) is silent;
             our own 25s timeout must release busy and back off normally. */
          if (err && err.name === 'AbortError' && !timedOut) return;
          store.ctrl = null;
          store.busy = false;
          store.fails += 1;
          /* Back off instead of retrying a dead host every two minutes: one
             interval, then two, then four, capped at ten minutes. */
          store.at = Date.now();
          var wait = PREFS.refreshMs * Math.pow(2, Math.min(store.fails - 1, 3));
          store.nextAt = Date.now() + Math.min(wait, 600000);
          /* Keep the last good payload on screen: a two-second hiccup must not
             blank the numbers, and the stale stamp is what tells the reader
             how old they are. */
          storeEmit({
            data: store.state.data,
            error: timedOut ? 'HTTP 25s timeout' : String((err && err.message) || err),
            loading: false,
          });
        });
    }

    function refreshPool(poolId) {
      if (!poolId) return;
      abortCtrl(store.poolCtrls[poolId]);
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      store.poolCtrls[poolId] = ctrl;
      var baseSeq = store.seq;
      storeEmit({ data: store.state.data, error: store.state.error, loading: true });
      var opts = { headers: { accept: 'application/json' }, credentials: 'same-origin' };
      if (ctrl) opts.signal = ctrl.signal;
      fetch(API + '&only=' + encodeURIComponent(poolId), opts)
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          if (store.poolCtrls[poolId] === ctrl) delete store.poolCtrls[poolId];
          if (store.seq !== baseSeq) return;
          var anyBusy = store.busy || Object.keys(store.poolCtrls).length > 0;
          storeEmit({ data: data, error: null, loading: anyBusy });
        })
        .catch(function (err) {
          if (store.poolCtrls[poolId] === ctrl) delete store.poolCtrls[poolId];
          if (err && err.name === 'AbortError') return;
          if (store.seq !== baseSeq) return;
          var anyBusy = store.busy || Object.keys(store.poolCtrls).length > 0;
          storeEmit({
            data: store.state.data,
            error: String((err && err.message) || err),
            loading: anyBusy
          });
        });
    }

    /* A click means the reader does not believe the numbers: it has to skip the
       backoff, or a failed poll would swallow the only retry they can ask for. */
    function refreshNow() {
      store.nextAt = 0;
      loadShared(true);
    }

    function useData() {
      var pair = React.useState(store.state);
      var setState = pair[1];

      React.useEffect(function () {
        var off = storeSubscribe(setState);
        setState(store.state);
        loadShared(false);
        return off;
      }, []);

      return [pair[0], refreshNow];
    }

    /**
     * Version beacon. The host caches the published index for six hours, so this
     * is one cheap same-origin call per page mount, never a GitHub request from
     * the browser. A failure only costs the version line, never the panel.
     */
    function useUpdate() {
      var pair = React.useState(null);
      var info = pair[0];
      var setInfo = pair[1];
      var busyPair = React.useState(false);
      var busy = busyPair[0];
      var setBusy = busyPair[1];
      var alive = React.useRef(true);

      var load = React.useCallback(function (force) {
        setBusy(true);
        fetch(UPDATE_API + (force ? '?force=1' : ''), { headers: { accept: 'application/json' }, credentials: 'same-origin' })
          .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
          })
          .then(function (data) {
            if (!alive.current) return;
            setInfo(data);
            setBusy(false);
          })
          .catch(function () {
            if (!alive.current) return;
            setInfo(function (prev) { return prev || { current: null, latest: null, error: 'offline' }; });
            setBusy(false);
          });
      }, []);

      React.useEffect(function () {
        alive.current = true;
        load(false);
        return function () { alive.current = false; };
      }, []);

      return [info, busy, load];
    }

    /* ---------- shared bits ---------- */

    function Dot(props) {
      return h('span', {
        style: {
          display: 'inline-block',
          width: props.size || 6,
          height: props.size || 6,
          borderRadius: '50%',
          background: props.color,
          flex: 'none',
          marginRight: props.gap === undefined ? 6 : props.gap
        }
      });
    }

    function Track(props) {
      var parts = (props.parts || []).filter(function (p) { return p.value > 0; });
      var total = 0;
      parts.forEach(function (p) { total += p.value; });
      if (!total) return h('div', { style: { height: props.height || 6, borderRadius: 3, background: C.soft } });
      return h('div', {
        className: 'cxe-track',
        style: {
          display: 'flex',
          height: props.height || 6,
          borderRadius: 3,
          overflow: 'hidden',
          background: C.soft,
          gap: 1
        }
      }, parts.map(function (p, i) {
        return h('div', {
          key: p.key || String(i),
          title: p.title || '',
          /* The stagger reads as the bar filling from the platform with the most
             credits, which is also the reading order below it. */
          style: { width: (p.value / total * 100) + '%', background: p.color, flex: 'none', animationDelay: (i * 70) + 'ms' }
        });
      }));
    }

    function RefreshButton(props) {
      return h('button', {
        type: 'button',
        onClick: props.onClick,
        title: t('刷新'),
        style: {
          border: '1px solid ' + C.line,
          background: 'transparent',
          color: C.dim,
          borderRadius: 6,
          width: 26,
          height: 26,
          cursor: 'pointer',
          fontSize: 13,
          lineHeight: 1,
          flex: 'none'
        }
      }, h('span', { className: props.spinning ? 'cxe-spin' : '' }, props.spinning ? '↻' : '↻'));
    }

    /* Every block borrows its own platform tint, so the page reads as a set
       of softly coloured cards instead of one white sheet. Generic blocks
       use WorkBuddy purple as the neutral accent. */
    /* 只有真正属于某个平台的区块才上对应平台色；其余是跨平台通用区块，
       一律用中性淡灰底，避免整页发紫影响阅读（设置页没有 id，也走淡灰）。 */
    var SECTION_PLATFORM = {
      doubao: 'db', codex: 'cx', modelscope: 'ms'
    };

    function Section(props) {
      /* A block hidden in the settings page must not cost a render, and its
         header button would otherwise stay clickable while invisible. */
      if (props.id && !showSection(props.id)) return null;
      var pid = SECTION_PLATFORM[props.id || props.tone] || null;
      var meta = pid ? PLATFORM[pid] : null;
      /* 卡片一律是“白纸 + 细边”，页面本身是灰的，靠底色差分层，
         而不是每块都套一层灰底——那样整页看着像没排版。 */
      var background = C.bg;
      var border = C.line;
      var showIcon = props.icon === true && !!meta;
      return h('section', {
        /* An in-page anchor for the long usage tab; scrollMarginTop keeps the
           sticky tab bar from covering the title after a jump. */
        id: props.anchor ? 'cxe-sec-' + props.anchor : undefined,
        style: {
          /* Spacing comes from the density switch on the panel root; the
             fallbacks are the 0.11.0 values so a missing variable changes nothing. */
          marginTop: 'var(--cxe-gap, 20px)',
          padding: 'var(--cxe-pad, 16px 18px)',
          scrollMarginTop: 64,
          background: background,
          border: '1px solid ' + border,
          borderRadius: 12
        }
      },
        /* A one-word zone label above the card title: the overview is three
           blocks, and without this the three cards look like the old stack. */
        props.eyebrow
          ? h('div', { style: { fontSize: 10, fontWeight: 600, color: C.faint, letterSpacing: 0.8, marginBottom: 5 } }, props.eyebrow)
          : null,
        h('div', {
          style: {
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 12
          }
        },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: C.text, letterSpacing: 0.1 } },
            showIcon ? PlatformIcon({ id: pid, size: 14, gap: 2 }) : null,
            props.title
          ),
          props.extra || null
        ),
        props.children
      );
    }

    /* ---------- shared atoms ---------- */

    /* A one-line chip used by every filter bar below. Hookless on purpose: it is
       called from inside components that already own their state. */
    function Chip(props) {
      return h('button', {
        type: 'button',
        className: 'cxe-chip',
        'aria-pressed': props.on ? 'true' : 'false',
        title: props.title || '',
        onClick: props.onClick
      }, props.label);
    }

    /* Model families for the merge view. An explicit list rather than a generic
       prefix split: platform aliases and cache suffixes do not follow one naming
       convention, and a wrong guess would silently move someone's spend into the
       wrong family. Anything unrecognised stays as its own "other" row. */
    var MODEL_FAMILIES = [
      { id: 'claude', label: 'Claude', test: /claude|anthropic/i },
      { id: 'gpt', label: 'GPT', test: /^(gpt|o[134]|chatgpt|codex)/i },
      { id: 'gemini', label: 'Gemini', test: /gemini|gemma/i },
      { id: 'deepseek', label: 'DeepSeek', test: /deepseek/i },
      { id: 'qwen', label: 'Qwen', test: /qwen|qwq/i },
      { id: 'glm', label: 'GLM', test: /glm|chatglm|zhipu/i },
      { id: 'kimi', label: 'Kimi', test: /kimi|moonshot/i },
      { id: 'minimax', label: 'MiniMax', test: /minimax|abab/i },
      { id: 'doubao', label: 'Doubao', test: /doubao|seed|skylark/i },
      { id: 'llama', label: 'Llama', test: /llama/i },
      { id: 'mistral', label: 'Mistral', test: /mistral|mixtral/i },
      { id: 'grok', label: 'Grok', test: /grok/i }
    ];

    function familyOf(model) {
      var name = String(model || '');
      for (var i = 0; i < MODEL_FAMILIES.length; i += 1) {
        if (MODEL_FAMILIES[i].test.test(name)) return MODEL_FAMILIES[i];
      }
      return { id: 'other', label: t('其他模型') };
    }

    /* Fold per-model rows into one row per family for the merge view. The pool
       shown is the one that spent the most inside the family, so the row keeps a
       real platform icon instead of a synthetic one. */
    function mergeProviders(list) {
      var map = {};
      var order = [];
      list.forEach(function (p) {
        var fam = familyOf(p.model);
        var row = map[fam.id];
        if (!row) {
          row = map[fam.id] = {
            key: 'fam:' + fam.id,
            provider: p.provider,
            family: fam.label,
            model: fam.label,
            calls: 0, tokens: 0, credits: 0, costCny: 0,
            inputTokens: 0, cacheReadTokens: 0,
            free: true, priced: true, models: 0, top: 0
          };
          order.push(row);
        }
        row.calls += p.calls || 0;
        row.tokens += p.tokens || 0;
        row.credits += p.credits || 0;
        row.costCny += p.costCny || 0;
        row.inputTokens += p.inputTokens || 0;
        row.cacheReadTokens += p.cacheReadTokens || 0;
        row.free = row.free && !!p.free;
        row.priced = row.priced && !!p.priced;
        if ((p.credits || 0) > row.top) { row.top = p.credits || 0; row.provider = p.provider; }
        row.models += 1;
      });
      order.forEach(function (row) {
        row.model = row.family + t(' · 含 ') + row.models + t(' 个模型');
      });
      order.sort(function (a, b) { return (b.credits || 0) - (a.credits || 0); });
      return order;
    }

    /* Session tags are a browser-side annotation, not data: the host never learns
       about them, and a session that scrolls out of the window takes its tag with
       it. The section says so instead of pretending the tag is permanent. */
    var TAGS_KEY = 'dsh-credit-expiry:tags';

    function readTags() {
      try {
        var raw = window.localStorage.getItem(TAGS_KEY);
        var parsed = raw ? JSON.parse(raw) : null;
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch (e) { return {}; }
    }

    function writeTags(map) {
      try { window.localStorage.setItem(TAGS_KEY, JSON.stringify(map)); } catch (e) { /* private mode */ }
    }

    /* 折线在这点尺寸上像直尺画出来的：用 Catmull-Rom 控制点把拐角磨圆，
       峰值仍留着，基线不越界。 */
    function smoothPath(pts, hh) {
      var flat = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
      if (pts.length < 3) return flat;
      var clamp = function (y) { return Math.max(0.5, Math.min(hh - 0.5, y)); };
      var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = pts[i - 1] || pts[i];
        var p1 = pts[i];
        var p2 = pts[i + 1];
        var p3 = pts[i + 2] || p2;
        var c1x = p1[0] + (p2[0] - p0[0]) / 6;
        var c1y = clamp(p1[1] + (p2[1] - p0[1]) / 6);
        var c2x = p2[0] - (p3[0] - p1[0]) / 6;
        var c2y = clamp(p2[1] - (p3[1] - p1[1]) / 6);
        d += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' +
          c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' +
          p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
      }
      return d;
    }

    /* A pure sparkline: no axes, no tooltip, legible at 34x12 in the sidebar.
       A short history simply draws fewer points rather than a fake decline. */
    function Sparkline(props) {
      var values = (props.values || []).map(function (v) { return Number(v) || 0; });
      if (values.length < 2) return null;
      /* Callers that draw several rows side by side pass one shared max: with a
         per-row scale a 500-credit day looks steeper than a 3,020-credit day. */
      var shared = Number(props.max) || 0;
      var max = shared > 0 ? shared : 1;
      if (!(shared > 0)) values.forEach(function (v) { if (v > max) max = v; });
      var w = props.width || 34;
      var hh = props.height || 12;
      var step = w / (values.length - 1);
      var pts = values.map(function (v, i) {
        return [i * step, hh - (v / max) * (hh - 3) - 1.5];
      });
      var line = smoothPath(pts, hh);
      var lastX = pts[pts.length - 1][0].toFixed(1);
      var baseY = (hh - 0.5).toFixed(1);
      var area = line + ' L' + lastX + ' ' + baseY + ' L' + pts[0][0].toFixed(1) + ' ' + baseY + ' Z';
      var tint = props.color || C.dim;
      /* stretch: fill the caller's row. The viewBox keeps the geometry honest and
         a non-scaling stroke keeps the line one hairline at any width. */
      return h('svg', {
        viewBox: '0 0 ' + w + ' ' + hh,
        width: props.stretch ? '100%' : w,
        height: hh,
        preserveAspectRatio: 'none',
        style: { display: 'block', overflow: 'visible', width: props.stretch ? '100%' : w },
        'aria-hidden': 'true'
      },
        h('path', { d: area, style: { fill: tint, opacity: props.wash === false ? 0 : 0.13 } }),
        h('path', {
          /* var() 只在 CSS 里展开，写成 SVG 属性浏览器直接忽略（线就消失了），
             所以颜色走 style。 */
          d: line, style: { stroke: tint, fill: 'none' }, strokeWidth: props.weight || 1.2,
          strokeLinejoin: 'round', strokeLinecap: 'round',
          vectorEffect: 'non-scaling-stroke'
        })
      );
    }

    /* 多平台彩色折线图：在「全部」视图下用各平台各自的代表色同时绘制 7 天消耗曲线，
       一眼区分各平台用量走势；切换单平台时则以该平台代表色绘制专属折线。 */
    function MultiSparkline(props) {
      var seriesList = (props.series || []).filter(function (s) {
        return s && Array.isArray(s.values) && s.values.length >= 2;
      });
      if (!seriesList.length) {
        return Sparkline({
          values: props.fallbackValues || [],
          max: 0,
          color: props.color || C.accent,
          width: props.width || 268,
          height: props.height || 28,
          stretch: props.stretch
        });
      }
      var w = props.width || 268;
      var hh = props.height || 28;
      var max = 1;
      seriesList.forEach(function (s) {
        s.values.forEach(function (v) {
          var n = Number(v) || 0;
          if (n > max) max = n;
        });
      });
      var paths = [];
      seriesList.forEach(function (s) {
        var vals = s.values.map(function (v) { return Number(v) || 0; });
        var step = w / (vals.length - 1);
        var pts = vals.map(function (v, i) {
          return [i * step, hh - (v / max) * (hh - 4) - 2];
        });
        var line = smoothPath(pts, hh);
        var lastX = pts[pts.length - 1][0].toFixed(1);
        var baseY = (hh - 0.5).toFixed(1);
        var area = line + ' L' + lastX + ' ' + baseY + ' L' + pts[0][0].toFixed(1) + ' ' + baseY + ' Z';
        var tint = s.color || C.accent;
        paths.push(h('path', {
          key: s.id + '-area',
          d: area,
          style: { fill: tint, opacity: seriesList.length === 1 ? 0.16 : 0.08 }
        }));
        paths.push(h('path', {
          key: s.id + '-line',
          d: line,
          style: { stroke: tint, fill: 'none' },
          strokeWidth: seriesList.length === 1 ? 1.5 : 1.35,
          strokeLinejoin: 'round',
          strokeLinecap: 'round',
          vectorEffect: 'non-scaling-stroke'
        }));
      });
      return h('svg', {
        viewBox: '0 0 ' + w + ' ' + hh,
        width: props.stretch ? '100%' : w,
        height: hh,
        preserveAspectRatio: 'none',
        style: { display: 'block', overflow: 'visible', width: props.stretch ? '100%' : w },
        'aria-hidden': 'true'
      }, paths);
    }

    /* One shared "search + filter" strip so the two lists cannot drift apart in
       behaviour: same chip order, same truncation note, same layout. */
    function FilterStrip(props) {
      return h('div', {
        className: 'cxe-noprint',
        style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }
      },
        props.onQuery ? h('input', {
          type: 'search',
          value: props.query,
          placeholder: props.placeholder,
          'aria-label': props.placeholder,
          onChange: function (e) { props.onQuery(e.target.value); },
          style: {
            flex: '1 1 150px', minWidth: 120, boxSizing: 'border-box',
            padding: '4px 8px', fontSize: 11, borderRadius: 6,
            border: '1px solid ' + C.line, background: 'transparent', color: C.text, outline: 'none'
          }
        }) : null,
        props.children || null
      );
    }

    function MoneyNote(props) {
      var note = { fontSize: 11, color: C.dim, whiteSpace: 'nowrap' };
      if (props.free) {
        return h('span', { style: note }, t('免费模型'));
      }
      if (props.unpriced) {
        return h('span', { style: note }, t('无公开价'));
      }
      var cost = props.costCny;
      /* 0 和「算不出来」不是一回事，但两者都显示成 ≈¥0.00 会让人以为真的不花钱；
         小于一分的成本统一写成明确的下限。 */
      if (typeof cost !== 'number' || !isFinite(cost) || !(cost > 0)) {
        return h('span', { style: note }, '—');
      }
      if (cost < 0.01) {
        return h('span', { style: note }, '<¥0.01');
      }
      return h('span', { style: { fontSize: 11, color: C.dim, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } }, '≈¥' + fmtPrecise(cost));
    }

    function makeVendorLabel() { return { deepseek: 'DeepSeek', zhipu: t('智谱'), minimax: 'MiniMax' }; }
    function makeCatalogNote() { return t('目录（models.dev）'); }
    var VENDOR_LABEL = makeVendorLabel();
    var CATALOG_NOTE = makeCatalogNote();

    /**
     * Where the money figure came from. Nothing here is a magic constant any
     * more: each call pays its vendor's own list price, split by token kind
     * (fresh input / cache hit / output), and DeepSeek charges twice as much
     * inside its peak windows, so the split is part of the answer.
     */
    function PricingNote(props) {
      var usage = props.usage;
      if (!usage || !usage.pricing) return t('金额按各模型官方 token 单价估算（含缓存命中价）。');
      var pricing = usage.pricing;
      var vendors = (pricing.vendors || []).map(function (v) { return VENDOR_LABEL[v] || v; });
      /* Every vendor names its own origin: 'official, all three live' while one
         page failed and fell back to a cached number is exactly the quiet lie
         the money column must not tell. */
      var originOf = pricing.vendorSource || null;
      var ORIGIN_TEXT = { live: t('官网实时'), cache: t('上次成功抓取'), bundled: t('内置快照') };
      var stamped = originOf
        ? Object.keys(originOf).map(function (v) { return (VENDOR_LABEL[v] || v) + ' ' + (ORIGIN_TEXT[originOf[v]] || originOf[v]); }).join(' / ')
        : vendors.join(' / ');
      var source = pricing.live
        ? t('官方价目 · ') + stamped
        : (pricing.fetchedAt ? t('缓存价目（') + stamped + t('）') : t('内置价目（尚未联网抓取）'));
      var when = pricing.fetchedAt ? t(' · 抓取于 ') + fmtFull(pricing.fetchedAt) : '';
      var pools = usage.pools || {};
      var rates = [];
      PLATFORM_ORDER.forEach(function (id) {
        if (!(id in pools)) return;
        var pool = pools[id];
        if (!pool || !(pool.rate > 0) || pool.estimated) return;
        rates.push(PLATFORM[id].short + ' ' + (pool.rate).toFixed(2) + t(' 分/元'));
      });
      var estimated = PLATFORM_ORDER.filter(function (id) {
        var pool = pools[id];
        return pool && pool.estimated;
      }).map(function (id) { return PLATFORM[id].short; });
      var rateText = rates.length
        ? t(' 积分按各平台自己的消耗数分摊到模型（') + rates.join(t('，')) + t('）。')
        : ' ';
      if (estimated.length) {
        rateText += estimated.join(t('、')) + t(' 未返回消耗数，该平台的积分分摊与金额换算不可用，只统计 token。');
      }
      var catalog = pricing.catalog || null;
      var fx = pricing.fx || null;
      /* The three vendor pages only cover three vendors; every other model in
         the ledger is priced from the models.dev catalogue, so the note has to
         say so - t('官方价目') alone would overstate what was read. */
      var catalogText = '';
      if (catalog && catalog.rows > 0) {
        catalogText = t(' 其余模型取自 ') + CATALOG_NOTE + t('（') + fmtAmount(catalog.rows) + t(' 条，')
          + (catalog.live ? t('本次联网抓到') : t('上次抓取留存')) + t('）');
        if (fx && fx.rate > 0) {
          catalogText += t('，美元价按 1 USD = ') + fx.rate.toFixed(3) + t(' CNY 换算')
            + (fx.live ? '' : t('（内置汇率，未取到实时报价）'));
        }
        catalogText += t('。');
      }
      var parts = [t('金额按各模型官方 token 单价估算（分输入、缓存命中、输出三档），') + source + when + t('。') + rateText + catalogText];
      if (pricing.missing && pricing.missing.length) {
        parts.push(t('没有公开价的模型（') + pricing.missing.join(t('、')) + t('）只计 token，不计金额。'));
        parts.push(t('无公开价多见于平台内部模型别名（例如 Qoder 的 dfmodel / qmodel_latest）：调用真实存在，只是公开价目表查不到对应单价，不是识别错误。'));
      }
      return parts.join('');
    }

    /**
     * The other WorkBuddy accounts. Their credits expire on the same cliff as the
     * selected one but are invisible everywhere else, so a pool that is silently
     * draining is exactly the sort of loss this page is supposed to prevent.
     */
    function AccountPool(props) {
      var data = props.data;
      var accounts = data && data.wb && Array.isArray(data.wb.accounts) ? data.wb.accounts : [];
      if (!accounts.length) return null;
      var total = 0;
      accounts.forEach(function (a) { total += a.credits || 0; });
      return Section({
        title: t('WorkBuddy 其他账号'),
        extra: h('span', { style: { fontSize: 10, color: C.faint } }, accounts.length + t(' 个 · 共 ') + fmtAmount(total) + t(' 积分')),
        children: h('div', { style: { display: 'grid', gap: 6 } }, accounts.map(function (a, i) {
          var days = daysLeft(a.expiresAtMs);
          return h('div', {
            key: (a.name || '') + i,
            style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', border: '1px solid ' + C.line, borderRadius: R.sm }
          },
            h('span', { style: { flex: 1, minWidth: 0, fontSize: 12, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, a.name || t('未命名账号')),
            h('span', { style: { fontSize: 11, color: C.faint } }, a.expiresAtMs ? fmtDate(a.expiresAtMs) : '—'),
            h('span', { style: { width: 46, textAlign: 'right', fontSize: 11, color: days === null ? C.faint : levelColor(levelOf(a.expiresAtMs)) } },
              days === null ? '' : countdownLabel(days)),
            h('span', { style: { width: 74, textAlign: 'right', fontSize: 12, color: C.text, fontVariantNumeric: 'tabular-nums' } }, fmtAmount(a.credits))
          );
        }))
      });
    }

    /**
     * Logins expire too. When they do, every pool in this page fails at once and
     * looks like an outage; naming the date turns that into a known deadline.
     */
    function CredentialLine(props) {
      var data = props.data;
      var rows = [];
      if (data && data.wb && data.wb.tokenExpiresAtMs) rows.push({ id: 'wb', exp: data.wb.tokenExpiresAtMs, note: t('登录') });
      if (data && data.tr && data.tr.tokenExpiresAtMs) rows.push({ id: 'tr', exp: data.tr.tokenExpiresAtMs, note: t('访问令牌') });
      if (data && data.tr && data.tr.refreshExpiresAtMs) rows.push({ id: 'tr', exp: data.tr.refreshExpiresAtMs, note: t('刷新令牌') });
      if (!rows.length) return null;
      var soon = rows.filter(function (r) { var d = daysLeft(r.exp); return d !== null && d <= ACTIVE.l30; });
      if (!soon.length) return null;
      return h('div', {
        style: {
          marginTop: 16, padding: '9px 12px', borderRadius: 8, fontSize: 11,
          color: C.orange, border: '1px solid ' + C.line, background: 'rgba(249,115,22,0.08)'
        }
      }, t('登录凭据快到期：') + soon.map(function (r) {
        return PLATFORM[r.id].label + ' ' + r.note + ' ' + fmtDate(r.exp) + t('（') + countdownLabel(daysLeft(r.exp)) + t('）');
      }).join(t('；')) + t('。过期后这一栏会整片读取失败。'));
    }

    /**
     * One line about the installed build: its version, and whether a newer one
     * is published. Silent when the index is unreachable - a version check that
     * cannot reach the network must not invent an error banner.
     */
    function VersionLine(props) {
      var info = props.info;
      var busy = props.busy;
      var onRecheck = props.onRecheck;
      var current = info && info.current ? info.current : null;
      var hasUpdate = !!(info && info.hasUpdate && info.latest);
      var label = current ? 'v' + current : 'v—';
      var tail = null;
      if (hasUpdate) {
        tail = h('span', { style: { color: C.green } }, t(' · 有新版本 v') + info.latest + t('，去 Releases 看看'));
      } else if (info && info.latest) {
        tail = h('span', { style: { color: C.faint } }, t(' · 已是最新'));
      } else if (info && info.error) {
        tail = h('span', { style: { color: C.faint } }, t(' · 无法检查更新'));
      } else if (busy) {
        tail = h('span', { style: { color: C.faint } }, t(' · 检查中'));
      }
      return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10, color: C.faint } },
        h('span', { style: { fontVariantNumeric: 'tabular-nums' } }, label),
        tail,
        onRecheck ? h('button', {
          type: 'button',
          onClick: onRecheck,
          disabled: busy,
          title: t('重新检查更新'),
          style: {
            border: '1px solid ' + C.line,
            background: 'transparent',
            color: busy ? C.faint : C.dim,
            borderRadius: 4,
            padding: '0 5px',
            fontSize: 10,
            lineHeight: '15px',
            cursor: busy ? 'default' : 'pointer',
            margin: 0
          }
        }, busy ? '…' : t('检查')) : null
      );
    }

    /**
     * Peak and idle are not a curiosity: DeepSeek bills peak tokens at exactly
     * twice the idle rate, so the same token count costs double inside the
     * windows. Showing the split explains why the money column moves on days
     * with identical volume.
     */
    /* Usage analytics: one component owns its controls so switching chart type,
       metric, grouping or window never changes a parent's hook count. */
    function StatsView(props) {
      var usage = props.usage;
      var metricPair = React.useState('credits');
      var metric = metricPair[0], setMetric = metricPair[1];
      var typePair = React.useState('bar');
      var type = typePair[0], setType = typePair[1];
      var daysPair = React.useState(14);
      var days = daysPair[0], setDays = daysPair[1];
      var hoverPair = React.useState(null);
      var hoverIdx = hoverPair[0], setHoverIdx = hoverPair[1];
      /* Which platforms the reader switched off in the shared legend. Hidden ids
         are dropped from all three chart types, so a small pool can be read
         beside a big one instead of vanishing under it. */
      /* The chart legend is the same statement as the platform switch, not a
         second one: turning WorkBuddy off in the legend used to hide its bars
         while its card, its ledger rows and its calendar cells stayed. Reading
         the shared switch keeps one truth, and clicking a chip writes it. */
      function isHidden(id) {
        return !isCardVisible(PREFS, id);
      }
      function toggleHidden(id) {
        var off = isHidden(id);
        setPref(['platforms', id], off);
      }
      var all = usage && Array.isArray(usage.daily) ? usage.daily : [];
      var rows = all.slice(-days);
      function valueOf(r) {
        return metric === 'credits' ? (r.credits || 0) : metric === 'tokens' ? (r.tokens || 0) : (r.calls || 0);
      }
      function metricOf(r, pid) {
        var tokens = pid ? ((r.byPoolTokens || {})[pid] || 0) : 0;
        var calls = pid ? ((r.byPoolCalls || {})[pid] || 0) : 0;
        if (metric === 'credits') return pid ? ((r.byPool || {})[pid] || 0) : (r.credits || 0);
        if (metric === 'tokens') return pid ? tokens : (r.tokens || 0);
        return pid ? calls : (r.calls || 0);
      }
      /* Compute visible day total after legend filtering so Y-axis, bar scale,
         line points and footer total stay consistent when pools are toggled off. */
      function visibleDayTotal(r) {
        var sum = 0;
        var hasPool = false;
        PLATFORM_ORDER.forEach(function (id) {
          var v = metricOf(r, id);
          if (v > 0) hasPool = true;
          if (!isHidden(id)) sum += v;
        });
        if (hasPool) return sum;
        return PLATFORM_ORDER.some(function (id) { return isHidden(id); }) ? 0 : valueOf(r);
      }
      function fmtV(n) {
        return metric === 'credits' ? fmtAmount(n) : metric === 'tokens' ? fmtCompact(n) : String(Math.round(n));
      }
      var totalRows = 0;
      rows.forEach(function (r) { totalRows += visibleDayTotal(r); });
      var avgPerDay = rows.length ? totalRows / rows.length : 0;
      var max = 1;
      rows.forEach(function (r) { var v = visibleDayTotal(r); if (v > max) max = v; });
      function barStack(r) {
        var ids = PLATFORM_ORDER.filter(function (id) { return metricOf(r, id) > 0 && !isHidden(id); });
        if (ids.length) return ids;
        var someHidden = PLATFORM_ORDER.some(function (id) { return metricOf(r, id) > 0 && isHidden(id); });
        if (someHidden) return [];
        return valueOf(r) > 0 ? ['__all'] : [];
      }
      function xLabels() {
        return h('div', { style: { display: 'flex', gap: 3, marginTop: 4 } }, rows.map(function (r, i) {
          var show = rows.length <= 10 || i % 2 === 0 || hoverIdx === i || props.selectedDate === r.date;
          var hi = hoverIdx === i || props.selectedDate === r.date;
          return h('div', {
            key: r.date,
            style: {
              flex: 1, minWidth: 0, overflow: 'hidden', textAlign: 'center', fontSize: 10,
              color: hi ? C.accent : C.faint, fontWeight: hi ? 600 : 400,
              fontVariantNumeric: 'tabular-nums'
            }
          }, show ? r.date.slice(5) : '');
        }));
      }
      function yAxis() {
        return h('div', { style: { width: 42, flex: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-end', height: 110, paddingRight: 6, fontSize: 10, color: C.faint, fontVariantNumeric: 'tabular-nums' } },
          h('span', null, fmtV(max)),
          h('span', null, fmtV(max / 2)),
          h('span', null, '0')
        );
      }
      /* Fixed-height banner so hovering a bar never shifts the chart downward and
         causes cursor enter/leave oscillation. */
      function hoverBanner() {
        var idx = hoverIdx !== null && rows[hoverIdx] ? hoverIdx : null;
        var selIdx = -1;
        if (idx === null && props.selectedDate) {
          rows.forEach(function (r, i) { if (r.date === props.selectedDate) selIdx = i; });
        }
        var activeIdx = idx !== null ? idx : (selIdx >= 0 ? selIdx : null);
        var r = activeIdx !== null ? rows[activeIdx] : null;
        var parts = r ? PLATFORM_ORDER.filter(function (id) { return !isHidden(id) && metricOf(r, id) > 0; }) : [];
        return h('div', {
          style: {
            display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
            minHeight: 30, boxSizing: 'border-box',
            padding: '5px 9px', marginBottom: 8, borderRadius: 6,
            background: C.soft, fontSize: 11, color: r ? C.text : C.faint, fontVariantNumeric: 'tabular-nums'
          }
        },
          r ? h(React.Fragment, null,
            h('span', { style: { fontWeight: 600 } }, r.date),
            h('span', { style: { color: C.accent, fontWeight: 600 } }, fmtV(visibleDayTotal(r))),
            r.costCny > 0 && metric === 'credits' ? h('span', { style: { color: C.dim } }, '≈¥' + fmtPrecise(r.costCny)) : null,
            parts.map(function (id) {
              return h('span', { key: id, style: { display: 'inline-flex', alignItems: 'center', gap: 4, color: C.dim, fontSize: 10 } },
                Dot({ color: PLATFORM[id].color, size: 5, gap: 0 }),
                PLATFORM[id].short + ' ' + fmtV(metricOf(r, id)));
            })
          ) : h('span', { style: { fontSize: 10.5 } },
            props.onSelectDate ? t('悬停柱子查看当日详情 · 点击柱子直接筛选当天会话') : t('悬停柱子查看当日详情'))
        );
      }
      function pickDay(date) {
        if (!props.onSelectDate) return;
        props.onSelectDate(props.selectedDate === date ? '' : date);
      }
      function renderBar() {
        return h('div', null,
          h('div', { style: { display: 'flex', height: 110 } },
          yAxis(),
          h('div', {
            onMouseLeave: function () { setHoverIdx(null); },
            style: {
              flex: 1, display: 'flex', alignItems: 'flex-end', height: 110,
              borderBottom: '1px solid ' + C.line,
              backgroundImage: 'linear-gradient(to top, ' + C.line + ' 1px, transparent 1px)',
              backgroundSize: '100% 55px',
              backgroundPosition: '0 0'
            }
          },
            rows.map(function (r, idx) {
              var dayVal = visibleDayTotal(r);
              var px = dayVal > 0 ? Math.max(3, Math.round(dayVal / max * 104)) : 2;
              var stack = barStack(r);
              var isSel = props.selectedDate === r.date;
              var isHov = hoverIdx === idx;
              return h('div', {
                key: r.date,
                title: r.date + ' · ' + fmtV(dayVal) + (props.onSelectDate ? t('（点击筛选当天会话）') : ''),
                onMouseEnter: function () { setHoverIdx(idx); },
                onClick: function () { pickDay(r.date); },
                style: {
                  flex: 1, padding: '0 1.5px', boxSizing: 'border-box',
                  display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%',
                  cursor: props.onSelectDate ? 'pointer' : 'default',
                  background: isSel ? 'rgba(217,119,87,0.10)' : (isHov ? C.hover : 'transparent'),
                  borderRadius: '4px 4px 0 0',
                  opacity: (hoverIdx !== null && !isHov && !isSel) ? 0.68 : 1,
                  transition: 'opacity 120ms ease'
                }
              },
                h('div', {
                  style: {
                    width: '100%', height: px, display: 'flex', flexDirection: 'column-reverse',
                    borderRadius: '3px 3px 0 0', overflow: 'hidden',
                    outline: isSel ? '2px solid ' + C.accent : 'none', outlineOffset: 1
                  }
                },
                  stack.length ? null : h('div', { style: { height: '100%', background: C.line } }),
                  stack.map(function (id) {
                    var part = id === '__all' ? valueOf(r) : metricOf(r, id);
                    return h('div', {
                      key: id,
                      style: { width: '100%', height: (part / (dayVal || 1) * 100) + '%', background: id === '__all' ? PLATFORM.wb.color : PLATFORM[id].color }
                    });
                  })
                )
              );
            })
          )
          ),
          xLabels()
        );
      }
      function renderLine() {
        var W = 600, H = 110, pad = 6;
        var ids = PLATFORM_ORDER.filter(function (id) {
          return !isHidden(id) && rows.some(function (r) { return metricOf(r, id) > 0; });
        });
        if (!ids.length) {
          if (PLATFORM_ORDER.some(function (id) { return isHidden(id); })) {
            return h('div', { style: { fontSize: 11, color: C.faint, padding: '10px 0' } }, t('平台都隐藏了，点上面的图例恢复'));
          }
          ids = ['__all'];
        }
        var series = ids.map(function (id) {
          var pts = rows.map(function (r, i) {
            var x = rows.length > 1 ? pad + i * (W - 2 * pad) / (rows.length - 1) : W / 2;
            var y = H - pad - (metricOf(r, id === '__all' ? null : id) / max) * (H - 2 * pad);
            return [x, y];
          });
          var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
          var area = line + ' L' + (pts.length ? pts[pts.length - 1][0].toFixed(1) : '0') + ' ' + (H - pad) + ' L' + (pts.length ? pts[0][0].toFixed(1) : '0') + ' ' + (H - pad) + ' Z';
          return { id: id, color: id === '__all' ? PLATFORM.wb.color : PLATFORM[id].color, pts: pts, line: line, area: area };
        });
        var colW = rows.length > 1 ? (W - 2 * pad) / (rows.length - 1) : W;
        return h('div', null,
          h('div', { style: { display: 'flex', height: 110 } },
            yAxis(),
            h('svg', {
              viewBox: '0 0 ' + W + ' ' + H,
              onMouseLeave: function () { setHoverIdx(null); },
              style: {
                flex: 1, width: '100%', height: 110,
                borderBottom: '1px solid ' + C.line
              }
            },
              h('defs', null, series.map(function (s) {
                var gid = 'usage-area-grad-' + s.id;
                return h('linearGradient', { key: s.id, id: gid, x1: '0', y1: '0', x2: '0', y2: '1' },
                  h('stop', { offset: '0%', stopColor: s.color, stopOpacity: 0.26 }),
                  h('stop', { offset: '100%', stopColor: s.color, stopOpacity: 0 })
                );
              })),
              rows.map(function (r, i) {
                var cx = rows.length > 1 ? pad + i * colW : W / 2;
                var rx = Math.max(0, cx - colW / 2);
                var isSel = props.selectedDate === r.date;
                return h('rect', {
                  key: 'hit-' + r.date,
                  x: rx, y: 0, width: colW, height: H,
                  fill: isSel ? 'rgba(217,119,87,0.12)' : (hoverIdx === i ? 'rgba(127,127,127,0.06)' : 'transparent'),
                  style: { cursor: props.onSelectDate ? 'pointer' : 'default' },
                  onMouseEnter: function () { setHoverIdx(i); },
                  onClick: function () { if (r.date) pickDay(r.date); }
                });
              }),
              series.map(function (s) {
                return h('g', { key: s.id },
                  h('path', { d: s.area, fill: 'url(#usage-area-grad-' + s.id + ')', stroke: 'none', style: { pointerEvents: 'none' } }),
                  h('path', { d: s.line, fill: 'none', stroke: s.color, strokeWidth: 2, strokeLinejoin: 'round', style: { pointerEvents: 'none' } }),
                  s.pts.map(function (p, i) {
                    var day = rows[i] || {};
                    return h('circle', {
                      key: i, cx: p[0], cy: p[1], r: (hoverIdx === i || props.selectedDate === day.date) ? 4 : 2.3, fill: s.color,
                      style: { cursor: props.onSelectDate ? 'pointer' : 'default' },
                      onMouseEnter: function () { setHoverIdx(i); },
                      onClick: function () { if (day.date) pickDay(day.date); }
                    },
                      h('title', null, (day.date || '') + ' · ' + (PLATFORM[s.id] ? PLATFORM[s.id].label : t('合计'))
                        + ' ' + fmtV(s.id === '__all' ? valueOf(day) : metricOf(day, s.id))));
                  })
                );
              })
            )
          ),
          xLabels()
        );
      }
      function renderPie() {
        /* The same window the bars and the line use. Reading the whole ledger
           here made the three charts disagree on one selection. */
        var pools = {};
        rows.forEach(function (r) {
          PLATFORM_ORDER.forEach(function (pid) {
            var v = metricOf(r, pid);
            if (v > 0 && !isHidden(pid)) pools[pid] = (pools[pid] || 0) + v;
          });
        });
        var parts = Object.keys(pools).map(function (id) { return { id: id, v: pools[id] }; }).filter(function (x) { return x.v > 0; });
        parts.sort(function (a, b) { return b.v - a.v; });
        var sum = parts.reduce(function (s, x) { return s + x.v; }, 0);
        if (!sum) return h('div', { style: { fontSize: 11, color: C.faint } }, t('暂无消耗数据'));
        var R = 46, cx = 60, cy = 60, a0 = -Math.PI / 2;
        var slices = parts.map(function (x) {
          var a1 = a0 + (x.v / sum) * Math.PI * 2;
          var x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0);
          var x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
          var large = (a1 - a0) > Math.PI ? 1 : 0;
          var d = 'M ' + cx + ' ' + cy + ' L ' + x0.toFixed(2) + ' ' + y0.toFixed(2) + ' A ' + R + ' ' + R + ' 0 ' + large + ' 1 ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' Z';
          var color = PLATFORM[x.id] ? PLATFORM[x.id].color : PLATFORM.wb.color;
          a0 = a1;
          return h('path', { key: x.id, d: d, style: { fill: color, stroke: C.bg }, strokeWidth: 1 },
            h('title', null, (PLATFORM[x.id] ? PLATFORM[x.id].label : x.id) + ' · ' + fmtV(x.v)
              + ' · ' + Math.round(x.v / (sum || 1) * 100) + '%'));
        });
        return h('div', { style: { display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' } },
          h('svg', { viewBox: '0 0 120 120', style: { width: 120, height: 120 } }, slices),
          h('div', { style: { display: 'grid', gap: 5, fontSize: 10 } }, parts.map(function (x) {
            var meta = PLATFORM[x.id];
            return h('div', { key: x.id, style: { display: 'flex', alignItems: 'center', gap: 6 } },
              Dot({ color: meta ? meta.color : PLATFORM.wb.color, size: 6 }),
              h('span', { style: { color: C.dim, minWidth: 70 } }, meta ? meta.label : x.id),
              h('span', { style: { fontVariantNumeric: 'tabular-nums', color: C.text } }, fmtV(x.v), ' · ', Math.round(x.v / sum * 100) + '%')
            );
          }))
        );
      }
      /* One legend, shared by the bars, the line and the pie: colour means
         platform, and clicking a chip takes that platform out of the chart. */
      function legendRow() {
        var ids = PLATFORM_ORDER.filter(function (id) {
          return rows.some(function (r) { return metricOf(r, id) > 0; });
        });
        if (!ids.length) return null;
        return h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 } },
          ids.map(function (id) {
            var meta = PLATFORM[id];
            var off = isHidden(id);
            return h('button', {
              key: id,
              type: 'button',
              title: (off ? t('点一下显示 ') : t('点一下隐藏 ')) + meta.label,
              onClick: function () { toggleHidden(id); },
              style: {
                display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 8px',
                borderRadius: 999, cursor: 'pointer', fontSize: 11,
                border: '1px solid ' + (off ? C.line : 'transparent'),
                background: off ? 'transparent' : meta.tint,
                color: off ? C.faint : C.dim,
                textDecoration: off ? 'line-through' : 'none'
              }
            }, Dot({ color: meta.color, size: 7, gap: 0 }), meta.label);
          })
        );
      }
      return h('div', null,
        h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 } },
          h('span', { style: { fontSize: 10, color: C.faint } }, t('指标')),
          h(ChoiceRow, { value: metric, options: [{ value: 'credits', label: t('积分') }, { value: 'tokens', label: 'token' }, { value: 'calls', label: t('调用次数') }], onPick: setMetric }),
          h('span', { style: { fontSize: 10, color: C.faint } }, t('图表')),
          h(ChoiceRow, { value: type, options: [{ value: 'bar', label: t('柱状图') }, { value: 'line', label: t('折线图') }, { value: 'pie', label: t('饼图') }], onPick: setType }),
          h('span', { style: { fontSize: 10, color: C.faint } }, t('时间范围')),
          h(ChoiceRow, { value: days, options: [{ value: 7, label: t('近 7 天') }, { value: 14, label: t('近 14 天') }, { value: 30, label: t('近 30 天') }], onPick: setDays })
        ),
        legendRow(),
        type !== 'pie' ? hoverBanner() : null,
        !rows.length ? h('div', { style: { fontSize: 11, color: C.faint } }, t('暂无消耗数据')) :
          type === 'line' ? renderLine() : type === 'pie' ? renderPie() : renderBar(),
        h('div', { style: { marginTop: 6, fontSize: 10, color: C.faint, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
          h('span', null,
            t('合计 ') + fmtV(totalRows) + t(' · 日均 ') + fmtV(avgPerDay) + t(' · 数据覆盖 ') + all.length + t(' 天')
              + (all.length < days ? t('（窗口内不足的天数没有数据）') : '')),
          props.selectedDate
            ? h('button', {
              type: 'button',
              onClick: function () { props.onSelectDate(''); },
              style: { border: '1px solid ' + C.accent, background: 'transparent', color: C.accent, borderRadius: 999, padding: '1px 7px', fontSize: 10, cursor: 'pointer' }
            }, t('已筛选 ') + props.selectedDate.slice(5) + ' ×')
            : null
        ),
        props.selectedDate ? (function () {
          var selRow = rows.filter(function (r) { return r.date === props.selectedDate; })[0]
            || all.filter(function (r) { return r.date === props.selectedDate; })[0]
            || null;
          var daySessions = (props.sessions || []).filter(function (s) { return s.date === props.selectedDate; });
          var dayParts = selRow ? PLATFORM_ORDER.filter(function (id) { return !isHidden(id) && metricOf(selRow, id) > 0; }) : [];
          return h('div', {
            style: {
              marginTop: 10, padding: '10px 12px', borderRadius: 8,
              border: '1px solid ' + C.accent, background: C.soft, display: 'grid', gap: 8
            }
          },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 11.5 } },
              h('span', { style: { fontWeight: 600, color: C.text } }, props.selectedDate + t(' 当日明细')),
              selRow ? h('span', { style: { color: C.accent, fontWeight: 600, fontVariantNumeric: 'tabular-nums' } },
                fmtCredits(selRow.credits || 0) + t(' 积分')
                  + (selRow.costCny > 0 ? ' · ≈¥' + fmtPrecise(selRow.costCny) : '')
                  + ' · ' + fmtAmount(selRow.calls || 0) + t(' 次')
                  + ' · ' + fmtCompact(selRow.tokens || 0) + ' tok') : null,
              h('span', { style: { flex: 1 } }),
              props.onJumpSessions && daySessions.length > 0 ? h('button', {
                type: 'button',
                onClick: props.onJumpSessions,
                style: { border: '1px solid ' + C.line, background: C.bg, color: C.dim, borderRadius: 6, padding: '2px 8px', fontSize: 10, cursor: 'pointer' }
              }, t('跳到完整会话列表 ↓')) : null,
              h('button', {
                type: 'button',
                onClick: function () { if (props.onSelectDate) props.onSelectDate(''); },
                style: { border: '1px solid ' + C.line, background: C.bg, color: C.text, borderRadius: 6, padding: '2px 8px', fontSize: 10, cursor: 'pointer' }
              }, t('清除筛选 ×'))
            ),
            dayParts.length ? h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 10.5, color: C.dim } },
              dayParts.map(function (id) {
                return h('span', { key: id, style: { display: 'inline-flex', alignItems: 'center', gap: 4, fontVariantNumeric: 'tabular-nums' } },
                  PlatformIcon({ id: id, size: 11, gap: 2 }),
                  PLATFORM[id].label + ' ' + fmtV(metricOf(selRow, id)));
              })
            ) : null,
            daySessions.length ? h('div', { style: { display: 'grid', gap: 4 } },
              daySessions.slice(0, 6).map(function (s, si) {
                var tp = (s.top || '').split(':')[0];
                var meta = tp ? providerMeta(tp) : null;
                var titleText = s.title || (s.top ? s.top.split(':')[1] : t('会话'));
                return h('div', {
                  key: (s.id || 'ds') + '-' + si,
                  style: {
                    display: 'flex', alignItems: 'center', gap: 8, padding: '5px 7px',
                    borderRadius: 6, background: C.bg, border: '1px solid ' + C.line, fontSize: 11
                  }
                },
                  h('span', { style: { width: 38, flex: 'none', color: C.faint, fontVariantNumeric: 'tabular-nums', fontSize: 10 } }, fmtClock(s.at)),
                  meta ? PlatformIcon({ id: tp, size: 12, gap: 0 }) : null,
                  h('span', { title: titleText, style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: C.text } }, titleText),
                  h('span', { style: { color: C.dim, fontVariantNumeric: 'tabular-nums', fontSize: 10, flex: 'none' } }, fmtAmount(s.calls) + t(' 次')),
                  h('span', { style: { color: C.text, fontWeight: 600, fontVariantNumeric: 'tabular-nums', flex: 'none', minWidth: 44, textAlign: 'right' } },
                    s.creditsUnavailable ? '—' : fmtCredits(s.credits)),
                  MoneyNote({ costCny: s.costCny, free: s.free, unpriced: s.priced === false })
                );
              }),
              daySessions.length > 6 ? h('div', { style: { fontSize: 10, color: C.faint } },
                t('当日共有 ') + daySessions.length + t(' 条会话，此处展示前 6 条；下方「积分会话」已同步筛选。')) : null
            ) : h('div', { style: { fontSize: 10.5, color: C.faint } },
              selRow && selRow.calls > 0
                ? t('当日共 ') + fmtAmount(selRow.calls) + t(' 次调用，未关联到最近 200 条独立会话记录（多为早期记录或后台汇总）。')
                : t('当日没有会话记录'))
          );
        })() : null
      );
    }

    function PeakSplit(props) {
      var peak = props.peak || {};
      var peakTokens = peak.peakTokens || 0;
      var idleTokens = peak.idleTokens || 0;
      var sum = peakTokens + idleTokens;
      if (!sum) return null;
      var peakPct = Math.round(peakTokens / sum * 100);
      var windows = (peak.windows || []).map(function (w) { return w[0] + ':00-' + w[1] + ':00'; }).join(t('、'));
      /* Inside its own card the wrapper border would double up with the
         section's own edge, so bare mode keeps the diagram and drops the box. */
      var bare = props.bare === true;
      return h('div', { style: bare ? { minWidth: 0 } : { marginTop: 12, padding: '12px 14px', border: '1px solid ' + C.line, borderRadius: 10 } },
        h('div', { style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 } },
          bare ? null : h('span', { style: { fontSize: 11, color: C.dim } }, t('峰谷用量')),
          h('span', { style: { fontSize: 11, color: C.faint, fontVariantNumeric: 'tabular-nums' } },
            t('高峰 ') + peakPct + t('% · 空闲 ') + (100 - peakPct) + '%')
        ),
        h('div', { style: { display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', background: C.soft } },
          h('div', { style: { width: peakPct + '%', background: C.orange } }),
          h('div', { style: { width: (100 - peakPct) + '%', background: C.green } })
        ),
        h('div', { style: { display: 'flex', gap: 16, marginTop: 8, fontSize: 11, color: C.dim, flexWrap: 'wrap' } },
          h('span', { style: { display: 'flex', alignItems: 'center' } }, Dot({ color: C.orange, size: 5 }), t('高峰 ') + fmtCompact(peakTokens) + ' tok'),
          h('span', { style: { display: 'flex', alignItems: 'center' } }, Dot({ color: C.green, size: 5 }), t('空闲 ') + fmtCompact(idleTokens) + ' tok')
        ),
        h('div', { style: { marginTop: 6, fontSize: 10, color: C.faint, lineHeight: '15px' } },
          t('高峰 = 北京时间工作日 ') + (windows || t('9:00-12:00、14:00-18:00')) + t('（法定节假日除外的全天空闲），DeepSeek 高峰价是空闲价的 2 倍；智谱与 MiniMax 不分峰谷。'))
      );
    }

    /* ---------- left sidebar row (compact) ---------- */

    function QuotaWindowRow(props) {
      var w = props.w || {};
      var pct = Math.max(0, Math.min(100, Number(w.remainingPercent) || 0));
      var days = daysLeft(w.resetsAtMs);
      return h('div', { key: props.key, style: { padding: '6px 0', borderBottom: '1px solid ' + C.line } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: 11, color: C.text } },
          h('span', null, w.label || t('额度')),
          h('span', { style: { color: C.faint, fontVariantNumeric: 'tabular-nums' } }, Math.round(pct) + '%')
        ),
        h('div', { style: { height: 5, borderRadius: 3, background: C.soft, marginTop: 5, overflow: 'hidden' } },
          h('div', { style: { height: '100%', width: pct + '%', background: C.accent, borderRadius: 3, transition: 'width 240ms ease' } })
        ),
        days !== null ? h('div', { style: { fontSize: 10, color: C.faint, marginTop: 3 } }, t('约 ') + days + t(' 天后刷新')) : null
      );
    }

    function CodexQuota(props) {
      var cx = props.cx;
      if (!cx || cx.status !== 'ok') {
        return h('div', { style: { fontSize: 11, color: C.faint, lineHeight: '17px' } },
          t('没有读到 GPT / Codex 额度。需要装 codex-subscription 插件，并用 ChatGPT 账号登录 Codex 订阅后刷新。'));
      }
      var wins = Array.isArray(cx.windows) ? cx.windows : [];
      return h('div', null,
        h('div', { style: { fontSize: 11, color: C.dim, marginBottom: 6 } },
          cx.plan ? t('套餐：') + cx.plan : t('订阅额度 · 到点补满')),
        wins.length
          ? wins.map(function (w, i) { return QuotaWindowRow({ key: i, w: w }); })
          : h('div', { style: { fontSize: 11, color: C.faint } }, t('暂无限速窗口数据')),
        (cx.creditsBalance !== null && cx.creditsBalance !== undefined)
          ? h('div', { style: { marginTop: 8, paddingTop: 8, borderTop: '1px solid ' + C.line, display: 'flex', justifyContent: 'space-between', fontSize: 11 } },
            h('span', { style: { color: C.dim } }, t('积分余额')),
            h('span', { style: { fontWeight: 600, fontVariantNumeric: 'tabular-nums' } },
              '$ '.concat(fmtPrecise(cx.creditsBalance)) + (cx.creditsExpiresAtMs ? ' · ' + t('到期 ') + fmtDate(cx.creditsExpiresAtMs) : '')))
          : null
      );
    }

    function ModelScopeQuota(props) {
      var ms = props.ms;
      if (!ms || ms.status !== 'ok') {
        return h('div', { style: { fontSize: 11, color: C.faint, lineHeight: '17px' } },
          t('没有读到魔搭魔粒余额。需要在 DSH 凭据里配置 MODELSCOPE_API_KEY（不是本面板设置页）。'));
      }
      var bal = ms.balance;
      var pct = (ms.maxBudget && bal !== null && bal !== undefined) ? Math.max(0, Math.min(100, bal / ms.maxBudget * 100)) : null;
      return h('div', null,
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' } },
          h('span', { style: { fontSize: 11, color: C.dim } }, t('今日可用魔粒')),
          h('span', { style: { fontSize: 16, fontWeight: 600, fontVariantNumeric: 'tabular-nums' } }, bal === null ? '—' : fmtAmount(bal))),
        pct !== null
          ? h('div', { style: { height: 5, borderRadius: 3, background: C.soft, marginTop: 6, overflow: 'hidden' } },
            h('div', { style: { height: '100%', width: pct + '%', background: C.orange, borderRadius: 3, transition: 'width 240ms ease' } }))
          : null,
        h('div', { style: { fontSize: 10, color: C.faint, marginTop: 5 } }, t('魔粒每天重置，不是可以攒的资产。'))
      );
    }

    /* ---------- sidebar pieces (three layouts, one model) ---------- */

    /* Per-pool seven-day series. usage.daily carries byPool keyed by platform id;
       a pool the host never reported simply has no line, so we fall back to a
       flat zero series and let Sparkline return null. */
    function miniPoolHist(usage, id) {
      if (!usage || !Array.isArray(usage.daily)) return [];
      return usage.daily.slice(-7).map(function (d) {
        var v = d && d.byPool ? d.byPool[id] : 0;
        return Number(v) || 0;
      });
    }

    /* 焦点版：其余平台压成三列窄行，只回答“还有多少”。 */
    function MiniPoolsCompact(props) {
      var rows = props.rows || [];
      if (!rows.length) return null;
      return h('div', { style: { display: 'grid', gap: 3, marginBottom: 5 } }, rows.map(function (r) {
        var meta = PLATFORM[r.id] || null;
        return h('div', {
          key: r.id,
          style: { display: 'grid', gridTemplateColumns: '8px minmax(0, 1fr) auto', gap: 6, alignItems: 'center', fontSize: 10 }
        },
          h('span', { style: { width: 7, height: 7, borderRadius: '50%', background: meta ? meta.color : C.line } }),
          h('span', { style: { color: C.dim, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, meta ? meta.label : r.id),
          h('span', { style: { fontVariantNumeric: 'tabular-nums', color: r.value > 0 ? C.text : C.faint } }, r.value > 0 ? fmtAmount(r.value) : '—')
        );
      }));
    }

    /* 清单版：一平台一行，右侧带该平台自己的七天细线（有就用，没有就只留数字）。 */
    function MiniPoolsList(props) {
      var rows = props.rows || [];
      if (!rows.length) return null;
      return h('div', { style: { display: 'grid', gap: 1, marginBottom: 6 } }, rows.map(function (r) {
        var meta = PLATFORM[r.id] || null;
        var line = props.spark === false ? null : Sparkline({
          values: miniPoolHist(props.usage, r.id), max: 0,
          color: meta ? meta.color : C.accent, width: 46, height: 12
        });
        return h('div', {
          key: r.id,
          style: { display: 'grid', gridTemplateColumns: '8px minmax(0, 1fr) auto auto', gap: 6, alignItems: 'center', fontSize: 11, padding: '2px 0' }
        },
          h('span', { style: { width: 7, height: 7, borderRadius: '50%', background: meta ? meta.color : C.line } }),
          h('span', { style: { color: C.dim, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, meta ? meta.label : r.id),
          line || h('span'),
          h('span', { style: { fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: r.value > 0 ? C.text : C.faint } }, r.value > 0 ? fmtAmount(r.value) : '—')
        );
      }));
    }

    /* 网格版：两列小卡，只看余额；点按整块仍走 open()。 */
    function MiniPoolsGrid(props) {
      var rows = props.rows || [];
      if (!rows.length) return null;
      return h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginBottom: 6 } }, rows.map(function (r) {
        var meta = PLATFORM[r.id] || null;
        return h('div', {
          key: r.id,
          style: {
            border: '1px solid ' + (meta ? meta.tint : C.line),
            background: meta ? meta.tint.replace(/([\d.]+)\)$/, function (m, a) { return Math.min(1, parseFloat(a) * 0.45).toFixed(3) + ')'; }) : C.soft,
            borderRadius: 7, padding: '5px 6px 6px', minWidth: 0
          }
        },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, fontSize: 9, color: meta ? meta.ink : C.dim, marginBottom: 2 } },
            Dot({ color: meta ? meta.color : C.dim, size: 5, gap: 0 }),
            h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, meta ? meta.label : r.id)),
          h('div', { style: { fontSize: 14, fontWeight: 700, fontVariantNumeric: 'tabular-nums', lineHeight: '17px' } }, r.value > 0 ? fmtAmount(r.value) : '—')
        );
      }));
    }

    var MINI_TAB_KEY = 'dsh-credit-expiry:mini-tab';
    function readMiniTab() {
      try {
        var v = window.localStorage.getItem(MINI_TAB_KEY);
        if (v === 'quotas' || v === 'credits') return v;
      } catch (e) { /* private mode */ }
      return 'credits';
    }

    /* 提取 API 密钥账号的展示指标：
       1. 能查看余额（含手动登记余额）-> 直接显示余额；
       2. 查不到余额但能查余量（配额窗口百分比/剩余次数/资源包余量）-> 显示余量；
       3. 既无余额也无余量（例如仅验证了“已接入”）-> 返回 null，不在侧栏或总览展示无意义的状态。 */
    function getKeyDisplayMetric(k) {
      if (!k || k.error) return null;
      var b = k.balance;
      if (!b) return null;
      if (b.currency !== 'PCT' && typeof b.amount === 'number' && isFinite(b.amount)) {
        var money = fmtMoney(b.amount, b.currency || k.currency);
        return { kind: 'balance', shortText: money, fullText: money };
      }
      if (Array.isArray(b.windows) && b.windows.length > 0) {
        var w0 = b.windows[0];
        if (w0 && typeof w0.remainingPercent === 'number' && isFinite(w0.remainingPercent)) {
          var pctStr = Math.round(w0.remainingPercent) + '%';
          return { kind: 'quota', shortText: t('余 ') + pctStr, fullText: t('余 ') + pctStr };
        }
        if (w0 && typeof w0.remain === 'number' && isFinite(w0.remain)) {
          var wRem = fmtAmount(w0.remain) + (w0.unitText ? ' ' + w0.unitText : '');
          return { kind: 'quota', shortText: t('余 ') + wRem, fullText: t('余 ') + wRem };
        }
      }
      if (b.currency === 'PCT' && typeof b.amount === 'number' && isFinite(b.amount)) {
        var pText = Math.round(b.amount) + '%';
        return { kind: 'quota', shortText: t('余 ') + pText, fullText: t('余 ') + pText };
      }
      if (Array.isArray(b.packages) && b.packages.length > 0) {
        var pkg0 = b.packages[0];
        if (pkg0 && typeof pkg0.remain === 'number' && isFinite(pkg0.remain)) {
          var pkgStr = fmtAmount(pkg0.remain) + (pkg0.unit ? ' ' + pkg0.unit : '');
          return { kind: 'quota', shortText: t('余 ') + pkgStr, fullText: t('余 ') + pkgStr };
        }
      }
      if (typeof b.remain === 'number' && isFinite(b.remain)) {
        var remStr = fmtAmount(b.remain);
        return { kind: 'quota', shortText: t('余 ') + remStr, fullText: t('余 ') + remStr };
      }
      return null;
    }

    function hasKeyBalanceOrQuota(k) {
      return getKeyDisplayMetric(k) !== null;
    }

    function miniQuotaItems(data, prefs) {
      data = data || {};
      var p = prefs || PREFS;
      var list = [];
      if (isCardVisible(p, 'db') && data.db && data.db.status === 'ok' && Array.isArray(data.db.windows) && data.db.windows.length) {
        list.push({
          id: 'db',
          vendorId: 'db',
          label: PLATFORM.db.label,
          short: PLATFORM.db.short,
          color: PLATFORM.db.color,
          tint: PLATFORM.db.tint,
          ink: PLATFORM.db.ink,
          plan: data.db.plan || t('豆包额度'),
          rows: data.db.windows.map(function (w) {
            var pct = Math.max(0, Math.min(100, 100 - (Number(w.usedPercent) || 0)));
            var isBonus = w.kind === 'incentive';
            var reset = null;
            if (typeof w.resetsInMs === 'number' && isFinite(w.resetsInMs) && w.resetsInMs > 0) {
              var hrs = w.resetsInMs / 3600000;
              reset = hrs >= 24 ? Math.ceil(hrs / 24) + (isBonus ? t(' 天后过期') : t(' 天后刷新')) : Math.ceil(hrs) + (isBonus ? t(' 小时后过期') : t(' 小时后刷新'));
            }
            return {
              label: w.label || (w.kind === 'package' ? t('套餐积分') : t('豆包额度')),
              pct: pct,
              right: fmtAmount(w.remain) + ' / ' + fmtAmount(w.size),
              sub: reset
            };
          })
        });
      }
      if (isCardVisible(p, 'cx') && data.cx && data.cx.status === 'ok') {
        var cxRows = (data.cx.windows || []).map(function (w) {
          var pct = Math.max(0, Math.min(100, Number(w.remainingPercent) || 0));
          var days = daysLeft(w.resetsAtMs);
          return {
            label: w.label || 'Codex',
            pct: pct,
            right: Math.round(pct) + '%',
            sub: days !== null ? resetLabel(w.resetsAtMs) : null
          };
        });
        if (data.cx.creditsBalance !== null && data.cx.creditsBalance !== undefined) {
          cxRows.push({
            label: t('积分余额'),
            pct: null,
            right: '$ ' + fmtPrecise(data.cx.creditsBalance),
            sub: data.cx.creditsExpiresAtMs ? t('到期 ') + fmtDate(data.cx.creditsExpiresAtMs) : null
          });
        }
        if (cxRows.length) {
          list.push({
            id: 'cx', vendorId: 'cx', label: PLATFORM.cx.label, short: PLATFORM.cx.short,
            color: PLATFORM.cx.color, tint: PLATFORM.cx.tint, ink: PLATFORM.cx.ink,
            plan: data.cx.plan || 'Codex', rows: cxRows
          });
        }
      }
      if (isCardVisible(p, 'wb') && data.wb && data.wb.subscription) {
        var ws = data.wb.subscription;
        var wpct = ws.size > 0 ? Math.max(0, Math.min(100, Math.round(ws.remain / ws.size * 100))) : null;
        list.push({
          id: 'wb', vendorId: 'wb', label: PLATFORM.wb.label, short: PLATFORM.wb.short,
          color: PLATFORM.wb.color, tint: PLATFORM.wb.tint, ink: PLATFORM.wb.ink,
          plan: ws.label,
          rows: [{ label: ws.label || t('周期额度'), pct: wpct, right: fmtAmount(ws.remain) + (ws.size ? ' / ' + fmtAmount(ws.size) : ''), sub: resetLabel(ws.resetAtMs) }]
        });
      }
      if (isCardVisible(p, 'qd') && data.qd && data.qd.subscription) {
        var qs = data.qd.subscription;
        var qPct = qs.size > 0 ? Math.max(0, Math.min(100, Math.round(qs.remain / qs.size * 100))) : null;
        var qRows = [{
          label: qs.label || 'Qoder',
          pct: qPct,
          right: fmtAmount(qs.remain) + (qs.size ? ' / ' + fmtAmount(qs.size) : ''),
          sub: qs.expiresAtMs ? fmtDate(qs.expiresAtMs) + t(' 刷新') : null
        }];
        if (!(qs.remain > 0) && data.qd.total > 0) {
          var qdDated = (Array.isArray(data.qd.packages) ? data.qd.packages : []).filter(function (pk) {
            return pk && pk.remain > 0 && pk.expiresAtMs > 0;
          }).sort(function (a, b) { return a.expiresAtMs - b.expiresAtMs; });
          var qdNearest = qdDated.length ? qdDated[0].expiresAtMs : null;
          qRows.push({
            label: t('个人资源包'),
            pct: null,
            right: fmtAmount(data.qd.total),
            sub: qdNearest ? fmtDate(qdNearest) + t(' 到期') : t('未知到期')
          });
        }
        list.push({
          id: 'qd', vendorId: 'qd', label: PLATFORM.qd.label, short: PLATFORM.qd.short,
          color: PLATFORM.qd.color, tint: PLATFORM.qd.tint, ink: PLATFORM.qd.ink,
          plan: qs.label,
          rows: qRows
        });
      }
      if (isCardVisible(p, 'ms') && data.ms && data.ms.status === 'ok') {
        var mpct = (data.ms.maxBudget && data.ms.balance !== null) ? Math.max(0, Math.min(100, Math.round(data.ms.balance / data.ms.maxBudget * 100))) : null;
        list.push({
          id: 'ms', vendorId: 'ms', label: PLATFORM.ms.label, short: PLATFORM.ms.short,
          color: PLATFORM.ms.color, tint: PLATFORM.ms.tint, ink: PLATFORM.ms.ink,
          plan: t('魔搭魔粒'),
          rows: [{ label: t('今日可用魔粒'), pct: mpct, right: data.ms.balance === null ? '—' : fmtAmount(data.ms.balance) + (data.ms.maxBudget ? ' / ' + fmtAmount(data.ms.maxBudget) : ''), sub: t('每天重置') }]
        });
      }
      if (Array.isArray(data.keys)) {
        data.keys.forEach(function (k) {
          if (!k || !isCardVisible(p, k.vendor) || !hasKeyBalanceOrQuota(k)) return;
          var vm = VENDOR_META[k.vendor] || { id: k.vendor, label: k.vendorLabel || k.vendor, short: k.vendorLabel || k.vendor, color: '#6366F1', ink: '#4338CA', tint: 'rgba(99,102,241,0.13)' };
          var b = k.balance;
          var metric = getKeyDisplayMetric(k);
          if (k.vendor === 'zhipu' && b && Array.isArray(b.windows) && b.windows.length) {
            list.push({
              id: 'key-' + k.id,
              vendorId: k.vendor,
              label: vm.label,
              short: vm.short,
              color: vm.color,
              tint: vm.tint,
              ink: vm.ink,
              plan: (b.planName || 'GLM Coding Plan') + (k.label ? ' · ' + k.label : ''),
              rows: b.windows.slice(0, 3).map(function (w) {
                var pct = Math.max(0, Math.min(100, Number(w.remainingPercent) || 0));
                return {
                  label: w.label || t('配额窗口'),
                  pct: pct,
                  right: Math.round(pct) + '%',
                  sub: w.resetsAtMs ? resetLabel(w.resetsAtMs) : null
                };
              })
            });
            return;
          }
          var rows = [{
            label: k.label || vm.label,
            pct: null,
            right: metric ? metric.fullText : '—',
            sub: b && b.note ? b.note : (b && b.granted > 0 ? t('赠送 ') + fmtMoney(b.granted, b.currency) : (b && b.topped > 0 ? t('充值 ') + fmtMoney(b.topped, b.currency) : null))
          }];
          if (b && Array.isArray(b.packages) && b.packages.length) {
            var pkg = b.packages[0];
            var ppct = pkg.size > 0 ? Math.max(0, Math.min(100, Math.round(pkg.remain / pkg.size * 100))) : null;
            rows.push({
              label: pkg.name,
              pct: ppct,
              right: fmtAmount(pkg.remain) + (pkg.unit ? ' ' + pkg.unit : ''),
              sub: pkg.expiresAtMs ? fmtDate(pkg.expiresAtMs) + t(' 到期') : null
            });
          }
          list.push({
            id: 'key-' + k.id,
            vendorId: k.vendor,
            label: vm.label,
            short: vm.short,
            color: vm.color,
            tint: vm.tint,
            ink: vm.ink,
            plan: (b && b.planName) || k.masked || '',
            rows: rows
          });
        });
      }
      return sortCardsByOrder(list, function (item) { return item.vendorId || item.id; }, p);
    }

    /* Native DSH 0.4 global-panel row: sidebar.panellist owns the button and label,
       our component only paints the glyph. Unlike sidebar.footer.action this row
       survives skins with footer takeover (e.g. dsh-claude-style) and works in the
       56px rail out of the box. */
    function CreditPanelIcon(props) {
      var size = (props && props.size) || 16;
      var active = !!(props && props.active);
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: active ? C.accent : 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        style: { display: 'block' }
      },
        h('circle', { cx: 12, cy: 12, r: 8.5 }),
        h('path', { d: 'M12 7v5l3 2' })
      );
    }

    function openFullPanel() {
      var layout = null;
      try { layout = ctxRef && ctxRef.get ? ctxRef.get('layout') : null; } catch (e) { layout = null; }
      if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(PANEL_ID);
    }

    function ComposerPill() {
      var pair = useData();
      var prefs = usePrefs();
      var popPair = React.useState(null);
      var popPos = popPair[0], setPopPos = popPair[1];
      var anchorRef = React.useRef(null);
      var hideTimerRef = React.useRef(null);
      React.useEffect(function () {
        return function () {
          if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        };
      }, []);

      if (prefs.mini && prefs.mini.composerPill === false) return null;
      var data = pair[0] && pair[0].data ? pair[0].data : null;
      if (!data) return null;
      var visibleItems = collect(data).filter(function (i) {
        return isCardVisible(prefs, i.platform);
      });
      var usage = data.usage || null;
      var doomed = usage ? foresee(visibleItems, usage).filter(function (r) { return r.willWaste && r.wasted > 0; }) : [];
      var top = doomed.length ? doomed[0] : null;
      var urgent = null;
      if (!top) {
        urgent = visibleItems.filter(function (i) {
          var d = daysLeft(i.exp);
          return i.remain > 0 && d !== null && d >= 0 && d <= ACTIVE.l30;
        }).sort(function (a, b) { return a.exp - b.exp; })[0] || null;
      }
      var ckPillRows = checkinRows(data, prefs);
      var ckPillTasks = dailyTaskRows(data, prefs);
      var ckPillPending = checkinPendingIds(ckPillRows);
      var ckPillOutstanding = checkinOutstanding(ckPillRows, ckPillTasks);
      if (!top && !urgent && !ckPillOutstanding) return null;

      var dotColor = C.accent;
      var timeColor = 'var(--dsw-alias-label-secondary,' + C.dim + ')';
      var pid = null;
      var lead = '';
      var metric = '';
      var tail = '';
      var topDays = top ? (top.firstWasteDays !== null && top.firstWasteDays !== undefined ? top.firstWasteDays : top.days) : null;
      var topAmt = top ? (top.firstWasteAmount > 0 ? top.firstWasteAmount : top.wasted) : 0;
      if (top) {
        pid = top.item.platform;
        var pm = PLATFORM[pid];
        dotColor = '#d14343';
        timeColor = '#d14343';
        lead = t('优先 ') + (pm ? pm.short : pid);
        metric = countdownLabel(topDays);
        tail = fmtAmount(topAmt);
      } else if (urgent) {
        pid = urgent.platform;
        var um = PLATFORM[pid];
        var ud = daysLeft(urgent.exp);
        dotColor = ud <= ACTIVE.l7 ? '#c97a16' : C.dim;
        timeColor = ud <= ACTIVE.l7 ? '#c97a16' : 'var(--dsw-alias-label-secondary,' + C.dim + ')';
        lead = um ? um.short : pid;
        metric = countdownLabel(ud);
        var uKey = dayKey(urgent.exp);
        var uAmt = 0;
        visibleItems.forEach(function (it) {
          if (it.platform === pid && it.remain > 0 && dayKey(it.exp) === uKey) uAmt += it.remain;
        });
        tail = fmtAmount(uAmt || urgent.remain);
      } else {
        dotColor = '#288c56';
        timeColor = '#288c56';
        lead = t('今日待领');
        metric = ckPillPending.map(function (id) { return PLATFORM[id] ? PLATFORM[id].short : id; }).join('/');
      }
      var titleText = [lead, metric, tail].filter(Boolean).join(' · ');

      function cancelHide() {
        if (hideTimerRef.current) {
          clearTimeout(hideTimerRef.current);
          hideTimerRef.current = null;
        }
      }
      function openPop() {
        cancelHide();
        if (!anchorRef.current || typeof anchorRef.current.getBoundingClientRect !== 'function') {
          setPopPos({ bottom: 56, right: 16 });
          return;
        }
        var rect = anchorRef.current.getBoundingClientRect();
        var vw = typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : 1024;
        var vh = typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 768;
        setPopPos({
          bottom: Math.max(48, Math.round(vh - rect.top + 8)),
          right: Math.max(12, Math.min(vw - 260, Math.round(vw - rect.right)))
        });
      }
      function closePopSoon() {
        cancelHide();
        hideTimerRef.current = setTimeout(function () {
          setPopPos(null);
        }, 120);
      }

      var platRows = popPos ? byPlatform(visibleItems).filter(function (row) {
        return row.total > 0;
      }).map(function (row) {
        var dated = row.items.filter(function (i) { return i.remain > 0 && i.exp > 0; })
          .sort(function (a, b) { return a.exp - b.exp; });
        var soonestDays = dated.length ? daysLeft(dated[0].exp) : null;
        var soonestRemain = 0;
        if (dated.length) {
          var soonestKey = dayKey(dated[0].exp);
          dated.forEach(function (i) {
            if (dayKey(i.exp) === soonestKey) soonestRemain += i.remain || 0;
          });
        }
        return { id: row.id, total: row.total, soonestDays: soonestDays, soonestRemain: soonestRemain > 0 ? soonestRemain : row.total };
      }).sort(function (a, b) {
        var da = a.soonestDays !== null ? a.soonestDays : 99999;
        var db = b.soonestDays !== null ? b.soonestDays : 99999;
        return da - db;
      }) : [];
      var totalRemain = popPos ? sumOf(visibleItems.filter(function (i) { return i.remain > 0; }), 'remain') : 0;

      var popBurn = popPos ? burndown(usage) : null;

      return h(React.Fragment, null,
        Styles(),
        h('button', {
          ref: anchorRef,
          type: 'button',
          className: 'cxe-inline-chip',
          onClick: function () { setPopPos(null); openFullPanel(); },
          onMouseEnter: openPop,
          onMouseLeave: closePopSoon,
          onFocus: openPop,
          onBlur: closePopSoon,
          'aria-label': t('积分到期 · 点击查看完整面板') + ' · ' + titleText,
          style: {
            appearance: 'none',
            WebkitAppearance: 'none',
            border: 'none',
            outline: 'none',
            margin: 0,
            backgroundColor: 'transparent',
            borderRadius: 'var(--dsw-radius-sm,6px)',
            height: 28,
            padding: '0 8px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontFamily: 'inherit',
            fontSize: 12,
            lineHeight: '18px',
            color: 'var(--dsw-alias-label-secondary,' + C.dim + ')',
            maxWidth: 190,
            overflow: 'hidden',
            cursor: 'pointer'
          }
        },
          pid ? PlatformIcon({ id: pid, size: 12, gap: 0 }) : null,
          h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 } },
            h('span', null, lead),
            metric ? h('span', { style: { opacity: 0.4 } }, '·') : null,
            metric ? h('span', { style: { color: timeColor, fontWeight: 500 } }, metric) : null,
            tail ? h('span', { style: { opacity: 0.4 } }, '·') : null,
            tail ? h('span', { style: { opacity: 0.88 } }, tail) : null
          )
        ),
        popPos ? h('div', {
          className: 'cxe-inline-pop',
          role: 'tooltip',
          onMouseEnter: cancelHide,
          onMouseLeave: closePopSoon,
          style: {
            position: 'fixed',
            bottom: popPos.bottom,
            right: popPos.right,
            width: 264,
            zIndex: 9999,
            borderRadius: 10,
            background: 'var(--dsw-specific-menu,var(--dsw-alias-bg-layer-1,#1e1f24))',
            backdropFilter: 'var(--dsw-menu-backdrop-filter,blur(16px))',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.18))',
            boxShadow: '0 10px 28px rgba(0,0,0,.18)',
            color: C.text,
            fontSize: 12,
            overflow: 'hidden',
            pointerEvents: 'auto'
          }
        },
          h('div', {
            style: {
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '8px 11px 7px',
              borderBottom: '1px solid ' + C.line
            }
          },
            h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, color: C.text } },
              t('积分与额度速览')
            ),
            h('span', { style: { fontSize: 11, color: C.dim, fontVariantNumeric: 'tabular-nums' } },
              t('总余 ') + fmtAmount(totalRemain)
            )
          ),
          top ? h('div', {
            style: {
              margin: '7px 9px 2px', padding: '6px 8px', borderRadius: 7,
              background: 'rgba(209,67,67,0.09)', color: '#d14343',
              fontSize: 11, lineHeight: '15px', display: 'flex', alignItems: 'center', gap: 6
            }
          },
            PlatformIcon({ id: top.item.platform, size: 12, gap: 0 }),
            h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
              t('将要过期的积分 · ') + (PLATFORM[top.item.platform] ? PLATFORM[top.item.platform].short : top.item.platform) + ' ' + countdownLabel(topDays) + ' · ' + fmtAmount(topAmt)
            )
          ) : null,
          platRows.length ? h('div', { style: { padding: '5px 0 3px' } },
            platRows.slice(0, 5).map(function (row) {
              var m = PLATFORM[row.id];
              var sd = row.soonestDays;
              var sdColor = sd !== null && sd <= ACTIVE.l7 ? '#d14343' : (sd !== null && sd <= ACTIVE.l30 ? '#c97a16' : C.dim);
              return h('div', {
                key: row.id,
                style: {
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '3.5px 11px', fontSize: 11.5, lineHeight: '16px'
                }
              },
                h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, color: C.text, minWidth: 0 } },
                  PlatformIcon({ id: row.id, size: 12, gap: 0 }),
                  h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, m ? m.label : row.id)
                ),
                h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 8, fontVariantNumeric: 'tabular-nums', flexShrink: 0 } },
                  sd !== null
                    ? h('span', { style: { fontSize: 10.5, color: sdColor } }, countdownLabel(sd))
                    : (row.id === 'qd' ? h('span', { style: { fontSize: 10.5, color: C.faint } }, t('未知到期')) : null),
                  h('span', { style: { fontWeight: 550, color: C.text } }, fmtAmount(row.soonestRemain))
                )
              );
            })
          ) : null,
          ckPillOutstanding ? h('div', {
            style: {
              margin: '3px 9px 2px', padding: '5px 8px', borderRadius: 6,
              background: 'rgba(40,140,86,0.09)', color: '#288c56',
              fontSize: 11, display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap'
            }
          },
            Dot({ color: '#288c56', size: 5, gap: 0 }),
            ckPillPending.length
              ? h('span', null, t('今日待领：') + ckPillPending.map(function (id) {
                return PLATFORM[id] ? PLATFORM[id].label : id;
              }).join(' · '))
              : null,
            ckPillTasks.length
              ? h('span', null, ckPillTasks.map(function (task) {
                return t('还有 ') + task.label + ' ' + task.done + '/' + task.total;
              }).join(' · '))
              : null
          ) : null,
          h('div', {
            className: 'cxe-row',
            onClick: function () { setPopPos(null); openFullPanel(); },
            style: {
              marginTop: 4, padding: '6px 11px',
              borderTop: '1px solid ' + C.line,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              cursor: 'pointer', fontSize: 10.5
            }
          },
            h('span', { style: { color: C.dim, fontVariantNumeric: 'tabular-nums' } },
              popBurn && popBurn.rate > 0 ? t('近7日日均 ') + fmtAmount(Math.round(popBurn.rate)) : t('点击查看完整看板')
            ),
            h('span', { style: { color: C.accent, fontWeight: 550 } }, t('详情') + ' ›')
          )
        ) : null
      );
    }

    function MiniEntry(props) {
      var pair = useData();
      /* pair[1] is the forced reload; the row uses it when a click lands on an
         empty state, so the retry is one gesture instead of a page reload. */
      var refreshNow = pair[1];
      var prefs = usePrefs();
      var forceScale = React.useState(0)[1];
      var modePair = React.useState(readMiniTab);
      var mode = modePair[0], setMode = modePair[1];
      var focusPair = React.useState(0);
      var focusIdx = focusPair[0], setFocusIdx = focusPair[1];
      var quotaPickPair = React.useState('all');
      var quotaPick = quotaPickPair[0], setQuotaPick = quotaPickPair[1];
      var sparkPoolPair = React.useState('all');
      var sparkPool = sparkPoolPair[0], setSparkPool = sparkPoolPair[1];
      /* Repaint when the threshold preset changes anywhere else in the app. */
      React.useEffect(function () {
        var bump = function () { forceScale(function (n) { return n + 1; }); };
        SCALE_SUBS.push(bump);
        return function () {
          var i = SCALE_SUBS.indexOf(bump);
          if (i >= 0) SCALE_SUBS.splice(i, 1);
        };
      }, []);
      /* Sidebar row master switch. The reporter's second ask: the row occupies
         ~136px at the bottom of the sidebar and there was no way to hide it. A
         Switch in 侧栏卡片 only changes what the row *says*; this one decides
         whether the row mounts at all. */
      if (prefs.mini.hidden === true) return null;

      var state = pair[0];
      var data = state.data;
      var allItems = collect(data);
      /* Respect platform toggles across ALL sidebar numbers (total, waste, soon, rows). */
      var items = allItems.filter(function (i) { return isCardVisible(prefs, i.platform); });
      var mini = prefs.mini;
      var rowLimit = mini.soon === false ? 0 : Math.max(0, Math.min(3, Number(mini.rows) || 0));
      /* Aggregate by platform instead of per-pack daily buckets: one slide per
         active platform, sorted by earliest expiry date. */
      var platSummaries = BALANCE_ORDER.filter(function (id) {
        return isCardVisible(prefs, id);
      }).map(function (id) {
        var mine = items.filter(function (i) { return i.platform === id && i.remain > 0; });
        var totalRem = sumOf(mine, 'remain');
        var totalSz = sumOf(mine, 'size');
        var withExp = mine.filter(function (i) { return i.exp !== null && i.exp !== undefined; })
          .sort(function (a, b) { return a.exp - b.exp; });
        var nearestExp = withExp.length ? withExp[0].exp : null;
        var nearestDayKey = nearestExp !== null ? dayKey(nearestExp) : null;
        var firstRem = 0;
        if (nearestDayKey) {
          withExp.forEach(function (i) {
            if (dayKey(i.exp) === nearestDayKey) firstRem += i.remain || 0;
          });
        }
        return {
          key: id,
          id: id,
          total: totalRem,
          size: totalSz,
          exp: nearestExp,
          firstRemain: firstRem || totalRem
        };
      }).filter(function (r) { return r.total > 0; });
      platSummaries.sort(function (a, b) {
        if (a.exp === null && b.exp === null) return b.total - a.total;
        if (a.exp === null) return 1;
        if (b.exp === null) return -1;
        return a.exp - b.exp;
      });
      var soon = rowLimit > 0 ? platSummaries : [];
      var total = sumOf(items, 'remain');
      var usage = data && data.usage ? data.usage : null;
      var doomed = usage ? foresee(items, usage).filter(function (r) { return r.willWaste && r.wasted > 0; }) : [];
      var waste = 0;
      doomed.forEach(function (r) { waste += r.wasted; });
      var topDoomed = doomed.length ? doomed[0] : null;

      var open = function () {
        var layout = null;
        try { layout = ctxRef && ctxRef.get ? ctxRef.get('layout') : null; } catch (e) { layout = null; }
        if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(PANEL_ID);
      };
      var switchMode = function (next, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        setMode(next);
        try { window.localStorage.setItem(MINI_TAB_KEY, next); } catch (err) { /* ignore */ }
      };

      var safeIdx = soon.length ? ((focusIdx % soon.length) + soon.length) % soon.length : 0;
      var focus = soon.length ? soon[safeIdx] : null;
      var focusPool = focus ? focus.id : null;
      var focusMeta = focusPool ? PLATFORM[focusPool] : null;
      /* 焦点卡的大数字是这个平台的全部余额，不是「最近一批要过期的量」。
         以前这里写 firstRemain（只算最近那个到期日的那一档），于是侧栏顶上
         写着合计 10,774，下面的卡片却写 18 积分——读者只能认为其中一个算错。
         现在大字 = total，快到期的那部分降为一行脚注；顺序和订阅卡一致。 */
      var focusValue = focus ? focus.total : 0;
      var focusSoon = focus && focus.firstRemain && focus.firstRemain < focus.total ? focus.firstRemain : 0;
      var focusSize = focus ? focus.size : 0;
      var focusDays = focus ? daysLeft(focus.exp) : null;
      var hist = (usage && Array.isArray(usage.daily) ? usage.daily.slice(-7) : []).map(function (d) {
        return Number(d.credits) || 0;
      });
      var spent = 0;
      hist.forEach(function (v) { spent += v; });
      var layout = mini.layout || 'focus';
      var poolRows = BALANCE_ORDER.filter(function (id) {
        return isCardVisible(prefs, id);
      }).map(function (id) {
        return { id: id, value: sumOf(items.filter(function (i) { return i.platform === id; }), 'remain') };
      }).filter(function (r) { return r.value > 0; });
      /* Per-platform 7-day usage breakdown & colored series for the sidebar line chart. */
      var sparkPlatforms = PLATFORM_ORDER.filter(function (id) { return isCardVisible(prefs, id); }).map(function (id) {
        var vals = miniPoolHist(usage, id);
        var pSum = 0;
        vals.forEach(function (v) { pSum += v; });
        var hasBal = poolRows.some(function (r) { return r.id === id; });
        return {
          id: id,
          meta: PLATFORM[id],
          color: PLATFORM[id].color,
          ink: PLATFORM[id].ink,
          tint: PLATFORM[id].tint,
          short: PLATFORM[id].short,
          label: PLATFORM[id].label,
          values: vals,
          spent: pSum,
          active: pSum > 0 || hasBal
        };
      });
      var activeSparkPools = sparkPlatforms.filter(function (p) { return p.active; });
      if (!activeSparkPools.length) activeSparkPools = sparkPlatforms;
      var curSparkPool = (sparkPool !== 'all' && activeSparkPools.some(function (p) { return p.id === sparkPool; }))
        ? sparkPool
        : 'all';
      var selectedSparkObj = curSparkPool === 'all'
        ? null
        : activeSparkPools.filter(function (p) { return p.id === curSparkPool; })[0] || null;
      var poolSpentTotal = 0;
      activeSparkPools.forEach(function (p) { poolSpentTotal += p.spent; });
      var displaySpent = selectedSparkObj ? selectedSparkObj.spent : (poolSpentTotal > 0 ? poolSpentTotal : spent);
      var sparkSeriesForChart = selectedSparkObj
        ? [{ id: selectedSparkObj.id, color: selectedSparkObj.color, values: selectedSparkObj.values }]
        : activeSparkPools.filter(function (p) { return p.spent > 0; });
      var ledRows = poolRows.filter(function (r) { return r.id !== focusPool; });
      var extraSoon = layout === 'focus'
        ? soon.filter(function (b, idx) { return idx !== safeIdx; }).slice(0, Math.max(0, rowLimit - 1))
        : soon.slice(0, rowLimit);
      var quotaCards = miniQuotaItems(data, prefs);
      /* Only show API keys in the sidebar if they have actual balance or remaining quota. */
      var visibleApiKeys = sortCardsByOrder(
        (data && Array.isArray(data.keys) ? data.keys : []).filter(function (k) {
          return k && isCardVisible(prefs, k.vendor) && hasKeyBalanceOrQuota(k);
        }),
        function (k) { return k.vendor; },
        prefs
      );
      var activeQuota = quotaCards.filter(function (q) { return quotaPick === 'all' || q.id === quotaPick; });
      if (!activeQuota.length && quotaCards.length) activeQuota = quotaCards;

      var ckMiniRows = checkinRows(data, prefs);
      var ckMiniTasks = dailyTaskRows(data, prefs);
      var ckMiniPending = checkinPendingIds(ckMiniRows);
      /* 未登录也是「今天还有事」——但要说成未登录，不能说成没签到：那是两件事。 */
      var ckMiniSignedOut = ckMiniRows.filter(function (r) { return r.state === 'signed-out'; })
        .map(function (r) { return r.id; });
      var ckMiniOutstanding = checkinOutstanding(ckMiniRows, ckMiniTasks);

      function renderSoonRows(list) {
        if (!list.length) return null;
        return h('div', { style: { display: 'grid', gap: 4, marginBottom: 6 } }, list.map(function (b) {
          var pid = b.id;
          var m = pid ? PLATFORM[pid] : null;
          var d = daysLeft(b.exp);
          var targetIdx = soon.indexOf(b);
          return h('div', {
            key: b.key,
            title: t('点击切换平台'),
            onClick: targetIdx >= 0 ? function (e) { e.stopPropagation(); setFocusIdx(targetIdx); } : undefined,
            style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, color: C.dim, padding: '2px 3px', borderRadius: 5, cursor: 'pointer' }
          },
            Dot({ color: m ? m.color : levelColor(levelOf(b.exp)), size: 6, gap: 0 }),
            h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
              m ? m.label : pid),
            h('span', { style: { fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: C.text } }, fmtAmount(b.firstRemain || b.total)),
            h('span', { style: { fontVariantNumeric: 'tabular-nums', minWidth: 36, textAlign: 'right', color: d !== null && d <= ACTIVE.l7 ? C.red : levelColor(levelOf(b.exp)) } },
              countdownLabel(d))
          );
        }));
      }

      function renderQuotasBody() {
        if (!quotaCards.length) {
          return h('div', { style: { fontSize: 11, color: C.faint, padding: '6px 0' } }, t('暂无已连接的额度平台'));
        }
        return h('div', null,
          h('div', {
            onClick: function (e) { e.stopPropagation(); },
            style: { display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 7 }
          },
            h('button', {
              type: 'button',
              onClick: function (e) { e.stopPropagation(); setQuotaPick('all'); },
              style: {
                border: '1px solid ' + (quotaPick === 'all' ? C.accent : C.line),
                background: quotaPick === 'all' ? C.soft : 'transparent',
                color: quotaPick === 'all' ? C.accent : C.dim,
                borderRadius: 999, padding: '1px 7px', fontSize: 9.5, cursor: 'pointer'
              }
            }, t('全部')),
            quotaCards.map(function (q) {
              var on = quotaPick === q.id;
              return h('button', {
                key: q.id,
                type: 'button',
                onClick: function (e) { e.stopPropagation(); setQuotaPick(q.id); },
                style: {
                  border: '1px solid ' + (on ? q.color : C.line),
                  background: on ? q.tint : 'transparent',
                  color: on ? q.ink : C.dim,
                  borderRadius: 999, padding: '1px 7px', fontSize: 9.5, cursor: 'pointer'
                }
              }, q.short);
            })
          ),
          h('div', { style: { display: 'grid', gap: 6, marginBottom: 4 } },
            activeQuota.map(function (q) {
              var rows = quotaPick === 'all' ? q.rows.slice(0, 2) : q.rows;
              return h('div', {
                key: q.id,
                style: {
                  border: '1px solid ' + C.line, borderRadius: 7, padding: '6px 7px',
                  background: quotaPick === q.id ? q.tint.replace(/([\d.]+)\)$/, function (m, a) { return Math.min(1, parseFloat(a) * 0.35).toFixed(3) + ')'; }) : 'transparent'
                }
              },
                h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 4 } },
                  h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, fontWeight: 600, color: q.ink } },
                    Dot({ color: q.color, size: 5, gap: 0 }), q.label),
                  h('span', { style: { fontSize: 9, color: C.faint, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, q.plan)
                ),
                rows.map(function (r, idx) {
                  return h('div', { key: idx, style: { marginTop: idx ? 5 : 0 } },
                    h('div', { style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 6, fontSize: 10 } },
                      h('span', { style: { color: C.dim, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, r.label),
                      h('span', { style: { fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: C.text, flex: 'none' } }, r.right)
                    ),
                    r.pct !== null ? h('div', { style: { height: 3.5, borderRadius: 2, background: C.soft, marginTop: 3, overflow: 'hidden' } },
                      h('div', { style: { height: '100%', width: Math.max(2, r.pct) + '%', background: q.color, borderRadius: 2 } })
                    ) : null,
                    r.sub ? h('div', { style: { fontSize: 9, color: C.faint, marginTop: 2 } }, r.sub) : null
                  );
                })
              );
            })
          )
        );
      }

      /* DSH 0.4 passes { wide } from sidebar.footer.action: on the 56px collapsed
         rail a multi-row card would overflow, so render a compact clock button. */
      if (props && props.wide === false) {
        return h('button', {
          type: 'button',
          onClick: function (e) {
            if (e && e.stopPropagation) e.stopPropagation();
            if (!data) refreshNow(); else open();
          },
          title: t('积分到期 · 点击查看完整面板'),
          'aria-label': t('积分到期 · 点击查看完整面板'),
          style: {
            position: 'relative', width: 32, height: 32, padding: 0, borderRadius: 8,
            border: '1px solid ' + C.line, background: 'transparent', color: C.text,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
          }
        },
          h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
            h('circle', { cx: 12, cy: 12, r: 8.5 }),
            h('path', { d: 'M12 7v5l3 2' })
          ),
          waste > 0 ? h('span', { style: { position: 'absolute', top: 4, right: 4, width: 6, height: 6, borderRadius: 999, background: C.red } }) : null
        );
      }

      return h('div', {
        onClick: function (e) {
          /* No payload yet: a click is a retry, not a navigation into an empty
             panel. Anything else and the reader lands on a page of dashes. */
          if (!data) { if (e && e.stopPropagation) e.stopPropagation(); refreshNow(); return; }
          open();
        },
        role: 'button',
        tabIndex: 0,
        'aria-label': t('积分到期 · 点击查看完整面板'),
        onKeyDown: function (e) {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
            if (e.preventDefault) e.preventDefault();
            open();
          }
        },
        title: t('积分到期 · 点击查看完整面板'),
        style: {
          width: '100%',
          boxSizing: 'border-box',
          minWidth: 0,
          padding: '8px 10px 9px',
          borderRadius: 8,
          cursor: 'pointer',
          color: C.text,
          background: 'transparent',
          border: '1px solid ' + C.line
        },
        onMouseEnter: function (e) { e.currentTarget.style.background = C.hover; },
        onMouseLeave: function (e) { e.currentTarget.style.background = 'transparent'; }
      },
        h('div', {
          style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 6 }
        },
          h('span', { style: { fontSize: 11, fontWeight: 600, color: C.dim, letterSpacing: 0.2 } },
            mode === 'quotas' ? t('额度速览') : t('积分到期')),
          h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
            mode === 'credits' && mini.total !== false
              ? h('span', { style: { fontSize: 12, fontWeight: 700, fontVariantNumeric: 'tabular-nums' } }, fmtAmount(total))
              : null,
            h('span', {
              onClick: function (e) { e.stopPropagation(); },
              style: { display: 'inline-flex', padding: 1.5, borderRadius: 999, background: C.soft, border: '1px solid ' + C.line }
            },
              h('button', {
                type: 'button',
                onClick: function (e) { switchMode('credits', e); },
                style: {
                  border: 'none', borderRadius: 999, padding: '1px 6px', fontSize: 9.5, cursor: 'pointer',
                  background: mode === 'credits' ? C.bg : 'transparent',
                  color: mode === 'credits' ? C.text : C.faint,
                  fontWeight: mode === 'credits' ? 600 : 400
                }
              }, t('积分')),
              h('button', {
                type: 'button',
                onClick: function (e) { switchMode('quotas', e); },
                style: {
                  border: 'none', borderRadius: 999, padding: '1px 6px', fontSize: 9.5, cursor: 'pointer',
                  background: mode === 'quotas' ? C.bg : 'transparent',
                  color: mode === 'quotas' ? C.text : C.faint,
                  fontWeight: mode === 'quotas' ? 600 : 400
                }
              }, t('额度'))
            )
          )
        ),
        /* A failed read is not a zero balance. Before this, the row printed
           "读取失败" over an empty table and four zeros, which is exactly what the
           bug report saw: it looked like every platform had been drained. When
           the panel has no payload at all it now says so once and stops - the
           numbers underneath are not shown because they do not exist yet. */
        !data && state.error
          ? h('div', { style: { fontSize: 10.5, color: C.orange, marginBottom: 4, lineHeight: '15px' } },
            t('还没读到数据') + ' · ' + t('点这里重试'))
          : null,
        !data && state.loading ? h('div', { style: { fontSize: 11, color: C.faint } }, t('读取中…')) : null,
        /* A transient failure with a previous payload on screen: keep the
           numbers, mark them stale. Blanking a good balance on a two-second
           hiccup is worse than showing a slightly old one. */
        data && state.error
          ? h('div', { style: { fontSize: 9.5, color: C.orange, marginBottom: 3 } },
            t('本次刷新失败，下面是上次的数据'))
          : null,
        mode === 'quotas' ? renderQuotasBody() : h(React.Fragment, null,
          waste > 0 && mini.waste !== false
            ? h('div', {
              style: { fontSize: 10, color: C.red, marginBottom: 5, display: 'flex', alignItems: 'center', gap: 4 }
            },
              Dot({ color: C.red, size: 4 }),
              h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                fmtAmount(waste) + t(' 积分会在用掉前过期')
                  + (topDoomed && PLATFORM[topDoomed.item.platform] ? t(' · 先用 ') + PLATFORM[topDoomed.item.platform].short : '')))
            : null,
          ckMiniOutstanding
            ? h('div', { style: { fontSize: 9.5, color: C.green, marginBottom: 5, display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' } },
              Dot({ color: C.green, size: 4 }),
              h('span', null,
                (ckMiniPending.length
                  ? ckMiniPending.map(function (id) { return PLATFORM[id] ? PLATFORM[id].label : id; }).join(' / ') + t(' 今日未签到')
                  : '')
                + (ckMiniPending.length && ckMiniSignedOut.length ? ' · ' : '')
                + (ckMiniSignedOut.length
                  ? ckMiniSignedOut.map(function (id) { return PLATFORM[id] ? PLATFORM[id].label : id; }).join(' / ') + t(' 未登录')
                  : '')
                + (ckMiniPending.length && ckMiniTasks.length ? ' · ' : '')
                + ckMiniTasks.map(function (task) {
                  return task.label + ' ' + task.done + '/' + task.total;
                }).join(' · ')))
            : null,
          layout === 'focus' && focus ? h('div', {
            style: {
              background: focusMeta ? focusMeta.tint.replace(/([\d.]+)\)$/, function (m, a) { return Math.min(1, parseFloat(a) * 0.5).toFixed(3) + ')'; }) : C.soft,
              border: '1px solid ' + (focusMeta ? focusMeta.tint.replace(/([\d.]+)\)$/, function (m, a) { return Math.min(1, parseFloat(a) * 1.5).toFixed(3) + ')'; }) : C.line),
              borderRadius: 8,
              padding: '8px 9px 7px',
              marginBottom: 6
            }
          },
            h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
              h('span', {
                style: {
                  display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 7px 2px 6px', borderRadius: 999,
                  fontSize: 10, fontWeight: 600, lineHeight: '14px', whiteSpace: 'nowrap',
                  color: focusMeta ? focusMeta.ink : C.dim,
                  background: focusMeta ? focusMeta.tint : C.soft
                }
              }, Dot({ color: focusMeta ? focusMeta.color : C.dim, size: 5, gap: 0 }), focusMeta ? focusMeta.label : ''),
              soon.length > 1 ? h('span', {
                onClick: function (e) { e.stopPropagation(); },
                style: { display: 'inline-flex', alignItems: 'center', gap: 4 }
              },
                h('button', {
                  type: 'button',
                  title: t('上一条'),
                  onClick: function (e) { e.stopPropagation(); setFocusIdx(safeIdx - 1); },
                  style: {
                    border: '1px solid ' + C.line, background: C.bg, color: C.text, cursor: 'pointer',
                    width: 24, height: 22, borderRadius: 6, padding: 0, fontSize: 14, fontWeight: 700,
                    lineHeight: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
                  }
                }, '‹'),
                h('span', { style: { fontSize: 10, color: C.dim, fontVariantNumeric: 'tabular-nums', minWidth: 22, textAlign: 'center' } },
                  (safeIdx + 1) + '/' + soon.length),
                h('button', {
                  type: 'button',
                  title: t('下一条'),
                  onClick: function (e) { e.stopPropagation(); setFocusIdx(safeIdx + 1); },
                  style: {
                    border: '1px solid ' + C.line, background: C.bg, color: C.text, cursor: 'pointer',
                    width: 24, height: 22, borderRadius: 6, padding: 0, fontSize: 14, fontWeight: 700,
                    lineHeight: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
                  }
                }, '›')
              ) : null
            ),
            h('div', { style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 6, marginTop: 6 } },
              h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 4 } },
                h('span', { style: { fontSize: 20, lineHeight: '22px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' } }, fmtAmount(focusValue)),
                h('span', { style: { fontSize: 10, color: C.dim } }, t(' 积分'))
              ),
              focusDays === null ? null : h('span', {
                style: {
                  fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', lineHeight: '16px',
                  color: focusDays <= ACTIVE.l7 ? C.red : levelColor(levelOf(focus.exp))
                }
              }, focusDays <= 0 ? t('今天到期') : (String(focusDays) + t(' 天后到期')))
            ),
            focusSoon > 0 ? h('div', {
              style: { marginTop: 3, fontSize: 10, color: C.dim }
            }, t('其中 ') + fmtAmount(focusSoon) + t(' 积分')
              + (focusDays !== null && focusDays > 0 ? t(' 在 ') + focusDays + t(' 天后到期') : t(' 今天到期'))) : null,
            focusSize > 0 ? h('div', {
              style: { marginTop: 5, height: 4, borderRadius: 2, background: C.line, overflow: 'hidden' }
            }, h('div', {
              style: {
                width: Math.max(2, Math.min(100, (focusValue / focusSize) * 100)) + '%',
                height: '100%', borderRadius: 2,
                background: focusMeta ? focusMeta.color : C.accent
              }
            })) : null
          ) : null,
          renderSoonRows(extraSoon),
          prefs.mini.modelscope === false ? null
            : (isCardVisible(prefs, 'ms') && data && data.ms && data.ms.status === 'ok' && data.ms.balance > 0
            ? h('div', {
              style: {
                display: 'grid', gridTemplateColumns: '8px minmax(0, 1fr) auto',
                gap: 6, alignItems: 'center', fontSize: 10, marginBottom: 3
              }
            },
              h('span'),
              h('span', { style: { color: C.dim, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, t('今日可用魔粒')),
              h('span', { style: { color: C.text, fontVariantNumeric: 'tabular-nums' } }, fmtAmount(data.ms.balance)))
            : null),
          mini.platforms === false ? null : (layout === 'focus'
            ? (rowLimit > 0 ? null : MiniPoolsCompact({ rows: ledRows }))
            : layout === 'grid'
              ? MiniPoolsGrid({ rows: poolRows })
              : MiniPoolsList({ rows: poolRows, usage: usage, spark: mini.spark })),
          visibleApiKeys.length ? h('div', {
            style: { marginTop: 4, display: 'flex', gap: 4, flexWrap: 'wrap' }
          }, visibleApiKeys.slice(0, 4).map(function (k) {
            var vm = VENDOR_META[k.vendor] || { short: k.vendorLabel || k.vendor, color: '#6366F1', ink: '#4338CA', tint: 'rgba(99,102,241,0.13)' };
            var metric = getKeyDisplayMetric(k);
            var valText = metric ? metric.shortText : '';
            return h('span', {
              key: k.id,
              onClick: function (e) { switchMode('quotas', e); setQuotaPick('key-' + k.id); },
              title: (k.label || vm.label) + ' ' + valText,
              style: {
                display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 9.5,
                padding: '1px 6px', borderRadius: 999,
                background: vm.tint,
                color: vm.ink,
                fontVariantNumeric: 'tabular-nums', cursor: 'pointer'
              }
            },
              Dot({ color: vm.color, size: 4, gap: 0 }),
              vm.short + ' ' + valText);
          })) : null
        ),
        h('div', {
          title: t('近 7 天消耗'),
          style: { marginTop: 6, paddingTop: 6, borderTop: '1px solid ' + C.line }
        },
          h('div', {
            style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }
          },
            h('span', { style: { fontSize: 10, color: C.faint, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 } },
              selectedSparkObj ? Dot({ color: selectedSparkObj.color, size: 5, gap: 0 }) : null,
              selectedSparkObj ? (selectedSparkObj.short + ' ' + t('近 7 天用了 ')) : t('近 7 天用了 '),
              h('span', { style: { color: selectedSparkObj ? selectedSparkObj.ink : C.text, fontWeight: 600, fontVariantNumeric: 'tabular-nums' } }, fmtAmount(displaySpent))),
            mini.open === false ? null : h('span', { style: { fontSize: 10, color: C.dim, whiteSpace: 'nowrap' } }, t('打开面板'), ' \u203A')),
          activeSparkPools.length > 0 ? h('div', {
            onClick: function (e) { e.stopPropagation(); },
            style: { display: 'flex', gap: 3, flexWrap: 'wrap', marginTop: 5 }
          },
            h('button', {
              type: 'button',
              onClick: function (e) { e.stopPropagation(); setSparkPool('all'); },
              style: {
                border: '1px solid ' + (curSparkPool === 'all' ? C.accent : C.line),
                background: curSparkPool === 'all' ? C.soft : 'transparent',
                color: curSparkPool === 'all' ? C.text : C.faint,
                fontWeight: curSparkPool === 'all' ? 600 : 400,
                borderRadius: 999, padding: '1px 6px', fontSize: 9, lineHeight: '13px', cursor: 'pointer'
              }
            }, t('全部')),
            activeSparkPools.map(function (p) {
              var on = curSparkPool === p.id;
              return h('button', {
                key: p.id,
                type: 'button',
                title: t('点击切换查看该平台近 7 天消耗走势'),
                onClick: function (e) { e.stopPropagation(); setSparkPool(on ? 'all' : p.id); },
                style: {
                  display: 'inline-flex', alignItems: 'center', gap: 3,
                  border: '1px solid ' + (on ? p.color : C.line),
                  background: on ? p.tint : 'transparent',
                  color: on ? p.ink : C.dim,
                  fontWeight: on ? 600 : 400,
                  borderRadius: 999, padding: '1px 6px', fontSize: 9, lineHeight: '13px',
                  fontVariantNumeric: 'tabular-nums', cursor: 'pointer'
                }
              },
                Dot({ color: p.color, size: 4, gap: 0 }),
                p.short + ' ' + fmtAmount(p.spent));
            })
          ) : null,
          poolSpentTotal > 0 ? h('div', {
            title: t('近 7 天各平台消耗占比'),
            onClick: function (e) { e.stopPropagation(); },
            style: { display: 'flex', height: 3.5, borderRadius: 2, overflow: 'hidden', background: C.soft, marginTop: 5, gap: 1 }
          }, activeSparkPools.filter(function (p) { return p.spent > 0; }).map(function (p) {
            var pct = Math.max(3, (p.spent / poolSpentTotal) * 100);
            var dimmed = curSparkPool !== 'all' && curSparkPool !== p.id;
            return h('div', {
              key: p.id,
              title: p.label + ' ' + fmtAmount(p.spent),
              onClick: function (e) { e.stopPropagation(); setSparkPool(curSparkPool === p.id ? 'all' : p.id); },
              style: {
                width: pct + '%',
                height: '100%',
                background: p.color,
                opacity: dimmed ? 0.28 : 1,
                cursor: 'pointer',
                transition: 'opacity 140ms ease'
              }
            });
          })) : null,
          h('div', { style: { marginTop: 4 } },
            mini.spark === false ? null : MultiSparkline({
              series: sparkSeriesForChart,
              fallbackValues: selectedSparkObj ? selectedSparkObj.values : hist,
              color: selectedSparkObj ? selectedSparkObj.color : C.accent,
              width: 268,
              height: 26,
              stretch: true
            }))
        ),
        mode === 'credits' && !state.loading && !state.error && soon.length === 0 && rowLimit > 0
          ? h('div', { style: { fontSize: 11, color: C.faint, marginTop: 4 } }, t('暂无临期积分'))
          : null
      );
    }

    /* ---------- full page ---------- */

    /* 免责声明原来每个页签底部都压着五行 10px 灰字，把页面收尾的注意力全吃掉了。
       正文收进一个可展开的说明，页脚只留一行入口，打印时整块不出现。 */
    function DepsNote(props) {
      var pair = React.useState(false);
      var open = pair[0];
      var setOpen = pair[1];
      return h('div', { className: 'cxe-noprint', style: { marginTop: 22 } },
        h('button', {
          type: 'button',
          onClick: function () { setOpen(!open); },
          style: {
            border: 'none', background: 'transparent', padding: 0, cursor: 'pointer',
            fontSize: 11, color: C.dim, textDecoration: 'underline'
          }
        }, open ? t('收起数据口径与依赖说明') : t('数据口径与依赖说明')),
        open ? h('div', {
          style: {
            marginTop: 8, padding: '10px 12px', border: '1px solid ' + C.line,
            borderRadius: 8, fontSize: 11, color: C.dim, lineHeight: '18px'
          }
        },
          h('div', null, t('积分余额与到期来自 WorkBuddy / Trae / MiniMax / Qoder 账号接口；消耗来自本机 cost-meter 账本，只统计这四个积分池。')),
          h('div', { style: { marginTop: 6 } }, t('余额靠本机装的对应平台连接插件读取：没装或没登录的那家不显示，不影响其他家。Codex 额度靠 codex-subscription 插件，魔搭魔粒靠本机 DSH 凭据里的 MODELSCOPE_API_KEY 实时读取、不落盘。')),
          h('div', { style: { marginTop: 6 } }, t('硅基流动、智谱 Coding Plan、小米 MiMo、DeepSeek、Kimi、OpenRouter、Grok 及阿里云/火山/百度云支持通过只读 API Key 或子账号 AK/SK 实时查询；Google Antigravity 暂未开放公开账单与配额 API，故不包含在内。')),
          h('div', { style: { marginTop: 6 } }, h(PricingNote, { usage: props.usage })),
          h('div', { style: { marginTop: 6 } }, t('Qoder 基础订阅配额随套餐日刷新；个人资源包优先按本机签到批次（30 天有效期、先进先出）推算，未覆盖部分显示为未知到期。'))
        ) : null
      );
    }

    function PageHead(props) {
      return h('div', {
        style: {
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          paddingBottom: 14,
          borderBottom: '1px solid ' + C.line
        }
      },
        h('button', {
          type: 'button',
          onClick: props.onBack,
          title: t('返回会话'),
          style: {
            border: '1px solid ' + C.line,
            background: 'transparent',
            color: C.dim,
            borderRadius: 6,
            width: 26,
            height: 26,
            padding: 0,
            margin: 0,
            boxSizing: 'border-box',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: 13,
            lineHeight: 1,
            flex: 'none'
          }
        }, '‹'),
        h('div', { style: { flex: 1, minWidth: 0 } },
          h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' } },
            h('div', { style: { fontSize: 20, fontWeight: 650, color: C.text, letterSpacing: -0.2, lineHeight: '24px' } }, t('积分到期')),
            VersionLine({ info: props.version, busy: props.versionBusy, onRecheck: props.onRecheck })
          ),
          h('div', { style: { fontSize: 11, color: C.faint, marginTop: 2 } }, t('WorkBuddy、Trae、MiniMax 与 Qoder 的积分余额、到期节奏与消耗'))
        ),
        props.updatedAt ? h('span', { style: { fontSize: 11, color: C.dim, flex: 'none' } }, t('更新于 ') + fmtClock(props.updatedAt)) : null,
        props.actions ? props.actions : null,
        h('button', {
          type: 'button',
          onClick: props.onSettings,
          title: t('显示设置'),
          style: {
            border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
            borderRadius: 6, width: 26, height: 26, cursor: 'pointer',
            fontSize: 13, lineHeight: 1, flex: 'none', padding: 0
          }
        }, '⚙'),
        RefreshButton({ onClick: props.onRefresh, spinning: props.spinning })
      );
    }

    /**
     * A pool whose payload is missing or stale is not a pool at zero. The row
     * says so once, at the top, instead of letting four confidently wrong
     * numbers stand: a degraded read is the one state a balance panel must never
     * render as if nothing happened.
     */
    function DegradedBadge(props) {
      var openPair = React.useState(false);
      var open = openPair[0], setOpen = openPair[1];
      var data = props.data;
      var state = props.state;
      var notes = [];
      if (state && state.error && data) notes.push(t('本次读取失败，显示上次成功的数据') + t('（') + state.error + t('）'));
      if (state && state.error && !data) notes.push(t('读取失败') + t('：') + state.error);
      var missing = missingPlatforms(data);
      if (missing.length) notes.push(t('未读到平台：') + missing.map(function (id) { return PLATFORM[id].label; }).join(t('、')));
      var errs = data && Array.isArray(data.errors) ? data.errors : [];
      errs.forEach(function (e) { if (e) notes.push(e); });
      if (data && Array.isArray(data.keys)) {
        data.keys.forEach(function (k) {
          if (k && k.error) notes.push((k.label || k.vendorLabel) + t('：') + k.error);
        });
      }
      if (!notes.length) return null;
      return h('div', {
        className: 'cxe-in cxe-noprint',
        style: {
          marginTop: 12, padding: '6px 10px', borderRadius: 8, fontSize: 11,
          color: C.orange, border: '1px solid ' + C.line, background: 'rgba(245,165,36,0.09)'
        }
      },
        h('div', {
          onClick: function () { setOpen(!open); },
          style: { display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }
        },
          h('span', { className: 'cxe-pulse', style: { flex: 'none' } }, '●'),
          h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
            notes.length === 1 ? notes[0] : notes.length + t(' 条连接或计价提示（点开查看详情）')),
          h('span', { style: { fontSize: 10, color: C.dim, flex: 'none' } }, open ? t('收起') : t('详情'))
        ),
        open ? h('div', { style: { marginTop: 6, paddingTop: 6, borderTop: '1px solid ' + C.line, display: 'grid', gap: 4, fontSize: 10.5, lineHeight: '16px' } },
          notes.map(function (n, idx) { return h('div', { key: idx }, '· ' + n); }),
          missing.length ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 } },
            missing.map(function (id) {
              return h('button', {
                key: id,
                type: 'button',
                onClick: function (e) { e.stopPropagation(); refreshPool(id); },
                style: {
                  border: '1px solid ' + C.line, background: 'transparent', color: C.orange,
                  borderRadius: 6, padding: '1px 7px', fontSize: 10.5, cursor: 'pointer'
                }
              }, t('重试') + ' ' + PLATFORM[id].label);
            })
          ) : null
        ) : null
      );
    }

    function Hero(props) {
      var items = props.items;
      var data = props.data || {};
      var rows = props.rows || [];
      var usage = props.usage;
      var total = sumOf(items, 'remain');
      var next = items.filter(function (i) { return i.exp !== null && i.exp !== undefined && i.remain > 0; })
        .sort(function (a, b) { return a.exp - b.exp; })[0];
      var parts = BALANCE_ORDER.map(function (id) {
        var meta = PLATFORM[id];
        var value = sumOf(items.filter(function (i) { return i.platform === id; }), 'remain');
        return { key: id, value: value, color: meta.color, title: meta.label + ' ' + fmtAmount(value) };
      }).filter(function (p) { return p.value > 0; });

      var doomed = rows.filter(function (r) { return r.willWaste && r.wasted > 0; });
      var wasteTotal = 0;
      var wasteCny = 0;
      var wastePriced = false;
      doomed.forEach(function (r) {
        wasteTotal += r.wasted;
        var c = cnyOf(usage, r.item.platform, r.wasted);
        if (c !== null) { wasteCny += c; wastePriced = true; }
      });
      var topDoomed = doomed.length ? doomed[0] : null;
      var hasBurn = usage && PLATFORM_ORDER.some(function (id) { return burnOf(usage, id) !== null; });

      /* Check-in & monthly trend badges. A platform the reader hid has no
         business nagging about its check-in, so the badge follows the switch. */
      var heroCkRows = checkinRows(data, PREFS);
      var heroCkTasks = dailyTaskRows(data, PREFS);
      var months = data.history && Array.isArray(data.history.months) ? data.history.months : [];
      var curMonth = months[0] || null;
      var prevMonth = months[1] || null;
      /* Comparing a 2-day-old month against a full previous month reports
         "−99% vs last month", which is an artefact of the calendar, not a
         change in behaviour. Inside the first week the comparison is withheld
         and the badge just states the month's total. */
      var today = new Date();
      var monthProgress = (today.getDate() - 1 + today.getHours() / 24) /
        new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
      var momComparable = !!(curMonth && prevMonth && prevMonth.usedCredits > 0 && monthProgress >= 0.25);
      var momPct = momComparable
        ? Math.round((curMonth.usedCredits - prevMonth.usedCredits) / prevMonth.usedCredits * 100)
        : null;

      return h('div', {
        className: 'cxe-in',
        style: {
          marginTop: 14,
          padding: '16px 18px',
          borderRadius: 12,
          border: '1px solid ' + C.line,
          background: C.soft
        }
      },
        h('div', { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' } },
          h('div', { style: { minWidth: 160 } },
            h('div', { style: { fontSize: 11, color: C.dim } }, t('剩余积分合计')),
            h('div', {
              style: {
                fontSize: 30,
                fontWeight: 600,
                lineHeight: '38px',
                color: C.text,
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: -0.5
              }
            }, fmtAmount(total))
          ),
          ((showFeature('checkinStrip') && heroCkRows.length > 0) || (showFeature('momBadge') && curMonth))
            ? h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', fontSize: 11, color: C.dim } },
              showFeature('checkinStrip') ? heroCkRows.map(function (r) {
                return h('span', {
                  key: r.id,
                  title: r.lastError ? (t('上游：') + r.lastError) : '',
                  style: {
                    padding: '3px 8px', borderRadius: 999, background: C.bg,
                    border: '1px solid ' + C.line,
                    color: r.state === 'pending' ? C.green : C.dim
                  }
                }, r.short + ' ' + (r.state === 'blocked'
                  ? t('今日无可领')
                  : (r.state === 'pending'
                    ? (r.amount > 0 ? t('今日未签 +') + fmtAmount(r.amount) : t('今日未签'))
                    : (r.amount > 0 ? t('今日已签 +') + fmtAmount(r.amount) : t('今日已签'))
                      + (r.streakDays > 0 ? t(' · 连签 ') + r.streakDays + t(' 天') : ''))));
              }) : null,
              showFeature('checkinStrip') && heroCkTasks.length ? h('span', {
                style: { padding: '3px 8px', borderRadius: 999, background: C.bg, border: '1px solid ' + C.line, color: C.green }
              }, heroCkTasks.map(function (task) { return task.label + ' ' + task.done + '/' + task.total; }).join(' · ')) : null,
              showFeature('momBadge') && curMonth ? h('span', { style: { padding: '3px 8px', borderRadius: 999, background: C.bg, border: '1px solid ' + C.line, fontVariantNumeric: 'tabular-nums' } },
                t('本月已用 ') + fmtAmount(curMonth.usedCredits)
                  + (momPct !== null ? (momPct >= 0 ? ' · +' : ' · ') + momPct + t('% 较上月') : '')) : null
            ) : null
        ),
        h('div', { style: { marginTop: 12 } }, Track({ parts: parts, height: 8 })),
        h('div', { style: { display: 'flex', gap: 18, marginTop: 10, flexWrap: 'wrap' } },
          parts.map(function (p) {
            return h('span', { key: p.key, style: { display: 'flex', alignItems: 'center', fontSize: 11, color: C.dim } },
              PlatformIcon({ id: p.key, size: 13, gap: 6 }),
              PLATFORM[p.key].label + ' ' + fmtAmount(p.value)
            );
          })
        ),
        next
          ? h('div', { style: { display: 'flex', alignItems: 'center', gap: 5, marginTop: 10, fontSize: 11, color: C.dim } },
            t('最近到期 '),
            PlatformIcon({ id: next.platform, size: 11, gap: 3 }),
            fmtDate(next.exp) + ' · ' + fmtAmount(next.remain))
          : null,
        PocketSplit({ usage: props.usage })
      );
    }

    /**
     * Two pockets, not one. Free models spend a quota that costs nothing when it
     * runs dry; paid models spend money. A single total hides which one is
     * emptying, so the split is stated on the number instead of a footnote -
     * and it is simply absent when the ledger has no free-model traffic at all.
     */
    function PocketSplit(props) {
      var usage = props.usage;
      var totals = usage && usage.totals ? usage.totals : null;
      if (!totals) return null;
      var freeCredits = totals.freeCredits || 0;
      var paidCredits = totals.paidCredits || 0;
      if (!(freeCredits > 0) && !(paidCredits > 0)) return null;
      var freeTokens = totals.freeTokens || 0;
      var paidTokens = totals.paidTokens || 0;
      var line = function (key, label, credits, tokens, color) {
        return h('span', {
          key: key,
          title: label + t('：') + fmtAmount(credits) + t(' 积分 · ') + fmtCompact(tokens) + ' tokens',
          style: { display: 'flex', alignItems: 'center', gap: 5, fontVariantNumeric: 'tabular-nums' }
        },
          Dot({ color: color, size: 5 }),
          h('span', { style: { color: C.faint } }, label),
          h('span', { style: { color: C.dim } }, fmtAmount(credits)),
          h('span', { style: { color: C.faint, fontSize: 10 } }, fmtCompact(tokens) + ' tok')
        );
      };
      return h('div', {
        style: {
          display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 8,
          paddingTop: 8, borderTop: '1px solid ' + C.line, fontSize: 11
        }
      },
        line('paid', t('付费模型'), paidCredits, paidTokens, C.accent),
        line('free', t('免费模型'), freeCredits, freeTokens, C.green)
      );
    }

    function Alert(props) {
      /* Outside a card this is a standalone strip; inside the 风险 card the box
         already frames it, so it drops its own border and reads as that card's
         one-line summary instead of a card inside a card. */
      var bare = props.bare === true;
      var buckets = props.buckets.filter(function (b) { return b.exp !== null; });
      var soon = buckets.filter(function (b) { var d = daysLeft(b.exp); return d !== null && d >= 0 && d <= ACTIVE.l30; });
      var amount = 0;
      var platSet = {};
      soon.forEach(function (b) {
        amount += b.total;
        bucketPools(b).forEach(function (pid) { platSet[pid] = true; });
      });
      var platCount = Object.keys(platSet).length || soon.length;
      var style = { display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 };
      if (!bare) {
        style.marginTop = 14;
        style.padding = '9px 12px';
        style.borderRadius = 8;
        style.border = '1px solid ' + C.line;
      }
      if (!soon.length) {
        style.color = C.dim;
        return h('div', { style: style },
          Dot({ color: C.green, size: 6 }),
          ACTIVE.l30 + t(' 天内没有到期积分')
        );
      }
      style.color = C.text;
      if (!bare) style.background = 'rgba(229,72,77,0.08)';
      return h('div', { style: style },
        Dot({ color: C.red, size: 6 }),
        h('span', { style: { flex: 1 } }, ACTIVE.l30 + t(' 天内有 ') + platCount + t(' 个平台，共 ') + fmtAmount(amount) + t(' 积分')),
        h('span', { style: { fontSize: 11, color: C.faint } }, t('优先消耗'))
      );
    }

    /**
     * Burn-down: the same balances, read as runway instead of stock. Each row is
     * one pool, the bar is how much of its remaining balance one week of the
     * measured rate would eat, and the number on the right is the day the pool
     * hits zero. A pool with no measured spend says so - 'never used' is not
     * 'lasts forever'.
     */
    function Burndown(props) {
      var items = props.items || [];
      var usage = props.usage;
      var info = burndown(usage);
      if (!info) {
        return h('div', {
          style: {
            fontSize: 12, color: C.dim, padding: '9px 12px', borderRadius: 8,
            border: '1px solid ' + C.line, display: 'flex', alignItems: 'center', gap: 8
          }
        },
          Dot({ color: C.faint, size: 6 }),
          t('还没有足够的历史来计算消耗速度（需要至少一天的用量记录）')
        );
      }
      var remainOf = {};
      items.forEach(function (i) { remainOf[i.platform] = (remainOf[i.platform] || 0) + (i.remain || 0); });
      var rows = [];
      PLATFORM_ORDER.forEach(function (id) {
        var burn = burnOf(usage, id);
        var remain = remainOf[id] || 0;
        if (!remain && !(burn > 0)) return;
        rows.push({ id: id, burn: burn || 0, remain: remain, days: exhaustIn(remain, burn || 0) });
      });
      /* Shortest runway first: the pool that runs out soonest is the one that
         needs a decision, and a table sorted by balance would bury it. */
      rows.sort(function (a, b) {
        if (a.days === null && b.days === null) return b.remain - a.remain;
        if (a.days === null) return 1;
        if (b.days === null) return -1;
        return a.days - b.days;
      });
      /* A fixed horizon, not the largest row: one rarely-used pool projecting
         900 days would otherwise squash every real one into a stub. Ninety days
         is the window where 'how long will this last' still changes a decision. */
      var HORIZON = 90;
      return h('div', { style: { display: 'grid', gap: 9 } },
        rows.map(function (r) {
          var meta = PLATFORM[r.id];
          var width = r.days === null ? 0 : Math.max(2, Math.round(Math.min(1, r.days / HORIZON) * 100));
          var tone = r.days === null ? C.faint : (r.days <= 7 ? C.red : (r.days <= 30 ? C.orange : C.green));
          return h('div', {
            key: r.id,
            title: meta.label + t(' 余额 ') + fmtAmount(r.remain) + t(' · 每天花 ') + fmtAmount(r.burn)
              + (r.days === null
                ? (info.days ? t(' · 最近 ') + info.days + t(' 天没用过，无法估算') : t(' · 还没有用量记录，无法估算'))
                : t(' · 约 ') + Math.ceil(r.days) + t(' 天后用光'))
          },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 } },
              PlatformIcon({ id: r.id, size: 12, gap: 4 }),
              h('span', { style: { fontSize: 11, color: C.dim, flex: 1, minWidth: 0 } },
                meta.label + t(' · 每天 ') + fmtAmount(r.burn)),
              h('span', { style: { fontSize: 11, color: tone, fontVariantNumeric: 'tabular-nums' } },
                r.days === null ? t('无消耗记录') : (Math.ceil(r.days) >= HORIZON ? t('90 天以上') : (Math.ceil(r.days) + t(' 天'))))
            ),
            h('div', {
              style: { height: 6, borderRadius: 3, background: C.soft, overflow: 'hidden', position: 'relative' }
            },
              /* Transform, not width: a width transition has nothing to animate
                 on mount, so the bar would just pop in. scaleX from 0 does the
                 grow, and the origin keeps it anchored at the left edge. */
              h('div', {
                style: {
                  width: width + '%', height: '100%', borderRadius: 3,
                  transformOrigin: 'left center',
                  background: r.days === null ? C.line : meta.color,
                  animation: 'cxeGrow 420ms cubic-bezier(.22,.61,.36,1) both'
                }
              })
            ),
            /* Reference ticks at the 7- and 30-day marks: the same thresholds
               the row colour already uses, so a short bar can be read as a
               number without counting pixels. They sit on a 4px strip under
               the track, not inside it - over the fill a hairline disappears,
               and inside the track it would be clipped by overflow. */
            h('div', { style: { position: 'relative', height: 4, marginTop: 1 } },
              [7, 30].map(function (d) {
                return h('div', {
                  key: 'tick' + d,
                  title: d + t(' 天'),
                  style: {
                    position: 'absolute', top: 0, left: 'calc(' + (d / HORIZON * 100) + '% - 1px)',
                    width: 1, height: 4, background: C.line, pointerEvents: 'none'
                  }
                });
              })
            )
          );
        }),
        h('div', { style: { fontSize: 11, color: C.dim, lineHeight: '16px', marginTop: 2 } },
          info.days ? t('按近 ') + info.days + t(' 天日均速度推算余额归零需要几天，不是余额比例。')
            : t('按近 7 天日均速度推算余额归零需要几天，不是余额比例。'))
      );
    }


    /**
     * Doubao hands out quota in time windows (5-hour, weekly, event grants).
     * Unlike the credit packs above these REFILL, so "wasted credits" and
     * "days until exhausted" do not apply. Kept in its own card on purpose:
     * mixing it into credit totals would claim an expiring balance that does
     * not exist and would pollute every burn-rate average.
     */
    function DoubaoQuota(props) {
      var db = props.db;
      if (!db || db.status !== 'ok') {
        return h('div', { style: { fontSize: 11, color: C.faint } },
          (db && db.error) ? db.error : t('豆包额度暂未读上来'));
      }
      var windows = db.windows || [];
      if (!windows.length) {
        return h('div', { style: { fontSize: 11, color: C.faint } }, t('豆包额度暂未读上来'));
      }
      var head = h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 } },
        h('span', { style: { fontSize: 12, color: C.text, fontWeight: 600 } }, db.plan || t('豆包额度')),
        db.exhausted ? h('span', { style: { fontSize: 10, color: C.red } }, t('已用完')) : null
      );
      /* Subscription windows (package / fiveHour / weekly) refill on schedule;
         bonus grants expire for good. One undifferentiated list hid which is
         which, so they render as two labelled groups. */
      var subs = windows.filter(function (w) { return w.kind !== 'incentive'; });
      var bonuses = windows.filter(function (w) { return w.kind === 'incentive'; });
      function windowRow(w, i) {
        var used = Math.max(0, Math.min(100, w.usedPercent || 0));
        var isBonus = w.kind === 'incentive';
        var reset = null;
        if (typeof w.resetsInMs === 'number' && isFinite(w.resetsInMs) && w.resetsInMs > 0) {
          var hrs = w.resetsInMs / 3600000;
          /* A bonus grant counts down to the moment it disappears for good; a
             subscription window counts down to the moment it fills up again.
             Calling an expiring grant a refreshing one is simply wrong. */
          reset = hrs >= 24
            ? Math.ceil(hrs / 24) + (isBonus ? t(' 天后过期') : t(' 天后刷新'))
            : Math.ceil(hrs) + (isBonus ? t(' 小时后过期') : t(' 小时后刷新'));
        }
        var label = isBonus ? (w.label || t('活动赠送')) : (w.label || (w.kind === 'package' ? t('套餐积分') : t('豆包额度')));
        return h('div', { key: 'db' + i, style: { marginBottom: 10 } },
          h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 8, fontSize: 11 } },
            h('span', { style: { color: C.text, flex: 1, minWidth: 0 } }, label),
            h('span', { style: { color: C.text, fontVariantNumeric: 'tabular-nums' } },
              fmtAmount(w.remain) + ' / ' + fmtAmount(w.size))
          ),
          h('div', { style: { marginTop: 5, height: 5, borderRadius: 3, background: C.soft, overflow: 'hidden' } },
            h('div', { style: {
              width: (100 - used) + '%', height: '100%', borderRadius: 3,
              background: PLATFORM.db.color
            } })
          ),
          h('div', { style: { marginTop: 4, fontSize: 10, color: C.faint, display: 'flex', gap: 10, flexWrap: 'wrap' } },
            reset ? h('span', null, reset) : null,
            w.startsOnUse ? h('span', null, t('从首次使用起算')) : null
          )
        );
      }
      function group(title, list) {
        if (!list.length) return null;
        return h('div', { style: { marginBottom: 12 } },
          h('div', { style: { fontSize: 10, color: C.dim, fontWeight: 600, marginBottom: 8 } }, title),
          list.map(windowRow)
        );
      }
      return h('div', null,
        head,
        h('div', { style: { fontSize: 10, color: C.faint, marginBottom: 10 } },
          t('赠送额度到期作废，订阅额度到点刷新；重置日由平台估算')),
        group(t('订阅额度 · 到点补满'), subs),
        group(t('赠送额度 · 到期作废'), bonuses)
      );
    }

    /* ---------- cash balances behind API keys ---------- */

    function postJson(url, body) {
      return fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(body)
      }).then(function (response) {
        return response.json().then(function (payload) {
          return { ok: response.ok, body: payload || {} };
        }, function () {
          return { ok: response.ok, body: {} };
        });
      });
    }

    function fmtMoney(amount, currency) {
      if (typeof amount !== 'number' || !isFinite(amount)) return '—';
      if (currency === 'PCT') return Math.round(amount) + '%';
      var symbol = currency === 'USD' ? '$' : '¥';
      var abs = Math.abs(amount);
      return (amount < 0 ? '-' : '') + symbol + fmtPrecise(abs);
    }

    /**
     * Cash balances are not credits: they do not expire and they are not spent
     * from a grant. Mixing them into the credit total would answer a different
     * question than the panel asks, so they get their own block and their own
     * unit.
     */
    function renderApiMetaChips(k, b, opts) {
      var o = opts || {};
      var out = [];
      if (o.showIdentity !== false) {
        out.push(h('span', { key: 'id' }, (o.vendorLabel || k.vendorLabel || '') + ' · ' + k.masked + (o.includeSecret && k.secretMasked ? ' / ' + k.secretMasked : '')));
      }
      if (b && b.granted > 0) out.push(h('span', { key: 'g' }, t('赠送 ') + fmtMoney(b.granted, b.currency)));
      if (b && b.topped > 0) out.push(h('span', { key: 't' }, t('充值 ') + fmtMoney(b.topped, b.currency)));
      if (b && b.credit > 0) out.push(h('span', { key: 'c' }, t('授信 ') + fmtMoney(b.credit, b.currency)));
      if (b && b.frozen > 0) out.push(h('span', { key: 'f' }, t('冻结 ') + fmtMoney(b.frozen, b.currency)));
      if (b && b.used > 0) out.push(h('span', { key: 'u' }, t('已用 ') + fmtMoney(b.used, b.currency)));
      if (o.showRenew !== false && b && b.renewAt) out.push(h('span', { key: 'r' }, t('到期续费：') + b.renewAt));
      if (b && b.note) out.push(h('span', { key: 'n', style: o.noteColor ? { color: o.noteColor } : undefined }, b.note));
      if (b && b.available === false) out.push(h('span', { key: 'av', style: { color: C.orange } }, t('不可用（余额为零或被冻结）')));
      return out;
    }

    function renderApiPkgRows(packages, compact) {
      if (!Array.isArray(packages) || !packages.length) return null;
      return packages.map(function (pkg, pi) {
        var pct = !compact && pkg.size > 0 ? Math.max(0, Math.min(100, Math.round(pkg.remain / pkg.size * 100))) : null;
        var d = daysLeft(pkg.expiresAtMs);
        var expColor = !compact && d !== null ? levelColor(levelOf(pkg.expiresAtMs)) : undefined;
        return h('div', {
          key: pi,
          style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: compact ? 10 : 10.5, color: compact ? C.dim : undefined }
        },
          h('span', { style: { color: compact ? undefined : C.dim, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, pkg.name),
          h('span', { style: { color: compact ? undefined : C.text, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } },
            fmtAmount(pkg.remain) + (pkg.size ? ' / ' + fmtAmount(pkg.size) : '') + (pkg.unit ? ' ' + pkg.unit : '')
            + (pct !== null ? ' (' + pct + '%)' : '')),
          pkg.expiresAtMs ? h('span', { style: { color: expColor, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } },
            fmtDate(pkg.expiresAtMs) + (compact ? '' : t(' 到期'))) : null
        );
      });
    }

    function KeyBalances(props) {
      var keys = props.keys || [];
      if (!keys.length) {
        return h('div', {
          style: {
            fontSize: 12, color: C.dim, padding: '11px 12px', borderRadius: 8,
            border: '1px dashed ' + C.line, display: 'flex', flexDirection: 'column', gap: 8
          }
        },
          h('div', null, t('还没有配置 API 密钥。在设置里加一个，就能在这里看到对应的账户余额。')),
          h('div', { style: { fontSize: 11, color: C.faint } },
            t('支持 DeepSeek · Kimi · 硅基流动 · 智谱 Coding · 小米 MiMo · OpenRouter · Grok · 阿里云 · 火山方舟 · 百度千帆')),
          props.onAddKey ? h('div', null,
            h('button', {
              type: 'button',
              onClick: props.onAddKey,
              style: {
                border: '1px solid ' + C.accent, background: 'transparent', color: C.accent,
                borderRadius: 6, padding: '4px 10px', fontSize: 11, cursor: 'pointer', fontWeight: 500
              }
            }, t('去设置添加密钥 ›'))
          ) : null
        );
      }
      return h('div', { style: { display: 'grid', gap: 8 } },
        props.onAddKey ? h('div', { style: { display: 'flex', justifyContent: 'flex-end' } },
          h('button', {
            type: 'button',
            onClick: props.onAddKey,
            style: {
              border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
              borderRadius: 6, padding: '3px 9px', fontSize: 10.5, cursor: 'pointer'
            }
          }, t('管理密钥'))
        ) : null,
        keys.map(function (k) {
          var b = k.balance;
          var hasWindows = b && Array.isArray(b.windows) && b.windows.length > 0;
          var hasPackages = b && Array.isArray(b.packages) && b.packages.length > 0;
          var amountLabel = !b ? '—'
            : (b.currency === 'PCT' ? (t('余 ') + Math.round(b.amount) + '%') : (b.statusText || fmtMoney(b.amount, b.currency || k.currency)));
          return h('div', {
            key: k.id,
            style: { border: '1px solid ' + C.line, borderRadius: 8, padding: '10px 12px', background: C.bg }
          },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
              h('span', { style: { fontSize: 12.5, fontWeight: 600, color: C.text, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                k.label),
              b && b.planName ? h('span', {
                style: {
                  fontSize: 10, padding: '1px 7px', borderRadius: R.pill,
                  background: C.soft, color: C.accent, fontWeight: 600, whiteSpace: 'nowrap'
                }
              }, b.planName) : null,
              h('span', { style: { fontSize: 14, fontWeight: 650, color: b && b.available === false ? C.orange : C.text, fontVariantNumeric: 'tabular-nums' } },
                amountLabel)
            ),
            h('div', { style: { marginTop: 4, fontSize: 10.5, color: k.error ? C.orange : C.faint, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' } },
              renderApiMetaChips(k, b, { includeSecret: true, noteColor: C.dim }),
              k.error ? h('span', null, k.error) : null,
              k.keysUrl ? h('a', {
                href: k.keysUrl, target: '_blank', rel: 'noreferrer',
                style: { color: C.dim, textDecoration: 'none', marginLeft: 'auto' }
              }, t('去控制台获取 ↗')) : null
            ),
            hasWindows ? h('div', { style: { marginTop: 8, paddingTop: 8, borderTop: '1px dashed ' + C.line, display: 'grid', gap: 6 } },
              b.windows.map(function (w, wi) {
                return QuotaWindowRow({ key: wi, w: w });
              })
            ) : null,
            hasPackages ? h('div', { style: { marginTop: 8, paddingTop: 8, borderTop: '1px dashed ' + C.line, display: 'grid', gap: 5 } },
              renderApiPkgRows(b.packages, false)
            ) : null
          );
        })
      );
    }

    function ApiOverviewCard(props) {
      var k = props.k || null;
      var vId = props.vendorId || (k && k.vendor) || 'siliconflow';
      var vm = VENDOR_META[vId] || { id: vId, label: (k && k.vendorLabel) || vId, short: (k && k.vendorLabel) || vId, color: '#6366F1', ink: '#4338CA', tint: 'rgba(99,102,241,0.13)' };
      var editPair = React.useState(false);
      var editing = editPair[0], setEditing = editPair[1];
      var expPair = React.useState(false);
      var expanded = expPair[0], setExpanded = expPair[1];
      var valPair = React.useState('');
      var valText = valPair[0], setValText = valPair[1];
      var busyPair = React.useState(false);
      var busy = busyPair[0], setBusy = busyPair[1];
      var msgPair = React.useState(null);
      var msg = msgPair[0], setMsg = msgPair[1];

      if (!k) {
        var saveNewKey = function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          if (!valText.trim()) { setMsg({ tone: C.orange, text: t('先填密钥') }); return; }
          setBusy(true);
          postJson(KEYS_API, { action: 'add', account: { vendor: vId, key: valText.trim() } }).then(function (res) {
            setBusy(false);
            if (!res.ok) { setMsg({ tone: C.orange, text: (res.body && res.body.error) || t('保存失败') }); return; }
            setValText('');
            setEditing(false);
            refreshNow();
          }, function (err) {
            setBusy(false);
            setMsg({ tone: C.orange, text: String((err && err.message) || err) });
          });
        };
        return h('div', {
          className: 'cxe-card',
          style: {
            border: '1px dashed ' + C.line, borderRadius: R.lg, padding: '10px 12px', background: C.bg,
            display: 'flex', flexDirection: 'column', gap: 6
          }
        },
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
            h('span', {
              style: {
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '2px 7px', borderRadius: R.pill,
                background: vm.tint, color: vm.ink, fontSize: 10, fontWeight: 600
              }
            }, Dot({ color: vm.color, size: 5, gap: 0 }), vm.label),
            h('span', { style: { fontSize: 10, color: C.faint, border: '1px solid ' + C.line, borderRadius: R.pill, padding: '1px 6px' } }, t('未接入'))
          ),
          h('div', { style: { fontSize: 13, fontWeight: 600, color: C.dim, lineHeight: '20px' } }, t('配置密钥后实时查看')),
          editing ? h('div', { onClick: function (e) { e.stopPropagation(); }, style: { display: 'grid', gap: 5, marginTop: 2 } },
            h('input', {
              type: 'password',
              value: valText,
              placeholder: vm.keyLabel || t('粘贴 API 密钥'),
              onChange: function (e) { setValText(e.target.value); },
              style: { border: '1px solid ' + C.line, background: C.bg, color: C.text, borderRadius: 5, padding: '4px 7px', fontSize: 10.5, outline: 'none' }
            }),
            h('div', { style: { display: 'flex', gap: 6 } },
              h('button', {
                type: 'button',
                disabled: busy,
                onClick: saveNewKey,
                style: { border: '1px solid ' + C.accent, background: C.accent, color: '#fff', borderRadius: 5, padding: '2px 9px', fontSize: 10, cursor: 'pointer' }
              }, t('保存并接入')),
              h('button', {
                type: 'button',
                onClick: function () { setEditing(false); setMsg(null); },
                style: { border: 'none', background: 'transparent', color: C.faint, fontSize: 10, cursor: 'pointer' }
              }, t('取消'))
            ),
            msg ? h('div', { style: { fontSize: 10, color: msg.tone } }, msg.text) : null
          ) : h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 'auto' } },
            h('span', { style: { fontSize: 10, color: C.faint } }, vm.desc || ''),
            h('button', {
              type: 'button',
              onClick: function (e) { e.stopPropagation(); setEditing(true); },
              style: { border: '1px solid ' + C.accent, background: 'transparent', color: C.accent, borderRadius: 5, padding: '2px 8px', fontSize: 10, cursor: 'pointer', whiteSpace: 'nowrap' }
            }, t('立即填入密钥'))
          )
        );
      }

      var b = k.balance;
      var metric = getKeyDisplayMetric(k);
      var valStr = metric ? metric.fullText : (!b ? '—' : (b.currency === 'PCT' ? (t('余 ') + Math.round(b.amount) + '%') : fmtMoney(b.amount, b.currency || k.currency)));
      var hasWin = b && Array.isArray(b.windows) && b.windows.length > 0;
      var hasPkg = b && Array.isArray(b.packages) && b.packages.length > 0;
      var saveManual = function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        setBusy(true);
        setMsg(null);
        postJson(KEYS_API, { action: 'update', id: k.id, manualBalance: valText.trim() }).then(function (res) {
          setBusy(false);
          if (!res.ok) {
            setMsg({ tone: C.orange, text: (res.body && res.body.error) || t('保存手动余额失败') });
            return;
          }
          setEditing(false);
          refreshNow();
        }, function (err) {
          setBusy(false);
          setMsg({ tone: C.orange, text: String((err && err.message) || err || t('保存手动余额失败')) });
        });
      };
      var hoverTip = [
        (k.label || vm.label) + ' (' + k.masked + ')',
        k.error ? k.error : valStr,
        b && b.planName ? b.planName : '',
        b && b.granted > 0 ? t('赠送 ') + fmtMoney(b.granted, b.currency) : '',
        b && b.topped > 0 ? t('充值 ') + fmtMoney(b.topped, b.currency) : '',
        b && b.used > 0 ? t('已用 ') + fmtMoney(b.used, b.currency) : '',
        b && b.note ? b.note : '',
        t('点击展开详情')
      ].filter(Boolean).join(' · ');
      return h('div', {
        className: 'cxe-card',
        title: hoverTip,
        onClick: function () { setExpanded(!expanded); },
        style: {
          border: '1px solid ' + (expanded ? C.accent : (k.error ? 'rgba(245,165,36,0.55)' : C.line)),
          borderRadius: R.lg, padding: '10px 12px', background: C.bg,
          cursor: 'pointer',
          display: 'flex', flexDirection: 'column', gap: 6
        }
      },
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
          h('span', {
            style: {
              display: 'inline-flex', alignItems: 'center', gap: 5,
              padding: '2px 7px', borderRadius: R.pill,
              background: vm.tint, color: vm.ink, fontSize: 10, fontWeight: 600
            }
          }, Dot({ color: vm.color, size: 5, gap: 0 }), k.label || vm.label),
          b && b.planName
            ? h('span', { style: { fontSize: 10, color: C.accent, fontWeight: 600, whiteSpace: 'nowrap' } }, b.planName)
            : (k.vendor === 'siliconflow' && !k.error ? h('button', {
              type: 'button',
              onClick: function (e) {
                e.stopPropagation();
                setValText(b && typeof b.amount === 'number' && isFinite(b.amount) ? String(b.amount) : '');
                setEditing(!editing);
              },
              style: { border: '1px solid ' + C.line, background: 'transparent', color: C.dim, borderRadius: 5, padding: '1px 6px', fontSize: 9.5, cursor: 'pointer' }
            }, t('登记余额')) : null)
        ),
        h('div', { style: { fontSize: 18, fontWeight: 650, fontVariantNumeric: 'tabular-nums', color: k.error ? C.orange : C.text, lineHeight: '22px' } },
          k.error ? t('读取报错') : valStr),
        editing ? h('div', { onClick: function (e) { e.stopPropagation(); }, style: { display: 'flex', gap: 5, alignItems: 'center' } },
          h('div', { style: { display: 'flex', gap: 5, alignItems: 'center' } },
            h('input', {
              type: 'number',
              step: '0.01',
              value: valText,
              placeholder: t('输入当前余额（元）'),
              onChange: function (e) { setValText(e.target.value); },
              style: { flex: 1, minWidth: 0, border: '1px solid ' + C.line, background: C.bg, color: C.text, borderRadius: 5, padding: '3px 6px', fontSize: 10.5, outline: 'none' }
            }),
            h('button', {
              type: 'button',
              disabled: busy,
              onClick: saveManual,
              style: { border: '1px solid ' + C.accent, background: C.accent, color: '#fff', borderRadius: 5, padding: '2px 8px', fontSize: 10, cursor: 'pointer' }
            }, t('保存'))
          ),
          msg ? h('div', { style: { fontSize: 10, color: msg.tone, marginTop: 3 } }, msg.text) : null
        ) : null,
        h('div', { style: { fontSize: 10, color: k.error ? C.orange : C.faint, lineHeight: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
          h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
            k.error ? k.error
              : (b && b.note ? b.note
                : (hasWin ? b.windows.slice(0, 2).map(function (w) { return (w.label || t('配额窗口')) + ' ' + Math.round(w.remainingPercent) + '%'; }).join(' · ')
                  : (hasPkg ? (b.packages[0].name + ' ' + fmtAmount(b.packages[0].remain) + (b.packages[0].unit ? ' ' + b.packages[0].unit : ''))
                    : (b && b.topped > 0 ? t('充值 ') + fmtMoney(b.topped, b.currency) : vm.label + ' · ' + k.masked))))),
          h('span', { style: { fontSize: 9.5, color: C.dim, flex: 'none' } }, expanded ? t('收起 ▴') : t('详情 ▾'))
        ),
        expanded ? h('div', {
          onClick: function (e) { e.stopPropagation(); },
          style: {
            marginTop: 4, paddingTop: 7, borderTop: '1px dashed ' + C.line,
            display: 'grid', gap: 4, fontSize: 10.5, color: C.dim
          }
        },
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            renderApiMetaChips(k, b, { vendorLabel: vm.label, showRenew: true })
          ),
          hasWin ? b.windows.map(function (w, wi) {
            return QuotaWindowRow({ key: wi, w: w });
          }) : null,
          hasPkg ? renderApiPkgRows(b.packages, true) : null,
          props.onGoSubscriptions ? h('div', { style: { display: 'flex', justifyContent: 'flex-end', marginTop: 2 } },
            h('button', {
              type: 'button',
              onClick: function (e) { e.stopPropagation(); props.onGoSubscriptions(); },
              style: { border: '1px solid ' + C.line, background: 'transparent', color: C.accent, borderRadius: 5, padding: '2px 8px', fontSize: 10, cursor: 'pointer' }
            }, t('前往「订阅与额度」 ›'))
          ) : null
        ) : null
      );
    }

    function KeyOverviewGrid(props) {
      var prefs = props.prefs || PREFS;
      var allVisibleKeys = (props.keys || []).filter(function (k) { return k && isCardVisible(prefs, k.vendor); });
      var keys = sortCardsByOrder(
        allVisibleKeys.filter(function (k) { return hasKeyBalanceOrQuota(k); }),
        function (k) { return k.vendor; },
        prefs
      );
      var hasSf = allVisibleKeys.some(function (k) { return k && k.vendor === 'siliconflow'; });
      var showSfCard = !hasSf && isCardVisible(prefs, 'siliconflow');
      if (!keys.length && !showSfCard) {
        return h('div', {
          style: {
            border: '1px dashed ' + C.line, borderRadius: R.lg, padding: '10px 12px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap'
          }
        },
          h('div', { style: { fontSize: 11.5, color: C.dim } },
            t('暂未配置开放平台 / 云厂商 API（支持 DeepSeek、硅基流动、智谱 Coding Plan、Kimi、小米 MiMo、Grok、阿里云、火山、百度等）')),
          props.onGoSubscriptions ? h('button', {
            type: 'button',
            onClick: props.onGoSubscriptions,
            style: {
              border: '1px solid ' + C.accent, background: 'transparent', color: C.accent,
              borderRadius: 6, padding: '4px 10px', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap'
            }
          }, t('前往接入 ›')) : null
        );
      }
      return h('div', { style: { display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' } },
        keys.map(function (k) {
          return h(ApiOverviewCard, { key: k.id, k: k, vendorId: k.vendor, onGoSubscriptions: props.onGoSubscriptions });
        }),
        showSfCard ? h(ApiOverviewCard, { key: 'sf-standalone', k: null, vendorId: 'siliconflow', onGoSubscriptions: props.onGoSubscriptions }) : null
      );
    }

    /**
     * Adding a key is a write to this machine's home directory, so it happens
     * once from the settings page and the key is never rendered back: the page
     * only ever receives the masked form.
     */
    function KeyManager() {
      var listPair = React.useState(null);
      var list = listPair[0];
      var setList = listPair[1];
      var vendorPair = React.useState('deepseek');
      var vendor = vendorPair[0];
      var setVendor = vendorPair[1];
      var keyPair = React.useState('');
      var keyText = keyPair[0];
      var setKeyText = keyPair[1];
      var secretPair = React.useState('');
      var secretText = secretPair[0];
      var setSecretText = secretPair[1];
      var labelPair = React.useState('');
      var label = labelPair[0];
      var setLabel = labelPair[1];
      var msgPair = React.useState(null);
      var msg = msgPair[0];
      var setMsg = msgPair[1];
      var testingPair = React.useState(false);
      var testing = testingPair[0];
      var setTesting = testingPair[1];
      var syncBusyPair = React.useState(false);
      var syncBusy = syncBusyPair[0], setSyncBusy = syncBusyPair[1];

      var loadList = function () {
        fetch(KEYS_API, { headers: { accept: 'application/json' }, credentials: 'same-origin' })
          .then(function (r) { return r.json(); })
          .then(function (payload) { setList(payload || {}); }, function () { setList({ accounts: [], vendors: [], syncDsh: true }); });
      };
      React.useEffect(function () { loadList(); }, []);

      var syncDsh = !(list && list.syncDsh === false);
      var accounts = (list && list.accounts) || [];
      var toggleSyncDsh = function () {
        if (syncBusy) return;
        var nextSync = !syncDsh;
        setSyncBusy(true);
        postJson(KEYS_API, { action: 'config', syncDsh: nextSync }).then(function (res) {
          setSyncBusy(false);
          if (!res.ok) { setMsg({ tone: C.orange, text: (res.body && res.body.error) || t('保存失败') }); return; }
          setList(function (prev) {
            return Object.assign({}, prev || {}, {
              accounts: (res.body && res.body.accounts) || (prev && prev.accounts) || [],
              syncDsh: res.body && res.body.syncDsh !== undefined ? !!res.body.syncDsh : nextSync,
              vendors: vendors
            });
          });
          setMsg({ tone: C.green, text: nextSync ? t('已开启 DSH 设置密钥同步') : t('已关闭 DSH 设置密钥同步') });
          refreshNow();
        }, function (e) {
          setSyncBusy(false);
          setMsg({ tone: C.orange, text: String(e && e.message || e) });
        });
      };
      var vendors = (list && list.vendors) || [
        { id: 'deepseek', label: 'DeepSeek', authType: 'bearer', keyLabel: 'API Key', keysUrl: 'https://platform.deepseek.com/api_keys' },
        { id: 'moonshot', label: 'Moonshot / Kimi', authType: 'bearer', keyLabel: 'API Key', keysUrl: 'https://platform.moonshot.cn/console/api-keys' },
        { id: 'siliconflow', label: 'SiliconFlow', authType: 'bearer', keyLabel: 'API Key', keysUrl: 'https://cloud.siliconflow.cn/account/ak' },
        { id: 'zhipu', label: 'GLM Coding Plan', authType: 'bearer', keyLabel: 'Coding Plan Key', keysUrl: 'https://bigmodel.cn/usercenter/proj-mgmt/apikeys' },
        { id: 'xiaomi', label: 'Xiaomi MiMo', authType: 'bearer', keyLabel: 'API Key', keysUrl: 'https://platform.xiaomimimo.com/#/console/api-keys' },
        { id: 'openrouter', label: 'OpenRouter', authType: 'bearer', keyLabel: 'API Key', keysUrl: 'https://openrouter.ai/settings/keys' },
        { id: 'grok', label: 'Grok / xAI', authType: 'teamkey', keyLabel: 'Management Key', secretLabel: 'Team ID', keysUrl: 'https://console.x.ai/' },
        { id: 'aliyun', label: 'Aliyun Bailian / Qwen', authType: 'aksk', keyLabel: 'AccessKey ID', secretLabel: 'AccessKey Secret', keysUrl: 'https://ram.console.aliyun.com/users' },
        { id: 'volcengine', label: 'Volcengine / Ark', authType: 'aksk', keyLabel: 'Access Key (AK)', secretLabel: 'Secret Key (SK)', keysUrl: 'https://console.volcengine.com/iam/keymanage/' },
        { id: 'baidu', label: 'Baidu Qianfan', authType: 'aksk', keyLabel: 'Access Key (AK)', secretLabel: 'Secret Key (SK)', keysUrl: 'https://console.bce.baidu.com/iam/#/iam/accesslist' }
      ];
      var selectedVendor = null;
      vendors.forEach(function (v) { if (v.id === vendor) selectedVendor = v; });
      if (!selectedVendor) selectedVendor = vendors[0] || { id: 'deepseek', label: 'DeepSeek', authType: 'bearer', keyLabel: 'API Key' };
      var needsSecret = selectedVendor.authType === 'aksk' || selectedVendor.authType === 'teamkey';

      var submit = function () {
        if (!keyText.trim()) { setMsg({ tone: C.orange, text: t('先填密钥') }); return; }
        if (needsSecret && !secretText.trim()) {
          setMsg({ tone: C.orange, text: t('请填写 ') + (selectedVendor.secretLabel || 'Secret') });
          return;
        }
        var acc = { vendor: vendor, key: keyText.trim(), label: label.trim() || undefined };
        if (needsSecret) acc.secret = secretText.trim();
        postJson(KEYS_API, { action: 'add', account: acc })
          .then(function (res) {
            if (!res.ok) { setMsg({ tone: C.orange, text: res.body.error || t('保存失败') }); return; }
            setMsg({ tone: C.green, text: t('已保存') });
            setKeyText('');
            setSecretText('');
            setLabel('');
            setList({ accounts: res.body.accounts || [], vendors: vendors });
            refreshNow();
          }, function (e) { setMsg({ tone: C.orange, text: String(e && e.message || e) }); });
      };

      var testConn = function () {
        if (!keyText.trim()) { setMsg({ tone: C.orange, text: t('先填密钥') }); return; }
        if (needsSecret && !secretText.trim()) {
          setMsg({ tone: C.orange, text: t('请填写 ') + (selectedVendor.secretLabel || 'Secret') });
          return;
        }
        var acc = { vendor: vendor, key: keyText.trim(), label: label.trim() || undefined };
        if (needsSecret) acc.secret = secretText.trim();
        setTesting(true);
        postJson(KEYS_API, { action: 'test', account: acc })
          .then(function (res) {
            setTesting(false);
            if (!res.ok || (res.body && res.body.status !== 'ok')) {
              setMsg({ tone: C.orange, text: (res.body && res.body.error) || t('测试失败') });
              return;
            }
            var acct = res.body.account || {};
            var b = acct.balance;
            var preview = b ? (b.currency === 'PCT' ? (t('余 ') + Math.round(b.amount) + '%') : (b.statusText || fmtMoney(b.amount, b.currency))) : 'OK';
            setMsg({ tone: C.green, text: t('测试通过：') + preview + (b && b.note ? ' · ' + b.note : '') });
          }, function (e) {
            setTesting(false);
            setMsg({ tone: C.orange, text: String(e && e.message || e) });
          });
      };

      var remove = function (id) {
        setMsg(null);
        postJson(KEYS_API, { action: 'remove', id: id }).then(function (res) {
          if (!res.ok) {
            setMsg({ tone: C.orange, text: (res.body && res.body.error) || t('删除失败') });
            return;
          }
          setList({ accounts: (res.body && res.body.accounts) || [], vendors: vendors });
          refreshNow();
        }, function (err) {
          setMsg({ tone: C.orange, text: String((err && err.message) || err || t('删除失败')) });
        });
      };

      var input = function (props) {
        return h('input', Object.assign({
          style: {
            border: '1px solid ' + C.line, background: 'transparent', color: C.text,
            borderRadius: 6, padding: '5px 8px', fontSize: 11, outline: 'none',
            boxSizing: 'border-box', minWidth: 0
          }
        }, props));
      };

      return h('div', null,
        h('div', {
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
            padding: '8px 10px', marginBottom: 12, borderRadius: 8,
            border: '1px solid ' + C.line, background: C.soft
          }
        },
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { style: { fontSize: 12, fontWeight: 600, color: C.text } }, t('同步 DSH 设置中的密钥')),
            h('div', { style: { fontSize: 10.5, color: C.dim, marginTop: 2, lineHeight: '15px' } },
              t('默认开启：自动读取 DSH 设置密钥并同步新增；在 DSH 设置删除后不再自动复写回去'))
          ),
          Switch({ on: syncDsh, onClick: toggleSyncDsh })
        ),
        accounts.length
          ? h('div', { style: { display: 'grid', gap: 6, marginBottom: 12 } }, accounts.map(function (a) {
            return h('div', {
              key: a.id,
              style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: C.dim }
            },
              h('span', { style: { flex: 1, minWidth: 0 } },
                a.label + ' · ' + a.vendorLabel + ' · ' + a.masked + (a.secretMasked ? ' / ' + a.secretMasked : '')),
              h('button', {
                type: 'button',
                onClick: function () { remove(a.id); },
                style: {
                  border: '1px solid ' + C.line, background: 'transparent', color: C.faint,
                  borderRadius: 5, padding: '2px 8px', fontSize: 10, cursor: 'pointer'
                }
              }, t('删除'))
            );
          }))
          : null,
        h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' } },
          h('select', {
            value: vendor,
            onChange: function (e) { setVendor(e.target.value); setSecretText(''); setMsg(null); },
            style: {
              border: '1px solid ' + C.line, background: 'transparent', color: C.text,
              borderRadius: 6, padding: '5px 8px', fontSize: 11, outline: 'none'
            }
          }, vendors.map(function (v) { return h('option', { key: v.id, value: v.id }, v.label); })),
          input({ value: label, placeholder: t('备注（可空）'), onChange: function (e) { setLabel(e.target.value); } }),
          input({
            value: keyText, placeholder: selectedVendor.keyLabel || t('粘贴 API 密钥'), type: 'password',
            onChange: function (e) { setKeyText(e.target.value); }
          }),
          needsSecret ? input({
            value: secretText,
            placeholder: selectedVendor.secretLabel || 'Secret',
            type: selectedVendor.authType === 'teamkey' ? 'text' : 'password',
            onChange: function (e) { setSecretText(e.target.value); }
          }) : null,
          h('button', {
            type: 'button',
            onClick: testConn,
            disabled: testing,
            style: {
              border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
              borderRadius: 6, padding: '5px 10px', fontSize: 11, cursor: testing ? 'wait' : 'pointer'
            }
          }, testing ? t('测试中…') : t('测试')),
          h('button', {
            type: 'button',
            onClick: submit,
            style: {
              border: '1px solid ' + C.accent, background: 'transparent', color: C.accent,
              borderRadius: 6, padding: '5px 12px', fontSize: 11, cursor: 'pointer'
            }
          }, t('添加'))
        ),
        (selectedVendor.hint || selectedVendor.keysUrl) ? h('div', {
          style: {
            marginTop: 7, padding: '6px 9px', borderRadius: 6, background: C.soft,
            fontSize: 10.5, color: C.dim, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap'
          }
        },
          selectedVendor.hint ? h('span', { style: { flex: 1, minWidth: 180 } }, selectedVendor.hint) : null,
          selectedVendor.keysUrl ? h('a', {
            href: selectedVendor.keysUrl, target: '_blank', rel: 'noreferrer',
            style: { color: C.accent, textDecoration: 'none', fontWeight: 500, whiteSpace: 'nowrap' }
          }, t('去控制台获取 ↗')) : null
        ) : null,
        msg ? h('div', { style: { marginTop: 6, fontSize: 10, color: msg.tone } }, msg.text) : null,
        h('div', { style: { marginTop: 6, fontSize: 10, color: C.faint, lineHeight: '15px' } },
          t('密钥写在本机 ') + t('storages/credit-expiry/keys.json（权限 600），不会被页面读回，也不会进仓库。'))
      );
    }

    /**
     * IM push: the same summary the copy button produces, delivered to a group
     * webhook. The URL is treated as a credential - stored 0600, never echoed.
     */
    function NotifyConfig(props) {
      var statePair = React.useState(props.notify || null);
      var state = statePair[0];
      var setState = statePair[1];
      var urlPair = React.useState('');
      var url = urlPair[0];
      var setUrl = urlPair[1];
      var msgPair = React.useState(null);
      var msg = msgPair[0];
      var setMsg = msgPair[1];

      /* Keep in sync if /data finished loading after Settings mounted. */
      React.useEffect(function () {
        if (props.notify) setState(props.notify);
      }, [props.notify && props.notify.hasUrl, props.notify && props.notify.kind, props.notify && props.notify.autoEnabled, props.notify && props.notify.autoHour, props.notify && props.notify.warnDays]);

      var save = function (value, extra) {
        var payload = Object.assign({ action: 'config', url: value }, extra || {});
        postJson(NOTIFY_API, payload).then(function (res) {
          if (!res.ok) { setMsg({ tone: C.orange, text: res.body.error || t('保存失败') }); return; }
          setState(res.body.notify || null);
          if (value !== '__KEEP__') setUrl('');
          setMsg({ tone: C.green, text: value === '__KEEP__' ? t('已更新自动推送设置') : (value ? t('已保存推送地址') : t('已清除推送地址')) });
        }, function (e) { setMsg({ tone: C.orange, text: String(e && e.message || e) }); });
      };

      var send = function () {
        setMsg({ tone: C.faint, text: t('推送中…') });
        postJson(NOTIFY_API, { text: props.buildText() }).then(function (res) {
          setMsg(res.ok
            ? { tone: C.green, text: t('已推送到 ') + String(res.body.kind || '') }
            : { tone: C.orange, text: res.body.error || t('推送失败') });
        }, function (e) { setMsg({ tone: C.orange, text: String(e && e.message || e) }); });
      };

      var kindLabel = { wecom: t('企业微信'), dingtalk: t('钉钉'), feishu: t('飞书'), slack: 'Slack' };

      return h('div', null,
        h('div', { style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
          h('input', {
            value: url,
            placeholder: state && state.hasUrl ? t('已配置（重新填写可替换，留空并保存可清除）') : t('粘贴群机器人 Webhook 地址（https://…）'),
            onChange: function (e) { setUrl(e.target.value); },
            style: {
              flex: 1, minWidth: 200, border: '1px solid ' + C.line, background: 'transparent',
              color: C.text, borderRadius: 6, padding: '5px 8px', fontSize: 11, outline: 'none', boxSizing: 'border-box'
            }
          }),
          h('button', {
            type: 'button',
            onClick: function () { save(url.trim()); },
            style: {
              border: '1px solid ' + C.accent, background: 'transparent', color: C.accent,
              borderRadius: 6, padding: '5px 12px', fontSize: 11, cursor: 'pointer'
            }
          }, t('保存')),
          state && state.hasUrl
            ? h('button', {
              type: 'button',
              onClick: send,
              style: {
                border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
                borderRadius: 6, padding: '5px 12px', fontSize: 11, cursor: 'pointer'
              }
            }, t('推送一条'))
            : null
        ),
        state && state.hasUrl ? h('div', {
          style: {
            marginTop: 10, paddingTop: 10, borderTop: '1px solid ' + C.line,
            display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 11, color: C.dim
          }
        },
          h('span', null, t('每日自动临期提醒')),
          Switch({
            on: !!state.autoEnabled,
            onClick: function () { save('__KEEP__', { autoEnabled: !state.autoEnabled }); }
          }),
          state.autoEnabled ? h(React.Fragment, null,
            h('span', { style: { fontSize: 10, color: C.faint } }, t('推送时段')),
            ChoiceRow({
              value: state.autoHour !== undefined ? state.autoHour : 9,
              options: [
                { value: 8, label: '08:00' },
                { value: 9, label: '09:00' },
                { value: 12, label: '12:00' },
                { value: 18, label: '18:00' }
              ],
              onPick: function (hr) { save('__KEEP__', { autoEnabled: true, autoHour: hr }); }
            }),
            h('span', { style: { fontSize: 10, color: C.faint } }, t('提前天数')),
            ChoiceRow({
              value: state.warnDays || 7,
              options: [
                { value: 3, label: 3 + t(' 天') },
                { value: 7, label: 7 + t(' 天') },
                { value: 14, label: 14 + t(' 天') }
              ],
              onPick: function (wd) { save('__KEEP__', { autoEnabled: true, warnDays: wd }); }
            })
          ) : h('span', { style: { fontSize: 10, color: C.faint } }, t('开启后仅在未来几天存在到期积分时每天自动提醒一次'))
        ) : null,
        h('div', { style: { marginTop: 5, fontSize: 10, color: C.faint, lineHeight: '15px' } },
          state && state.hasUrl
            ? t('当前已配置：') + (kindLabel[state.kind] || state.kind || t('自定义')) + t(' 机器人')
            : t('支持企业微信 / 钉钉 / 飞书群机器人与 Slack Incoming Webhook，按域名自动识别格式。')
        ),
        msg ? h('div', { style: { marginTop: 5, fontSize: 10, color: msg.tone } }, msg.text) : null
      );
    }

    /**
     * The decision, not the data: "本周有 X 积分会在花掉之前到期". Every other
     * credit widget lists dates and leaves the arithmetic to the reader; the
     * only rows that matter are the ones whose burn cannot outrun the cliff.
     */
    function Foresight(props) {
      var rows = props.rows || [];
      var usage = props.usage;
      /* Inside the 风险 card the border and spacing come from the card. */
      var bare = props.bare === true;
      var doomed = rows.filter(function (r) { return r.willWaste && r.wasted > 0; });
      if (!doomed.length) {
        var hasRate = PLATFORM_ORDER.some(function (id) { return burnOf(usage, id) !== null; });
        if (!hasRate) return null;
        var calm = { display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: C.dim };
        if (!bare) {
          calm.marginTop = 12;
          calm.padding = '9px 12px';
          calm.borderRadius = 8;
          calm.border = '1px solid ' + C.line;
        }
        return h('div', { style: calm },
          Dot({ color: C.green, size: 6 }),
          t('按近 7 天的消耗速度，没有积分会烂在到期日上')
        );
      }
      var totalWaste = 0;
      doomed.forEach(function (r) { totalWaste += r.wasted; });
      var totalCny = 0;
      var priced = false;
      doomed.forEach(function (r) {
        var c = cnyOf(usage, r.item.platform, r.wasted);
        if (c !== null) { totalCny += c; priced = true; }
      });

      /* Bare keeps the red tint - that is what makes it look like the risky
         part - but gives up its own frame inside the 风险 card. */
      var box = bare
        ? { padding: '9px 11px', borderRadius: 8, background: 'rgba(229,72,77,0.05)' }
        : { marginTop: 10, padding: '10px 12px', borderRadius: 10, border: '1px solid ' + C.line, background: 'rgba(229,72,77,0.06)' };
      return h('div', { style: box },
        h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 } },
          Dot({ color: C.red, size: 6 }),
          h('span', { style: { fontSize: 12, fontWeight: 600, color: C.text } },
            t('按当前速度，') + fmtAmount(totalWaste) + t(' 积分会在用掉前过期')),
          priced
            ? h('span', { style: { fontSize: 11, color: C.red, fontVariantNumeric: 'tabular-nums' } }, '≈¥' + fmtPrecise(totalCny))
            : null
        ),
        h('div', { style: { display: 'grid', gap: 5 } },
          doomed.slice(0, 3).map(function (r) {
            var mine = PLATFORM[r.item.platform];
            var firstRem = r.item.firstRemain || r.item.remain;
            return h('div', {
              key: r.item.platform,
              style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, lineHeight: '20px', color: C.dim }
            },
              PlatformIcon({ id: r.item.platform, size: 13, gap: 3 }),
              h('span', { style: { fontWeight: 600, color: C.text, minWidth: 72 } }, mine ? mine.label : r.item.platform),
              r.insufficient ? h('span', {
                style: {
                  fontSize: 10, padding: '0 5px', borderRadius: 4,
                  background: 'rgba(245,165,36,0.14)', color: C.orange, flex: 'none'
                }
              }, t('样本不足')) : null,
              h('span', { style: { flex: 1, minWidth: 0, fontVariantNumeric: 'tabular-nums', color: C.dim, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                fmtAmount(r.item.remain) + t(' 积分')
                  + (firstRem < r.item.remain ? t('（') + t('首笔 ') + fmtAmount(firstRem) + t(' 分 · ') : ' · ')
                  + (r.days <= 0 ? t('今天到期') : (r.days + t(' 天后到期')))
                  + (firstRem < r.item.remain ? t('）') : '')),
              h('span', { style: { fontVariantNumeric: 'tabular-nums', color: C.red, fontWeight: 600, whiteSpace: 'nowrap' } },
                t('预计过期 ') + fmtAmount(r.wasted))
            );
          })
        )
      );
    }

    /* The sentence a human would say out loud, assembled from the rows above:
       name the platform, because "go use your credits" is advice
       nobody can act on. */
    function adviceLine(rows, usage) {
      var doomed = rows.filter(function (r) { return r.willWaste && r.wasted > 0; });
      if (!doomed.length) return null;
      var top = doomed[0];
      var cny = cnyOf(usage, top.item.platform, top.wasted);
      return t('建议先用 ') + PLATFORM[top.item.platform].label
        + (cny === null ? '' : t('（约 ¥') + fmtPrecise(cny) + t(' 会作废）'));
    }

    /**
     * One row per pack, all four platforms in one table - the abstraction none
     * of the surveyed plugins has. Units are stated in the header, not inferred
     * from the numbers: a credit is not a yuan and a percentage is neither.
     */
    function CreditLedger(props) {
      var items = props.items || [];
      /* The ledger is the only full-detail table in the panel and every platform
         lands in it, so scoping is the reader's job: which platform, which
         urgency band, which column order. */
      var platPair = React.useState('');
      var plat = platPair[0], setPlat = platPair[1];
      var statePair = React.useState('');
      var state = statePair[0], setState = statePair[1];
      var sortPair = React.useState('due');
      var sort = sortPair[0], setSort = sortPair[1];
      var expPair = React.useState(false);
      var expanded = expPair[0], setExpanded = expPair[1];
      var LEDGER_LIMIT = 8;
      var plats = BALANCE_ORDER.filter(function (id) {
        return items.some(function (it) { return it.platform === id; });
      });
      var filtered = items.filter(function (it) {
        if (plat && it.platform !== plat) return false;
        if (!state) return true;
        var d = daysLeft(it.exp);
        if (state === 'soon') return d !== null && d <= ACTIVE.l30 && d > ACTIVE.l7;
        if (state === 'doomed') return d !== null && d <= ACTIVE.l7;
        return d === null || d > ACTIVE.l30;
      });
      var rows = filtered.slice().sort(function (a, b) {
        if (sort === 'remain') return (b.remain || 0) - (a.remain || 0);
        if (sort === 'used') return ((b.size || 0) - (b.remain || 0)) - ((a.size || 0) - (a.remain || 0));
        var da = daysLeft(a.exp), db = daysLeft(b.exp);
        if (da === null && db === null) return b.remain - a.remain;
        if (da === null) return 1;
        if (db === null) return -1;
        return da - db;
      });
      if (!items.length) return h('div', { style: { fontSize: 12, color: C.faint } }, t('暂无积分包'));

      /* 紧迫度带：一眼看出「账本里有多少积分正在倒计时」。三段色条按积分量分宽，
         比读四个数字快；单个平台过滤时也跟着过滤后的行算。 */
      var band = { doomed: 0, soon: 0, safe: 0 };
      filtered.forEach(function (it) {
        var d = daysLeft(it.exp);
        var v = Number(it.remain) || 0;
        if (d !== null && d <= ACTIVE.l7) band.doomed += v;
        else if (d !== null && d <= ACTIVE.l30) band.soon += v;
        else band.safe += v;
      });
      var bandTotal = band.doomed + band.soon + band.safe;
      var bandSegs = [
        { key: 'doomed', value: band.doomed, color: C.red, label: t('7 天内') },
        { key: 'soon', value: band.soon, color: C.orange, label: t('30 天内') },
        { key: 'safe', value: band.safe, color: C.green, label: t('安全') }
      ];

      function cell(text, opts) {
        opts = opts || {};
        return h('div', {
          style: {
            padding: '7px 4px',
            fontSize: opts.size || 11,
            color: opts.color || C.dim,
            textAlign: opts.align || 'left',
            fontVariantNumeric: opts.align === 'right' ? 'tabular-nums' : undefined,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }
        }, text);
      }

      return h('div', null,
        h(FilterStrip, null,
          h('span', { style: { display: 'inline-flex', gap: 4, flexWrap: 'wrap' } },
            h(Chip, { on: plat === '', label: t('全部平台'), onClick: function () { setPlat(''); } }),
            plats.map(function (id) {
              return h(Chip, {
                key: id,
                on: plat === id,
                label: PLATFORM[id] ? PLATFORM[id].short : id,
                title: PLATFORM[id] ? PLATFORM[id].label : id,
                onClick: function () { setPlat(plat === id ? '' : id); }
              });
            })
          ),
          h('span', { style: { width: 1, height: 14, background: C.line, flex: 'none' } }),
          h('span', { style: { display: 'inline-flex', gap: 4, flexWrap: 'wrap' } },
            h(Chip, { on: state === '', label: t('全部状态'), onClick: function () { setState(''); } }),
            h(Chip, {
              on: state === 'soon',
              label: t('快到期'),
              title: t('30 天内到期'),
              onClick: function () { setState(state === 'soon' ? '' : 'soon'); }
            }),
            h(Chip, {
              on: state === 'doomed',
              label: t('即将作废'),
              title: t('7 天内到期'),
              onClick: function () { setState(state === 'doomed' ? '' : 'doomed'); }
            }),
            h(Chip, {
              on: state === 'safe',
              label: t('安全'),
              title: t('30 天以上或长期'),
              onClick: function () { setState(state === 'safe' ? '' : 'safe'); }
            })
          ),
          h('span', { style: { width: 1, height: 14, background: C.line, flex: 'none' } }),
          h('span', { style: { display: 'inline-flex', gap: 4, flexWrap: 'wrap' } },
            h(Chip, { on: sort === 'due', label: t('按到期'), onClick: function () { setSort('due'); } }),
            h(Chip, { on: sort === 'remain', label: t('按剩余'), onClick: function () { setSort('remain'); } }),
            h(Chip, { on: sort === 'used', label: t('按已用'), onClick: function () { setSort('used'); } })
          )
        ),
        h('div', { style: { fontSize: 11, color: C.dim, marginBottom: 4, fontVariantNumeric: 'tabular-nums' } },
          t('显示 ') + rows.length + ' / ' + items.length + t(' 个积分包')),
        !rows.length ? h('div', { style: { fontSize: 12, color: C.faint, padding: '8px 0' } }, t('没有匹配的积分包')) : null,
        bandTotal > 0 ? h('div', { style: { marginBottom: 8 } },
          h('div', {
            style: { display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', background: C.soft }
          }, bandSegs.map(function (seg) {
            if (!(seg.value > 0)) return null;
            return h('div', {
              key: seg.key,
              title: seg.label + ' · ' + fmtAmount(seg.value),
              style: { width: (seg.value / bandTotal * 100) + '%', background: seg.color }
            });
          })),
          h('div', {
            style: { display: 'flex', gap: 12, marginTop: 4, fontSize: 10, color: C.dim, fontVariantNumeric: 'tabular-nums' }
          }, bandSegs.map(function (seg) {
            return h('span', { key: seg.key, style: { display: 'inline-flex', alignItems: 'center', gap: 4 } },
              Dot({ color: seg.color, size: 5, gap: 0 }),
              seg.label + ' ' + fmtAmount(seg.value));
          }))
        ) : null,
        h('div', { style: { overflowX: 'auto' } },
          h('div', { style: { minWidth: 460 } },
            h('div', {
              style: {
                display: 'grid',
                gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr) 58px 58px 64px 68px',
                gap: 4,
                borderBottom: '1px solid ' + C.line,
                paddingBottom: 2
              }
            },
              cell(t('平台 / 积分包'), { color: C.dim, size: 11 }),
              cell(t('剩余（积分）'), { color: C.dim, size: 11, align: 'right' }),
              cell(t('总量'), { color: C.dim, size: 11, align: 'right' }),
              cell(t('已用'), { color: C.dim, size: 11, align: 'right' }),
              cell(t('到期日'), { color: C.dim, size: 11, align: 'right' }),
              cell(t('剩余天数'), { color: C.dim, size: 11, align: 'right' })
            ),
            (expanded ? rows : rows.slice(0, LEDGER_LIMIT)).map(function (item, i) {
              var days = daysLeft(item.exp);
              var used = Math.max(0, (item.size || 0) - (item.remain || 0));
              return h('div', {
                key: item.platform + '|' + item.name + '|' + i,
                className: 'cxe-row',
                style: {
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr) 58px 58px 64px 68px',
                  gap: 4,
                  borderRadius: 4,
                  borderBottom: '1px solid ' + C.line
                }
              },
                h('div', {
                  style: {
                    display: 'flex', alignItems: 'center', padding: '7px 0 7px 2px',
                    fontSize: 11, color: C.text, minWidth: 0
                  }
                }, PlatformIcon({ id: item.platform, size: 12, gap: 5 }),
                  h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, item.name)),
                cell(fmtAmount(item.remain), { align: 'right', color: C.text }),
                cell(item.size > 0 ? fmtAmount(item.size) : '—', { align: 'right' }),
                cell(item.size > 0 ? fmtAmount(used) : '—', { align: 'right' }),
                cell(item.exp === null
                  ? (item.resetsAtMs
                    ? fmtDate(item.resetsAtMs) + t(' 刷新')
                    : (item.unlisted ? t('平台未单列') : (item.platform === 'qd' ? t('未知到期') : t('长期'))))
                  : fmtDate(item.exp), { align: 'right' }),
                /* 剩余天数配一条 30 天刻度的细条：数字告诉你几天，条告诉你「还剩多少余地」。 */
                h('div', {
                  style: { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 5, padding: '7px 2px' }
                },
                  days !== null && days <= ACTIVE.l30
                    ? h('span', {
                      title: Math.max(0, days) + t(' 天'),
                      style: { width: 22, height: 3, borderRadius: 2, background: C.soft, flex: 'none', overflow: 'hidden' }
                    }, h('span', {
                      style: {
                        display: 'block', height: '100%', borderRadius: 2,
                        width: Math.max(8, Math.min(100, (Math.max(0, days) / 30) * 100)) + '%',
                        background: days <= ACTIVE.l7 ? C.red : (days <= ACTIVE.l30 ? C.orange : C.green)
                      }
                    }))
                    : null,
                  h('span', {
                    style: {
                      fontSize: 11, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
                      color: days !== null && days <= ACTIVE.l90 ? levelColor(levelOf(item.exp)) : C.faint
                    }
                  }, days === null ? '—' : countdownLabel(days)))
              );
            })
          )
        ),
        rows.length > LEDGER_LIMIT ? h('button', {
          type: 'button',
          onClick: function () { setExpanded(!expanded); },
          style: {
            marginTop: 10, border: '1px solid ' + C.line, background: 'transparent',
            color: C.dim, borderRadius: 6, padding: '5px 10px', fontSize: 11, cursor: 'pointer'
          }
        }, expanded ? t('收起') : t('展开全部 ') + rows.length + t(' 个积分包')) : null
      );
    }

    /**
     * 消纳时间线：把「还能用多久」改写成能照着做的问题——每天用多少，才能在到期
     * 前把这一家的积分花完。滑块只作用于当前选中的平台：一个滑块同时牵动四五家
     * 的积分包，读者看不出是哪一行变了，等于没解释。
     */
    function ExpiryTimeline(props) {
      /* Packs the platform gives no date for cannot be simulated against a
         deadline: they are counted and named, but kept out of the arithmetic.
         Silently dropping them made this block's total disagree with the ledger
         above it, which is the exact thing a reader notices first. */
      var undated = [];
      var refreshOnly = 0;
      var items = (props.items || []).filter(function (it) {
        if (!it || !(it.remain > 0)) return false;
        if (it.exp === null || it.exp === undefined) {
          /* Two different reasons to have no deadline: the platform never gave
             a date at all, or the balance refills on a cycle (the Doubao package
             quota). Only the first is worth a "no date" note; the second is a
             known refresh and saying it has no date would be misleading. */
          if (it.resetsAtMs) refreshOnly += it.remain || 0;
          else undated.push({ platform: it.platform, name: it.name, remain: it.remain || 0 });
          return false;
        }
        return true;
      }).map(function (it) {
        var d = daysLeft(it.exp);
        var left = d === null ? 0 : Math.max(0, (it.exp - Date.now()) / 86400000);
        return {
          platform: it.platform,
          name: it.name,
          remain: it.remain || 0,
          exp: it.exp,
          days: d === null ? 0 : Math.max(0, d),
          budgetDays: left,
          left: left
        };
      }).filter(function (it) {
        return daysLeft(it.exp) !== null && daysLeft(it.exp) >= 0;
      }).sort(function (a, b) { return a.exp - b.exp; });
      var usage = props.usage || null;
      /* BALANCE_ORDER: the Doubao bonus grants die on a fixed date too, so they
         belong here - the only pools left out are the ones with no expiring
         balance at all. Each pool is simulated on its own, so including Doubao
         cannot move anyone else's numbers. A pool with no measured burn starts
         the slider at 0 and says so, instead of pretending it burns nothing. */
      var pools = BALANCE_ORDER.filter(function (pid) {
        return items.some(function (it) { return it.platform === pid; });
      });
      /* Per pool: its own packs, its own measured daily spend, its own waste at
         that measured pace. Nothing is shared between pools, so a change in one
         pool cannot move another pool's numbers. */
      var detail = {};
      pools.forEach(function (pid) {
        var packs = items.filter(function (it) { return it.platform === pid; });
        var burn = burnOf(usage, pid);
        var fifo = burn === null ? null : simulatePoolFifo(packs, burn);
        var remain = 0;
        /* The daily rate that leaves nothing behind is not balance/days: packs
           die one after another, so the binding constraint is the pack that has
           to be finished soonest. Taking that maximum is the honest answer to
           "how much per day do I need", and it is what the slider's right end
           should mean. */
        var need = 0;
        packs.forEach(function (pk) {
          remain += pk.remain;
          var left = typeof pk.budgetDays === 'number' && isFinite(pk.budgetDays)
            ? Math.max(1 / 1440, pk.budgetDays)
            : Math.max(0.25, pk.left || 1);
          need = Math.max(need, remain / left);
        });
        detail[pid] = {
          packs: packs,
          burn: burn,
          baseWaste: fifo ? fifo.wasted : 0,
          remain: remain,
          need: Math.max(1, Math.ceil(need))
        };
      });
      var selPair = React.useState('');
      var selPick = selPair[0], setSel = selPair[1];
      /* Default to the pool with the next deadline: that is the decision that
         cannot wait, and it is the same order the ledger and calendar use. A
         never-used pool has the biggest theoretical waste but no urgency at all,
         so it must not steal the default selection. */
      var autoSel = pools.slice().sort(function (a, b) {
        var da = detail[a].packs[0] ? detail[a].packs[0].days : 1e9;
        var db = detail[b].packs[0] ? detail[b].packs[0].days : 1e9;
        if (da !== db) return da - db;
        return detail[b].baseWaste - detail[a].baseWaste;
      })[0] || '';
      var sel = detail[selPick] ? selPick : autoSel;
      /* Keyed by pool, so switching from WorkBuddy to MiniMax never shows this
         pool for one frame with the other pool's slider value. */
      var dayPair = React.useState({});
      var dayMap = dayPair[0], setDayMap = dayPair[1];
      if (!sel) {
        return h('div', { style: { fontSize: 12, color: C.faint } }, t('暂无有明确到期日的积分包'));
      }
      var cur = detail[sel];
      var meta = PLATFORM[sel] || { short: sel, color: C.accent };
      var currentDaily = cur.burn === null ? 0 : Math.max(0, Math.round(cur.burn));
      var picked = typeof dayMap[sel] === 'number';
      var daily = picked ? dayMap[sel] : currentDaily;
      var setDaily = function (v) { setDayMap(function (prev) { var next = Object.assign({}, prev); next[sel] = v; return next; }); };
      var sim = simulatePoolFifo(cur.packs, daily);
      var savedCredits = Math.max(0, cur.baseWaste - sim.wasted);
      var savedCny = cnyOf(usage, sel, savedCredits);
      /* The slider has to be able to reach the number the panel says is needed;
         clamping it below that would make the advice impossible to try. */
      var sliderMax = Math.max(200, Math.min(20000, Math.ceil(cur.need * 1.1 / 50) * 50));
      var sliderStep = sliderMax > 1200 ? 50 : 10;
      var presets = sliderMax > 600
        ? [0, 100, 300, 600, cur.need > sliderMax ? sliderMax : cur.need]
        : [0, 50, 100, 200, cur.need > sliderMax ? sliderMax : cur.need];
      presets = presets.filter(function (v, i, arr) { return arr.indexOf(v) === i; });
      presets.sort(function (a, b) { return a - b; });
      var totalDaily = 0;
      var totalWaste = 0;
      pools.forEach(function (pid) {
        if (detail[pid].burn !== null) totalDaily += detail[pid].burn;
        totalWaste += detail[pid].baseWaste;
      });
      var capDays = 1;
      items.forEach(function (it) { if (it.days > capDays) capDays = it.days; });
      capDays = Math.min(180, Math.max(14, capDays));

      var headline = t('每天用 ') + fmtAmount(daily) + t(' 积分/天')
        + (cur.burn === null
          ? t('（这家还没测到消耗速度）')
          : (cur.burn < 0.5 ? t('（现在基本没在用）') : t('（现在约 ') + fmtAmount(currentDaily) + t(' 积分/天）')));
      var verdict;
      if (sim.wasted <= 0.5) {
        verdict = t('按这个速度，这一家的积分到到期日都能用完');
      } else {
        verdict = t('按这个速度，会作废 ') + fmtAmount(sim.wasted) + t(' 积分')
          + (savedCredits > 0.5 ? t('（比现在少作废 ') + fmtAmount(savedCredits) + t('）') : '')
          + (savedCny !== null && savedCredits > 0.5 ? ' ≈¥' + fmtPrecise(savedCny) : '');
      }
      /* 「要用完得每天多少」是这一块真正能照着做的数字：滑块的终点就是他需要
         达到的量，把终点直接写出来，读者不用自己试。 */
      var needLine = t('要一点都不浪费，每天至少用 ') + fmtAmount(cur.need) + t(' 积分/天');

      return h('div', { style: { display: 'grid', gap: 10 } },
        h('div', {
          style: {
            padding: '9px 11px', borderRadius: 8, background: C.soft,
            border: '1px solid ' + C.line, display: 'grid', gap: 7
          }
        },
          h('div', { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
            pools.map(function (pid) {
              var pm = PLATFORM[pid] || { short: pid, color: C.accent, tint: 'transparent', ink: C.dim };
              var on = pid === sel;
              var d = detail[pid];
              return h('button', {
                key: pid, type: 'button',
                title: (d.burn === null ? t('没测到消耗速度') : t('现在每天约 ') + fmtAmount(Math.round(d.burn)) + t(' 积分')) +
                  (d.baseWaste > 0.5 ? t(' · 会作废 ') + fmtAmount(d.baseWaste) : ''),
                onClick: function () { setSel(pid); },
                style: {
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  border: '1px solid ' + (on ? pm.color : C.line),
                  background: on ? pm.tint : 'transparent',
                  color: on ? pm.ink : C.dim,
                  borderRadius: 999, padding: '2px 9px', fontSize: 10.5, cursor: 'pointer',
                  fontWeight: on ? 600 : 400
                }
              }, PlatformIcon({ id: pid, size: 11, gap: 0 }), pm.short,
                d.baseWaste > 0.5 ? h('span', { style: { fontVariantNumeric: 'tabular-nums', opacity: 0.85 } }, '· ' + fmtAmount(d.baseWaste)) : null);
            }),
            h('span', { style: { flex: 1 } }),
            h('span', { style: { fontSize: 10, color: C.faint, fontVariantNumeric: 'tabular-nums', alignSelf: 'center' } },
              t('合计 ') + (totalDaily > 0 ? fmtAmount(totalDaily) + t(' 积分/天') : t('未测到速度'))
                + (totalWaste > 0.5 ? ' · ' + t('会作废 ') + fmtAmount(totalWaste) : ''))
          ),
          h('div', { style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', fontSize: 11 } },
            h('span', { style: { color: C.text, fontWeight: 600 } }, headline),
            h('div', { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
              presets.map(function (v) {
                var on = daily === v;
                return h('button', {
                  key: v, type: 'button',
                  onClick: function () { setDaily(v); },
                  style: {
                    border: '1px solid ' + (on ? C.accent : C.line),
                    background: on ? C.bg : 'transparent',
                    color: on ? C.accent : C.dim,
                    borderRadius: 999, padding: '1px 7px', fontSize: 10, cursor: 'pointer',
                    fontVariantNumeric: 'tabular-nums'
                  }
                }, String(v));
              })
            )
          ),
          h('input', {
            type: 'range', min: 0, max: sliderMax, step: sliderStep, value: Math.min(sliderMax, daily),
            onChange: function (e) { setDaily(Number(e.target.value) || 0); },
            style: { width: '100%', accentColor: C.accent, cursor: 'pointer', margin: 0 }
          }),
          h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 11 } },
            h('span', { style: { color: sim.wasted <= 0.5 ? C.green : C.dim, flex: 1, minWidth: 140 } }, verdict),
            h('span', { style: { color: C.faint, fontVariantNumeric: 'tabular-nums' } }, needLine)
          )
        ),
        h('div', { style: { fontSize: 10, color: C.faint } },
          t('滑块只改这一个平台；其余平台的数字不动')),
        undated.length ? h('div', { style: { fontSize: 10, color: C.faint } },
          t('另有 ') + fmtAmount(undated.reduce(function (s, u) { return s + u.remain; }, 0))
            + t(' 积分平台没给到期日，不参与这一步推算')) : null,
        h('div', { style: { display: 'grid', gap: 7 } }, cur.packs.map(function (it, idx) {
          var d = it.days;
          var pct = Math.max(6, Math.min(100, (d / capDays) * 100));
          var left = sim.packWaste[idx];
          var done = typeof left === 'number' && left < 0.5;
          var lvColor = levelColor(levelOf(it.exp));
          var note = typeof left !== 'number' ? '' : (done ? t('可用完') : t('剩 ') + fmtAmount(left));
          return h('div', { key: sel + '|' + it.name + '|' + idx, style: { display: 'grid', gap: 3 } },
            h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 11 } },
              h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0, flex: 1 } },
                PlatformIcon({ id: it.platform, size: 11, gap: 0 }),
                h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: C.text } },
                  meta.short + ' · ' + it.name)
              ),
              h('span', { style: { fontVariantNumeric: 'tabular-nums', color: done ? C.green : lvColor, whiteSpace: 'nowrap' } },
                fmtAmount(it.remain) + t(' 积分 · ') + countdownLabel(d) + (note ? ' · ' + note : ''))
            ),
            h('div', { style: { height: 6, borderRadius: 3, background: C.soft, overflow: 'hidden' } },
              h('div', {
                style: {
                  width: pct + '%', height: '100%', borderRadius: 3,
                  background: done ? C.green : (d <= ACTIVE.l7 ? C.red : meta.color),
                  transition: 'width 200ms ease, background 200ms ease'
                }
              })
            )
          );
        }))
      );
    }

    /**
     * A month grid where the number inside a cell is the credits dying that
     * day - the one question a bar chart of spending cannot answer. Color is
     * the same five-level scale the rows use, so the two views agree.
     */
    function ExpiryCalendar(props) {
      var prefs = usePrefs();
      var pickedPair = React.useState('');
      var pickedDay = pickedPair[0], setPickedDay = pickedPair[1];
      var buckets = props.buckets || [];
      var items = props.items || [];
      var month = props.month;
      /* Layers follow the one platform switch, not a private calendar copy: a
         platform the reader turned off must not keep painting cells here. */
      var layers = BALANCE_ORDER.filter(function (id) { return isCardVisible(PREFS, id); });
      var byDay = {};
      function addTo(k, pid, value, item) {
        var cell = byDay[k] || (byDay[k] = { total: 0, parts: {}, items: [] });
        cell.total += value;
        if (pid) cell.parts[pid] = (cell.parts[pid] || 0) + value;
        if (item) cell.items.push(item);
      }
      if (items.length) {
        items.forEach(function (it) {
          if (it.exp === null || it.exp === undefined) return;
          if (layers.indexOf(it.platform) < 0) return;
          addTo(dayKey(it.exp), it.platform, Number(it.remain) || 0, it);
        });
      } else {
        buckets.forEach(function (b) {
          if (b.exp === null) return;
          addTo(dayKey(b.exp), null, b.total, null);
        });
      }
      var first = new Date(month.getFullYear(), month.getMonth(), 1);
      var daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      var lead = (first.getDay() + 6) % 7; /* Monday-first grid */
      var cells = [];
      for (var i = 0; i < lead; i += 1) cells.push(null);
      for (var d = 1; d <= daysInMonth; d += 1) {
        var key = month.getFullYear() + '-' + pad2(month.getMonth() + 1) + '-' + pad2(d);
        var info = byDay[key] || null;
        cells.push({ day: d, key: key, value: info ? info.total : 0, parts: info ? info.parts : {} });
      }
      /* Pad the last row: a 30-day month that starts on a Wednesday leaves the
         grid one cell short, which reads as a missing day. */
      while (cells.length % 7 !== 0) cells.push(null);
      var max = 1;
      cells.forEach(function (c) { if (c && c.value > max) max = c.value; });
      var todayKey = dayKey(Date.now());
      var monthTotal = 0;
      var daysWithExpiry = 0;
      var peakDay = null;
      cells.forEach(function (c) {
        if (!c) return;
        monthTotal += c.value;
        if (c.value > 0) {
          daysWithExpiry += 1;
          if (!peakDay || c.value > peakDay.value) {
            peakDay = { value: c.value, label: (month.getMonth() + 1) + '/' + c.day };
          }
        }
      });

      return h('div', null,
        h(FilterStrip, null,
          h('span', { style: { display: 'inline-flex', gap: 4, flexWrap: 'wrap' } },
            BALANCE_ORDER.map(function (id) {
              var on = isCardVisible(PREFS, id);
              return h(Chip, {
                key: id,
                on: on,
                label: PLATFORM[id].short,
                title: t('和侧栏、订阅页是同一个平台开关，关掉就全部隐藏'),
                onClick: function () { setPref(['platforms', id], !on); }
              });
            })
          )
        ),
        /* 月份标题行：左边年月，右边本月合计与峰值日——读者一眼就能知道这个月
           的钱集中在哪一天，不用自己数格子。 */
        h('div', { style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 10 } },
          h('span', { style: { fontSize: 12, fontWeight: 600, color: C.text } },
            month.getFullYear() + t(' 年 ') + (month.getMonth() + 1) + t(' 月')),
          h('span', { style: { display: 'flex', gap: 10, fontSize: 10, color: C.faint, fontVariantNumeric: 'tabular-nums' } },
            h('span', null, monthTotal > 0 ? t('本月到期 ') + fmtAmount(monthTotal) + t(' 积分') : t('本月无到期')),
            peakDay ? h('span', null, t('最多的一天 ') + peakDay.label + ' · ' + fmtAmount(peakDay.value)) : null
          )
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 4, marginBottom: 5 } },
          [t('一'), t('二'), t('三'), t('四'), t('五'), t('六'), t('日')].map(function (w, wi) {
            return h('div', {
              key: w,
              style: { fontSize: 9, color: C.faint, textAlign: 'center', letterSpacing: 0.4, fontWeight: wi >= 5 ? 600 : 400 }
            }, w);
          })
        ),
        /* 每个格子里装三样东西：日期、当天到期多少、构成条。悬停还有一行小字
           说明是哪几家。这样日历本身能读，不必靠 tooltip 才看懂。 */
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 4 } },
          cells.map(function (cell, i) {
            if (!cell) return h('div', { key: 'e' + i });
            var isToday = cell.key === todayKey;
            var has = cell.value > 0;
            var ratio = max > 0 ? cell.value / max : 0;
            var dayMs = new Date(month.getFullYear(), month.getMonth(), cell.day).getTime();
            var tone = has ? levelColor(levelOf(dayMs)) : C.line;
            /* 8 位 hex 当半透明底色用：色相跟着紧急度走，深浅跟着金额走。 */
            var alpha = Math.round((0.06 + ratio * 0.30) * 255).toString(16).padStart(2, '0');
            var parts = cell.parts || {};
            var named = BALANCE_ORDER.filter(function (id) { return (parts[id] || 0) > 0; });
            var detail = named.map(function (id) { return PLATFORM[id].label + ' ' + fmtAmount(parts[id]); }).join(' · ');
            var isPicked = pickedDay === cell.key;
            return h('div', {
              key: cell.key,
              onClick: has ? function () { setPickedDay(isPicked ? '' : cell.key); } : undefined,
              title: cell.key + (has
                ? ' · ' + fmtAmount(cell.value) + t(' 积分到期') + (detail ? ' (' + detail + ')' : '')
                : t(' · 无到期')),
              style: {
                height: 58,
                padding: '5px 6px 0',
                borderRadius: R.md,
                background: has ? tone + alpha : 'transparent',
                border: (isPicked ? '2px solid ' + C.accent : '1px solid ' + (isToday ? C.accent : (has ? tone + '40' : C.line))),
                cursor: has ? 'pointer' : 'default',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                gap: 1,
                overflow: 'hidden',
                position: 'relative'
              },
              className: 'cxe-cell'
            },
              h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', lineHeight: 1 } },
                h('span', {
                  style: {
                    fontSize: 10,
                    fontWeight: isToday || has ? 600 : 400,
                    color: isToday ? C.accent : (has ? C.text : C.faint),
                    fontVariantNumeric: 'tabular-nums'
                  }
                }, cell.day),
                isToday
                  ? h('span', { style: { fontSize: 8, color: C.accent, fontWeight: 600 } }, t('今'))
                  : null
              ),
              has
                ? h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 } },
                  h('span', {
                    style: { fontSize: 12, fontWeight: 650, color: C.text, fontVariantNumeric: 'tabular-nums', letterSpacing: -0.2 }
                  }, fmtCompact(cell.value)),
                  named.length > 1
                    ? h('span', { style: { fontSize: 8, color: C.dim } }, named.length + t(' 家'))
                    : null
                )
                : h('div', { style: { flex: 1 } }),
              has && named.length
                ? h('div', {
                  style: { display: 'flex', width: '100%', height: 2.5, borderRadius: 2, overflow: 'hidden', marginBottom: 0 }
                }, named.map(function (id) {
                  return h('div', {
                    key: id,
                    style: { width: ((parts[id] || 0) / (cell.value || 1) * 100) + '%', height: '100%', background: PLATFORM[id].color }
                  });
                }))
                : h('div', { style: { height: 2.5 } })
            );
          })
        ),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, marginTop: 9, fontSize: 10, color: C.faint, flexWrap: 'wrap' } },
          h('span', null, daysWithExpiry + t(' 天有到期')),
          LEVELS.map(function (lv) {
            return h('span', { key: lv.id, style: { display: 'inline-flex', alignItems: 'center' } }, Dot({ color: lv.color, size: 5 }), lv.label);
          }),
          h('span', null, t('底色深浅 = 当天金额，色相 = 离现在多远'))
        ),
        pickedDay && byDay[pickedDay] && byDay[pickedDay].total > 0
          ? h('div', {
            style: {
              marginTop: 10, padding: '9px 11px', borderRadius: 8,
              border: '1px solid ' + C.line, background: C.soft, fontSize: 11
            }
          },
            h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 } },
              h('span', { style: { fontWeight: 600, color: C.text } }, pickedDay + t(' 到期明细 · 共 ') + fmtAmount(byDay[pickedDay].total) + t(' 积分')),
              h('button', {
                type: 'button',
                onClick: function () { setPickedDay(''); },
                style: { border: 'none', background: 'transparent', color: C.dim, fontSize: 11, cursor: 'pointer' }
              }, '×')
            ),
            h('div', { style: { display: 'grid', gap: 4 } },
              (byDay[pickedDay].items || []).map(function (it, idx) {
                return h('div', { key: idx, style: { display: 'flex', alignItems: 'center', gap: 6, color: C.dim } },
                  PlatformIcon({ id: it.platform, size: 11, gap: 2 }),
                  h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                    (PLATFORM[it.platform] ? PLATFORM[it.platform].short + ' · ' : '') + it.name),
                  h('span', { style: { fontVariantNumeric: 'tabular-nums', color: C.text, fontWeight: 600 } }, fmtAmount(it.remain))
                );
              })
            )
          )
          : null
      );
    }

    function PlatformCard(props) {
      var openPair = React.useState(false);
      var open = openPair[0], setOpen = openPair[1];
      var card = props.card;
      var meta = PLATFORM[card.id];
      var parts = LEVELS.map(function (lv) {
        return { key: lv.id, value: card.byLevel[lv.id] || 0, color: lv.color, title: lv.label };
      });
      var soon = card.buckets.filter(function (b) { return b.exp !== null; }).slice(0, 3);
      var sizeSum = 0;
      var remainSum = 0;
      (props.items || []).forEach(function (i) {
        if (i.platform !== card.id) return;
        sizeSum += i.size || 0;
        remainSum += i.remain || 0;
      });
      var usedPct = sizeSum > 0 ? Math.round((sizeSum - remainSum) / sizeSum * 100) : null;
      var allPacks = (card.items || []).slice().sort(function (a, b) {
        if (a.exp === null && b.exp === null) return (b.remain || 0) - (a.remain || 0);
        if (a.exp === null) return 1;
        if (b.exp === null) return -1;
        return a.exp - b.exp;
      });
      var cardTip = [
        meta.label + ' · ' + fmtAmount(card.total) + t(' 积分'),
        allPacks.length ? allPacks.length + t(' 个有效积分包') : '',
        usedPct !== null ? t('已用 ') + usedPct + '%' : '',
        soon.length ? t('最近到期 ') + fmtDate(soon[0].exp) + ' (' + countdownLabel(daysLeft(soon[0].exp)) + ')' : '',
        allPacks.length ? t('点击查看积分包明细') : ''
      ].filter(Boolean).join(' · ');
      /* A pool whose buckets all lack an expiry says the same thing in one line;
         giving it a quarter of the grid only pushes the cards that do carry
         deadlines down the page. */
      if (props.compact) {
        return h('div', {
          className: 'cxe-card cxe-in',
          title: cardTip,
          onClick: allPacks.length ? function () { setOpen(!open); } : undefined,
          style: {
            minWidth: 0, padding: '8px 10px', borderRadius: 10,
            border: '1px solid ' + (open ? C.accent : C.line),
            cursor: allPacks.length ? 'pointer' : 'default',
            display: 'flex', flexDirection: 'column', gap: 6
          }
        },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
            h('span', {
              style: {
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '1px 7px', borderRadius: 999, background: meta.tint,
                fontSize: 11, fontWeight: 600, color: meta.color
              }
            }, PlatformIcon({ id: card.id, size: 12, gap: 4 }), meta.label),
            h('span', { style: { flex: 1, minWidth: 0 } }),
            h('span', { style: { fontSize: 13, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: C.text } }, fmtAmount(card.total))
          ),
          open && allPacks.length ? h('div', { style: { borderTop: '1px dashed ' + C.line, paddingTop: 5, display: 'grid', gap: 3, fontSize: 10.5, color: C.dim } },
            allPacks.map(function (it, idx) {
              return h('div', { key: idx, style: { display: 'flex', justifyContent: 'space-between', gap: 6 } },
                h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, it.name),
                h('span', { style: { fontVariantNumeric: 'tabular-nums', color: C.text, flex: 'none' } },
                  fmtAmount(it.remain) + (it.size > 0 ? ' / ' + fmtAmount(it.size) : ''))
              );
            })
          ) : null
        );
      }
      return h('div', {
        className: 'cxe-card cxe-in',
        title: cardTip,
        onClick: allPacks.length ? function () { setOpen(!open); } : undefined,
        style: {
          minWidth: 0,
          padding: '12px 13px 13px',
          borderRadius: R.lg,
          border: '1px solid ' + (open ? C.accent : C.line),
          background: C.bg,
          cursor: allPacks.length ? 'pointer' : 'default'
        }
      },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 } },
          h('span', {
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '2px 8px',
              borderRadius: 999,
              background: meta.tint,
              fontSize: 11,
              fontWeight: 600,
              color: meta.color
            }
          }, PlatformIcon({ id: card.id, size: 13, gap: 5 }), meta.label),
          h('span', { style: { flex: 1 } }),
          h('span', { style: { fontSize: 20, fontWeight: 650, letterSpacing: -0.2, fontVariantNumeric: 'tabular-nums', color: C.text } }, fmtAmount(card.total))
        ),
        Track({ parts: parts, height: 6 }),
        /* 没有文字说明的进度条只能读出「有长有短」，读不出这是余额里的哪一半。 */
        (usedPct !== null || allPacks.length > 0) ? h('div', {
          style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: C.dim, marginTop: 4 }
        },
          h('span', null, usedPct === null ? (allPacks.length + t(' 个有效积分包')) : (t('已用 ') + usedPct + '% · ' + allPacks.length + t(' 个有效包'))),
          allPacks.length ? h('span', { style: { fontSize: 10, color: C.accent } }, open ? t('收起明细 ▴') : t('点开看明细 ▾')) : null
        ) : null,
        h('div', { style: { marginTop: 10 } },
          soon.length === 0
            ? h('div', { style: { fontSize: 11, color: C.faint } }, t('没有带有效期的积分'))
            : soon.map(function (bucket) {
              var days = daysLeft(bucket.exp);
              return h('div', {
                key: bucket.key,
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: 11,
                  lineHeight: '19px',
                  color: C.dim
                }
              },
                Dot({ color: levelColor(levelOf(bucket.exp)), size: 5 }),
                h('span', { style: { fontVariantNumeric: 'tabular-nums', minWidth: 34 } }, fmtDate(bucket.exp)),
                h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                  bucket.count > 1 ? bucket.count + t(' 项') : (bucket.names[0] || '')),
                h('span', { style: { fontVariantNumeric: 'tabular-nums', color: C.text } }, fmtAmount(bucket.total)),
                h('span', {
                  style: {
                    minWidth: 40,
                    textAlign: 'right',
                    color: days !== null && days <= ACTIVE.l90 ? levelColor(levelOf(bucket.exp)) : C.faint
                  }
                }, days === null ? '' : countdownLabel(days))
              );
            })
        ),
        open && allPacks.length ? h('div', {
          onClick: function (e) { e.stopPropagation(); },
          style: {
            marginTop: 10, paddingTop: 8, borderTop: '1px dashed ' + C.line,
            display: 'grid', gap: 5
          }
        },
          allPacks.map(function (it, idx) {
            var d = daysLeft(it.exp);
            return h('div', {
              key: idx,
              style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, color: C.dim }
            },
              Dot({ color: it.exp ? levelColor(levelOf(it.exp)) : C.faint, size: 4, gap: 0 }),
              h('span', { title: it.name, style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: C.text } }, it.name),
              h('span', { style: { fontVariantNumeric: 'tabular-nums', flex: 'none', color: C.text } },
                fmtAmount(it.remain) + (it.size > 0 ? ' / ' + fmtAmount(it.size) : '')),
              h('span', { style: { fontVariantNumeric: 'tabular-nums', minWidth: 46, textAlign: 'right', color: d !== null && d <= ACTIVE.l90 ? levelColor(levelOf(it.exp)) : C.faint } },
                it.exp ? countdownLabel(d) : t('长期'))
            );
          })
        ) : null
      );
    }

    /* The bar length is the bucket's share of the largest bucket, so 200
       credits visibly reads as twice the 100-credit row instead of every row
       filling the column and looking identical. */
    function BucketRow(props) {
      var bucket = props.bucket;
      var max = props.max || 1;
      var parts = BALANCE_ORDER.map(function (id) {
        return { key: id, value: bucket.byPool[id] || 0, color: PLATFORM[id].color, title: PLATFORM[id].label };
      });
      var pools = BALANCE_ORDER.filter(function (id) { return (bucket.byPool[id] || 0) > 0; });
      var days = daysLeft(bucket.exp);
      var ratio = max > 0 ? bucket.total / max : 0;
      var pct = Math.max(ratio * 100, 2.5);
      /* One expiry date per card: a date, its total, the mix bar and the package
         names. As a table row the amount was one of four columns to compare by
         eye; as a card it is the number the card is about. */
      return h('div', {
        title: fmtDate(bucket.exp) + ' · ' + fmtAmount(bucket.total) + t(' 积分 · ') + bucket.names.join(t('、')),
        style: {
          display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0,
          border: '1px solid ' + C.line, borderRadius: R.lg,
          padding: '9px 11px 10px', background: C.bg
        }
      },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: C.dim } },
          Dot({ color: levelColor(levelOf(bucket.exp)), size: 6 }),
          h('span', { style: { fontVariantNumeric: 'tabular-nums' } }, fmtDate(bucket.exp)),
          h('span', { style: { flex: 1 } }),
          h('span', {
            style: {
              flex: 'none', fontSize: 10,
              color: days === null ? C.faint : (days <= ACTIVE.l90 ? levelColor(levelOf(bucket.exp)) : C.faint)
            }
          }, countdownLabel(days))
        ),
        h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 4 } },
          h('span', { style: { fontSize: FS.md, fontWeight: 650, letterSpacing: -0.2, fontVariantNumeric: 'tabular-nums' } }, fmtAmount(bucket.total)),
          h('span', { style: { fontSize: FS.xxs, color: C.dim } }, t('积分'))
        ),
        h('div', { style: { width: pct + '%', minWidth: 6 } }, Track({ parts: parts, height: 6 })),
        h('div', {
          style: {
            display: 'flex',
            alignItems: 'center',
            fontSize: 10,
            color: C.faint,
            marginTop: 1,
            overflow: 'hidden',
            whiteSpace: 'nowrap'
          }
        },
          pools.map(function (id) {
            return h(React.Fragment, { key: id }, PlatformIcon({ id: id, size: 11, gap: 4 }));
          }),
          h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis' } },
            bucket.count > 1 ? bucket.count + t(' 项 · ') + bucket.names.slice(0, 2).join(t('、')) : (bucket.names[0] || t('积分')))
        )
      );
    }

    /* Cache hits are billed at a fraction of fresh input, so the ratio is the
       second most useful number on the row after the credits themselves. */
    function cacheSuffix(p) {
      var read = p.cacheReadTokens || 0;
      var fresh = p.inputTokens || 0;
      var all = read + fresh;
      if (!all) return '';
      return t(' · 命中 ') + Math.round(read / all * 100) + '%';
    }

    function ProviderList(props) {
      var all = props.providers || [];
      /* Two view states, both the reader's: a name filter over the rows already
         sent, and a family merge that folds per-model rows into one per family. */
      var qPair = React.useState('');
      var query = qPair[0], setQuery = qPair[1];
      var mergePair = React.useState(false);
      var merge = mergePair[0], setMerge = mergePair[1];
      var morePair = React.useState(false);
      var showMore = morePair[0], setShowMore = morePair[1];
      var needle = query.trim().toLowerCase();
      var matched = all.filter(function (p) {
        if (!needle) return true;
        return (providerMeta(p.provider).label + ' ' + p.model).toLowerCase().indexOf(needle) >= 0;
      });
      var fullList = merge ? mergeProviders(matched) : matched;
      var providers = showMore ? fullList : fullList.slice(0, 8);
      var hidden = Math.max(0, (needle ? matched.length : (props.total || all.length)) - providers.length);
      if (!all.length) return h('div', { style: { fontSize: 12, color: C.faint } }, t('暂无积分消耗'));
      var max = 0.0001;
      providers.forEach(function (p) { if (p.credits > max) max = p.credits; });
      var reported = props.total || all.length;
      return h('div', null,
        h(FilterStrip, {
          query: query,
          placeholder: t('按模型名筛选'),
          onQuery: setQuery
        },
          h(Chip, { on: merge, label: t('归并家族'), title: t('把同一家的模型合成一行'), onClick: function () { setMerge(!merge); } }),
          h('span', { style: { fontSize: 10, color: C.faint, fontVariantNumeric: 'tabular-nums' } },
            t('共 ') + reported + t(' 个模型') + (all.length < reported ? t('，只读到前 ') + all.length + t(' 个') : ''))
        ),
        /* 四个数字右对齐却没有列名，第一次看只能靠猜；表头把它们和下面的
           行钉在同一组宽度上。 */
        h('div', {
          style: {
            display: 'flex', alignItems: 'center', gap: 10, padding: '0 0 4px',
            borderBottom: '1px solid ' + C.line, fontSize: 11, color: C.dim
          }
        },
          h('span', { style: { width: 14, flex: 'none' } }),
          h('span', { style: { flex: 1, minWidth: 0, marginLeft: 2 } }, t('模型')),
          h('span', { style: { width: 62, flex: 'none', textAlign: 'right' } }, 'token'),
          h('span', { style: { width: 40, flex: 'none', textAlign: 'right' } }, t('次')),
          h('span', { style: { width: 74, flex: 'none', textAlign: 'right' } }, t('积分 · 折合'))
        ),
        !providers.length ? h('div', { style: { fontSize: 11, color: C.faint } }, t('没有匹配的模型')) : null,
        providers.map(function (p) {
        var meta = providerMeta(p.provider);
        var color = meta.color;
        return h('div', { key: p.key, className: 'cxe-row', style: { display: 'flex', alignItems: 'center', gap: 10, padding: '6px 4px', margin: '0 -4px', borderRadius: 5 } },
          PlatformIcon({ id: p.provider, size: 14, gap: 0 }),
          h('div', { style: { flex: 1, minWidth: 0, marginLeft: 2 } },
            h('div', {
              title: meta.label + ' · ' + p.model,
              style: { fontSize: 12, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
            }, meta.label + ' · ' + p.model),
            h('div', { style: { marginTop: 4 } }, Track({
              parts: [{ key: 'v', value: Math.max(p.credits, 0.0001), color: color }, { key: 'r', value: Math.max(max - p.credits, 0), color: 'transparent' }],
              height: 3
            }))
          ),
          /* 颜色只承担身份（图标、色条），数字回到中性色：平台的紫和
             「浪费/快到期」的红同屏出现时，红色会被读成两种意思。 */
          h('span', { title: cacheSuffix(p).replace(/^\s*·\s*/, ''), style: { width: 62, textAlign: 'right', flex: 'none', fontSize: 11, color: C.dim, fontVariantNumeric: 'tabular-nums' } }, fmtCompact(p.tokens)),
          h('span', { style: { width: 40, textAlign: 'right', flex: 'none', fontSize: 11, color: C.dim, fontVariantNumeric: 'tabular-nums' } }, fmtAmount(p.calls)),
          h('span', {
            title: (!p.free && !(p.credits > 0) && props.pools && props.pools[p.pool] && props.pools[p.pool].estimated)
              ? t('该平台连接插件未返回历史消耗积分，仅展示官方单价折合金额')
              : undefined,
            style: { width: 74, textAlign: 'right', flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: '15px' }
          },
            h('span', {
              style: {
                fontSize: 12, fontVariantNumeric: 'tabular-nums',
                color: (!p.free && !(p.credits > 0) && props.pools && props.pools[p.pool] && props.pools[p.pool].estimated) ? C.dim : C.text
              }
            }, (!p.free && !(p.credits > 0) && props.pools && props.pools[p.pool] && props.pools[p.pool].estimated) ? t('未返积分') : fmtCredits(p.credits)),
            MoneyNote({ costCny: p.costCny, free: p.free, unpriced: !p.priced })
          )
        );
      }),
      fullList.length > 8 ? h('button', {
        type: 'button',
        onClick: function () { setShowMore(!showMore); },
        style: {
          marginTop: 8, border: '1px solid ' + C.line, background: 'transparent',
          color: C.dim, borderRadius: 6, padding: '4px 10px', fontSize: 10.5, cursor: 'pointer'
        }
      }, showMore ? t('收起') : t('展开全部 ') + fullList.length + t(' 个模型')) : null,
      hidden > 0 && showMore ? h('div', { style: { paddingTop: 6, fontSize: 10, color: C.faint } },
        needle ? t('另有 ') + hidden + t(' 个匹配未列出') : t('另有 ') + hidden + t(' 个模型未列出')) : null);
    }

    function SessionList(props) {
      var all = props.sessions || [];
      /* Filter, platform scope and tags are all reader-side state. Tags live in
         this browser only, so the section says so rather than implying the host
         knows about them. */
      var qPair = React.useState('');
      var query = qPair[0], setQuery = qPair[1];
      var platPair = React.useState('');
      var plat = platPair[0], setPlat = platPair[1];
      var tagPair = React.useState('');
      var tag = tagPair[0], setTag = tagPair[1];
      var paidOnlyPair = React.useState(true);
      var paidOnly = paidOnlyPair[0], setPaidOnly = paidOnlyPair[1];
      var hasPaidSessions = all.some(function (s) { return !s.free; });
      var activePaidOnly = paidOnly && hasPaidSessions && !dateFilter;
      var editPair = React.useState(null);
      var editingId = editPair[0], setEditingId = editPair[1];
      var draftPair = React.useState('');
      var draftTag = draftPair[0], setDraftTag = draftPair[1];
      var morePair = React.useState(false);
      var showMore = morePair[0], setShowMore = morePair[1];
      var tagsPair = React.useState(readTags);
      var tags = tagsPair[0], setTags = tagsPair[1];
      var needle = query.trim().toLowerCase();
      var dateFilter = props.dateFilter || '';
      var plats = [];
      var tagNames = [];
      all.forEach(function (s) {
        var top = (s.top || '').split(':')[0];
        if (top && plats.indexOf(top) < 0) plats.push(top);
        if (tags[s.id] && tagNames.indexOf(tags[s.id]) < 0) tagNames.push(tags[s.id]);
      });
      var matched = all.filter(function (s) {
        if (dateFilter && s.date !== dateFilter) return false;
        if (activePaidOnly && (s.free || (!(s.credits > 0) && !(s.costCny > 0) && !s.creditsUnavailable))) return false;
        if (plat) {
          var poolId = platformIdOf(plat);
          var hasPool = Array.isArray(s.pools) && s.pools.indexOf(poolId) >= 0;
          if (!hasPool && (s.top || '').split(':')[0] !== plat) return false;
        }
        if (tag && tags[s.id] !== tag) return false;
        if (!needle) return true;
        return String(s.title || '').toLowerCase().indexOf(needle) >= 0;
      });
      var sessions = showMore ? matched : matched.slice(0, 12);
      var total = props.total || all.length;

      function startEditTag(id) {
        setEditingId(id);
        setDraftTag(tags[id] || '');
      }
      function commitTag(id, nextText) {
        var value = String(nextText || '').trim().slice(0, 12);
        var map = Object.assign({}, tags);
        if (value) map[id] = value; else delete map[id];
        writeTags(map);
        setTags(map);
        setEditingId(null);
      }

      return h('div', null,
        h(FilterStrip, {
          query: query,
          placeholder: t('按会话标题筛选'),
          onQuery: setQuery
        },
          dateFilter ? h(Chip, {
            on: true,
            label: t('日期 ') + dateFilter.slice(5) + ' ×',
            onClick: function () { if (props.onClearDate) props.onClearDate(); }
          }) : null,
          h(Chip, {
            on: activePaidOnly,
            label: t('只看有消耗'),
            title: t('隐藏仅调用免费模型且未花积分的会话'),
            onClick: function () { setPaidOnly(!paidOnly); }
          }),
          plats.length > 1 ? h('span', { style: { display: 'inline-flex', gap: 4, flexWrap: 'wrap' } },
            h(Chip, { on: plat === '', label: t('全部'), onClick: function () { setPlat(''); } }),
            plats.map(function (id) {
              return h(Chip, {
                key: id,
                on: plat === id,
                label: PLATFORM[id] ? PLATFORM[id].short : id,
                onClick: function () { setPlat(plat === id ? '' : id); }
              });
            })
          ) : null,
          tagNames.length ? h('span', { style: { display: 'inline-flex', gap: 4, flexWrap: 'wrap' } },
            h(Chip, { on: tag === '', label: t('不限标签'), onClick: function () { setTag(''); } }),
            tagNames.map(function (name) {
              return h(Chip, {
                key: name,
                on: tag === name,
                label: name,
                onClick: function () { setTag(tag === name ? '' : name); }
              });
            })
          ) : null
        ),
        h('div', { style: { fontSize: 11, color: C.dim, marginBottom: 4, fontVariantNumeric: 'tabular-nums' } },
          t('显示 ') + sessions.length + ' / ' + total + t(' 条')
            + (total > all.length ? t('，只读到前 ') + all.length + t(' 条') : '')),
        h('div', { style: { overflowX: 'auto' } },
          h('div', { style: { minWidth: 500 } },
            h('div', {
              style: {
                display: 'flex', alignItems: 'center', gap: 10, padding: '0 0 4px',
                borderBottom: '1px solid ' + C.line, fontSize: 11, color: C.dim
              }
            },
              h('span', { style: { width: 72, flex: 'none' } }, t('时间')),
              h('span', { style: { flex: 1, minWidth: 0 } }, t('会话')),
              h('span', { style: { width: 82, flex: 'none' } }),
              h('span', { style: { width: 40, flex: 'none', textAlign: 'right' } }, t('次')),
              h('span', { style: { width: 52, flex: 'none', textAlign: 'right' } }, 'token'),
              h('span', { style: { width: 74, flex: 'none', textAlign: 'right' } }, t('积分 · 折合'))
            ),
            !all.length ? h('div', { style: { fontSize: 12, color: C.faint } }, t('暂无积分会话')) : null,
            all.length && !sessions.length ? h('div', { style: { fontSize: 12, color: C.faint } }, t('没有匹配的会话')) : null,
            sessions.map(function (s, i) {
              var topProvider = (s.top || '').split(':')[0];
              var meta = topProvider ? providerMeta(topProvider) : null;
              var full = s.title || (s.top ? s.top.split(':')[1] : t('会话'));
              var isEditing = editingId === s.id;
              return h('div', {
                key: (s.id || 's') + '-' + i,
                className: 'cxe-row',
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '7px 4px',
                  margin: '0 -4px',
                  borderRadius: 4,
                  borderBottom: '1px solid ' + C.line
                }
              },
                h('span', { style: { width: 72, flex: 'none', fontSize: 11, color: C.dim, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } },
                  (s.date || '').slice(5) + ' ' + fmtClock(s.at)),
                h('span', {
                  title: full,
                  style: {
                    flex: 1,
                    minWidth: 0,
                    fontSize: 12,
                    color: C.text,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }
                },
                  meta ? h('span', { style: { display: 'inline-flex', alignItems: 'center', verticalAlign: '-2px', marginRight: 4 } }, PlatformIcon({ id: topProvider, size: 12, gap: 3 })) : null,
                  meta ? h('span', { style: { color: meta.ink || meta.color, marginRight: 6, fontSize: 11 } }, meta.label) : null,
                  full
                ),
                h('span', { style: { width: 82, flex: 'none', display: 'flex', justifyContent: 'flex-end' } },
                  isEditing ? h('input', {
                    type: 'text',
                    autoFocus: true,
                    maxLength: 12,
                    value: draftTag,
                    placeholder: t('标签名'),
                    onChange: function (e) { setDraftTag(e.target.value); },
                    onKeyDown: function (e) {
                      if (e.key === 'Enter') { e.preventDefault(); commitTag(s.id, draftTag); }
                      else if (e.key === 'Escape') { e.preventDefault(); setEditingId(null); }
                    },
                    onBlur: function () { commitTag(s.id, draftTag); },
                    style: {
                      width: 78, boxSizing: 'border-box', fontSize: 10, padding: '2px 6px',
                      borderRadius: 999, border: '1px solid ' + C.accent, background: C.bg,
                      color: C.text, outline: 'none'
                    }
                  }) : h(Chip, {
                    on: !!tags[s.id],
                    label: tags[s.id] || t('＋标签'),
                    title: t('点一下给这个会话打标签，只存在本浏览器'),
                    onClick: function () { startEditTag(s.id); }
                  })),
                h('span', { style: { width: 40, textAlign: 'right', flex: 'none', fontSize: 11, color: C.dim, fontVariantNumeric: 'tabular-nums' } }, fmtAmount(s.calls)),
                h('span', { style: { width: 52, textAlign: 'right', flex: 'none', fontSize: 11, color: C.dim, fontVariantNumeric: 'tabular-nums' } }, fmtCompact(s.tokens)),
                h('span', {
                  title: s.creditsUnavailable ? t('该平台连接插件未返回历史消耗积分，仅展示官方单价折合金额') : undefined,
                  style: { width: 74, textAlign: 'right', flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: '15px' }
                },
                  h('span', { style: { fontSize: 12, color: s.creditsUnavailable ? C.dim : C.text, fontVariantNumeric: 'tabular-nums' } },
                    s.creditsUnavailable ? t('未返积分') : fmtCredits(s.credits)),
                  MoneyNote({ costCny: s.costCny, free: s.free, unpriced: s.priced === false })
                )
              );
            })
          )
        ),
        matched.length > 12 ? h('button', {
          type: 'button',
          onClick: function () { setShowMore(!showMore); },
          style: {
            marginTop: 8, border: '1px solid ' + C.line, background: 'transparent',
            color: C.dim, borderRadius: 6, padding: '4px 10px', fontSize: 10.5, cursor: 'pointer'
          }
        }, showMore ? t('收起') : t('展开全部 ') + matched.length + t(' 条')) : null,
        h('div', { style: { fontSize: 11, color: C.dim, marginTop: 6 } },
          t('标签只存在本浏览器，会话滚出最近一段就失效。'))
      );
    }

    /* ---------- 跳出界面 ---------- */

    /* A credit that dies tomorrow is not worth a toast at 3am. Fire at most
       once per calendar day, only when something is actually going to waste,
       and only if the user opted in - permission is asked by the click, never
       on page load. */
    var NOTICE_KEY = 'dsh-credit-expiry:notified';

    function canNotify() {
      return typeof window !== 'undefined'
        && typeof window.Notification === 'function'
        && window.Notification.permission === 'granted';
    }

    function notifyOnce(rows, usage) {
      if (!canNotify() || !rows || !rows.length) return;
      var doomed = rows.filter(function (r) { return r.willWaste && r.wasted > 0; });
      if (!doomed.length) return;
      var stamp = dayKey(Date.now());
      var last = null;
      try { last = window.localStorage.getItem(NOTICE_KEY); } catch (e) { last = null; }
      if (last === stamp) return;
      var total = 0;
      doomed.forEach(function (r) { total += r.wasted; });
      try {
        new window.Notification(t('有积分会在用掉前过期'), {
          body: fmtAmount(total) + t(' 积分按当前速度用不完 · ') + adviceLine(rows, usage),
          tag: 'dsh-credit-expiry'
        });
        window.localStorage.setItem(NOTICE_KEY, stamp);
      } catch (e) { /* a blocked notification must never break the page */ }
    }

    function NotifyButton(props) {
      var pair = React.useState(canNotify() ? 'granted' : 'idle');
      var state = pair[0];
      var setState = pair[1];
      if (state === 'granted') {
        return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, color: C.faint } },
          Dot({ color: C.green, size: 4 }), t('到期提醒已开启'));
      }
      if (state === 'denied') {
        return h('span', { style: { fontSize: 10, color: C.faint } }, t('系统通知被浏览器拒绝'));
      }
      if (typeof window === 'undefined' || typeof window.Notification !== 'function') {
        return h('span', { style: { fontSize: 10, color: C.faint } }, t('此环境不支持系统通知'));
      }
      return h('button', {
        type: 'button',
        onClick: function () {
          try {
            var p = window.Notification.requestPermission();
            if (p && typeof p.then === 'function') {
              p.then(function (v) { setState(v === 'granted' ? 'granted' : 'denied'); });
            } else {
              setState(window.Notification.permission === 'granted' ? 'granted' : 'denied');
            }
          } catch (e) { setState('denied'); }
        },
        style: {
          border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
          borderRadius: 6, padding: '3px 8px', fontSize: 10, cursor: 'pointer'
        }
      }, t('开启到期提醒'));
    }

    /* The whole page as one sentence, for pasting into a chat or a note. */
    function summaryText(items, buckets, usage, rows, data) {
      var lines = [t('积分到期 · ') + fmtFull(Date.now())];
      lines.push(t('合计 ') + fmtAmount(items.reduce(function (s, i) { return s + (i.remain || 0); }, 0)) + t(' 积分'));
      if (usage && usage.totals) {
        lines.push(t('已用 ') + fmtAmount(usage.totals.credits) + t(' 积分 ≈¥') + fmtPrecise(usage.totals.costCny)
          + ' · ' + usage.totals.calls + t(' 次 · ') + fmtCompact(usage.totals.tokens) + ' tok');
      }
      /* "长期 到期 100 积分" is a contradiction: a bucket with no expiry date
         cannot be "due" on one. Those are listed separately, so the paste-able
         summary says the same thing the panel does. */
      var dated = buckets.filter(function (b) { return b.exp !== null; });
      var undated = buckets.filter(function (b) { return b.exp === null; });
      dated.slice(0, 5).forEach(function (b) {
        lines.push('· ' + fmtDate(b.exp) + t(' 到期 ') + fmtAmount(b.total) + t('（') + b.names.join(t('、')) + t('）'));
      });
      if (undated.length) {
        var loose = 0;
        undated.forEach(function (b) { loose += b.total || 0; });
        lines.push('· ' + t('无明确到期日 ') + fmtAmount(loose) + t(' 积分'));
      }
      if (data && Array.isArray(data.keys) && data.keys.length) {
        data.keys.forEach(function (k) {
          var b = k && k.balance;
          if (!k) return;
          var val = k.error ? k.error : (b ? (b.currency === 'PCT' ? (t('余 ') + Math.round(b.amount) + '%') : fmtMoney(b.amount, b.currency || k.currency)) : '—');
          lines.push('· ' + (k.label || k.vendorLabel) + t('：') + val + (b && b.note ? t('（') + b.note + t('）') : ''));
        });
      }
      var advice = rows ? adviceLine(rows, usage) : null;
      if (advice) lines.push(advice);
      return lines.join(String.fromCharCode(10));
    }

    function CopyButton(props) {
      var pair = React.useState('idle');
      var state = pair[0];
      var setState = pair[1];
      var timerRef = React.useRef(null);
      React.useEffect(function () {
        return function () { if (timerRef.current) clearTimeout(timerRef.current); };
      }, []);
      var settle = function (ok) {
        setState(ok ? 'done' : 'failed');
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(function () { setState('idle'); }, 1600);
      };
      /* A plain-http origin has no navigator.clipboard, and claiming t('已复制')
         there means the reader walks away with nothing on their clipboard. */
      var legacyCopy = function (text) {
        try {
          var area = document.createElement('textarea');
          area.value = text;
          area.setAttribute('readonly', '');
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          var ok = document.execCommand && document.execCommand('copy');
          document.body.removeChild(area);
          return !!ok;
        } catch (e) {
          return false;
        }
      };
      return h('button', {
        type: 'button',
        title: t('把整页摘要复制成文本'),
        onClick: function () {
          var text = props.text();
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () { settle(true); }, function () { settle(legacyCopy(text)); });
            return;
          }
          settle(legacyCopy(text));
        },
        style: {
          border: '1px solid ' + C.line, background: 'transparent',
          color: state === 'done' ? C.green : (state === 'failed' ? C.red : C.dim),
          borderRadius: 6, padding: '3px 8px', fontSize: 10, cursor: 'pointer'
        }
      }, state === 'done' ? t('已复制') : (state === 'failed' ? t('复制失败') : t('复制摘要')));
    }

    /* A download, not a clipboard: the point of an export is to survive this
       page, and a copied table does not. The host builds the file so the numbers
       are the ones it just measured, not a second reconstruction here. */
    function ExportButton(props) {
      var format = props.format;
      return h('a', {
        href: EXPORT_API + '?format=' + format,
        download: '',
        title: t('把本次读到的数据下载成文件'),
        style: {
          border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
          borderRadius: 6, padding: '3px 8px', fontSize: 10, cursor: 'pointer',
          textDecoration: 'none', display: 'inline-block', lineHeight: '14px'
        }
      }, props.label);
    }

    /* Switching a preset mutates the module-level scale and asks the page to
       redraw. Every colour on the page reads levelOf() at render time, so one
       re-render recolours rows, calendar and mini entry together.
       IMPORTANT: render as a real element (h(ThresholdPicker, ...)), never call
       it as a plain function - its useState must belong to its own instance, or
       the containing panel's hook count changes when a tab hides this block. */
    function ThresholdPicker(props) {
      var pair = React.useState(ACTIVE.id);
      var active = pair[0];
      var setActive = pair[1];
      return h('div', { style: { display: 'flex', alignItems: 'center', gap: 4 } },
        h('span', { style: { fontSize: 10, color: C.faint, marginRight: 2 } }, t('临期档位')),
        THRESHOLD_PRESETS.map(function (p) {
          var on = p.id === active;
          return h('button', {
            key: p.id,
            type: 'button',
            title: p.l7 + ' / ' + p.l30 + ' / ' + p.l90 + t(' 天'),
            onClick: function () {
              ACTIVE = p;
              LEVELS = levelsOf(p);
              try { window.localStorage.setItem(THRESHOLD_KEY, p.id); } catch (e) { /* private mode */ }
              setActive(p.id);
              scaleEmit();
              if (props.onChange) props.onChange();
            },
            style: {
              border: '1px solid ' + (on ? C.accent : C.line),
              background: on ? C.soft : 'transparent',
              color: on ? C.accent : C.faint,
              borderRadius: 5,
              padding: '2px 7px',
              fontSize: 10,
              cursor: 'pointer'
            }
          }, p.label);
        })
      );
    }

    /* ---------- settings ---------- */

    /* One entry per toggleable block, in the order the page renders them. The id
       is the preference key; the label is what a reader calls that block. */
    function makeSectionMeta() {
      return [
        { id: 'forecast', group: 'overview', label: t('到期预测'), hint: t('按当前消耗速度推算哪些积分会用不完') },
        { id: 'burndown', group: 'overview', label: t('消耗速度 / 可用天数'), hint: t('每个平台的余额还够用几天') },
        { id: 'subscription', group: 'overview', label: t('周期额度与重置日'), hint: t('按月发放、会刷新的额度及其重置时间') },
        { id: 'doubao', group: 'subscriptions', label: t('豆包额度'), hint: t('豆包额度 · 赠送会过期，订阅会刷新') },
        { id: 'codex', group: 'subscriptions', label: t('GPT / Codex 额度'), hint: t('ChatGPT 订阅的限速窗口与积分') },
        { id: 'modelscope', group: 'subscriptions', label: t('魔搭魔粒'), hint: t('今天还能用多少魔粒，每天重置') },
        { id: 'platforms', group: 'balances', label: t('按平台'), hint: t('每个平台的余额、构成与最近到期') },
        { id: 'buckets', group: 'balances', label: t('按到期日'), hint: t('把同一天到期的积分并成一行') },
        { id: 'ledger', group: 'balances', label: t('积分账本'), hint: t('每个积分包的剩余 / 总量 / 已用 / 到期') },
        { id: 'calendar', group: 'balances', label: t('到期日历'), hint: t('按月看每天有多少积分到期') },
        { id: 'daily', group: 'usage', label: t('积分消耗'), hint: t('日柱图、峰谷占比与模型用量') },
        { id: 'providers', group: 'usage', label: t('模型用量'), hint: t('每个模型的 token、命中率与金额') },
        { id: 'sessions', group: 'usage', label: t('积分会话'), hint: t('最近用过积分的会话') },
        { id: 'keys', group: 'accounts', label: t('API 密钥余额'), hint: t('用自己 API 密钥读到的现金余额（密钥只存在本机）') },
        { id: 'checkin', group: 'accounts', label: t('签到与每日免费额度'), hint: t('四家的每日签到状态、登录与一键领取') },
        { id: 'accounts', group: 'accounts', label: t('其他账号与凭据'), hint: t('WorkBuddy 其他账号、登录凭据倒计时') }
      ];
    }
    var SECTION_META = makeSectionMeta();

    function makeFeatureMeta() {
      return [
        { id: 'composerPill', prefGroup: 'mini', label: t('输入栏行内积分提示'), hint: t('将最紧迫的消耗/签到提示并入输入框工具栏同一行，不单独占行') },
        { id: 'timeline', prefGroup: 'features', label: t('每天用多少才不浪费'), hint: t('按到期日倒推：每天至少用多少，才能把这一家的积分花完') },
        { id: 'checkinStrip', prefGroup: 'features', label: t('签到与每日额度巡检'), hint: t('顶部、侧栏与订阅页显示四家签到（WorkBuddy / Trae / MiniMax / Qoder）、WorkBuddy 每日任务与魔粒巡检') },
        { id: 'momBadge', prefGroup: 'features', label: t('顶部本月消耗与环比徽章'), hint: t('总览顶部显示本月累计消耗与上月对比环比') },
        { id: 'collapseUnconnected', prefGroup: 'features', label: t('折叠未接入平台卡片'), hint: t('订阅与额度页默认将未接入或待配置平台收纳进折叠区') }
      ];
    }
    var FEATURE_META = makeFeatureMeta();

    function makeMiniMeta() {
      /* 只列侧栏卡片自己的东西。输入栏那条不属于侧栏，它的开关在「增强功能」
         里（FEATURE_META 的 composerPill，写的是同一个 prefs.mini.composerPill）。
         以前两处都列了同一个开关，读者看到两个「输入栏行内积分提示」，以为其中一个坏了。 */
      return [
        { id: 'total', label: t('余额合计') },
        { id: 'modelscope', label: t('魔搭魔粒') },
        { id: 'waste', label: t('会用不完的积分') },
        { id: 'platforms', label: t('各平台的分项余额') },
        { id: 'spark', label: t('近 7 天走势线') },
        { id: 'open', label: t('底部「打开面板」入口') }
      ];
    }
    var MINI_META = makeMiniMeta();

    function Switch(props) {
      var on = !!props.on;
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': on ? 'true' : 'false',
        title: props.title || '',
        onClick: props.onClick,
        style: {
          width: 34, height: 18, borderRadius: 9, padding: 0, flex: 'none',
          border: '1px solid ' + (on ? C.accent : C.line),
          background: on ? C.accent : 'transparent',
          cursor: 'pointer', position: 'relative', transition: 'background 140ms ease'
        }
      }, h('span', {
        style: {
          position: 'absolute', top: 2, left: on ? 17 : 2,
          width: 12, height: 12, borderRadius: '50%',
          background: on ? '#fff' : C.faint,
          transition: 'left 140ms ease'
        }
      }));
    }

    function SettingsRow(props) {
      /* SettingsRow is called as a plain function from inside a .map(), so the
         key has to land on the element it returns, not on the call. */
      return h('div', {
        key: props.key,
        className: 'cxe-row',
        style: {
          display: 'flex', alignItems: 'center', gap: 14,
          padding: '11px 8px', margin: '0 -8px', borderRadius: 6,
          borderBottom: '1px solid ' + C.line
        }
      },
        h('div', { style: { flex: 1, minWidth: 0 } },
          h('div', { style: { fontSize: 13, color: C.text } }, props.label),
          props.hint ? h('div', { style: { fontSize: 11, color: C.faint, marginTop: 3, lineHeight: '15px' } }, props.hint) : null
        ),
        props.children
      );
    }

    function ChoiceRow(props) {
      return h('div', { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
        props.options.map(function (option) {
          var on = option.value === props.value;
          return h('button', {
            key: String(option.value),
            type: 'button',
            onClick: function () { props.onPick(option.value); },
            style: {
              border: '1px solid ' + (on ? C.accent : C.line),
              background: on ? C.soft : 'transparent',
              color: on ? C.accent : C.dim,
              fontWeight: on ? 600 : 400,
              borderRadius: R.pill, padding: '3px 10px', fontSize: 11,
              lineHeight: '16px', cursor: 'pointer'
            }
          }, option.label);
        })
      );
    }

    /* 一个平台只有一个开关。
       以前同一个平台有三个互不相干的开关：侧栏 platforms、卡片 cardHidden、日历
       cal 图层。在任意一处关掉豆包，它的积分还在合计里、订阅页卡片还在、日历上
       还有点，读者会以为开关坏了。这里把三处合成一次写入：写哪个键都同时写三处。 */
    function setPlatformOn(next, id, on) {
      if (!next.cardHidden) next.cardHidden = {};
      if (ALL_CARD_ORDER.indexOf(id) >= 0) {
        if (on) delete next.cardHidden[id];
        else next.cardHidden[id] = true;
      }
      /* `platforms` is the balance-side switch and only holds the five pools that
         have a balance row; writing a vendor id there would be dropped by
         clonePrefs on the next save. */
      if (BALANCE_ORDER.indexOf(id) >= 0) {
        if (!next.platforms) next.platforms = {};
        next.platforms[id] = on;
      }
      if (!next.cal) next.cal = {};
      if (DEFAULT_PREFS.cal[id] !== undefined) next.cal[id] = on;
      var gate = SECTION_PLATFORM_GATE[id];
      if (gate && next.sections) next.sections[gate] = on;
    }

    function sectionMetaOn(prefs, m) {
      var gateIds = Object.keys(SECTION_PLATFORM_GATE);
      for (var i = 0; i < gateIds.length; i++) {
        if (SECTION_PLATFORM_GATE[gateIds[i]] === m.id) return isCardVisible(prefs, gateIds[i]);
      }
      return prefs.sections[m.id] !== false;
    }

    function setSectionMetaOn(next, m, on) {
      var gateIds = Object.keys(SECTION_PLATFORM_GATE);
      for (var i = 0; i < gateIds.length; i++) {
        if (SECTION_PLATFORM_GATE[gateIds[i]] === m.id) {
          setPlatformOn(next, gateIds[i], on);
          return;
        }
      }
      next.sections[m.id] = on;
    }

    function setPref(path, value) {
      var next = clonePrefs(PREFS);
      if (path[0] === 'sections') {
        next.sections[path[1]] = value;
        /* 豆包/Codex/魔搭的区块开关就是这个平台的开关，不是另一个维度。 */
        Object.keys(SECTION_PLATFORM_GATE).forEach(function (id) {
          if (SECTION_PLATFORM_GATE[id] === path[1]) setPlatformOn(next, id, value);
        });
      } else if (path[0] === 'mini') next.mini[path[1]] = value;
      else if (path[0] === 'features') next.features[path[1]] = value;
      else if (path[0] === 'platforms') setPlatformOn(next, path[1], value);
      else if (path[0] === 'cal') setPlatformOn(next, path[1], value);
      else next[path[0]] = value;
      savePrefs(next);
    }

    function togglePlatformVisible(id) {
      var on = isCardVisible(PREFS, id);
      setPrefsBatch(function (next) { setPlatformOn(next, id, !on); });
    }

    function PlatformOrderEditor(props) {
      var prefs = props.prefs || PREFS;
      var data = props.data || {};
      var dragPair = React.useState('');
      var dragId = dragPair[0], setDragId = dragPair[1];
      var overPair = React.useState('');
      var overId = overPair[0], setOverId = overPair[1];

      var order = orderedCardIds(prefs);
      var keySet = {};
      if (Array.isArray(data.keys)) {
        data.keys.forEach(function (k) { if (k && k.vendor) keySet[k.vendor] = true; });
      }
      var metaFor = function (id) {
        if (PLATFORM[id]) return { label: PLATFORM[id].label, color: PLATFORM[id].color, tag: t('连接插件'), active: !!(data[id] && data[id].status && data[id].status !== 'signed-out' && data[id].status !== 'failed') };
        var vm = VENDOR_META[id];
        if (vm) return { label: vm.label, color: vm.color, tag: vm.category === 'cloud' ? t('云账号') : 'API', active: !!keySet[id] };
        return { label: id, color: C.dim, tag: 'API', active: false };
      };
      var moveOrder = function (fromId, toId) {
        if (!fromId || !toId || fromId === toId) return;
        setPrefsBatch(function (next) {
          var arr = orderedCardIds(next);
          var fi = arr.indexOf(fromId);
          var ti = arr.indexOf(toId);
          if (fi < 0 || ti < 0) return;
          arr.splice(fi, 1);
          arr.splice(ti, 0, fromId);
          next.cardOrder = arr;
        });
      };
      var stepOrder = function (id, delta) {
        var idx = order.indexOf(id);
        var nextIdx = idx + delta;
        if (idx < 0 || nextIdx < 0 || nextIdx >= order.length) return;
        moveOrder(id, order[nextIdx]);
      };
      var toggleCard = function (id) {
        var on = isCardVisible(prefs, id);
        setPrefsBatch(function (next) { setPlatformOn(next, id, !on); });
      };

      return h('div', null,
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8, flexWrap: 'wrap' } },
          h('span', { style: { fontSize: 11, color: C.dim } }, t('按住卡片左侧 ⋮⋮ 拖动即可调整展示顺序，或用右侧开关隐藏不需要的平台（同时作用于主界面、订阅页与侧栏）。')),
          h('div', { style: { display: 'flex', gap: 6 } },
            h('button', {
              type: 'button',
              onClick: function () {
                setPrefsBatch(function (next) {
                  ALL_CARD_ORDER.forEach(function (id) { setPlatformOn(next, id, true); });
                  BALANCE_ORDER.forEach(function (id) { next.platforms[id] = true; });
                  next.cardHidden = {};
                });
              },
              style: { border: '1px solid ' + C.line, background: 'transparent', color: C.dim, borderRadius: 5, padding: '2px 8px', fontSize: 10.5, cursor: 'pointer' }
            }, t('全部开启')),
            h('button', {
              type: 'button',
              onClick: function () { setPrefsBatch(function (next) { next.cardOrder = ALL_CARD_ORDER.slice(); }); },
              style: { border: '1px solid ' + C.line, background: 'transparent', color: C.dim, borderRadius: 5, padding: '2px 8px', fontSize: 10.5, cursor: 'pointer' }
            }, t('恢复默认顺序'))
          )
        ),
        h('div', { style: { display: 'grid', gap: 5 } },
          order.map(function (id, idx) {
            var m = metaFor(id);
            var on = isCardVisible(prefs, id);
            var isOver = overId === id && dragId && dragId !== id;
            return h('div', {
              key: id,
              draggable: true,
              onDragStart: function (e) {
                setDragId(id);
                if (e && e.dataTransfer) {
                  e.dataTransfer.effectAllowed = 'move';
                  try { e.dataTransfer.setData('text/plain', id); } catch (err) { /* noop */ }
                }
              },
              onDragOver: function (e) {
                if (e && e.preventDefault) e.preventDefault();
                if (overId !== id) setOverId(id);
              },
              onDrop: function (e) {
                if (e && e.preventDefault) e.preventDefault();
                var src = dragId || (e && e.dataTransfer ? e.dataTransfer.getData('text/plain') : '');
                moveOrder(src, id);
                setDragId('');
                setOverId('');
              },
              onDragEnd: function () { setDragId(''); setOverId(''); },
              style: {
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '6px 9px', borderRadius: 7,
                border: '1px solid ' + (isOver ? C.accent : C.line),
                background: dragId === id ? C.soft : C.bg,
                opacity: on ? 1 : 0.55,
                cursor: 'grab'
              }
            },
              h('span', { title: t('拖动调整顺序'), style: { color: C.faint, fontSize: 12, letterSpacing: -1, userSelect: 'none', flex: 'none' } }, '⋮⋮'),
              Dot({ color: m.color, size: 7, gap: 0 }),
              h('span', { style: { fontSize: 12, fontWeight: 500, color: C.text, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                m.label),
              h('span', { style: { fontSize: 9.5, padding: '1px 6px', borderRadius: 999, background: C.soft, color: C.dim, flex: 'none' } }, m.tag),
              h('span', { style: { fontSize: 9.5, color: m.active ? C.green : C.faint, width: 40, textAlign: 'right', flex: 'none' } },
                m.active ? t('已连接') : t('未配置')),
              h('button', {
                type: 'button',
                disabled: idx === 0,
                onClick: function () { stepOrder(id, -1); },
                title: t('上移'),
                style: {
                  border: '1px solid ' + C.line, background: 'transparent', color: idx === 0 ? C.faint : C.dim,
                  borderRadius: 4, width: 20, height: 20, padding: 0, fontSize: 10, cursor: idx === 0 ? 'default' : 'pointer'
                }
              }, '↑'),
              h('button', {
                type: 'button',
                disabled: idx === order.length - 1,
                onClick: function () { stepOrder(id, 1); },
                title: t('下移'),
                style: {
                  border: '1px solid ' + C.line, background: 'transparent', color: idx === order.length - 1 ? C.faint : C.dim,
                  borderRadius: 4, width: 20, height: 20, padding: 0, fontSize: 10, cursor: idx === order.length - 1 ? 'default' : 'pointer'
                }
              }, '↓'),
              Switch({ on: on, onClick: function () { toggleCard(id); } })
            );
          })
        )
      );
    }

    function SettingsEntry(props) {
      var prefs = PREFS;
      var tabPair = React.useState(props.initialTab || 'sidebar');
      var stab = tabPair[0], setStab = tabPair[1];
      var enabled = 0;
      SECTION_META.forEach(function (meta) { if (prefs.sections[meta.id]) enabled += 1; });
      var stabs = [
        { id: 'sidebar', label: t('侧栏与提醒') },
        { id: 'integrations', label: t('密钥与推送') },
        { id: 'sections', label: t('页面区块') + ' (' + enabled + '/' + SECTION_META.length + ')' },
        { id: 'general', label: t('界面与数据') }
      ];
      return h('div', {
        style: { height: '100%', overflowY: 'auto', overflowX: 'hidden', boxSizing: 'border-box', color: C.text, fontSize: 13 }
      },
        Styles(),
        h('div', { style: { maxWidth: 780, margin: '0 auto', padding: '24px 26px 44px', boxSizing: 'border-box' } },
          h('div', {
            style: { display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 14, borderBottom: '1px solid ' + C.line }
          },
            h('button', {
              type: 'button',
              onClick: props.onBack,
              title: t('返回积分面板'),
              style: {
                border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
                borderRadius: 6, width: 26, height: 26, padding: 0, margin: 0,
                boxSizing: 'border-box', cursor: 'pointer', fontSize: 13, lineHeight: 1, flex: 'none'
              }
            }, '‹'),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { fontSize: 20, fontWeight: 650, letterSpacing: -0.2, lineHeight: '24px' } }, t('显示设置')),
              h('div', { style: { fontSize: 11, color: C.faint, marginTop: 2 } }, t('只影响这台机器上的这一套面板，改动立刻生效并存进浏览器本地。'))
            )
          ),
          h('div', {
            style: {
              display: 'flex', gap: 2, padding: 3, borderRadius: R.pill,
              background: C.soft, overflowX: 'auto', marginTop: 14
            }
          }, stabs.map(function (tb) {
            var on = tb.id === stab;
            return h('button', {
              key: tb.id, type: 'button',
              onClick: function () { setStab(tb.id); },
              style: {
                border: 'none', cursor: 'pointer', flex: 'none',
                padding: '5px 12px', borderRadius: R.pill,
                fontSize: 11.5, fontWeight: on ? 600 : 400,
                color: on ? C.text : C.dim,
                background: on ? C.bg : 'transparent',
                boxShadow: on ? '0 1px 2px rgba(0,0,0,0.10)' : 'none',
                whiteSpace: 'nowrap'
              }
            }, tb.label);
          })),
          stab === 'sidebar' ? h(React.Fragment, null,
            Section({
              eyebrow: t('显示'),
              title: t('侧栏卡片'),
              extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('不打开页面时能看到的全部信息')),
              children: h('div', null,
                SettingsRow({
                  label: t('在侧栏显示这一块'),
                  hint: t('关掉后侧边栏底部不再占位置；面板仍可从插件页或快捷键打开'),
                  children: Switch({
                    on: prefs.mini.hidden !== true,
                    onClick: function () { setPref(['mini', 'hidden'], prefs.mini.hidden !== true); }
                  })
                }),
                SettingsRow({
                  label: t('侧栏版式'),
                  hint: t('三种版式用同一份数据，只是排法不同；下面每项都能单独关掉'),
                  children: ChoiceRow({
                    value: prefs.mini.layout,
                    options: [
                      { value: 'focus', label: t('焦点') },
                      { value: 'list', label: t('清单') },
                      { value: 'grid', label: t('网格') }
                    ],
                    onPick: function (value) { setPref(['mini', 'layout'], value); }
                  })
                }),
                SettingsRow({
                  label: t('侧栏到期提醒条数'),
                  hint: t('0 = 关闭到期提醒；1–3 会在焦点卡片后展示更多近期到期行'),
                  children: ChoiceRow({
                    value: prefs.mini.soon === false ? 0 : (Number(prefs.mini.rows) || 0),
                    options: [
                      { value: 0, label: t('0（关闭）') },
                      { value: 1, label: '1' },
                      { value: 2, label: '2' },
                      { value: 3, label: '3' }
                    ],
                    onPick: function (value) {
                      setPrefsBatch(function (next) {
                        next.mini.rows = value;
                        next.mini.soon = value > 0;
                      });
                    }
                  })
                }),
                MINI_META.map(function (meta) {
                  return SettingsRow({
                    key: meta.id,
                    label: meta.label,
                    children: Switch({
                      on: prefs.mini[meta.id],
                      onClick: function () { setPref(['mini', meta.id], !prefs.mini[meta.id]); }
                    })
                  });
                }),
                SettingsRow({
                  label: t('侧栏显示平台'),
                  hint: t('关掉的平台不出现在左边侧栏（含积分、额度与 API 余额）'),
                  children: h('div', { style: { display: 'grid', gap: 8, justifyItems: 'end', maxWidth: 470 } },
                    h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center' } },
                      ['wb', 'tr', 'mm', 'qd', 'db', 'cx', 'ms'].map(function (id) {
                        var pm = PLATFORM[id];
                        if (!pm) return null;
                        return h('span', { key: id, style: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, color: C.dim } },
                          PlatformIcon({ id: id, size: 12, gap: 2 }),
                          h('span', null, pm.short || pm.label),
                          Switch({ on: isCardVisible(prefs, id), onClick: function () { togglePlatformVisible(id); } })
                        );
                      })
                    ),
                    h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center' } },
                      ['siliconflow', 'deepseek', 'zhipu', 'moonshot', 'xiaomi', 'openrouter', 'grok', 'aliyun', 'volcengine', 'baidu'].map(function (id) {
                        var vm = VENDOR_META[id];
                        if (!vm) return null;
                        return h('span', { key: id, style: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, color: C.dim } },
                          Dot({ color: vm.color, size: 6, gap: 0 }),
                          h('span', null, vm.short || vm.label),
                          Switch({ on: isCardVisible(prefs, id), onClick: function () { togglePlatformVisible(id); } })
                        );
                      })
                    ),
                    h('button', {
                      type: 'button',
                      onClick: function () { setStab('sections'); },
                      style: { border: '1px solid ' + C.line, background: 'transparent', color: C.accent, borderRadius: 5, padding: '2px 8px', fontSize: 10, cursor: 'pointer' }
                    }, t('全部平台开关与拖拽排序 ›'))
                  )
                })
              )
            }),
            Section({
              eyebrow: t('提醒'),
              title: t('临期档位'),
              extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('决定多少天算「快到期」')),
              children: SettingsRow({
                label: t('颜色分档'),
                hint: t('紧 3/7/30 · 标准 7/30/90 · 宽 14/60/180 天'),
                children: h(ThresholdPicker, { onChange: function () { } })
              })
            })
          ) : null,
          stab === 'integrations' ? h(React.Fragment, null,
            Section({
              eyebrow: t('集成'),
              title: t('API 密钥余额'),
              extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('密钥只存本机，不写仓库')),
              children: h(KeyManager)
            }),
            Section({
              eyebrow: t('集成'),
              title: t('IM 推送'),
              extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('把摘要推到群里')),
              children: h(NotifyConfig, { notify: props.notify, buildText: props.buildText })
            })
          ) : null,
          stab === 'sections' ? h(React.Fragment, null,
            Section({
              eyebrow: t('平台'),
              title: t('平台显示与卡片排序'),
              extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('支持拖拽调整顺序')),
              children: h(PlatformOrderEditor, { prefs: prefs, data: props.data })
            }),
            Section({
              eyebrow: t('显示'),
              title: t('增强功能与快捷组件'),
              extra: h('span', { style: { fontSize: 10, color: C.faint } },
                FEATURE_META.filter(function (f) { return (prefs[f.prefGroup] && prefs[f.prefGroup][f.id] !== false); }).length + ' / ' + FEATURE_META.length + t(' 个已显示')),
              children: h('div', { style: { display: 'grid', gap: 2 } },
                FEATURE_META.map(function (f) {
                  var on = !(prefs[f.prefGroup] && prefs[f.prefGroup][f.id] === false);
                  return SettingsRow({
                    key: 'feat-' + f.id,
                    label: f.label,
                    hint: f.hint,
                    children: Switch({
                      on: on,
                      onClick: function () { setPref([f.prefGroup, f.id], !on); }
                    })
                  });
                })
              )
            }),
            Section({
            eyebrow: t('显示'),
            title: t('页面区块'),
            extra: h('span', { style: { fontSize: 10, color: C.faint } }, enabled + ' / ' + SECTION_META.length + t(' 个已显示')),
            children: h('div', { style: { display: 'grid', gap: 16 } },
              [
                { id: 'overview', label: t('总览') },
                { id: 'subscriptions', label: t('订阅与额度') },
                { id: 'balances', label: t('余额与到期') },
                { id: 'usage', label: t('用量与消耗') },
                { id: 'accounts', label: t('账号与密钥') }
              ].map(function (grp) {
                var rows = SECTION_META.filter(function (m) { return m.group === grp.id; });
                if (!rows.length) return null;
                var onCount = rows.filter(function (m) { return sectionMetaOn(prefs, m); }).length;
                var allOn = onCount === rows.length;
                return h('div', { key: grp.id },
                  h('div', {
                    style: {
                      display: 'flex', alignItems: 'center', gap: 8,
                      paddingBottom: 6, marginBottom: 2, borderBottom: '1px solid ' + C.line
                    }
                  },
                    h('span', { style: { fontSize: 11, fontWeight: 600, letterSpacing: 0.3, color: C.text } }, grp.label),
                    h('span', { style: { fontSize: 10, color: C.faint, fontVariantNumeric: 'tabular-nums' } }, onCount + ' / ' + rows.length),
                    h('span', { style: { flex: 1 } }),
                    h('button', {
                      type: 'button',
                      onClick: function () {
                        setPrefsBatch(function (next) {
                          rows.forEach(function (m) { setSectionMetaOn(next, m, !allOn); });
                        });
                      },
                      style: {
                        border: 'none', background: 'transparent', color: C.dim,
                        fontSize: 10, cursor: 'pointer', padding: '1px 4px', borderRadius: R.sm
                      }
                    }, allOn ? t('全部关闭') : t('全部开启'))
                  ),
                  h('div', { style: { display: 'grid', gap: 2 } }, rows.map(function (m) {
                    return SettingsRow({
                      key: m.id,
                      label: m.label,
                      hint: m.hint,
                      children: Switch({
                        on: sectionMetaOn(prefs, m),
                        onClick: function () {
                          setPrefsBatch(function (next) { setSectionMetaOn(next, m, !sectionMetaOn(prefs, m)); });
                        }
                      })
                    });
                  }))
                );
              })
            )
          })) : null,
          stab === 'general' ? h(React.Fragment, null,
            Section({
              eyebrow: t('其它'),
              title: t('语言'),
              extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('界面文案')),
              children: SettingsRow({
                label: t('显示语言'),
                hint: t('切换后整页立即重绘，设置存在本机。'),
                children: ChoiceRow({
                  value: prefs.lang,
                  options: [{ value: 'zh', label: '中文' }, { value: 'en', label: 'English' }],
                  onPick: function (value) { setLang(value); }
                })
              })
            }),
            Section({
              title: t('界面密度'),
              extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('行距与留白，只影响这一页')),
              children: SettingsRow({
                label: t('密度'),
                hint: t('紧凑：一屏多看几行；舒适：保持原来的留白'),
                children: h(ChoiceRow, {
                  value: prefs.density === 'compact' ? 'compact' : 'comfort',
                  options: [{ value: 'comfort', label: t('舒适') }, { value: 'compact', label: t('紧凑') }],
                  onPick: function (v) { setPref('density', v); }
                })
              })
            }),
            Section({
              eyebrow: t('数据'),
              title: t('刷新频率'),
              extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('每次刷新要打一次上游')),
              children: SettingsRow({
                label: t('面板开着时的轮询间隔'),
                hint: t('标签页在后台时不轮询；读取失败会按间隔翻倍退避，最长 10 分钟。'),
                children: ChoiceRow({
                  value: prefs.refreshMs,
                  options: REFRESH_CHOICES.map(function (c) { return { value: c.ms, label: c.label }; }),
                  onPick: function (value) { setPref(['refreshMs'], value); }
                })
              })
            }),
            h('div', { style: { marginTop: 14, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
              h('button', {
                type: 'button',
                onClick: exportPrefs,
                title: t('把当前设置存成 JSON 文件'),
                style: { border: '1px solid ' + C.line, background: 'transparent', color: C.dim, borderRadius: 6, padding: '5px 12px', fontSize: 11, cursor: 'pointer' }
              }, t('导出设置')),
              h('label', {
                title: t('从 JSON 文件恢复设置'),
                style: { border: '1px solid ' + C.line, color: C.dim, borderRadius: 6, padding: '5px 12px', fontSize: 11, cursor: 'pointer', display: 'inline-block' }
              }, t('导入设置'),
                h('input', {
                  type: 'file', accept: 'application/json,.json',
                  style: { display: 'none' },
                  onChange: function (e) { importPrefs(e.target.files && e.target.files[0]); e.target.value = ''; }
                })
              )
            )
          ) : null,
          h('div', { style: { marginTop: 22, display: 'flex', gap: 8 } },
            h('button', {
              type: 'button',
              onClick: function () {
                try { window.localStorage.removeItem(PREFS_KEY); } catch (e) { /* private mode */ }
                savePrefs(clonePrefs(null));
                setLang('zh');
              },
              style: {
                border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
                borderRadius: 6, padding: '5px 12px', fontSize: 11, cursor: 'pointer'
              }
            }, t('恢复默认')),
            h('button', {
              type: 'button',
              onClick: props.onBack,
              style: {
                border: '1px solid ' + C.accent, background: 'transparent', color: C.accent,
                borderRadius: 6, padding: '5px 12px', fontSize: 11, cursor: 'pointer'
              }
            }, t('看效果'))
          ),
          h('div', { style: { marginTop: 20, fontSize: 10, color: C.faint, lineHeight: '16px' } },
            t('设置存在浏览器的 localStorage 里（键 ') + PREFS_KEY + t('），不上传、不写磁盘。换浏览器或清缓存后会回到默认。')
          )
        )
      );
    }

    /* The panel grew to 13 blocks in one long scroll; readers lost the thread.
       Four zones keep the same blocks (and the same per-block switches) but show
       one zone at a time: overview answers "am I OK", balances is the detail
       workbench, usage explains the burn, accounts holds the rarely-opened
       credentials. The active zone is remembered in localStorage, not in
       PREFS, so the settings export format stays untouched. */
    /**
     * 订阅与额度：把七家平台的订阅/套餐/到期/刷新收在一张独立页签里。
     * 每家一张带线框的小卡，最近的时间点提到第一行并按紧急程度着色，
     * 一眼就能看出「哪家快到期、哪家要刷新、哪家没订阅、哪家没读上来」。
     */
    /* One row per platform: plan, quota, and the next deadline. Pulled out of
       the tab so the overview short list and the subscription tab read the same
       numbers instead of each keeping its own copy of the rules. */
    function subscriptionRows(data) {
      data = data || {};
      /* 一张卡只报一个「余额」。
         以前这里报的是「周期额度」，而「余额与到期」报的是「全部余额」：
         WorkBuddy 有 7,874 积分、其中 500 是每月刷新的体验额度，于是两个页签
         各显示 500 和 7,875，字号一样大，读者只能怀疑其中一个算错了。
         现在统一：大字＝这个平台能花的全部积分（与账本、侧栏同源），
         下面单独一行说明「其中周期额度 500/500 · 12/1 刷新」，
         周期性因此仍在，但不再是第二个总数。 */
      function mk(id, o) {
        o = o || {};
        var exp = typeof o.expMs === 'number' ? o.expMs : null;
        var reset = typeof o.resetMs === 'number' ? o.resetMs : null;
        var deadline = exp !== null ? exp : reset;
        var kind = exp !== null ? 'expiry' : (reset !== null ? 'reset' : null);
        var days = deadline !== null ? daysLeft(deadline) : null;
        var cycle = (o.cycleRemain !== null && o.cycleRemain !== undefined && (o.cycleSize > 0 || o.cycleRemain > 0))
          ? {
            remain: o.cycleRemain,
            size: o.cycleSize || null,
            resetMs: typeof o.cycleResetMs === 'number' ? o.cycleResetMs : null,
            expiresAtMs: typeof o.cycleExpiresAtMs === 'number' ? o.cycleExpiresAtMs : null,
            label: o.cycleLabel || t('周期额度')
          }
          : null;
        return {
          id: id, plan: o.plan || null,
          /* total 是这个平台的完整余额；remain 保留为订阅口径，仅供自检。 */
          total: (typeof o.total === 'number' && isFinite(o.total)) ? o.total : (typeof o.remain === 'number' ? o.remain : null),
          remain: o.remain, size: o.size, cycle: cycle,
          remainText: o.remainText || null, expMs: exp, resetMs: reset,
          /* 单位跟着行一起走。以前只有卡片渲染端自己按 id 猜（ms = 魔粒，
             其余 = 积分，Codex 有美元就空着），同一行在速览、账本、图标提示
             三处各猜一次，改一处就会有一处说错。 */
          unit: o.unit !== undefined ? o.unit : null,
          deadline: deadline, kind: kind, days: days,
          soon: !!(days !== null && days >= 0 && days <= ACTIVE.l7),
          missing: !!o.missing, none: !!o.none, plain: !!o.plain, note: o.note || null
        };
      }
      function packStats(list, remainKey, expKey) {
        var nearest = null;
        var sizeSum = 0;
        var count = 0;
        var remainSum = 0;
        (list || []).forEach(function (item) {
          if (!item) return;
          var rem = Number(item[remainKey]) || 0;
          if (!(rem > 0)) return;
          count += 1;
          remainSum += rem;
          sizeSum += Number(item.size) || rem;
          var exp = typeof item[expKey] === 'number' ? item[expKey] : null;
          if (exp !== null && (nearest === null || exp < nearest)) nearest = exp;
        });
        return { nearest: nearest, size: sizeSum, count: count, remain: remainSum };
      }
      var rows = [];
      /* WorkBuddy：大字给全部积分，周期额度单独一行 */
      var wb = data.wb;
      if (wb && wb.status && wb.status !== 'signed-out' && wb.status !== 'failed') {
        var ws = wb.subscription || null;
        var wbSt = packStats(wb.packages, 'remain', 'expiresAtMs');
        var wbTotal = Number(wb.total) > 0 ? Number(wb.total) : wbSt.remain;
        rows.push(mk('wb', {
          unit: t('积分'),
          plan: ws ? ws.label : (wbSt.count > 0 ? wbSt.count + t(' 个有效包') : null),
          total: wbTotal,
          remain: ws ? ws.remain : null,
          size: ws ? ws.size : null,
          cycleRemain: ws ? ws.remain : null,
          cycleSize: ws ? ws.size : null,
          cycleResetMs: ws ? ws.resetAtMs : null,
          cycleLabel: ws ? ws.label : null,
          resetMs: ws ? ws.resetAtMs : null,
          expMs: wbSt.nearest,
          none: !ws && !(wbTotal > 0)
        }));
      } else rows.push(mk('wb', { missing: true }));
      /* Trae：只有一次性积分包，没有周期额度，大字就是全部余额 */
      var tr = data.tr;
      if (tr && tr.status && tr.status !== 'signed-out' && tr.status !== 'failed') {
        var trSt = packStats(tr.accounts, 'remain', 'expiresAtMs');
        rows.push(mk('tr', {
          unit: t('积分'),
          plan: tr.plan || (tr.hasPlan ? t('订阅套餐') : (trSt.count > 0 ? trSt.count + t(' 个有效包') : null)),
          total: Number(tr.total) > 0 ? Number(tr.total) : trSt.remain,
          size: trSt.size > tr.total ? trSt.size : null,
          expMs: trSt.nearest,
          none: !tr.hasPlan && !(Number(tr.total) > 0)
        }));
      } else rows.push(mk('tr', { missing: true }));
      /* MiniMax：批次本身就是会过期的余额，没有独立周期额度 */
      var mm = data.mm;
      if (mm && mm.status && mm.status !== 'signed-out' && mm.status !== 'failed') {
        var mp = mm.plan || null;
        var mmSt = packStats(mm.lots, 'amount', 'expiresAtMs');
        rows.push(mk('mm', {
          unit: t('积分'),
          plan: (mp && mp.tier) ? (t('套餐：') + mp.tier) : (mmSt.count > 0 ? mmSt.count + t(' 批积分') : null),
          total: Number(mm.total) > 0 ? Number(mm.total) : mmSt.remain,
          expMs: (mp && mp.expiresAtMs) || mm.expiresAtMs || mmSt.nearest,
          none: !(mp && mp.active) && !(Number(mm.total) > 0)
        }));
      } else rows.push(mk('mm', { missing: true }));
      /* Qoder：大字给全部余额（含加油包）；基础订阅配额作为周期额度单独一行，
         且只在该配额还有余额时才提——用尽的配额挂在下面只会让人以为还能刷。 */
      var qd = data.qd;
      if (qd && qd.status && qd.status !== 'signed-out' && qd.status !== 'failed') {
        var qs = qd.subscription || null;
        var qdSt = packStats(qd.packages, 'remain', 'expiresAtMs');
        var qdTotal = Number(qd.total) > 0 ? Number(qd.total) : qdSt.remain;
        rows.push(mk('qd', {
          unit: t('积分'),
          plan: qs ? qs.label : (qdSt.count > 0 ? qdSt.count + t(' 个有效包') : null),
          total: qdTotal,
          remain: qs ? qs.remain : null,
          size: qs ? qs.size : null,
          cycleRemain: (qs && qs.remain > 0) ? qs.remain : null,
          cycleSize: qs ? qs.size : null,
          cycleExpiresAtMs: qs ? qs.expiresAtMs : null,
          cycleLabel: qs ? qs.label : null,
          expMs: qdSt.nearest,
          none: !qs && !(qdTotal > 0)
        }));
      } else rows.push(mk('qd', { missing: true }));
      /* 豆包：套餐 + 赠送都是能花的积分，大字给合计；套餐那部分标为周期额度 */
      var db = data.db;
      if (db && db.status === 'ok') {
        var ds = db.subscription || null;
        var dbTotal = 0;
        (Array.isArray(db.windows) ? db.windows : []).forEach(function (w) {
          dbTotal += Number(w && w.remain) || 0;
        });
        rows.push(mk('db', {
          unit: t('积分'),
          plan: db.plan || null,
          total: dbTotal,
          remain: ds ? ds.remain : null,
          size: ds ? ds.size : null,
          cycleRemain: ds ? ds.remain : null,
          cycleSize: ds ? ds.size : null,
          cycleResetMs: ds ? ds.resetAtMs : null,
          cycleLabel: t('套餐额度'),
          resetMs: ds ? ds.resetAtMs : null,
          none: !ds && !(dbTotal > 0)
        }));
      } else rows.push(mk('db', { missing: true }));
      /* Codex：限速窗口刷新 + 积分余额（美元，单独注明） */
      var cx = data.cx;
      if (cx && cx.status === 'ok') {
        var cxReset = null;
        (cx.windows || []).forEach(function (w) {
          if (w && w.resetsAtMs && (cxReset === null || w.resetsAtMs < cxReset)) cxReset = w.resetsAtMs;
        });
        var cash = (cx.creditsBalance !== null && cx.creditsBalance !== undefined)
          ? '$ ' + fmtPrecise(cx.creditsBalance) : null;
        rows.push(mk('cx', { plan: cx.plan || t('订阅套餐'), resetMs: cxReset,
          expMs: cx.creditsExpiresAtMs || null, remainText: cash, unit: cash ? t('美元余额') : t('积分') }));
      } else rows.push(mk('cx', { missing: true }));
      /* 魔搭：每天重置的魔粒，不是订阅但仍在这里给个入口。
         以前 balance 为 null 也照样出一张「0 魔粒」的卡——读不到和真的是零是
         两件事，读不到就该走 missing 那条（带配置入口）。 */
      var ms = data.ms;
      if (ms && ms.status === 'ok' && typeof ms.balance === 'number') {
        rows.push(mk('ms', {
          /* plan 只说它是哪种额度；「每天重置」在 deadline 一栏已经说了，
             note 再写一遍就是三行同一句话。 */
          plan: t('每日免费额度'),
          remainText: ms.maxBudget ? (fmtAmount(ms.balance) + ' / ' + fmtAmount(ms.maxBudget)) : fmtAmount(ms.balance),
          unit: t('魔粒'),
          plain: true
        }));
      } else rows.push(mk('ms', { missing: true }));

      /* 紧急的排前面，没读上来的排后面 */
      rows.sort(function (a, b) {
        if (a.soon !== b.soon) return a.soon ? -1 : 1;
        if (a.missing !== b.missing) return a.missing ? 1 : -1;
        if (a.deadline === null && b.deadline !== null) return 1;
        if (a.deadline !== null && b.deadline === null) return -1;
        if (a.deadline !== null && b.deadline !== null) return a.deadline - b.deadline;
        return 0;
      });
      return rows;
    }

    function quotaTooltipText(r, data) {
      var meta = PLATFORM[r.id];
      var name = meta ? meta.label : r.id;
      if (r.missing) return name + ' · ' + t('待连接');
      var parts = [name];
      if (r.id === 'tr' && data && data.tr) {
        var tr = data.tr;
        var avail = (typeof tr.generalAvailable === 'number' && !isNaN(tr.generalAvailable)) ? tr.generalAvailable : tr.total;
        parts.push(t('可用通用积分') + ' ' + fmtCredits(avail || 0));
        if (tr.grantedTotal > 0 && tr.grantedTotal !== avail) parts.push(t('总授信额度') + ' ' + fmtAmount(tr.grantedTotal));
        if (tr.consumed > 0) parts.push(t('已消耗 ') + fmtCredits(tr.consumed));
        var activeAcc = Array.isArray(tr.accounts) ? tr.accounts.filter(function (a) {
          return a && (!a.expiresAtMs || a.expiresAtMs > Date.now());
        }) : [];
        if (activeAcc.length) parts.push(activeAcc.length + t(' 个有效积分包'));
      } else {
        var q = r.remainText || ((r.total !== null && r.total !== undefined) ? fmtAmount(r.total) : '');
        if (q) parts.push(q);
        if (r.cycle) {
          parts.push(t('其中周期额度 ') + fmtAmount(r.cycle.remain)
            + (r.cycle.size ? '/' + fmtAmount(r.cycle.size) : ''));
        }
        if (r.plan) parts.push(r.plan);
      }
      if (r.deadline) parts.push((r.kind === 'expiry' ? t('最近到期 ') : t('下次刷新 ')) + fmtDate(r.deadline));
      parts.push(t('点击展开详情'));
      return parts.join(' · ');
    }

    function vendorHoverTip(k, b, vm) {
      var parts = [(k && k.label) || (vm && vm.label) || ''];
      if (k && k.error) {
        parts.push(k.error);
      } else if (b) {
        var amt = b.currency === 'PCT'
          ? (t('余 ') + Math.round(b.amount) + '%')
          : (b.statusText || fmtMoney(b.amount, b.currency || (k && k.currency)));
        if (amt) parts.push(amt);
        if (b.planName) parts.push(b.planName);
        if (Array.isArray(b.packages) && b.packages.length) parts.push(b.packages.length + t(' 个资源包'));
        if (b.renewAt) parts.push(t('到期续费：') + b.renewAt);
      }
      parts.push(t('点击展开详情'));
      return parts.filter(Boolean).join(' · ');
    }

    function renderQuotaDetailBox(r, data) {
      if (!r || r.missing || !data) return null;
      var src = data[r.id];
      if (!src) return null;
      var nowMs = Date.now();
      var rows = [];
      function pushKV(label, val, accent) {
        rows.push(h('div', {
          key: 'kv-' + rows.length,
          style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: 10.5 }
        },
          h('span', { style: { color: C.dim } }, label),
          h('span', { style: { color: accent || C.text, fontWeight: 600, fontVariantNumeric: 'tabular-nums' } }, val)));
      }
      if (r.id === 'tr') {
        var avail = (typeof src.generalAvailable === 'number' && !isNaN(src.generalAvailable)) ? src.generalAvailable : src.total;
        pushKV(t('可用通用积分'), fmtCredits(avail || 0), C.accent);
        if (src.grantedTotal > 0) pushKV(t('总授信额度'), fmtAmount(src.grantedTotal));
        if (src.consumed > 0) pushKV(t('已消耗积分'), fmtCredits(src.consumed));
        if (src.workAvailable > 0) pushKV(t('Work 专项'), fmtCredits(src.workAvailable));
        var trAcc = Array.isArray(src.accounts) ? src.accounts.filter(function (a) {
          return a && (!a.expiresAtMs || a.expiresAtMs > nowMs);
        }) : [];
        trAcc.forEach(function (a, i) {
          var sz = a.size || a.total;
          var sub = fmtCredits(a.remain) + (sz ? ' / ' + fmtAmount(sz) : '') + ' · ' + (a.expiresAtMs ? fmtDate(a.expiresAtMs) : t('长期有效'));
          pushKV(a.desc || a.name || (t('积分包 ') + (i + 1)), sub);
        });
      } else if (r.id === 'wb' || r.id === 'qd') {
        var subObj = src.subscription;
        if (subObj) {
          pushKV(subObj.label || t('订阅周期'),
            fmtAmount(subObj.remain) + (subObj.size ? ' / ' + fmtAmount(subObj.size) : '') +
            (subObj.resetAtMs ? ' · ' + fmtDate(subObj.resetAtMs) : (subObj.expiresAtMs ? ' · ' + fmtDate(subObj.expiresAtMs) : '')));
        }
        var pkgs = Array.isArray(src.packages) ? src.packages.filter(function (p) {
          return p && (!p.expiresAtMs || p.expiresAtMs > nowMs);
        }) : [];
        pkgs.forEach(function (p, i) {
          var pkgSize = p.size || p.total;
          pushKV(p.name || (t('积分包 ') + (i + 1)),
            fmtAmount(p.remain) + (pkgSize ? ' / ' + fmtAmount(pkgSize) : '') + ' · ' + (p.expiresAtMs ? fmtDate(p.expiresAtMs) : (r.id === 'qd' ? t('未知到期') : t('长期有效'))));
        });
      } else if (r.id === 'mm') {
        if (src.plan && (src.plan.tier || src.plan.active)) {
          pushKV(src.plan.tier || t('订阅套餐'),
            src.plan.expiresAtMs ? fmtDate(src.plan.expiresAtMs) : t('长期有效'));
        }
        var lots = Array.isArray(src.lots) ? src.lots.filter(function (l) {
          return l && (!l.expiresAtMs || l.expiresAtMs > nowMs);
        }) : [];
        lots.forEach(function (l, i) {
          /* The connector sends {amount, expiresAtMs} only, so a lot has no name
             of its own. The one lot that is not a real batch is the remainder the
             platform did not itemise - calling it "批次 6 · 长期" would present a
             reconciliation entry as a credit grant. */
          pushKV(l.unlisted ? t('平台未单列的余额') : (l.name || (t('批次 ') + (i + 1))),
            fmtAmount(l.amount) + ' · ' + (l.expiresAtMs ? fmtDate(l.expiresAtMs) : t('无到期日')));
        });
      } else if (r.id === 'db') {
        return DoubaoQuota({ db: src });
      } else if (r.id === 'cx') {
        return CodexQuota({ cx: src });
      } else if (r.id === 'ms') {
        return ModelScopeQuota({ ms: src });
      }
      if (!rows.length) {
        pushKV(t('当前余额'), r.remainText || ((r.total !== null && r.total !== undefined) ? fmtAmount(r.total) : '—'));
      }
      if (r.cycle) {
        pushKV(r.cycle.label || t('周期额度'),
          fmtAmount(r.cycle.remain) + (r.cycle.size ? ' / ' + fmtAmount(r.cycle.size) : '')
            + (r.cycle.resetMs ? ' · ' + (resetLabel(r.cycle.resetMs) || t('按月刷新'))
              : (r.cycle.expiresAtMs ? ' · ' + fmtDate(r.cycle.expiresAtMs) + t(' 刷新') : '')));
      }
      return h('div', { style: { display: 'grid', gap: 5 } }, rows);
    }

    function SubscriptionOverview(props) {
      var data = props.data || {};
      var rows = quotaGlanceRows(subscriptionRows(data));
      var detPair = React.useState('');
      var detailId = detPair[0], setDetailId = detPair[1];
      var copiedPair = React.useState('');
      var copiedPkg = copiedPair[0], setCopiedPkg = copiedPair[1];
      var quickPair = React.useState('');
      var quickVendor = quickPair[0], setQuickVendor = quickPair[1];
      var qKeyPair = React.useState('');
      var qKey = qKeyPair[0], setQKey = qKeyPair[1];
      var qSecPair = React.useState('');
      var qSec = qSecPair[0], setQSec = qSecPair[1];
      var qLabelPair = React.useState('');
      var qLabel = qLabelPair[0], setQLabel = qLabelPair[1];
      var qMsgPair = React.useState(null);
      var qMsg = qMsgPair[0], setQMsg = qMsgPair[1];
      var qBusyPair = React.useState(false);
      var qBusy = qBusyPair[0], setQBusy = qBusyPair[1];
      var unconnPair = React.useState(false);
      var showUnconnected = unconnPair[0], setShowUnconnected = unconnPair[1];
      var srcStatus = data.sourceStatus || {};
      var SOURCE_GUIDES = {
        wb: { pkg: 'dsh-connect-workbuddy' },
        tr: { pkg: 'dsh-connect-trae' },
        mm: { pkg: 'dsh-connect-minimaxcode' },
        qd: { pkg: 'dsh-connect-qoder' },
        db: { pkg: 'dsh-connect-doubao' },
        cx: { pkg: 'codex-subscription' },
        ms: { env: 'MODELSCOPE_API_KEY', url: 'https://modelscope.cn/my/myaccesstoken' }
      };
      var rowsById = {};
      rows.forEach(function (r) { rowsById[r.id] = r; });
      var keysByVendor = {};
      if (Array.isArray(data.keys)) {
        data.keys.forEach(function (k) {
          if (!k || !k.vendor) return;
          if (!keysByVendor[k.vendor]) keysByVendor[k.vendor] = [];
          keysByVendor[k.vendor].push(k);
        });
      }
      var zhipuKeys = keysByVendor.zhipu ? keysByVendor.zhipu.filter(function (k) {
        return k && k.balance && Array.isArray(k.balance.windows) && k.balance.windows.length;
      }) : [];

      function openQuick(vId) {
        if (quickVendor === vId) { setQuickVendor(''); return; }
        setQuickVendor(vId);
        setQKey('');
        setQSec('');
        setQLabel('');
        setQMsg(null);
      }

      function runQuick(action, vId) {
        var vm = VENDOR_META[vId] || {};
        var needSec = vm.authType === 'aksk' || vm.authType === 'teamkey';
        if (!qKey.trim()) { setQMsg({ tone: C.orange, text: t('先填密钥') }); return; }
        if (needSec && !qSec.trim()) {
          setQMsg({ tone: C.orange, text: t('请填写 ') + (vm.secretLabel || 'Secret') });
          return;
        }
        var acc = { vendor: vId, key: qKey.trim(), label: qLabel.trim() || undefined };
        if (needSec) acc.secret = qSec.trim();
        setQBusy(true);
        postJson(KEYS_API, { action: action, account: acc }).then(function (res) {
          setQBusy(false);
          if (action === 'test') {
            if (!res.ok || (res.body && res.body.status !== 'ok')) {
              setQMsg({ tone: C.orange, text: (res.body && res.body.error) || t('测试失败') });
              return;
            }
            var acct = res.body.account || {};
            var b = acct.balance;
            var preview = b ? (b.currency === 'PCT' ? (t('余 ') + Math.round(b.amount) + '%') : fmtMoney(b.amount, b.currency)) : 'OK';
            setQMsg({ tone: C.green, text: t('测试通过：') + preview + (b && b.note ? ' · ' + b.note : '') });
            return;
          }
          if (!res.ok) {
            setQMsg({ tone: C.orange, text: (res.body && res.body.error) || t('保存失败') });
            return;
          }
          setQMsg({ tone: C.green, text: t('已保存，正在刷新…') });
          setQKey('');
          setQSec('');
          setQLabel('');
          setQuickVendor('');
          refreshNow();
        }, function (e) {
          setQBusy(false);
          setQMsg({ tone: C.orange, text: String(e && e.message || e) });
        });
      }

      function copyInstall(pkg) {
        var cmd = 'dsh plugin add ' + pkg;
        var fallback = function () {
          try {
            var area = document.createElement('textarea');
            area.value = cmd;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            var ok = document.execCommand && document.execCommand('copy');
            document.body.removeChild(area);
            return !!ok;
          } catch (e) {
            return false;
          }
        };
        var mark = function (ok) {
          setCopiedPkg(ok ? pkg : ('err:' + pkg));
          setTimeout(function () { setCopiedPkg(''); }, 1800);
        };
        if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(cmd).then(function () { mark(true); }, function () { mark(fallback()); });
        } else {
          mark(fallback());
        }
      }

      function deadlineText(r) {
        if (r.missing) return t('待连接');
        if (r.id === 'ms') return t('每天重置');
        if (r.deadline === null || r.days === null) return r.none ? t('无有效积分') : (r.id === 'qd' ? t('未知到期') : t('长期有效'));
        if (r.days < 0) return t('已过期');
        if (r.days === 0) return r.kind === 'expiry' ? t('今天到期') : t('今天重置');
        return r.days + (r.kind === 'expiry' ? t(' 天后到期') : t(' 天后刷新'));
      }
      function deadlineColor(r) {
        if (r.deadline === null || r.days === null) return C.faint;
        if (r.kind === 'reset') return r.days <= ACTIVE.l7 ? C.blue : C.dim;
        return levelColor(levelOf(r.deadline));
      }
      function badge(r) {
        var text = null;
        if (r.soon) text = r.kind === 'expiry' ? t('快到期') : t('需刷新');
        else if (r.missing) text = t('没有读取到订阅信息');
        else if (r.none) text = t('未订阅');
        if (!text) return null;
        var color = r.soon ? (r.kind === 'expiry' ? C.red : C.blue) : (r.missing ? C.orange : C.dim);
        return h('span', { style: { fontSize: 10, color: color, border: '1px solid ' + color,
          borderRadius: R.pill, padding: '1px 7px', whiteSpace: 'nowrap' } }, text);
      }

      function renderBuiltinCard(r) {
        var meta = PLATFORM[r.id];
        var note = r.note;
        var quota = r.remainText || ((r.total !== null && r.total !== undefined)
          ? fmtAmount(r.total) : null);
        var isAlarm = !!(r.soon && r.kind === 'expiry');
        var unitText = r.unit || null;
        var st = srcStatus[r.id] || null;
        var guide = SOURCE_GUIDES[r.id] || null;
        var isOpen = detailId === r.id && !r.missing;
        /* 一张平台一张白卡：药丸在上、大字余额居中、到期日与备注在下，点击可展开明细。 */
        return h('div', {
          key: 'p-' + r.id,
          className: 'cxe-card',
          title: quotaTooltipText(r, data),
          onClick: r.missing ? null : function () { setDetailId(isOpen ? '' : r.id); },
          style: {
            display: 'flex', flexDirection: 'column', gap: 8,
            border: '1px solid ' + (isOpen ? C.accent : (isAlarm ? 'rgba(229,72,77,0.55)' : C.line)),
            borderRadius: R.lg,
            padding: '11px 12px 12px',
            background: isAlarm ? 'rgba(229,72,77,0.05)' : C.bg,
            cursor: r.missing ? 'default' : 'pointer'
          }
        },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
            meta ? h('span', {
              style: {
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '2px 8px 2px 5px', borderRadius: R.pill,
                background: meta.tint, color: meta.ink, fontSize: 10, fontWeight: 600
              }
            }, PlatformIcon({ id: r.id, size: 11, gap: 0 }), meta.label)
              : h('span', { style: { fontSize: 11, fontWeight: 600 } }, r.id),
            h('span', { style: { flex: 1 } }),
            badge(r),
            !r.missing ? h('span', { style: { fontSize: 10, color: C.faint } }, isOpen ? t('收起 ▴') : t('详情 ▾')) : null
          ),
          quota ? h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 4 } },
            h('span', { style: { fontSize: FS.lg, fontWeight: 650, letterSpacing: -0.3, lineHeight: '22px', color: C.text, fontVariantNumeric: 'tabular-nums' } }, quota),
            unitText ? h('span', { style: { fontSize: FS.xxs, color: C.dim } }, unitText) : null
          ) : h('div', { style: { fontSize: FS.sm, color: C.faint } }, t('未读到额度')),
          /* 大字是全部余额；周期额度是它的一部分，只能当脚注，不能用同样字号
             再报一次——那正是「500 和 7,875 哪个对」的来源。 */
          r.cycle ? h('div', { style: { fontSize: FS.xxs, color: C.dim } },
            t('其中周期额度 ') + fmtAmount(r.cycle.remain) + (r.cycle.size ? '/' + fmtAmount(r.cycle.size) : '')
              + (r.cycle.resetMs ? ' · ' + (resetLabel(r.cycle.resetMs) || t('按月刷新'))
                : (r.cycle.expiresAtMs ? ' · ' + fmtDate(r.cycle.expiresAtMs) + t(' 刷新') : ''))) : null,
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: FS.xxs, color: C.dim } },
            h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 5, color: deadlineColor(r) } },
              r.deadline !== null && r.days !== null ? Dot({ color: deadlineColor(r), size: 5 }) : null,
              deadlineText(r)),
            r.plan ? h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, r.plan) : null
          ),
          note ? h('div', { style: { fontSize: FS.xxs, color: C.faint } }, note) : null,
          isOpen ? h('div', {
            onClick: function (e) { e.stopPropagation(); },
            style: { marginTop: 2, padding: '8px 9px', borderRadius: R.md, background: C.soft, border: '1px solid ' + C.line }
          }, renderQuotaDetailBox(r, data)) : null,
          (r.missing && guide) ? h('div', {
            style: {
              marginTop: 2, padding: '6px 8px', borderRadius: 6, background: C.soft,
              fontSize: 10, color: C.dim, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap'
            }
          },
            guide.pkg ? h(React.Fragment, null,
              h('span', null,
                st && st.state === 'auth'
                  /* Our own loopback call lost the cookie. Offering "copy install
                     command" here would send the reader to fix something that is
                     already installed and already signed in. */
                  ? t('面板取数被 DSH 登录校验拒绝，刷新页面即可')
                  : (st && st.state === 'signed-out'
                    ? t('检测到插件但未登录，请先在对应连接插件内登录')
                    : t('未装或未启用插件：') + guide.pkg)),
              (st && st.state === 'auth') ? null : (!st || st.state !== 'signed-out') ? h('button', {
                type: 'button',
                onClick: function (e) { e.stopPropagation(); copyInstall(guide.pkg); },
                style: {
                  border: '1px solid ' + C.line, background: C.bg, color: C.text,
                  borderRadius: 5, padding: '2px 7px', fontSize: 9.5, cursor: 'pointer', whiteSpace: 'nowrap'
                }
              }, copiedPkg === guide.pkg ? t('已复制安装命令') : (copiedPkg === ('err:' + guide.pkg) ? t('复制失败，请手动复制') : t('复制安装命令'))) : null
            ) : null,
            guide.env ? h(React.Fragment, null,
              h('span', null, t('请在 DSH 凭据里配置 ') + guide.env),
              h('a', {
                href: guide.url, target: '_blank', rel: 'noreferrer',
                onClick: function (e) { e.stopPropagation(); },
                style: { color: C.accent, textDecoration: 'none', fontWeight: 500, whiteSpace: 'nowrap' }
              }, t('获取 Token ↗'))
            ) : null
          ) : null
        );
      }

      function renderQuickForm(vId) {
        if (quickVendor !== vId) return null;
        var vm = VENDOR_META[vId] || {};
        var needSec = vm.authType === 'aksk' || vm.authType === 'teamkey';
        var boxStyle = {
          border: '1px solid ' + C.line, background: C.bg, color: C.text,
          borderRadius: 6, padding: '4px 7px', fontSize: 10.5, outline: 'none',
          width: '100%', boxSizing: 'border-box'
        };
        return h('div', {
          style: {
            marginTop: 4, padding: 8, borderRadius: 7, background: C.soft,
            display: 'grid', gap: 6
          }
        },
          h('input', { value: qLabel, placeholder: t('备注（可空）'), onChange: function (e) { setQLabel(e.target.value); }, style: boxStyle }),
          h('input', { value: qKey, type: 'password', placeholder: vm.keyLabel || t('粘贴 API 密钥'), onChange: function (e) { setQKey(e.target.value); }, style: boxStyle }),
          needSec ? h('input', {
            value: qSec,
            type: vm.authType === 'teamkey' ? 'text' : 'password',
            placeholder: vm.secretLabel || 'Secret',
            onChange: function (e) { setQSec(e.target.value); },
            style: boxStyle
          }) : null,
          h('div', { style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
            h('button', {
              type: 'button',
              disabled: qBusy,
              onClick: function () { runQuick('test', vId); },
              style: { border: '1px solid ' + C.line, background: C.bg, color: C.dim, borderRadius: 5, padding: '3px 9px', fontSize: 10, cursor: 'pointer' }
            }, qBusy ? t('测试中…') : t('测试')),
            h('button', {
              type: 'button',
              disabled: qBusy,
              onClick: function () { runQuick('add', vId); },
              style: { border: '1px solid ' + C.accent, background: C.accent, color: '#fff', borderRadius: 5, padding: '3px 10px', fontSize: 10, cursor: 'pointer', fontWeight: 500 }
            }, t('保存并接入')),
            h('button', {
              type: 'button',
              onClick: function () { setQuickVendor(''); },
              style: { border: 'none', background: 'transparent', color: C.faint, fontSize: 10, cursor: 'pointer', marginLeft: 'auto' }
            }, t('取消'))
          ),
          qMsg ? h('div', { style: { fontSize: 10, color: qMsg.tone } }, qMsg.text) : null
        );
      }

      function renderVendorCards(vId) {
        var vm = VENDOR_META[vId];
        if (!vm) return [];
        var list = keysByVendor[vId] || [];
        if (!list.length) {
          return [h('div', {
            key: 'v-' + vId,
            className: 'cxe-card',
            style: {
              display: 'flex', flexDirection: 'column', gap: 8,
              border: '1px dashed ' + C.line, borderRadius: R.lg,
              padding: '11px 12px 12px', background: C.bg
            }
          },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
              h('span', {
                style: {
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  padding: '2px 8px', borderRadius: R.pill,
                  background: vm.tint, color: vm.ink, fontSize: 10, fontWeight: 600
                }
              }, Dot({ color: vm.color, size: 6, gap: 0 }), vm.label),
              h('span', { style: { flex: 1 } }),
              h('span', { style: { fontSize: 10, color: C.faint, border: '1px solid ' + C.line, borderRadius: R.pill, padding: '1px 7px', whiteSpace: 'nowrap' } }, t('未接入'))
            ),
            h('div', { style: { fontSize: FS.sm, color: C.dim } }, t('配置密钥后实时查看')),
            h('div', { style: { fontSize: FS.xxs, color: C.faint, lineHeight: '15px' } }, vm.desc),
            h('div', { style: { marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 2 } },
              vm.keysUrl ? h('a', {
                href: vm.keysUrl, target: '_blank', rel: 'noreferrer',
                style: { fontSize: 10, color: C.dim, textDecoration: 'none' }
              }, t('登录 / 获取密钥 ↗')) : h('span'),
              h('button', {
                type: 'button',
                onClick: function () { openQuick(vId); },
                style: {
                  border: '1px solid ' + C.accent, background: 'transparent', color: C.accent,
                  borderRadius: 6, padding: '3px 9px', fontSize: 10, cursor: 'pointer', fontWeight: 500
                }
              }, quickVendor === vId ? t('收起') : t('立即填入密钥'))
            ),
            renderQuickForm(vId)
          )];
        }
        return list.map(function (k, idx) {
          var b = k.balance;
          var amountLabel = !b ? '—'
            : (b.currency === 'PCT' ? (t('余 ') + Math.round(b.amount) + '%') : (b.statusText || fmtMoney(b.amount, b.currency || k.currency)));
          var hasWin = b && Array.isArray(b.windows) && b.windows.length > 0;
          var hasPkg = b && Array.isArray(b.packages) && b.packages.length > 0;
          var vkKey = 'vk:' + k.id;
          var vkOpen = detailId === vkKey;
          var shownWin = hasWin ? (vkOpen ? b.windows : b.windows.slice(0, 3)) : [];
          var shownPkg = hasPkg ? (vkOpen ? b.packages : b.packages.slice(0, 3)) : [];
          return h('div', {
            key: 'vk-' + k.id,
            className: 'cxe-card',
            title: vendorHoverTip(k, b, vm),
            onClick: function () { setDetailId(vkOpen ? '' : vkKey); },
            style: {
              display: 'flex', flexDirection: 'column', gap: 7,
              border: '1px solid ' + (vkOpen ? C.accent : (k.error ? 'rgba(245,165,36,0.55)' : C.line)),
              borderRadius: R.lg, padding: '11px 12px 12px',
              background: k.error ? 'rgba(245,165,36,0.04)' : C.bg,
              cursor: 'pointer'
            }
          },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
              h('span', {
                style: {
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  padding: '2px 8px', borderRadius: R.pill,
                  background: vm.tint, color: vm.ink, fontSize: 10, fontWeight: 600
                }
              }, Dot({ color: vm.color, size: 6, gap: 0 }), k.label || vm.label),
              h('span', { style: { flex: 1 } }),
              b && b.planName ? h('span', { style: { fontSize: 10, color: C.accent, background: C.soft, borderRadius: R.pill, padding: '1px 7px', fontWeight: 600 } }, b.planName) : null,
              k.error ? h('span', { style: { fontSize: 10, color: C.orange, border: '1px solid ' + C.orange, borderRadius: R.pill, padding: '1px 7px' } }, t('读取报错')) : null,
              h('span', { style: { fontSize: 10, color: C.faint } }, vkOpen ? t('收起 ▴') : t('详情 ▾'))
            ),
            h('div', { style: { fontSize: FS.lg, fontWeight: 650, letterSpacing: -0.3, lineHeight: '22px', color: k.error ? C.orange : C.text, fontVariantNumeric: 'tabular-nums' } },
              k.error ? t('连接异常') : amountLabel),
            h('div', { style: { fontSize: FS.xxs, color: k.error ? C.orange : C.dim, display: 'flex', gap: 8, flexWrap: 'wrap' } },
              k.error ? h('span', null, k.error) : null,
              !k.error ? renderApiMetaChips(k, b, { showIdentity: false, showRenew: false }) : null
            ),
            shownWin.length ? h('div', { style: { display: 'grid', gap: 5, marginTop: 2 } },
              shownWin.map(function (w, wi) { return QuotaWindowRow({ key: wi, w: w }); })
            ) : null,
            shownPkg.length ? h('div', { style: { display: 'grid', gap: 3, marginTop: 2 } },
              renderApiPkgRows(shownPkg, true)
            ) : null,
            vkOpen ? h('div', {
              onClick: function (e) { e.stopPropagation(); },
              style: { marginTop: 2, padding: '6px 8px', borderRadius: R.md, background: C.soft, fontSize: 10, color: C.dim, display: 'grid', gap: 3 }
            },
              h('div', { style: { display: 'flex', justifyContent: 'space-between' } },
                h('span', null, vm.label + (k.masked ? ' · ' + k.masked : '')),
                b && b.currency ? h('span', { style: { fontWeight: 600, color: C.text } }, b.currency) : null
              ),
              b && b.renewAt ? h('div', null, t('到期续费：') + b.renewAt) : null
            ) : null,
            h('div', { style: { marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 10, color: C.faint } },
              h('span', null, b && b.renewAt ? t('到期续费：') + b.renewAt : (vm.label + ' · ' + k.masked)),
              h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
                idx === 0 ? h('button', {
                  type: 'button',
                  onClick: function (e) { e.stopPropagation(); openQuick(vId); },
                  style: { border: 'none', background: 'transparent', color: C.accent, fontSize: 10, cursor: 'pointer', padding: 0 }
                }, t('+ 添加')) : null,
                openSettingsRef ? h('button', {
                  type: 'button',
                  onClick: function (e) { e.stopPropagation(); openSettingsRef('integrations'); },
                  style: { border: 'none', background: 'transparent', color: C.dim, fontSize: 10, cursor: 'pointer', padding: 0 }
                }, t('管理 ›')) : null
              )
            ),
            idx === 0 ? h('div', { onClick: function (e) { e.stopPropagation(); } }, renderQuickForm(vId)) : null
          );
        });
      }

      var cardOrder = orderedCardIds(PREFS).filter(function (id) { return isCardVisible(PREFS, id); });
      var connectedCards = [];
      var unconnectedCards = [];
      var unconnectedBadges = [];
      cardOrder.forEach(function (id) {
        if (rowsById[id]) {
          var row = rowsById[id];
          if (row.missing) {
            unconnectedCards.push(renderBuiltinCard(row));
            if (PLATFORM[id]) unconnectedBadges.push({ id: id, label: PLATFORM[id].label, color: PLATFORM[id].color });
          } else {
            connectedCards.push(renderBuiltinCard(row));
          }
        } else if (VENDOR_META[id]) {
          var vCards = renderVendorCards(id);
          var hasKeys = !!(keysByVendor[id] && keysByVendor[id].length);
          if (hasKeys) {
            vCards.forEach(function (el) { connectedCards.push(el); });
          } else {
            vCards.forEach(function (el) { unconnectedCards.push(el); });
            unconnectedBadges.push({ id: id, label: VENDOR_META[id].short || VENDOR_META[id].label, color: VENDOR_META[id].color });
          }
        }
      });

      var collapseUnconnected = showFeature('collapseUnconnected') && connectedCards.length > 0 && unconnectedCards.length > 0;
      /* 四家签到 + 魔粒 + WorkBuddy 的两个每日任务，同一个巡检条。以前只接了
         WorkBuddy 与 MiniMax，Qoder 和 Trae 天天在签到却不在条上。 */
      var ckRows = checkinRows(data, PREFS);
      var ckTasks = dailyTaskRows(data, PREFS);
      var msDaily = isCardVisible(PREFS, 'ms') && data.ms && data.ms.status === 'ok' && data.ms.balance !== null ? data.ms.balance : null;
      var hasDailyCheck = showFeature('checkinStrip') && (ckRows.length > 0 || msDaily !== null);
      var outstanding = checkinOutstanding(ckRows, ckTasks);
      var allDailyDone = outstanding === 0;

      /* 一页 17 张卡，读完还不知道「我一共还有多少」。这一条把三类完全不同的
         东西并排放一次，之后每张卡只管它自己：
           积分池 —— 会过期、能算钱的四家（+ 豆包赠送）
           每日额度 —— 每天重置，攒不起来，不能并进积分
           现金 —— 自己 API 的美元/人民币余额，和积分不是一个东西
         分开放是因为它们不能相加：把 270 魔粒加进 12,847 积分会得到一个没有任何
         平台认的数字。 */
      var totals = (function () {
        var poolCredit = 0;
        var poolSoon = 0;
        var soonDate = null;
        TOTAL_POOL_ORDER.forEach(function (id) {
          var r = rowsById[id];
          if (!r || r.missing || typeof r.total !== 'number' || !(r.total > 0)) return;
          if (r.unit && r.unit !== t('积分')) return;
          poolCredit += r.total;
          if (r.soon && typeof r.deadline === 'number') {
            poolSoon += r.total;
            if (soonDate === null || r.deadline < soonDate) soonDate = r.deadline;
          }
        });
        var cash = 0;
        var cashCount = 0;
        (data.keys || []).forEach(function (k) {
          var b = k && k.balance;
          if (!b || b.currency === 'PCT') return;
          var n = Number(b.amount);
          if (!isFinite(n)) return;
          cash += n;
          cashCount += 1;
        });
        return { credit: poolCredit, soon: poolSoon, soonDate: soonDate, cash: cash, cashCount: cashCount };
      })();

      function TotalCell(props) {
        return h('div', { style: { minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 } },
          h('span', { style: { fontSize: 9.5, color: C.faint, letterSpacing: 0.2 } }, props.label),
          h('span', { style: { display: 'flex', alignItems: 'baseline', gap: 3, minWidth: 0 } },
            h('span', { style: { fontSize: 16, fontWeight: 650, lineHeight: '20px', color: props.color || C.text, fontVariantNumeric: 'tabular-nums', letterSpacing: -0.3 } }, props.value),
            props.unit ? h('span', { style: { fontSize: 9.5, color: C.dim } }, props.unit) : null),
          props.sub ? h('span', { style: { fontSize: 9.5, color: props.subColor || C.faint, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, props.sub) : null
        );
      }

      return h('div', null,
        hasDailyCheck ? h('div', {
          style: {
            marginBottom: 12, padding: '8px 12px', borderRadius: R.lg,
            border: '1px solid ' + (allDailyDone ? C.line : 'rgba(47,158,94,0.45)'),
            background: allDailyDone ? C.soft : 'rgba(47,158,94,0.06)',
            display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 11
          }
        },
          h('span', { style: { fontWeight: 600, color: allDailyDone ? C.text : C.green } },
            t('签到与每日免费额度巡检') + ' · ' + (allDailyDone ? t('今日已齐') : t('今日待领') + ' ' + outstanding)),
          ckRows.map(function (r) {
            return h('span', {
              key: r.id,
              title: r.lastError ? (t('上游：') + r.lastError) : '',
              style: {
                color: r.state === 'pending' ? C.green : C.dim,
                display: 'inline-flex', alignItems: 'center', gap: 4
              }
            },
              Dot({ color: r.state === 'pending' ? C.green : (r.state === 'blocked' ? C.faint : r.color), size: 5, gap: 0 }),
              checkinText(r));
          }),
          ckTasks.length ? h('span', { style: { color: C.green } },
            ckTasks.map(function (task) {
              return task.label + ' ' + task.done + '/' + task.total;
            }).join(' · ')) : null,
          msDaily !== null ? h('span', { style: { color: C.dim, marginLeft: 'auto' }, title: t('每日重置，当天用完不亏') },
            t('今日魔粒 ') + fmtAmount(msDaily)) : null
        ) : null,
        /* 合计带：一页 17 张卡，先给三个能互相区分的总量，读者不必自己加。 */
        h('div', {
          style: {
            display: 'flex', alignItems: 'flex-start', gap: 18, flexWrap: 'wrap',
            padding: '10px 13px', marginBottom: 12, borderRadius: R.lg,
            border: '1px solid ' + C.line, background: C.bg
          }
        },
          TotalCell({
            label: t('积分池合计'),
            value: fmtAmount(totals.credit),
            unit: t('积分'),
            sub: totals.soon > 0
              ? t('其中 ') + fmtAmount(totals.soon) + t(' 积分 ') + (daysLeft(totals.soonDate) === 0 ? t('今天到期') : daysLeft(totals.soonDate) + t(' 天内到期'))
              : (totals.credit > 0 ? t('7 天内没有到期') : null),
            subColor: totals.soon > 0 ? C.red : C.faint
          }),
          h('span', { style: { width: 1, alignSelf: 'stretch', background: C.line, flex: 'none' } }),
          /* 没接魔搭时这一格只有一条「—」。一个空格子比一句话更响，直接不画。 */
          msDaily !== null ? h(React.Fragment, null,
            TotalCell({
              label: t('每日额度'),
              value: fmtAmount(msDaily),
              unit: t('魔粒'),
              sub: t('每天重置，攒不起来')
            }),
            h('span', { style: { width: 1, alignSelf: 'stretch', background: C.line, flex: 'none' } })
          ) : null,
          totals.cashCount ? h('span', { style: { width: 1, alignSelf: 'stretch', background: C.line, flex: 'none' } }) : null,
          totals.cashCount ? TotalCell({
            label: t('现金余额'),
            value: '¥' + fmtPrecise(totals.cash),
            unit: '',
            sub: totals.cashCount + t(' 个密钥')
          }) : null,
          h('span', { style: { flex: 1, minWidth: 12 } }),
          h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5 } },
            h('span', { style: { fontSize: 9.5, color: C.faint } },
              cardOrder.length + t(' 个平台在册')),
            openSettingsRef ? h('button', {
              type: 'button',
              onClick: function () { openSettingsRef('sections'); },
              style: { border: '1px solid ' + C.line, background: 'transparent', color: C.dim, borderRadius: 6, padding: '3px 9px', fontSize: 10, cursor: 'pointer', whiteSpace: 'nowrap' }
            }, t('自定义开关与排序 ›')) : null
          )
        ),
        connectedCards.length ? h('div', { style: { display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' } },
          collapseUnconnected ? connectedCards : connectedCards.concat(unconnectedCards)
        ) : (!collapseUnconnected ? h('div', { style: { display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' } }, unconnectedCards) : null),
        collapseUnconnected ? h('div', {
          style: {
            marginTop: 14, border: '1px solid ' + C.line, borderRadius: R.lg,
            background: C.soft, overflow: 'hidden'
          }
        },
          h('button', {
            type: 'button',
            'aria-expanded': showUnconnected ? 'true' : 'false',
            onClick: function () { setShowUnconnected(!showUnconnected); },
            style: {
              width: '100%', border: 'none', background: 'transparent', padding: '10px 13px',
              display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', color: C.text, textAlign: 'left'
            }
          },
            h('span', { style: { fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' } },
              t('未接入平台') + ' · ' + unconnectedCards.length),
            h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 5, flex: 1, minWidth: 0, overflow: 'hidden', flexWrap: 'wrap' } },
              unconnectedBadges.slice(0, 6).map(function (b) {
                return h('span', {
                  key: b.id,
                  style: {
                    display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, color: C.dim,
                    background: C.bg, border: '1px solid ' + C.line, borderRadius: R.pill, padding: '1px 7px'
                  }
                }, Dot({ color: b.color, size: 5, gap: 0 }), b.label);
              }),
              unconnectedBadges.length > 6 ? h('span', { style: { fontSize: 10, color: C.faint } }, '+' + (unconnectedBadges.length - 6)) : null
            ),
            h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: C.dim, flex: 'none' } },
              showUnconnected ? t('收起') : t('展开配置'),
              h('span', { className: 'cxe-acc-caret', 'data-open': showUnconnected ? 'true' : 'false' }, '▾')
            )
          ),
          h('div', { className: 'cxe-acc-body', 'data-open': showUnconnected ? 'true' : 'false' },
            h('div', { className: 'cxe-acc-inner' },
              h('div', { style: { padding: '2px 12px 12px', display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' } },
                unconnectedCards
              )
            )
          )
        ) : null,
        /* 豆包 / GPT-Codex / 魔搭曾经在卡片区下面再排一行「额度构成」，它们
           在上面已经各有一张卡，展开后也是同一份东西——同一页上同一批数字画
           两遍。现在它们就是卡片区里的普通一张卡（见 cardOrder），展开即是
           额度构成，不再有第二块。
           智谱的 5h/周/工具窗口同理：它就在 vendor 卡里，不额外铺一排。
           最底下这条只在真要配密钥时才有意义：一个都没连的时候，未接入卡片区
           里每张卡自己就带「立即填入密钥」，再叠一条横幅是第三遍。 */
        (data.keys && data.keys.length)
          ? h('div', {
            style: {
              marginTop: 14, border: '1px solid ' + C.line, borderRadius: R.lg, padding: '11px 13px',
              background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'
            }
          },
            h('div', { style: { flex: 1, minWidth: 220 } },
              h('div', { style: { fontSize: 11.5, fontWeight: 600, color: C.text } },
                t('开放平台 & 云厂商 API 接入') + ' · ' + data.keys.length + t(' 个已连接')),
              h('div', { style: { fontSize: 10.5, color: C.dim, marginTop: 3, lineHeight: '16px' } },
                t('支持硅基流动（含赠金/抵扣余额）、智谱 Coding Plan、小米 MiMo、Kimi、DeepSeek、OpenRouter、Grok、阿里云百炼、火山方舟、百度千帆。'))
            ),
            (props.onOpenKeys || openSettingsRef) ? h('button', {
              type: 'button',
              onClick: function () {
                if (props.onOpenKeys) props.onOpenKeys();
                else if (openSettingsRef) openSettingsRef('integrations');
              },
              style: {
                border: '1px solid ' + C.accent, background: 'transparent', color: C.accent,
                borderRadius: 6, padding: '5px 11px', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap'
              }
            }, t('前往配置密钥 ›')) : null
          )
          : null
      );
    }

    /* The overview never repeats the detail of the subscription tab. It shows only
       the rows that need acting on, one line each, and hands the rest over.
       Visibility is the one platform switch, so a platform hidden here cannot
       sneak back as a line in the overview short list. */
    function quotaGlanceRows(rows) {
      return (rows || []).filter(function (r) {
        return isCardVisible(PREFS, r.id);
      });
    }
    function QuotaGlance(props) {
      var rows = props.rows || [];
      var data = props.data || null;
      var onGo = props.onGo || function () {};
      var pickPair = React.useState('');
      var pickedId = pickPair[0], setPickedId = pickPair[1];
      var connected = rows.filter(function (r) { return !r.missing; });
      var urgent = connected.filter(function (r) { return r.soon; });
      var list = connected.length ? connected : rows.slice(0, 4);
      if (!list.length) {
        return h('div', { style: { fontSize: 11, color: C.faint } }, t('没有读到任何平台的额度信息'));
      }
      function deadlineInfo(r) {
        if (r.missing) return t('待连接');
        if (r.id === 'ms') return t('每天重置');
        if (r.deadline === null || r.days === null) return r.none ? t('无有效积分') : (r.id === 'qd' ? t('未知到期') : t('长期有效'));
        if (r.days < 0) return t('已过期');
        if (r.days === 0) return r.kind === 'expiry' ? t('今天到期') : t('今天重置');
        return r.days + (r.kind === 'expiry' ? t(' 天后到期') : t(' 天后刷新'));
      }
      var pickedRow = null;
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === pickedId && !list[i].missing) { pickedRow = list[i]; break; }
      }
      var pickedMeta = pickedRow ? PLATFORM[pickedRow.id] : null;
      return h('div', null,
        h('div', { style: { display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' } },
          list.map(function (r) {
            var meta = PLATFORM[r.id];
            var dColor = r.soon ? (r.kind === 'expiry' ? C.red : C.blue) : (r.deadline === null ? C.faint : levelColor(levelOf(r.deadline)));
            var quota = r.remainText || ((r.total !== null && r.total !== undefined)
              ? fmtAmount(r.total) : '—');
            var unit = quota === '—' ? '' : (r.unit || '');
            /* The cycle allowance is a footnote, not a second headline: it is a
               part of the number above, and printing it at the same size is what
               made 500 and 7,875 look like two different balances. */
            var cyc = r.cycle || null;
            var cycText = cyc
              ? (t('其中周期额度 ') + fmtAmount(cyc.remain) + (cyc.size ? '/' + fmtAmount(cyc.size) : '')
                + (cyc.resetMs ? ' · ' + (resetLabel(cyc.resetMs) || '') : '')
                + (cyc.expiresAtMs ? ' · ' + fmtDate(cyc.expiresAtMs) + t(' 刷新') : ''))
              : null;
            /* The bar reads the cycle allowance, not the grand total: "500/500"
               is a ratio a reader can act on, while 7,874 against no ceiling is
               not. No cycle means no bar rather than a meaningless 100%. */
            var pct = (cyc && typeof cyc.remain === 'number' && typeof cyc.size === 'number' && cyc.size > 0)
              ? Math.max(2, Math.min(100, Math.round(cyc.remain / cyc.size * 100)))
              : null;
            var isPicked = pickedId === r.id && !r.missing;
            return h('div', {
              key: r.id,
              className: 'cxe-card',
              title: quotaTooltipText(r, data),
              onClick: function () {
                if (r.missing) { onGo(); return; }
                setPickedId(isPicked ? '' : r.id);
              },
              style: {
                display: 'flex', flexDirection: 'column', gap: 6,
                padding: '10px 11px', borderRadius: R.lg,
                border: '1px solid ' + (isPicked ? C.accent : (r.soon && r.kind === 'expiry' ? 'rgba(229,72,77,0.45)' : C.line)),
                background: isPicked ? C.soft : C.bg, cursor: 'pointer'
              }
            },
              h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
                meta
                  ? h('span', {
                    style: {
                      display: 'inline-flex', alignItems: 'center', gap: 5, flex: 'none',
                      padding: '2px 7px 2px 5px', borderRadius: R.pill,
                      background: meta.tint, color: meta.ink, fontSize: 10, fontWeight: 600
                    }
                  }, PlatformIcon({ id: r.id, size: 11, gap: 0 }), meta.label)
                  : h('span', { style: { fontSize: 10, fontWeight: 600 } }, r.id),
                h('span', { style: { fontSize: 10, fontWeight: r.soon ? 600 : 400, color: dColor, whiteSpace: 'nowrap' } },
                  deadlineInfo(r))
              ),
              h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 4 } },
                h('span', { style: { fontSize: 18, fontWeight: 650, color: C.text, fontVariantNumeric: 'tabular-nums', lineHeight: '22px' } }, quota),
                unit ? h('span', { style: { fontSize: 10, color: C.dim } }, unit) : null
              ),
              pct !== null ? h('div', { style: { height: 4, borderRadius: 2, background: C.soft, overflow: 'hidden' } },
                h('div', { style: { width: pct + '%', height: '100%', borderRadius: 2, background: meta ? meta.color : C.accent } })
              ) : null,
              cycText ? h('div', {
                style: { fontSize: 9.5, color: C.faint, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
              }, cycText) : null,
              (r.plan || r.note) ? h('div', {
                style: { fontSize: 10, color: C.faint, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
              }, [r.plan, r.note].filter(Boolean).join(' · ')) : null
            );
          })
        ),
        pickedRow ? h('div', {
          style: {
            marginTop: 10, padding: '10px 12px', borderRadius: R.lg,
            border: '1px solid ' + C.line, background: C.soft
          }
        },
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 } },
            h('span', { style: { fontSize: 11, fontWeight: 600, color: C.text } },
              (pickedMeta ? pickedMeta.label : pickedRow.id) + ' · ' + t('详情')),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
              h('button', {
                type: 'button',
                onClick: onGo,
                style: { border: '1px solid ' + C.line, background: C.bg, color: C.dim, borderRadius: 5, padding: '2px 7px', fontSize: 10, cursor: 'pointer' }
              }, t('前往「订阅与额度」 ›')),
              h('button', {
                type: 'button',
                onClick: function () { setPickedId(''); },
                style: { border: 'none', background: 'transparent', color: C.faint, fontSize: 12, cursor: 'pointer', padding: '0 3px' }
              }, '×')
            )
          ),
          renderQuotaDetailBox(pickedRow, data)
        ) : null,
        h('div', {
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
            marginTop: 10, paddingTop: 9, borderTop: '1px solid ' + C.line, fontSize: 10, color: C.faint
          }
        },
          h('span', null, urgent.length
            ? urgent.length + t(' 个平台要处理，其余在「订阅与额度」里')
            : list.length + t(' 个平台的套餐与刷新日都还宽裕')),
          h('button', {
            type: 'button',
            onClick: onGo,
            style: {
              border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
              borderRadius: R.pill, padding: '2px 9px', fontSize: 10, cursor: 'pointer', flex: 'none'
            }
          }, t('订阅与额度') + ' \u203A')
        )
      );
    }

    function subscriptionCount(data) {
      var n = 0;
      ['wb', 'tr', 'mm', 'qd', 'db', 'cx', 'ms'].forEach(function (id) {
        /* A platform switched off is not a subscription on show; counting it
           made the tab badge disagree with the cards under it. */
        if (!isCardVisible(PREFS, id)) return;
        var p = data && data[id];
        if (p && p.status && p.status !== 'signed-out' && p.status !== 'failed') n++;
      });
      return n;
    }

    var PANEL_TAB_KEY = 'dsh-credit-expiry:tab';
    /* Jump links for the long tabs: the sections already carry their own scroll
       anchors, so this is a row of buttons over the existing meta - no second
       copy of the section list. */
    function TabAnchors(props) {
      var items = props.items || [];
      if (items.length < 2) return null;
      return h('div', {
        className: 'cxe-noprint',
        style: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 10 }
      },
        h('span', { style: { fontSize: 10, color: C.faint } }, t('跳到')),
        items.map(function (m) {
          return h('button', {
            key: m.id,
            type: 'button',
            onClick: function () {
              var node = document.getElementById('cxe-sec-' + m.id);
              if (!node || !node.scrollIntoView) return;
              var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              node.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
            },
            style: {
              border: '1px solid ' + C.line,
              background: 'transparent',
              color: C.dim,
              borderRadius: 999,
              padding: '2px 9px',
              fontSize: 10,
              cursor: 'pointer'
            }
          }, m.label);
        })
      );
    }

    function makePanelTabs() {
      return [
        { id: 'overview', label: t('总览'), hint: t('余额有多少、什么时候过期、先用哪家') },
        { id: 'subscriptions', label: t('订阅与额度'), hint: t('各平台的订阅套餐与到期 / 刷新一览，一眼看出哪个要处理') },
        { id: 'balances', label: t('余额与到期'), hint: t('每个积分包的明细、按天和按月看到期') },
        { id: 'usage', label: t('用量与消耗'), hint: t('花得多快、花在哪些模型和会话上') },
        { id: 'accounts', label: t('账号与密钥'), hint: t('其他账号、登录凭据与现金余额') }
      ];
    }
    function readPanelTab() {
      try {
        var v = window.localStorage.getItem(PANEL_TAB_KEY);
        if (v === 'overview' || v === 'subscriptions' || v === 'balances' || v === 'usage' || v === 'accounts') return v;
      } catch (e) { /* storage unavailable: fall through */ }
      return 'overview';
    }
    function PanelTabs(props) {
      var tabs = makePanelTabs();
      var active = props.active;
      var risk = props.risk || {};
      function go(id) {
        if (id === active) return;
        try { window.localStorage.setItem(PANEL_TAB_KEY, id); } catch (e) { /* ignore */ }
        props.onChange(id);
      }
      return h('div', {
        className: 'cxe-noprint',
        style: {
          position: 'sticky', top: 0, zIndex: 6, background: C.bg,
          padding: '10px 0 6px', marginBottom: 6
        }
      },
        h('div', {
          role: 'tablist',
          /* A segmented track instead of an underline row: the strip is a control
             that belongs to the page, not a rule the content hangs off. */
          style: {
            display: 'flex', gap: 2, padding: 3, borderRadius: R.pill,
            background: C.soft, overflowX: 'auto'
          }
        },
          tabs.map(function (tb) {
            var on = tb.id === active;
            var riskN = risk[tb.id] || 0;
            return h('button', {
              key: tb.id, type: 'button', role: 'tab', 'aria-selected': on ? 'true' : 'false',
              title: tb.hint, onClick: function () { go(tb.id); },
              onKeyDown: function (e) {
                var ids = tabs.map(function (t) { return t.id; });
                var at = ids.indexOf(active);
                var nextAt = null;
                if (e.key === 'ArrowRight') nextAt = (at + 1) % ids.length;
                else if (e.key === 'ArrowLeft') nextAt = (at - 1 + ids.length) % ids.length;
                else if (e.key === 'Home') nextAt = 0;
                else if (e.key === 'End') nextAt = ids.length - 1;
                if (nextAt === null) return;
                e.preventDefault();
                go(ids[nextAt]);
                var nodes = e.currentTarget && e.currentTarget.parentNode ? e.currentTarget.parentNode.children : null;
                if (nodes && nodes[nextAt] && nodes[nextAt].focus) nodes[nextAt].focus();
              },
              style: {
                border: 'none', cursor: 'pointer', flex: 'none',
                padding: '5px 11px', borderRadius: R.pill,
                fontSize: 11.5, fontWeight: on ? 600 : 400,
                color: on ? C.text : C.dim,
                background: on ? C.bg : 'transparent',
                boxShadow: on ? '0 1px 2px rgba(0,0,0,0.10)' : 'none',
                display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap'
              }
            },
              tb.label,
              riskN > 0
                ? h('span', {
                  title: t('7 天内到期'),
                  style: {
                    fontSize: 10, fontWeight: 600, color: C.red,
                    background: 'rgba(229,72,77,0.12)', borderRadius: 999,
                    padding: '1px 6px', fontVariantNumeric: 'tabular-nums'
                  }
                }, riskN + t(' 笔临期'))
                : null
            );
          })
        ),
        /* The hint used to hide in the tooltip; under the strip it tells
           the reader what this tab answers before they scroll. */
        h('div', { style: { fontSize: 10, color: C.faint, marginTop: 6, paddingLeft: 3 } },
          (tabs.filter(function (tb) { return tb.id === active; })[0] || {}).hint || '')
      );
    }

    function MonthlyArchive(props) {
      var months = props.months || [];
      if (!months.length) return null;
      return Section({
        title: t('月度账单归档'),
        extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('本机留存 · 含已过期作废记录')),
        children: h('div', { style: { display: 'grid', gap: 6 } }, months.map(function (m) {
          return h('div', {
            key: m.month,
            className: 'cxe-row',
            style: {
              display: 'flex', alignItems: 'center', gap: 10, padding: '7px 6px',
              margin: '0 -6px', borderRadius: 6, borderBottom: '1px solid ' + C.line, fontSize: 12
            }
          },
            h('span', { style: { width: 72, flex: 'none', fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: C.text } }, m.month),
            h('span', { style: { flex: 1, fontVariantNumeric: 'tabular-nums', color: C.dim } },
              t('已用 ') + fmtAmount(m.usedCredits) + t(' 积分')
                + (m.usedCostCny > 0 ? t('（') + '≈¥' + fmtPrecise(m.usedCostCny) + t('）') : '')),
            m.expiredCredits > 0
              ? h('span', { style: { fontSize: 11, color: C.red, fontVariantNumeric: 'tabular-nums' } },
                t('已过期 ') + fmtAmount(m.expiredCredits))
              : null
          );
        }))
      });
    }

    function PanelView(props) {
      var pair = useData();
      var state = pair[0];
      var load = pair[1];
      var updateTriple = useUpdate();
      var version = updateTriple[0];
      var versionBusy = updateTriple[1];
      var checkUpdate = updateTriple[2];
      var expandedPair = React.useState(false);
      var expanded = expandedPair[0];
      var setExpanded = expandedPair[1];
      var selDatePair = React.useState('');
      var selectedDate = selDatePair[0];
      var setSelectedDate = selDatePair[1];
      /* Calendar month offset from today: 0 = this month. Kept here, not in
         ExpiryCalendar, so the header buttons and the grid share one value. */
      var monthPair = React.useState(0);
      var monthOffset = monthPair[0];
      var setMonthOffset = monthPair[1];
      var calMonth = new Date();
      calMonth.setDate(1);
      calMonth.setMonth(calMonth.getMonth() + monthOffset);
      /* Bumped when the expiry scale changes, so the whole tree repaints with
         the new colours instead of leaving stale dots behind. */
      var redrawPair = React.useState(0);
      var setRedraw = redrawPair[1];
      /* Subscribed, not read once: flipping a switch has to repaint this tree,
         or the toggle appears to do nothing until the next poll. Nothing below
         reads the value - showSection() consults the live module state - so the
         hook is here purely for its re render. */
      var prefs = usePrefs();
      var tabPair = React.useState(readPanelTab);
      var tab = tabPair[0];
      var setTab = tabPair[1];
      /* Same write the tab bar does: a jump button that forgets the choice would
         bounce back to the overview on the next open. */
      var goTab = function (id) {
        setTab(id);
        try { window.localStorage.setItem(PANEL_TAB_KEY, id); } catch (e) { /* private mode */ }
      };
      /* Blocks switched off in settings must not leave a phantom tab behind:
         a zone with nothing to show falls back to the overview. */
      var visible = SECTION_META.filter(function (m) { return showSection(m.id); });
      var tabCounts = {};
      visible.forEach(function (m) { tabCounts[m.group] = (tabCounts[m.group] || 0) + 1; });
      /* 订阅页签不占区块开关，始终可进；数字显示已连上的平台数 */
      tabCounts.subscriptions = subscriptionCount(state.data);
      var shownTab = (tab === 'subscriptions' || tabCounts[tab]) ? tab : 'overview';
      /* Only the two long sections carry anchors today; the list is derived from
         what is switched on, so a hidden section never leaves a dead chip. */
      var anchors = visible.filter(function (m) {
        return m.group === shownTab && (m.id === 'daily' || m.id === 'sessions');
      }).map(function (m) { return { id: m.id, label: m.label }; });

      var data = state.data;
      var computed = React.useMemo(function () {
        var nextAllItems = collect(data);
        var nextItems = nextAllItems.filter(function (i) { return isCardVisible(prefs, i.platform); });
        var nextBuckets = bucketize(nextItems.filter(function (i) { return i.remain > 0; }));
        var nextSoonCount = 0;
        nextBuckets.forEach(function (b) {
          var d = daysLeft(b.exp);
          if (d !== null && d >= 0 && d <= 7) nextSoonCount += 1;
        });
        var nextCards = byPlatform(nextItems);
        var nextFat = [];
        var nextSlim = [];
        nextCards.forEach(function (card) {
          var hasExp = card.buckets.some(function (b) { return b.exp !== null; });
          if (!hasExp && card.total > 0) nextSlim.push(card);
          else nextFat.push(card);
        });
        var nextUsage = data && data.usage ? data.usage : null;
        var nextRows = foresee(nextItems, nextUsage);
        var nextQuotaRows = quotaGlanceRows(subscriptionRows(data));
        return {
          allItems: nextAllItems,
          items: nextItems,
          buckets: nextBuckets,
          soonCount: nextSoonCount,
          fatCards: nextFat,
          slimCards: nextSlim,
          rows: nextRows,
          quotaRows: nextQuotaRows
        };
      }, [data, ACTIVE.id, prefs, LANG]);
      var allItems = computed.allItems;
      var items = computed.items;
      var buckets = computed.buckets;
      /* A tab badge should say what needs acting on, not how many blocks the tab
         happens to hold: "3 笔临期" is a reason to click, "4" is not. */
      var riskByTab = { balances: computed.soonCount };
      var fatCards = computed.fatCards;
      var slimCards = computed.slimCards;
      var usage = data && data.usage ? data.usage : null;
      var shown = expanded ? buckets : buckets.slice(0, BUCKET_LIMIT);
      /* Scale against the rows actually on screen: a single 4,100-credit bucket
         would otherwise flatten every 100-credit row into an invisible stub. */
      var maxBucket = 1;
      shown.forEach(function (b) { if (b.total > maxBucket) maxBucket = b.total; });
      var rows = computed.rows;
      /* One quota model for the overview short list and the subscription tab;
         the same block switches gate rows in both places. */
      var quotaRows = computed.quotaRows;
      /* Runs after paint, so a notification never delays the balance itself.
         Keyed on the waste total, not on every render: this tree repaints on each
         poll and on every threshold click, and a toast must be one decision a
         day, not one per repaint. */
      var wasteKey = 0;
      rows.forEach(function (r) { wasteKey += r.wasted || 0; });
      React.useEffect(function () { notifyOnce(rows, usage); }, [wasteKey]);

      /* Keep latest visible/callback refs so 1-5 and Esc never read stale closures. */
      var visibleRef = React.useRef(visible);
      visibleRef.current = visible;
      var backRef = React.useRef(props.backToConversation);
      backRef.current = props.backToConversation;

      /* Numbers 1-5 jump between tabs and Esc hands the panel back to the
         conversation. Bound on document so it works before the panel is clicked,
         but never steals a key while someone is typing in a search box. */
      React.useEffect(function () {
        function onKey(e) {
          /* A real press of our own only. The app around this panel closes its own
             popovers by dispatching an untrusted Esc keydown, and answering that
             made the panel shut the instant it opened. */
          if (!e || e.isTrusted !== true) return;
          var el = e.target;
          var tagName = el && el.tagName ? el.tagName : '';
          if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT' || (el && el.isContentEditable)) return;
          /* Keys pressed while focus sits on another surface (sidebar row, menu,
             dialog) belong to that surface, not to this panel. */
          var rootEl = document.getElementById(PANEL_ROOT_ID);
          if (rootEl && el && el !== document.body && el !== document.documentElement && !rootEl.contains(el)) return;
          if (e.key === 'Escape') {
            if (backRef.current) backRef.current();
            return;
          }
          var n = parseInt(e.key, 10);
          if (!(n >= 1 && n <= 5)) return;
          var pick = makePanelTabs()[n - 1];
          if (!pick) return;
          if (pick.id !== 'subscriptions' && !visibleRef.current.some(function (m) { return m.group === pick.id; })) return;
          setTab(pick.id);
          try { window.localStorage.setItem(PANEL_TAB_KEY, pick.id); } catch (err) { /* private mode */ }
        }
        document.addEventListener('keydown', onKey);
        return function () { document.removeEventListener('keydown', onKey); };
      }, []);
      /* Two spacing scales, one preference: dense data wants rows closer
         together, browsing wants air. Sections read these variables. */
      var densityVars = PREFS.density === 'compact'
        ? { '--cxe-pad': '11px 14px', '--cxe-gap': '13px' }
        : { '--cxe-pad': '16px 18px', '--cxe-gap': '20px' };
      var versionInfo = (version && version.current) ? version : (data && data.version ? { current: data.version, latest: version && version.latest, hasUpdate: version && version.hasUpdate, error: version && version.error } : version);
      return h('div', {
        id: PANEL_ROOT_ID,
        style: {
          height: '100%',
          overflowY: 'auto',
          overflowX: 'hidden',
          boxSizing: 'border-box',
          color: C.text,
          fontSize: 13,
          '--cxe-pad': densityVars['--cxe-pad'],
          '--cxe-gap': densityVars['--cxe-gap']
        }
      },
        Styles(),
        h('div', {
          style: {
            maxWidth: 760,
            margin: '0 auto',
            padding: '20px 22px 40px',
            boxSizing: 'border-box'
          }
        },
          PageHead({
            version: versionInfo,
            versionBusy: versionBusy,
            onRecheck: function () { checkUpdate(true); },
            updatedAt: data ? data.updatedAt : 0,
            onBack: props.backToConversation,
            onRefresh: load,
            onSettings: props.onSettings,
            spinning: state.loading,
            /* 复制/导出/提醒原来在每个页签的内容正上方各来一遍，既不对齐任何
               区块，又把页签下面挤窄了；收进头部图标区后正文只剩区块本身。 */
            actions: h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, flex: 'none' } },
              h(CopyButton, { text: function () { return summaryText(items, buckets, usage, rows, data); } }),
              h(ExportButton, { format: 'csv', label: 'CSV' }),
              h(ExportButton, { format: 'json', label: 'JSON' }),
              h(NotifyButton, {}))
          }),
          h(DegradedBadge, { data: data, state: state }),
          Hero({ items: items, usage: usage, rows: rows, data: data }),
          PanelTabs({ active: shownTab, risk: riskByTab, onChange: setTab }),
          h(TabAnchors, { items: anchors }),
          shownTab === 'overview' ? h(React.Fragment, null,
          /* 总览按三块排：先看会不会浪费（风险）、再看消耗节奏（速度）、
             最后是会刷新的那类额度。三块各一张白卡、各一个分区标签，
             不再是一串样式雷同的卡片从上堆到下。 */
          Section({
            id: 'forecast',
            eyebrow: t('风险'),
            title: t('要先处理'),
            extra: h('span', { style: { fontSize: 11, color: C.dim } },
              (burndown(usage) && burndown(usage).days ? t('按近 ') + burndown(usage).days + t(' 天的消耗速度推算') : t('按近 7 天的消耗速度推算'))),
            children: h('div', { style: { display: 'grid', gap: 10 } },
              !rows.some(function (r) { return r.willWaste && r.wasted > 0; })
                ? Alert({ buckets: buckets, usage: usage, bare: true })
                : null,
              Foresight({ rows: rows, usage: usage, bare: true })
            )
          }),
          Section({
            id: 'burndown',
            eyebrow: t('节奏'),
            title: t('消耗速度 · 还能用几天'),
            extra: usage && usage.burn
              ? h('span', { style: { fontSize: 11, color: C.dim } },
                (burndown(usage) && burndown(usage).days ? t('近 ') + burndown(usage).days + t(' 天日均') : t('近 7 天日均'))
                  + t(' · 横条按 90 天满格'))
              : null,
            children: Burndown({ items: items, usage: usage })
          }),
          /* 额度明细只在「订阅与额度」页签里讲一遍。总览这里只留需要处理的那几行，
             不再把四个来源各做一格——同一份数据在一页上出现两遍就是噪音。
             这一块的开关就是设置里的「周期额度与重置日」（subscription）。
             以前那个开关没有任何地方读：关掉它，这张卡照旧出现，读者以为设置坏了。 */
          quotaRows.length && showSection('subscription')
            ? Section({
              eyebrow: t('额度'),
              title: t('额度与订阅'),
              extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('点击卡片看详情 · 完整配置在「订阅与额度」')),
              children: h(QuotaGlance, { rows: quotaRows, data: data, onGo: function () { goTab('subscriptions'); } })
            })
            : null,
          Section({
            id: 'keys',
            eyebrow: t('接口'),
            title: t('API 与云平台余额'),
            extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('已配置的开放平台与套餐 · 点卡片进「订阅与额度」')),
            children: KeyOverviewGrid({
              keys: data && data.keys ? data.keys : [],
              prefs: PREFS,
              onGoSubscriptions: function () { goTab('subscriptions'); }
            })
          })
          ) : null,
          shownTab === 'subscriptions' ? h(React.Fragment, null,
            h(SubscriptionOverview, { data: data })
          ) : null,
          shownTab === 'balances' ? h(React.Fragment, null,
          Section({ id: 'platforms', title: t('按平台'), children: h('div', null,
            h('div', { style: { display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' } },
              fatCards.map(function (card) { return h(PlatformCard, { key: card.id, card: card, items: items }); })
            ),
            slimCards.length
              ? h('div', { style: { display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', marginTop: 10 } },
                slimCards.map(function (card) { return h(PlatformCard, { key: card.id, card: card, items: items, compact: true }); }))
              : null
          ) }),
          Section({
            id: 'buckets',
            title: t('按到期日'),
            extra: h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' } },
              h('div', { style: { display: 'flex', gap: 10, fontSize: 10, color: C.faint, flexWrap: 'wrap' } }, LEVELS.map(function (lv) {
                return h('span', { key: lv.id, style: { display: 'flex', alignItems: 'center' } }, Dot({ color: lv.color, size: 5 }), lv.label);
              })),
              h(ThresholdPicker, { onChange: function () { setRedraw(function (n) { return n + 1; }); } })
            ),
            children: h('div', null,
              h('div', { style: { display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fill, minmax(208px, 1fr))' } },
                shown.map(function (bucket) { return h(BucketRow, { key: bucket.key, bucket: bucket, max: maxBucket }); })),
              buckets.length > BUCKET_LIMIT
                ? h('button', {
                  type: 'button',
                  onClick: function () { setExpanded(!expanded); },
                  style: {
                    marginTop: 10,
                    border: '1px solid ' + C.line,
                    background: 'transparent',
                    color: C.dim,
                    borderRadius: 6,
                    padding: '5px 10px',
                    fontSize: 11,
                    cursor: 'pointer'
                  }
                }, expanded ? t('收起') : t('展开全部 ') + buckets.length + t(' 个到期日'))
                : null
            )
          }),
          Section({
            id: 'ledger',
            title: t('积分账本'),
            extra: h('span', { style: { fontSize: 10, color: C.faint } }, items.length + t(' 个积分包')),
            children: h(CreditLedger, { items: items })
          }),
          showFeature('timeline') ? Section({
            title: t('每天用多少才不浪费'),
            extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('选一个平台，拖滑块改「每天用多少」，看它的钱还剩多少')),
            children: h(ExpiryTimeline, { items: items, usage: usage })
          }) : null,
          Section({
            id: 'calendar',
            title: t('到期日历'),
            extra: h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
              h('span', { style: { fontSize: 10, color: C.faint } }, t('按月翻，看哪天到期最多')),
              monthOffset !== 0 ? h('button', {
                type: 'button',
                onClick: function () { setMonthOffset(0); },
                style: {
                  border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
                  borderRadius: 5, padding: '1px 6px', fontSize: 10, cursor: 'pointer'
                }
              }, t('本月')) : null,
              h('button', {
                type: 'button',
                onClick: function () { setMonthOffset(monthOffset - 1); },
                title: t('上个月'),
                style: {
                  border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
                  borderRadius: 5, width: 20, height: 20, lineHeight: '16px', fontSize: 11,
                  cursor: 'pointer', padding: 0
                }
              }, '‹'),
              h('button', {
                type: 'button',
                onClick: function () { setMonthOffset(monthOffset + 1); },
                title: t('下个月'),
                style: {
                  border: '1px solid ' + C.line, background: 'transparent', color: C.dim,
                  borderRadius: 5, width: 20, height: 20, lineHeight: '16px', fontSize: 11,
                  cursor: 'pointer', padding: 0
                }
              }, '›')
            ),
            children: h(ExpiryCalendar, { buckets: buckets, items: allItems, month: calMonth })
          })
          ) : null,
          shownTab === 'usage' ? h(React.Fragment, null,
          !usage ? h('div', {
            style: {
              marginTop: 18,
              fontSize: 11,
              color: C.faint,
              padding: '9px 12px',
              border: '1px dashed ' + C.line,
              borderRadius: 8
            }
          }, t('用量统计暂未加载：宿主半改动需要重启一次 DSH 才会生效。')) : null,
          Section({
            id: 'daily',
            anchor: 'daily',
            /* 总量写在图表自己脚下（那里跟着时间窗走）；标题只说明这是哪一块，
               否则标题的天数和图表选中的天数会各说一套。 */
            title: t('积分消耗'),
            extra: usage ? h('span', { style: { fontSize: 11, color: C.faint } }, t('指标、图表与时间窗都可切换')) : null,
            children: h(StatsView, {
              usage: usage,
              selectedDate: selectedDate,
              onSelectDate: setSelectedDate,
              sessions: usage ? usage.sessions : [],
              onJumpSessions: function () {
                var el = document.getElementById('cxe-sec-sessions');
                if (el && el.scrollIntoView) {
                  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
                }
              }
            })
          }),
          /* 峰谷与模型用量各占一张卡：原来三块挤在同一张卡里，没有边界，
             读起来像一张超长的图。 */
          showSection('daily') && usage && usage.pricing && usage.pricing.peak
            && ((usage.pricing.peak.peakTokens || 0) + (usage.pricing.peak.idleTokens || 0)) > 0
            ? Section({
              title: t('峰谷用量'),
              extra: h('span', { style: { fontSize: 10, color: C.faint } }, t('高峰价是空闲价的 2 倍')),
              children: PeakSplit({ peak: usage.pricing.peak, bare: true })
            })
            : null,
          showSection('daily') ? MonthlyArchive({ months: data && data.history ? data.history.months : [] }) : null,
          showSection('providers')
            ? Section({
              id: 'providers',
              title: t('模型用量'),
              extra: usage
                ? h('span', { style: { fontSize: 10, color: C.faint } }, usage.providerCount + t(' 个模型'))
                : null,
              children: h(ProviderList, {
                providers: usage ? usage.providers : [],
                total: usage ? usage.providerCount : 0,
                pools: usage ? usage.pools : null
              })
            })
            : null,
          Section({
            id: 'sessions',
            anchor: 'sessions',
            title: t('积分会话'),
            extra: usage ? h('span', { style: { fontSize: 11, color: C.faint } }, t('共 ') + usage.sessionCount + t(' 条')) : null,
            children: h(SessionList, {
              sessions: usage ? usage.sessions : [],
              total: usage ? usage.sessionCount : 0,
              dateFilter: selectedDate,
              onClearDate: function () { setSelectedDate(''); }
            })
          })
          ) : null,
          shownTab === 'accounts' ? h(React.Fragment, null,
          h(CheckinPanel, { data: data, onRefresh: load }),
          Section({
            id: 'keys',
            title: t('API 密钥余额'),
            extra: h('span', { style: { fontSize: 11, color: C.faint } }, t('现金余额，不会过期，和上面的积分分开算')),
            children: KeyBalances({
              keys: data && data.keys ? data.keys : [],
              onAddKey: function () { if (props.onSettings) props.onSettings('integrations'); }
            })
          }),
          showSection('accounts') ? AccountPool({ data: data }) : null,
          showSection('accounts') ? CredentialLine({ data: data }) : null
          ) : null,
          h(DepsNote, { usage: usage })
        )
      );
    }

    /* The page has two independent views. The switch lives in a one-hook
       router: React compares hook COUNTS between renders of the same component,
       so calling the settings tree (with its own hooks) inline used to change
       PageEntry's count on every switch and crash the whole page white. */
    /* DSH closes the side panel when the page throws during render, which used
       to look like the panel "snapping shut". Catching the error here keeps the
       shell alive and shows the reason instead of a white page. */
    var PanelBoundary = (function () {
      function Boundary(props) {
        React.Component.call(this, props);
        this.state = { failed: false, message: '' };
      }
      Boundary.prototype = Object.create(React.Component.prototype);
      Boundary.prototype.constructor = Boundary;
      Boundary.getDerivedStateFromError = function (error) {
        return { failed: true, message: String((error && error.message) || error) };
      };
      Boundary.prototype.componentDidCatch = function (error, info) {
        console.error('[dsh-credit-expiry] panel render failed:', error, info && info.componentStack);
      };
      Boundary.prototype.render = function () {
        if (!this.state.failed) return this.props.children;
        return h('div', { style: { padding: '24px 22px', fontSize: 12, color: C.text, lineHeight: 1.7 } },
          h('div', { style: { fontSize: 14, fontWeight: 600, marginBottom: 8 } }, t('面板渲染出错')),
          h('div', { style: { color: C.dim, marginBottom: 10 } }, t('刷新页面可以再试一次；如果每次都这样，把下面这行发给我。')),
          h('div', { style: { fontFamily: 'ui-monospace, monospace', fontSize: 11, color: C.red, wordBreak: 'break-all' } }, this.state.message || '-'));
      };
      return Boundary;
    }());

    var openSettingsRef = null;

    function PageEntry(props) {
      var viewPair = React.useState('panel');
      var view = viewPair[0];
      var setView = viewPair[1];
      var stabPair = React.useState('sidebar');
      var initialSettingsTab = stabPair[0];
      var setInitialSettingsTab = stabPair[1];
      openSettingsRef = function (tabId) {
        setInitialSettingsTab(typeof tabId === 'string' && tabId ? tabId : 'sidebar');
        setView('settings');
      };
      if (view === 'settings') {
        return h(PanelBoundary, null, h(SettingsRoute, {
          initialTab: initialSettingsTab,
          onBack: function () { setView('panel'); }
        }));
      }
      return h(PanelBoundary, null, h(PanelView, {
        backToConversation: props.backToConversation,
        onSettings: function (tabId) {
          setInitialSettingsTab(typeof tabId === 'string' && tabId ? tabId : 'sidebar');
          setView('settings');
        }
      }));
    }

    /* Settings need the same live data as the panel (notify config + copyable
       summary) but must own their hooks instead of borrowing the panel's.
       Re-reading the singleton store here is cheap and safe. */
    function SettingsRoute(props) {
      var pair = useData();
      var state = pair[0];
      var prefs = usePrefs();
      var data = state.data;
      var items = collect(data);
      var buckets = bucketize(items.filter(function (i) { return i.remain > 0; }));
      var usage = data && data.usage ? data.usage : null;
      var rows = foresee(items, usage);
      return h(SettingsEntry, {
        initialTab: props.initialTab,
        onBack: props.onBack,
        data: data,
        notify: data ? data.notify : null,
        buildText: function () { return summaryText(items, buckets, usage, rows, data); }
      });
    }

    /* ---------- registration ---------- */

    var ctxRef = null;

    function backToConversation() {
      if (!ctxRef) return;
      var layout = null;
      try { layout = ctxRef.get('layout'); } catch (e) { layout = null; }
      if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(null);
    }

    function apply(ctx) {
      ctxRef = ctx;

      /* Every seat goes through ctx.effect so the plugin host owns teardown;
         a failed seat only logs, it never blocks the other one. */
      function seat(slotName, factory, tag) {
        ctx.effect(function () {
          try {
            return ctx.slots.inject(slotName, factory);
          } catch (error) {
            console.error('[dsh-credit-expiry] ' + tag + ' failed to register:', error);
            return function () {};
          }
        }, 'dsh-credit-expiry: ' + tag);
      }

      seat('sidebar.footer.action', function () {
        return ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'credit-expiry-mini',
          order: 2
        }, MiniEntry);
      }, 'sidebar row');

      seat('sidebar.panellist', function () {
        return ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          label: t('积分到期')
        }, CreditPanelIcon);
      }, 'native sidebar panel row');

      seat('conversation.input.right', function () {
        return ctx.slots.register({
          name: 'conversation.input.right',
          id: 'credit-expiry-composer',
          order: 2
        }, ComposerPill);
      }, 'composer pill');

      seat('main', function () {
        return ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          inject: function () {
            return { surface: 'page', backToConversation: backToConversation };
          }
        }, PageEntry);
      }, 'main page');

    }

    var exports = {};
    exports.name = 'dsh-credit-expiry';
    exports.inject = ['slots'];
    exports.apply = apply;
    return exports;
  }
});
