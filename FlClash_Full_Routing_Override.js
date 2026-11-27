// FlClash 覆写脚本：全面分流
// 适用：FlClash / Mihomo，入口 main(config)
// 设计：保留订阅节点与原有配置；动态生成策略组；中国大陆优先直连；国外服务按类别分流。
// 注意：首次应用前建议备份订阅配置。规则集由 Mihomo 内置 geosite/geoip 数据库提供。

function main(config) {
  if (!config || typeof config !== "object") return config;

  var cfg = config;
  var proxyList = Array.isArray(cfg.proxies) ? cfg.proxies : [];
  var proxyNames = [];
  for (var i = 0; i < proxyList.length; i++) {
    if (proxyList[i] && proxyList[i].name && proxyNames.indexOf(proxyList[i].name) === -1) {
      proxyNames.push(proxyList[i].name);
    }
  }

  var providerMap = cfg["proxy-providers"] && typeof cfg["proxy-providers"] === "object"
    ? cfg["proxy-providers"] : {};
  var providerNames = Object.keys(providerMap);
  var groups = Array.isArray(cfg["proxy-groups"]) ? cfg["proxy-groups"] : [];
  var groupNames = [];
  for (var g = 0; g < groups.length; g++) {
    if (groups[g] && groups[g].name) groupNames.push(groups[g].name);
  }

  function uniqueName(base) {
    var name = base;
    var n = 2;
    while (groupNames.indexOf(name) !== -1) {
      name = base + " " + n;
      n++;
    }
    groupNames.push(name);
    return name;
  }

  // 若订阅没有可用节点/代理提供者，不创建指向不存在策略组的规则。
  var hasOutbound = proxyNames.length > 0 || providerNames.length > 0;
  if (!hasOutbound) {
    cfg["proxy-groups"] = groups;
    return cfg;
  }

  var names = {
    select: uniqueName("🚀 节点选择"),
    auto: uniqueName("♻️ 自动选择"),
    ai: uniqueName("🤖 AI 服务"),
    google: uniqueName("🔎 Google"),
    youtube: uniqueName("📺 YouTube"),
    telegram: uniqueName("✈️ Telegram"),
    github: uniqueName("🧑‍💻 GitHub"),
    media: uniqueName("🎬 国际流媒体"),
    social: uniqueName("🌐 海外社交")
  };

  var autoGroup = {
    name: names.auto,
    type: "url-test",
    url: "https://www.gstatic.com/generate_204",
    interval: 600,
    tolerance: 80,
    lazy: true
  };
  var selectGroup = {
    name: names.select,
    type: "select",
    proxies: [names.auto].concat(proxyNames)
  };

  if (providerNames.length) {
    autoGroup.use = providerNames.slice();
    selectGroup.use = providerNames.slice();
  }
  if (proxyNames.length) autoGroup.proxies = proxyNames.slice();

  var newGroups = [
    selectGroup,
    autoGroup,
    { name: names.ai, type: "select", proxies: [names.select, names.auto, "DIRECT"] },
    { name: names.google, type: "select", proxies: [names.select, names.auto, "DIRECT"] },
    { name: names.youtube, type: "select", proxies: [names.select, names.auto, "DIRECT"] },
    { name: names.telegram, type: "select", proxies: [names.select, names.auto, "DIRECT"] },
    { name: names.github, type: "select", proxies: [names.select, names.auto, "DIRECT"] },
    { name: names.media, type: "select", proxies: [names.select, names.auto, "DIRECT"] },
    { name: names.social, type: "select", proxies: [names.select, names.auto, "DIRECT"] }
  ];

  // 只在组名不存在时追加，避免重复应用脚本造成重复策略组。
  for (var ng = 0; ng < newGroups.length; ng++) {
    var exists = false;
    for (var eg = 0; eg < groups.length; eg++) {
      if (groups[eg] && groups[eg].name === newGroups[ng].name) exists = true;
    }
    if (!exists) groups.push(newGroups[ng]);
  }
  cfg["proxy-groups"] = groups;

  // 中国大陆、局域网和私有地址优先直连；广告域名优先拦截。
  var customRules = [
    "GEOSITE,category-ads-all,REJECT",
    "GEOSITE,private,DIRECT",
    "GEOIP,private,DIRECT,no-resolve",
    "GEOSITE,cn,DIRECT",
    "GEOIP,CN,DIRECT,no-resolve",
    "GEOSITE,category-ai-!cn," + names.ai,
    "GEOSITE,openai," + names.ai,
    "GEOSITE,anthropic," + names.ai,
    "GEOSITE,google," + names.google,
    "GEOSITE,youtube," + names.youtube,
    "GEOSITE,telegram," + names.telegram,
    "GEOSITE,github," + names.github,
    "GEOSITE,netflix," + names.media,
    "GEOSITE,spotify," + names.media,
    "GEOSITE,twitter," + names.social,
    "GEOSITE,facebook," + names.social,
    "GEOSITE,instagram," + names.social,
    "GEOSITE,discord," + names.social,
    "GEOSITE,geolocation-!cn," + names.select
  ];

  var rules = Array.isArray(cfg.rules) ? cfg.rules : [];
  var existingRules = {};
  for (var r = 0; r < rules.length; r++) existingRules[rules[r]] = true;
  var prependRules = [];
  for (var cr = 0; cr < customRules.length; cr++) {
    if (!existingRules[customRules[cr]]) prependRules.push(customRules[cr]);
  }
  cfg.rules = prependRules.concat(rules);

  // DNS：尽量保留订阅原设置，仅补齐缺失项并添加中国域名 DNS 策略。
  var dns = cfg.dns && typeof cfg.dns === "object" ? cfg.dns : {};
  if (dns.enable === undefined) dns.enable = true;
  if (!dns["enhanced-mode"]) dns["enhanced-mode"] = "fake-ip";
  if (!Array.isArray(dns["fake-ip-range"])) dns["fake-ip-range"] = "198.18.0.1/16";
  if (!Array.isArray(dns["default-nameserver"]) || dns["default-nameserver"].length === 0) {
    dns["default-nameserver"] = ["223.5.5.5", "119.29.29.29"];
  }
  if (!Array.isArray(dns.nameserver) || dns.nameserver.length === 0) {
    dns.nameserver = ["https://1.1.1.1/dns-query", "https://8.8.8.8/dns-query"];
  }
  if (!Array.isArray(dns["proxy-server-nameserver"]) || dns["proxy-server-nameserver"].length === 0) {
    dns["proxy-server-nameserver"] = ["https://dns.alidns.com/dns-query", "https://doh.pub/dns-query"];
  }
  var policy = dns["nameserver-policy"] && typeof dns["nameserver-policy"] === "object"
    ? dns["nameserver-policy"] : {};
  if (policy["geosite:cn"] === undefined) {
    policy["geosite:cn"] = ["https://dns.alidns.com/dns-query", "https://doh.pub/dns-query"];
  }
  if (policy["geosite:private"] === undefined) {
    policy["geosite:private"] = ["223.5.5.5", "119.29.29.29"];
  }
  dns["nameserver-policy"] = policy;
  if (dns["respect-rules"] === undefined) dns["respect-rules"] = true;
  cfg.dns = dns;

  return cfg;
}
