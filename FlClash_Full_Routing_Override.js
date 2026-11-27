// FlClash-Rules · Advanced Override
// Dynamic region groups for ordinary inline proxies (config.proxies).
// Static review only; validate the generated profile in FlClash before applying.

function main(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("FlClash-Rules: invalid profile config");
  }

  // ===== User-adjustable safety switches =====
  var HARDEN_IPV6 = true;
  // Preserve subscription DNS settings by default; enable only for explicit DNS management.
  var ENABLE_FAKE_IP_BY_DEFAULT = false;
  var ENABLE_DNS_HARDENING = false;

  // This variant is designed for ordinary inline proxies, not proxy-providers.
  var proxies = Array.isArray(config.proxies) ? config.proxies : [];
  if (proxies.length === 0) {
    throw new Error("FlClash-Rules: no inline proxies found. This script expects a non-empty 'proxies' list.");
  }

  var nodeNames = proxies
    .filter(function (p) { return p && typeof p.name === "string" && p.name.length > 0; })
    .map(function (p) { return p.name; });
  if (nodeNames.length === 0) {
    throw new Error("FlClash-Rules: the proxies list contains no named nodes.");
  }

  var G = {
    main: "🚀 节点总选择",
    auto: "♻️ 全局自动测速",
    fallback: "🛟 故障自动切换",
    ai: "🤖 AI 服务",
    google: "🔎 Google",
    youtube: "📺 YouTube",
    telegram: "✈️ Telegram",
    github: "🧑‍💻 GitHub",
    media: "🎬 国际流媒体",
    social: "🌐 海外社交",
    games: "🎮 国际游戏平台"
  };

  // Match common Chinese/English region labels, city names and flag emoji.
  // Keep country abbreviations bounded to reduce false positives in arbitrary node names.
  var regions = [
    { key:"hk", name:"🇭🇰 香港", detect:/(香港|港|\bHK\b|\bHKG\b|Hong[ ._-]?Kong|🇭🇰)/i },
    { key:"tw", name:"🇹🇼 台湾", detect:/(台湾|台灣|台北|新北|\bTW\b|\bTWN\b|Taiwan|Taipei|🇹🇼)/i },
    { key:"jp", name:"🇯🇵 日本", detect:/(日本|东京|東京|大阪|\bJP\b|\bJPN\b|Japan|Tokyo|Osaka|🇯🇵)/i },
    { key:"sg", name:"🇸🇬 新加坡", detect:/(新加坡|狮城|獅城|\bSG\b|\bSGP\b|Singapore|🇸🇬)/i },
    { key:"us", name:"🇺🇸 美国", detect:/(美国|美國|洛杉矶|洛杉磯|圣何塞|聖何塞|纽约|紐約|西雅图|西雅圖|\bUS\b|\bUSA\b|United States|Los Angeles|San Jose|New York|Seattle|🇺🇸)/i },
    { key:"kr", name:"🇰🇷 韩国", detect:/(韩国|韓國|首尔|首爾|\bKR\b|\bKOR\b|Korea|Seoul|🇰🇷)/i },
    { key:"uk", name:"🇬🇧 英国", detect:/(英国|英國|伦敦|倫敦|\bUK\b|\bGBR\b|United Kingdom|London|🇬🇧)/i },
    { key:"de", name:"🇩🇪 德国", detect:/(德国|德國|法兰克福|法蘭克福|\bDE\b|\bDEU\b|Germany|Frankfurt|🇩🇪)/i },
    { key:"fr", name:"🇫🇷 法国", detect:/(法国|法國|巴黎|\bFR\b|\bFRA\b|France|Paris|🇫🇷)/i },
    { key:"ca", name:"🇨🇦 加拿大", detect:/(加拿大|多伦多|多倫多|温哥华|溫哥華|\bCA\b|\bCAN\b|Canada|Toronto|Vancouver|🇨🇦)/i },
    { key:"nl", name:"🇳🇱 荷兰", detect:/(荷兰|荷蘭|阿姆斯特丹|\bNL\b|\bNLD\b|Netherlands|Amsterdam|🇳🇱)/i },
    { key:"au", name:"🇦🇺 澳大利亚", detect:/(澳大利亚|澳洲|悉尼|墨尔本|墨爾本|\bAU\b|\bAUS\b|Australia|Sydney|Melbourne|🇦🇺)/i },
    { key:"in", name:"🇮🇳 印度", detect:/(印度|孟买|孟買|\bIN\b|\bIND\b|India|Mumbai|🇮🇳)/i }
  ];

  var AUTO_EXCLUDE = /(过期|到期|剩余流量|流量用尽|官网|客服|公告|倍率说明|重置时间|维护中)/i;
  var availableRegions = [];
  var unclassifiedNodes = [];

  // Recognize country flags for any ISO-3166-1 alpha-2 region. Known codes get
  // readable names; less common codes remain identifiable by their two-letter code.
  var flagNames = {
    HK:"香港", TW:"台湾", JP:"日本", SG:"新加坡", US:"美国", KR:"韩国", GB:"英国",
    DE:"德国", FR:"法国", CA:"加拿大", NL:"荷兰", AU:"澳大利亚", IN:"印度",
    AE:"阿联酋", TR:"土耳其", TH:"泰国", VN:"越南", MY:"马来西亚", ID:"印度尼西亚",
    PH:"菲律宾", KH:"柬埔寨", LA:"老挝", MM:"缅甸", BD:"孟加拉", PK:"巴基斯坦",
    LK:"斯里兰卡", NP:"尼泊尔", RU:"俄罗斯", UA:"乌克兰", PL:"波兰", IT:"意大利",
    ES:"西班牙", PT:"葡萄牙", CH:"瑞士", AT:"奥地利", BE:"比利时", SE:"瑞典",
    NO:"挪威", FI:"芬兰", DK:"丹麦", IE:"爱尔兰", IS:"冰岛", CZ:"捷克",
    RO:"罗马尼亚", BG:"保加利亚", GR:"希腊", HU:"匈牙利", RS:"塞尔维亚",
    HR:"克罗地亚", SK:"斯洛伐克", SI:"斯洛文尼亚", LT:"立陶宛", LV:"拉脱维亚",
    EE:"爱沙尼亚", LU:"卢森堡", MT:"马耳他", CY:"塞浦路斯", MX:"墨西哥",
    BR:"巴西", AR:"阿根廷", CL:"智利", CO:"哥伦比亚", PE:"秘鲁", ZA:"南非",
    EG:"埃及", NG:"尼日利亚", KE:"肯尼亚", MA:"摩洛哥", IL:"以色列",
    SA:"沙特阿拉伯", QA:"卡塔尔", BH:"巴林", KW:"科威特", OM:"阿曼",
    NZ:"新西兰", FJ:"斐济", MO:"澳门"
  };
  var englishCountryNames = {
    AE:"United Arab Emirates|UAE", TR:"Turkey|Türkiye", TH:"Thailand", VN:"Vietnam",
    MY:"Malaysia", ID:"Indonesia", PH:"Philippines", KH:"Cambodia", LA:"Laos",
    MM:"Myanmar|Burma", BD:"Bangladesh", PK:"Pakistan", LK:"Sri Lanka", NP:"Nepal",
    RU:"Russia", UA:"Ukraine", PL:"Poland", IT:"Italy", ES:"Spain", PT:"Portugal",
    CH:"Switzerland", AT:"Austria", BE:"Belgium", SE:"Sweden", NO:"Norway", FI:"Finland",
    DK:"Denmark", IE:"Ireland", IS:"Iceland", CZ:"Czechia|Czech Republic", RO:"Romania",
    BG:"Bulgaria", GR:"Greece", HU:"Hungary", RS:"Serbia", HR:"Croatia", SK:"Slovakia",
    SI:"Slovenia", LT:"Lithuania", LV:"Latvia", EE:"Estonia", LU:"Luxembourg",
    MT:"Malta", CY:"Cyprus", MX:"Mexico", BR:"Brazil", AR:"Argentina", CL:"Chile",
    CO:"Colombia", PE:"Peru", ZA:"South Africa", EG:"Egypt", NG:"Nigeria", KE:"Kenya",
    MA:"Morocco", IL:"Israel", SA:"Saudi Arabia", QA:"Qatar", BH:"Bahrain",
    KW:"Kuwait", OM:"Oman", NZ:"New Zealand", FJ:"Fiji", MO:"Macao|Macau"
  };
  function getFlagCode(value) {
    var match = value.match(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
    if (match) {
      var points = Array.from(match[0]).map(function (ch) { return ch.codePointAt(0) - 127397; });
      if (points.length === 2 && !points.some(function (n) { return n < 65 || n > 90; })) {
        return String.fromCharCode(points[0], points[1]);
      }
    }
    var codes = Object.keys(flagNames);
    for (var i = 0; i < codes.length; i++) {
      var code = codes[i];
      var label = flagNames[code];
      var english = englishCountryNames[code];
      // Country codes are case-sensitive here to avoid matching ordinary words
      // such as "My" as the ISO code "MY".
      var codePattern = new RegExp("(^|[^A-Za-z])" + code + "([^A-Za-z]|$)");
      if (value.indexOf(label) >= 0 || codePattern.test(value) ||
          (english && new RegExp("(^|[^A-Za-z])(" + english + ")([^A-Za-z]|$)", "i").test(value))) {
        return code;
      }
    }
    // Generic ISO-like two-letter prefix/suffix followed by a node number
    // covers less common regions without maintaining a fixed country whitelist.
    var genericCode = value.match(/(?:^|[^A-Za-z])([A-Z]{2})(?=[-_ ]?\d(?:[^A-Za-z]|$)|$)/);
    if (genericCode) return genericCode[1];
    return null;
  }

  regions.forEach(function (region) {
    region.nodes = nodeNames.filter(function (name) {
      return region.detect.test(name) && !AUTO_EXCLUDE.test(name);
    });
    if (region.nodes.length > 0) availableRegions.push(region);
  });

  // If a node carries a country/region flag not covered by the named aliases above,
  // create that region on demand instead of placing it in an "Other" group.
  var dynamicByCode = {};
  nodeNames.forEach(function (name) {
    var matched = regions.some(function (region) { return region.detect.test(name); });
    if (matched) return;
    var code = getFlagCode(name);
    if (!code) {
      unclassifiedNodes.push(name);
      return;
    }
    if (!dynamicByCode[code]) {
      dynamicByCode[code] = {
        key: "flag-" + code,
        name: "🌐 " + (flagNames[code] || code),
        nodes: []
      };
      availableRegions.push(dynamicByCode[code]);
    }
    if (!AUTO_EXCLUDE.test(name)) dynamicByCode[code].nodes.push(name);
  });

  // Remove empty dynamic groups and retain all unmatched nodes in the global manual list.
  availableRegions = availableRegions.filter(function (region) { return region.nodes.length > 0; });
  var managedNames = Object.keys(G).map(function (k) { return G[k]; });
  regions.forEach(function (r) {
    managedNames.push(r.name, r.name + " · 自动测速", r.name + " · 地区选择");
  });
  Object.keys(flagNames).forEach(function (code) {
    managedNames.push("🌐 " + flagNames[code], "🌐 " + flagNames[code] + " · 自动测速");
  });
  managedNames.push("🌐 " + "自动测速", "🌍 其他地区 · 自动测速", "🌍 其他地区 · 地区选择");

  // Remove only groups managed by this script; preserve unrelated subscription groups.
  var oldGroups = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];
  var groups = oldGroups.filter(function (group) {
    if (!group) return true;
    // Also clean dynamic flag-code groups generated by a previous run, including
    // codes that are not in the readable-name dictionary.
    var isDynamicFlagGroup = typeof group.name === "string" &&
      (/^🌐 [A-Z]{2}$/.test(group.name) || /^🌐 [A-Z]{2} · 自动测速$/.test(group.name));
    return managedNames.indexOf(group.name) < 0 && !isDynamicFlagGroup;
  });

  var TEST_URL = "https://www.gstatic.com/generate_204";
  var TEST_INTERVAL = 900;
  var TEST_TIMEOUT = 3000;
  var nodeChoices = nodeNames.slice();

  groups.push({
    name: G.auto,
    type: "url-test",
    proxies: nodeChoices.filter(function (name) { return !AUTO_EXCLUDE.test(name); }),
    url: TEST_URL,
    interval: TEST_INTERVAL,
    tolerance: 80,
    timeout: TEST_TIMEOUT,
    "expected-status": "204",
    lazy: true,
    hidden: true
  });
  groups.push({
    name: G.fallback,
    type: "fallback",
    proxies: nodeChoices.filter(function (name) { return !AUTO_EXCLUDE.test(name); }),
    url: TEST_URL,
    interval: TEST_INTERVAL,
    timeout: TEST_TIMEOUT,
    "max-failed-times": 3,
    "expected-status": "204",
    lazy: true
  });

  // One visible select group per detected region. Its first choice is a hidden
  // url-test group; individual nodes remain directly selectable in the same group.
  availableRegions.forEach(function (region) {
    var autoName = region.name + " · 自动测速";
    var usableNodes = region.nodes.filter(function (name) { return !AUTO_EXCLUDE.test(name); });
    if (usableNodes.length === 0) return;
    groups.push({
      name: autoName,
      type: "url-test",
      proxies: usableNodes,
      url: TEST_URL,
      interval: TEST_INTERVAL,
      tolerance: 80,
      timeout: TEST_TIMEOUT,
      "expected-status": "204",
      lazy: true,
      hidden: true
    });
    groups.push({
      name: region.name,
      type: "select",
      proxies: [autoName].concat(usableNodes)
    });
  });

  // Unclassified nodes are not given extra region groups; global auto/fallback still cover them.
  var regionChoices = availableRegions.map(function (r) { return r.name; });
  var serviceChoices = [G.auto, G.fallback].concat(regionChoices, ["DIRECT"]);

  groups.push({ name:G.main, type:"select", proxies:serviceChoices });
  [G.ai,G.google,G.youtube,G.telegram,G.github,G.media,G.social,G.games].forEach(function (name) {
    groups.push({ name:name, type:"select", proxies:serviceChoices });
  });

  config["proxy-groups"] = groups;

  // Respect Mihomo's memory-conservative GeoData loader unless explicitly overridden.
  if (config["geodata-loader"] === undefined) config["geodata-loader"] = "memconservative";

  // ===== Mainland / private / service routing rules =====
  // Remove only the legacy provider created by this script; preserve unrelated providers.
  var ruleProviders = config["rule-providers"] && typeof config["rule-providers"] === "object" ? config["rule-providers"] : null;
  if (ruleProviders && ruleProviders["flclash-cn"] &&
      ruleProviders["flclash-cn"].url === "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs" &&
      ruleProviders["flclash-cn"].path === "./rule_providers/flclash-cn.mrs") {
    delete ruleProviders["flclash-cn"];
    if (Object.keys(ruleProviders).length === 0) delete config["rule-providers"];
  }

  // Remove the legacy DNS policy only when it matches the exact values injected by v0.5.0.
  if (config.dns && config.dns["nameserver-policy"]) {
    var legacyPolicy = config.dns["nameserver-policy"]["rule-set:flclash-cn"];
    if (Array.isArray(legacyPolicy) && legacyPolicy.length === 2 &&
        legacyPolicy[0] === "https://doh.pub/dns-query" &&
        legacyPolicy[1] === "https://dns.alidns.com/dns-query") {
      delete config.dns["nameserver-policy"]["rule-set:flclash-cn"];
    }
  }

  var customRules = [
    // Reject ad/tracker domains first.
    "GEOSITE,category-ads-all,REJECT",

    // Local and private networks.
    "GEOSITE,private,DIRECT",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,169.254.0.0/16,DIRECT,no-resolve",
    "IP-CIDR6,::1/128,DIRECT,no-resolve",
    "IP-CIDR6,fc00::/7,DIRECT,no-resolve",
    "IP-CIDR6,fe80::/10,DIRECT,no-resolve",

    // China direct: use core geosite once; avoid a duplicate external CN MRS provider.
    "GEOSITE,cn,DIRECT",
    "GEOIP,CN,DIRECT",

    // AI products and developer assistants.
    "DOMAIN-SUFFIX,openai.com," + G.ai,
    "DOMAIN-SUFFIX,chatgpt.com," + G.ai,
    "DOMAIN-SUFFIX,oaistatic.com," + G.ai,
    "DOMAIN-SUFFIX,oaiusercontent.com," + G.ai,
    "DOMAIN-SUFFIX,anthropic.com," + G.ai,
    "DOMAIN-SUFFIX,claude.ai," + G.ai,
    "DOMAIN-SUFFIX,claudeusercontent.com," + G.ai,
    "DOMAIN-SUFFIX,gemini.google.com," + G.ai,
    "DOMAIN-SUFFIX,ai.google.dev," + G.ai,
    "DOMAIN-SUFFIX,deepmind.google," + G.ai,
    "DOMAIN-SUFFIX,perplexity.ai," + G.ai,
    "DOMAIN-SUFFIX,pplx.ai," + G.ai,
    "DOMAIN-SUFFIX,huggingface.co," + G.ai,
    "DOMAIN-SUFFIX,hf.co," + G.ai,
    "DOMAIN-SUFFIX,poe.com," + G.ai,
    "DOMAIN-SUFFIX,character.ai," + G.ai,
    "DOMAIN-SUFFIX,cursor.com," + G.ai,
    "DOMAIN-SUFFIX,windsurf.com," + G.ai,
    "DOMAIN-SUFFIX,x.ai," + G.ai,
    "DOMAIN-SUFFIX,grok.com," + G.ai,
    "DOMAIN-SUFFIX,mistral.ai," + G.ai,
    "DOMAIN-SUFFIX,groq.com," + G.ai,
    "DOMAIN-SUFFIX,cohere.com," + G.ai,

    // Service-specific routes. YouTube is before Google to prevent overlap.
    "GEOSITE,youtube," + G.youtube,
    "GEOSITE,google," + G.google,
    "GEOSITE,telegram," + G.telegram,
    "GEOSITE,github," + G.github,
    "GEOSITE,netflix," + G.media,
    "GEOSITE,spotify," + G.media,
    "DOMAIN-SUFFIX,disneyplus.com," + G.media,
    "DOMAIN-SUFFIX,primevideo.com," + G.media,
    "DOMAIN-SUFFIX,max.com," + G.media,
    "DOMAIN-SUFFIX,hulu.com," + G.media,
    "GEOSITE,twitter," + G.social,
    "GEOSITE,facebook," + G.social,
    "GEOSITE,instagram," + G.social,
    "GEOSITE,discord," + G.social,
    "DOMAIN-SUFFIX,reddit.com," + G.social,
    "DOMAIN-SUFFIX,whatsapp.com," + G.social,
    "DOMAIN-SUFFIX,threads.net," + G.social,
    "DOMAIN-SUFFIX,tiktok.com," + G.social,

    // Gaming platforms.
    "GEOSITE,steam," + G.games,
    "DOMAIN-SUFFIX,steampowered.com," + G.games,
    "DOMAIN-SUFFIX,steamcommunity.com," + G.games,
    "DOMAIN-SUFFIX,steamstatic.com," + G.games,
    "DOMAIN-SUFFIX,epicgames.com," + G.games,
    "DOMAIN-SUFFIX,xbox.com," + G.games,
    "DOMAIN-SUFFIX,playstation.com," + G.games,
    "DOMAIN-SUFFIX,nintendo.com," + G.games
  ];

  var oldRules = Array.isArray(config.rules) ? config.rules : [];
  var seenRules = {};
  var mergedRules = [];
  // Preserve the subscription's explicit rules and their priority. Add our
  // service rules after them, then install one controlled final fallback.
  oldRules.forEach(function (rule) {
    if (typeof rule === "string" && /^(MATCH|FINAL),/i.test(rule)) return;
    if (!seenRules[rule]) {
      seenRules[rule] = true;
      mergedRules.push(rule);
    }
  });
  customRules.forEach(function (rule) {
    if (!seenRules[rule]) {
      seenRules[rule] = true;
      mergedRules.push(rule);
    }
  });
  mergedRules.push("MATCH," + G.main);
  config.rules = mergedRules;

  // ===== DNS hardening =====
  // Important: fake-ip alone does not stop every leak. DNS must enter Mihomo and DNS
  // connections must follow routing rules. Browser/app DoH and Android Private DNS need separate handling.
  if (ENABLE_DNS_HARDENING) {
    var dns = config.dns && typeof config.dns === "object" ? config.dns : {};
    dns.enable = true;
    if (ENABLE_FAKE_IP_BY_DEFAULT && !dns["enhanced-mode"]) dns["enhanced-mode"] = "fake-ip";
    if (typeof dns["fake-ip-range"] !== "string") dns["fake-ip-range"] = "198.18.0.1/16";
    dns.ipv6 = false;

    if (!Array.isArray(dns["default-nameserver"]) || dns["default-nameserver"].length === 0) {
      dns["default-nameserver"] = ["223.5.5.5", "119.29.29.29"];
    }
    if (!Array.isArray(dns.nameserver) || dns.nameserver.length === 0) {
      dns.nameserver = ["https://cloudflare-dns.com/dns-query", "https://dns.google/dns-query"];
    }
    if (!Array.isArray(dns["proxy-server-nameserver"]) || dns["proxy-server-nameserver"].length === 0) {
      dns["proxy-server-nameserver"] = ["https://dns.alidns.com/dns-query", "https://doh.pub/dns-query"];
    }
    dns["respect-rules"] = true;

    var policy = dns["nameserver-policy"] && typeof dns["nameserver-policy"] === "object"
      ? dns["nameserver-policy"] : {};
    if (policy["geosite:cn"] === undefined) {
      policy["geosite:cn"] = [
        "https://doh.pub/dns-query",
        "https://dns.alidns.com/dns-query"
      ];
    }
    if (policy["geosite:category-ads-all"] === undefined) {
      policy["geosite:category-ads-all"] = "rcode://success";
    }
    dns["nameserver-policy"] = policy;

    var fakeFilter = Array.isArray(dns["fake-ip-filter"]) ? dns["fake-ip-filter"] : [];
    [
      "*.lan", "*.local", "*.arpa",
      "time.*.com", "ntp.*.com",
      "*.msftncsi.com", "*.msftconnecttest.com",
      "+.push.apple.com"
    ].forEach(function (domain) {
      if (fakeFilter.indexOf(domain) < 0) fakeFilter.push(domain);
    });
    dns["fake-ip-filter"] = fakeFilter;
    if (!dns["fake-ip-filter-mode"]) dns["fake-ip-filter-mode"] = "blacklist";
    config.dns = dns;
  }

  // Disable IPv6 at the core level by default to avoid IPv6 bypass when the proxy/TUN
  // does not carry IPv6. Set HARDEN_IPV6=false above if your IPv6 route is fully proxied.
  if (HARDEN_IPV6) config.ipv6 = false;

  // Add DNS hijacking only when DNS hardening is enabled and an enabled TUN inbound exists.
  // FlClash's own TUN switch remains controlled by the app.
  if (ENABLE_DNS_HARDENING && config.tun && typeof config.tun === "object" && config.tun.enable !== false) {
    var tun = config.tun;
    var hijack = Array.isArray(tun["dns-hijack"]) ? tun["dns-hijack"] : [];
    ["any:53", "tcp://any:53"].forEach(function (entry) {
      if (hijack.indexOf(entry) < 0) hijack.push(entry);
    });
    tun["dns-hijack"] = hijack;
    if (tun["strict-route"] === undefined) tun["strict-route"] = true;
    config.tun = tun;
  }

  return config;
}
