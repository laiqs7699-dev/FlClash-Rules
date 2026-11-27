// FlClash-Rules · Advanced Override
// Tested by static review against current Mihomo config fields; device-level runtime validation is still required.
// Keep your subscription nodes and proxy-providers. No subscription URL or credentials are collected.

function main(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("FlClash-Rules: invalid profile config");
  }

  // ===== User-adjustable safety switches =====
  var HARDEN_IPV6 = true;          // false to preserve IPv6; true reduces IPv6 route/DNS leak risk.
  var ENABLE_FAKE_IP_BY_DEFAULT = true;
  var ENABLE_DNS_HARDENING = true;

  // ===== Detect current subscription nodes/providers =====
  var proxies = Array.isArray(config.proxies) ? config.proxies : [];
  var providers = config["proxy-providers"] && typeof config["proxy-providers"] === "object"
    ? config["proxy-providers"] : {};
  var hasOutbound = proxies.length > 0 || Object.keys(providers).length > 0;
  if (!hasOutbound) {
    throw new Error("FlClash-Rules: no proxies or proxy-providers found; check the selected profile.");
  }

  // ===== Strategy group names =====
  var G = {
    main: "🚀 节点总选择",
    manual: "🖐️ 手动选择",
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

  // Node names are not standardized. These expressions cover common Chinese/English labels and flags.
  var regions = [
    { key: "hk", name: "🇭🇰 香港", filter: "(?i)(香港|港|HK|HKG|Hong[ ._-]?Kong|🇭🇰)" },
    { key: "tw", name: "🇹🇼 台湾", filter: "(?i)(台湾|台灣|台北|新北|TW|TWN|Taiwan|Taipei|🇹🇼)" },
    { key: "jp", name: "🇯🇵 日本", filter: "(?i)(日本|东京|東京|大阪|JP|JPN|Japan|Tokyo|Osaka|🇯🇵)" },
    { key: "sg", name: "🇸🇬 新加坡", filter: "(?i)(新加坡|狮城|獅城|SG|SGP|Singapore|🇸🇬)" },
    { key: "us", name: "🇺🇸 美国", filter: "(?i)(美国|美國|洛杉矶|洛杉磯|圣何塞|聖何塞|纽约|紐約|西雅图|西雅圖|US|USA|United States|Los Angeles|San Jose|New York|Seattle|🇺🇸)" },
    { key: "kr", name: "🇰🇷 韩国", filter: "(?i)(韩国|韓國|首尔|首爾|KR|KOR|Korea|Seoul|🇰🇷)" },
    { key: "uk", name: "🇬🇧 英国", filter: "(?i)(英国|英國|伦敦|倫敦|UK|GBR|United Kingdom|London|🇬🇧)" },
    { key: "de", name: "🇩🇪 德国", filter: "(?i)(德国|德國|法兰克福|法蘭克福|DE|DEU|Germany|Frankfurt|🇩🇪)" },
    { key: "fr", name: "🇫🇷 法国", filter: "(?i)(法国|法國|巴黎|FR|FRA|France|Paris|🇫🇷)" },
    { key: "ca", name: "🇨🇦 加拿大", filter: "(?i)(加拿大|多伦多|多倫多|温哥华|溫哥華|CA|CAN|Canada|Toronto|Vancouver|🇨🇦)" },
    { key: "nl", name: "🇳🇱 荷兰", filter: "(?i)(荷兰|荷蘭|阿姆斯特丹|NL|NLD|Netherlands|Amsterdam|🇳🇱)" },
    { key: "au", name: "🇦🇺 澳大利亚", filter: "(?i)(澳大利亚|澳洲|悉尼|墨尔本|墨爾本|AU|AUS|Australia|Sydney|Melbourne|🇦🇺)" },
    { key: "in", name: "🇮🇳 印度", filter: "(?i)(印度|孟买|孟買|IN|IND|India|Mumbai|🇮🇳)" }
  ];

  var regionFilterParts = regions.map(function (r) { return r.filter; });
  var otherExclude = regionFilterParts.join("|");
  var regionGroupNames = regions.map(function (r) { return r.name + " · 地区选择"; });

  var managedNames = Object.keys(G).map(function (k) { return G[k]; });
  regions.forEach(function (r) {
    managedNames.push(r.name + " · 自动测速");
    managedNames.push(r.name + " · 地区选择");
  });

  // Remove only groups owned by this script, so reapplying the script is idempotent.
  var oldGroups = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];
  var groups = oldGroups.filter(function (group) {
    return !group || managedNames.indexOf(group.name) < 0;
  });

  var TEST_URL = "https://www.gstatic.com/generate_204";
  var TEST_INTERVAL = 600;
  var TEST_TIMEOUT = 5000;
  var AUTO_EXCLUDE = "(?i)(过期|到期|剩余流量|流量用尽|官网|客服|公告|倍率说明|重置时间|维护中)";

  // One global manual selector: exposes all nodes from inline proxies and proxy-providers.
  groups.push({
    name: G.manual,
    type: "select",
    "include-all": true,
    proxies: ["DIRECT"],
    "empty-fallback": "DIRECT"
  });

  // Global automatic selection and failover.
  groups.push({
    name: G.auto,
    type: "url-test",
    "include-all": true,
    "exclude-filter": AUTO_EXCLUDE,
    url: TEST_URL,
    interval: TEST_INTERVAL,
    tolerance: 80,
    timeout: TEST_TIMEOUT,
    "expected-status": "204",
    lazy: true,
    "empty-fallback": "DIRECT"
  });
  groups.push({
    name: G.fallback,
    type: "fallback",
    "include-all": true,
    "exclude-filter": AUTO_EXCLUDE,
    url: TEST_URL,
    interval: TEST_INTERVAL,
    timeout: TEST_TIMEOUT,
    "max-failed-times": 3,
    "expected-status": "204",
    lazy: true,
    "empty-fallback": "DIRECT"
  });

  // Each regional selector offers that region's auto-test group plus individual matching nodes.
  regions.forEach(function (region) {
    var autoName = region.name + " · 自动测速";
    var selectName = region.name + " · 地区选择";
    groups.push({
      name: autoName,
      type: "url-test",
      "include-all": true,
      filter: region.filter,
      "exclude-filter": AUTO_EXCLUDE,
      url: TEST_URL,
      interval: TEST_INTERVAL,
      tolerance: 80,
      timeout: TEST_TIMEOUT,
      "expected-status": "204",
      lazy: true,
      "empty-fallback": "DIRECT"
    });
    groups.push({
      name: selectName,
      type: "select",
      "include-all": true,
      filter: region.filter,
      proxies: [autoName],
      "empty-fallback": "DIRECT"
    });
  });

  // Other regions catches nodes that did not match the named region expressions.
  groups.push({
    name: "🌍 其他地区 · 自动测速",
    type: "url-test",
    "include-all": true,
    "exclude-filter": otherExclude + "|" + AUTO_EXCLUDE,
    url: TEST_URL,
    interval: TEST_INTERVAL,
    tolerance: 80,
    timeout: TEST_TIMEOUT,
    "expected-status": "204",
    lazy: true,
    "empty-fallback": "DIRECT"
  });
  groups.push({
    name: "🌍 其他地区 · 地区选择",
    type: "select",
    "include-all": true,
    "exclude-filter": otherExclude,
    proxies: ["🌍 其他地区 · 自动测速"],
    "empty-fallback": "DIRECT"
  });

  var serviceChoices = [G.auto, G.fallback, G.manual].concat(regionGroupNames).concat([
    "🌍 其他地区 · 地区选择",
    "DIRECT"
  ]);

  // Main default selector lets the user switch between auto, failover, all-node manual and regions.
  groups.push({
    name: G.main,
    type: "select",
    proxies: serviceChoices
  });

  [
    G.ai, G.google, G.youtube, G.telegram, G.github, G.media, G.social, G.games
  ].forEach(function (name) {
    groups.push({
      name: name,
      type: "select",
      proxies: serviceChoices
    });
  });

  config["proxy-groups"] = groups;

  // ===== Mainland / private / service routing rules =====
  // CN domain rule provider is sourced from MetaCubeX/meta-rules-dat.
  // A unique provider key avoids collisions with an existing subscription provider.
  var ruleProviders = config["rule-providers"] && typeof config["rule-providers"] === "object"
    ? config["rule-providers"] : {};
  if (!ruleProviders["flclash-cn"]) {
    ruleProviders["flclash-cn"] = {
      type: "http",
      behavior: "domain",
      format: "mrs",
      url: "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs",
      path: "./rule_providers/flclash-cn.mrs",
      interval: 86400
    };
  }
  config["rule-providers"] = ruleProviders;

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

    // China direct: curated domain set first, then geosite and geoip fallback.
    "RULE-SET,flclash-cn,DIRECT",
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
  customRules.forEach(function (rule) {
    if (!seenRules[rule]) {
      seenRules[rule] = true;
      mergedRules.push(rule);
    }
  });
  oldRules.forEach(function (rule) {
    // Replace previous catch-all rules so the final fallback is controlled by this script.
    if (typeof rule === "string" && /^(MATCH|FINAL),/i.test(rule)) return;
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
    if (policy["rule-set:flclash-cn"] === undefined) {
      policy["rule-set:flclash-cn"] = [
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

  // Add DNS hijacking only when the profile already declares an enabled TUN inbound.
  // FlClash's own TUN switch remains controlled by the app.
  if (config.tun && typeof config.tun === "object" && config.tun.enable !== false) {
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
