// FlClash / Mihomo JavaScript Override
// Entry: main(config). Keep your subscription nodes and providers; customize routing only.

function main(config) {
  if (!config || typeof config !== "object") return config;

  var proxies = Array.isArray(config.proxies) ? config.proxies : [];
  var proxyNames = [];
  for (var i = 0; i < proxies.length; i++) {
    if (proxies[i] && typeof proxies[i].name === "string" && proxyNames.indexOf(proxies[i].name) < 0) {
      proxyNames.push(proxies[i].name);
    }
  }

  var providers = config["proxy-providers"] && typeof config["proxy-providers"] === "object"
    ? config["proxy-providers"] : {};
  var providerNames = Object.keys(providers);
  var hasOutbound = proxyNames.length > 0 || providerNames.length > 0;
  if (!hasOutbound) return config;

  var groupNames = {
    select: "🚀 节点选择",
    auto: "♻️ 自动测速",
    ai: "🤖 AI 服务",
    google: "🔎 Google",
    youtube: "📺 YouTube",
    telegram: "✈️ Telegram",
    github: "🧑‍💻 GitHub",
    media: "🎬 国际流媒体",
    social: "🌐 海外社交"
  };

  // Replace only groups managed by this script, making repeated application idempotent.
  var managedNames = Object.keys(groupNames).map(function (k) { return groupNames[k]; });
  var groups = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"].filter(function (g) {
    return !g || managedNames.indexOf(g.name) < 0;
  }) : [];

  var auto = {
    name: groupNames.auto,
    type: "url-test",
    url: "https://www.gstatic.com/generate_204",
    interval: 600,
    tolerance: 80,
    lazy: true
  };
  if (proxyNames.length) auto.proxies = proxyNames.slice();
  if (providerNames.length) auto.use = providerNames.slice();

  var select = {
    name: groupNames.select,
    type: "select",
    proxies: [groupNames.auto].concat(proxyNames)
  };
  if (providerNames.length) select.use = providerNames.slice();
  select.proxies.push("DIRECT");

  groups.push(
    select,
    auto,
    { name: groupNames.ai, type: "select", proxies: [groupNames.select, groupNames.auto, "DIRECT"] },
    { name: groupNames.google, type: "select", proxies: [groupNames.select, groupNames.auto, "DIRECT"] },
    { name: groupNames.youtube, type: "select", proxies: [groupNames.select, groupNames.auto, "DIRECT"] },
    { name: groupNames.telegram, type: "select", proxies: [groupNames.select, groupNames.auto, "DIRECT"] },
    { name: groupNames.github, type: "select", proxies: [groupNames.select, groupNames.auto, "DIRECT"] },
    { name: groupNames.media, type: "select", proxies: [groupNames.select, groupNames.auto, "DIRECT"] },
    { name: groupNames.social, type: "select", proxies: [groupNames.select, groupNames.auto, "DIRECT"] }
  );
  config["proxy-groups"] = groups;

  var rules = [
    // Ads / trackers (Mihomo geodata must include this category).
    "GEOSITE,category-ads-all,REJECT",

    // Private networks and local names.
    "DOMAIN-SUFFIX,local,DIRECT",
    "DOMAIN-SUFFIX,lan,DIRECT",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,169.254.0.0/16,DIRECT,no-resolve",

    // AI products: explicit domains avoid relying on optional geosite labels.
    "DOMAIN-SUFFIX,openai.com," + groupNames.ai,
    "DOMAIN-SUFFIX,chatgpt.com," + groupNames.ai,
    "DOMAIN-SUFFIX,oaistatic.com," + groupNames.ai,
    "DOMAIN-SUFFIX,oaiusercontent.com," + groupNames.ai,
    "DOMAIN-SUFFIX,anthropic.com," + groupNames.ai,
    "DOMAIN-SUFFIX,claude.ai," + groupNames.ai,
    "DOMAIN-SUFFIX,claudeusercontent.com," + groupNames.ai,
    "DOMAIN-SUFFIX,gemini.google.com," + groupNames.ai,
    "DOMAIN-SUFFIX,ai.google.dev," + groupNames.ai,
    "DOMAIN-SUFFIX,deepmind.google," + groupNames.ai,
    "DOMAIN-SUFFIX,perplexity.ai," + groupNames.ai,
    "DOMAIN-SUFFIX,pplx.ai," + groupNames.ai,
    "DOMAIN-SUFFIX,huggingface.co," + groupNames.ai,
    "DOMAIN-SUFFIX,hf.co," + groupNames.ai,
    "DOMAIN-SUFFIX,poe.com," + groupNames.ai,
    "DOMAIN-SUFFIX,character.ai," + groupNames.ai,
    "DOMAIN-SUFFIX,cursor.com," + groupNames.ai,
    "DOMAIN-SUFFIX,windsurf.com," + groupNames.ai,
    "DOMAIN-SUFFIX,x.ai," + groupNames.ai,
    "DOMAIN-SUFFIX,grok.com," + groupNames.ai,
    "DOMAIN-SUFFIX,mistral.ai," + groupNames.ai,
    "DOMAIN-SUFFIX,groq.com," + groupNames.ai,
    "DOMAIN-SUFFIX,cohere.com," + groupNames.ai,
    "DOMAIN-SUFFIX,windsurf.com," + groupNames.ai,

    // Major services.
    "GEOSITE,google," + groupNames.google,
    "GEOSITE,youtube," + groupNames.youtube,
    "GEOSITE,telegram," + groupNames.telegram,
    "GEOSITE,github," + groupNames.github,
    "GEOSITE,netflix," + groupNames.media,
    "GEOSITE,spotify," + groupNames.media,
    "GEOSITE,twitter," + groupNames.social,
    "GEOSITE,facebook," + groupNames.social,
    "GEOSITE,instagram," + groupNames.social,
    "GEOSITE,discord," + groupNames.social,

    // China direct, then other non-China traffic via proxy.
    "GEOSITE,cn,DIRECT",
    "GEOIP,CN,DIRECT,no-resolve",
  ];

  var existing = Array.isArray(config.rules) ? config.rules : [];
  var seen = {};
  var merged = [];
  for (var j = 0; j < rules.length; j++) {
    if (!seen[rules[j]]) {
      seen[rules[j]] = true;
      merged.push(rules[j]);
    }
  }
  for (var k = 0; k < existing.length; k++) {
    // Replace any subscription catch-all so unmatched overseas traffic uses this script's proxy selector.
    if (typeof existing[k] === "string" && existing[k].indexOf("MATCH,") === 0) continue;
    if (!seen[existing[k]]) {
      seen[existing[k]] = true;
      merged.push(existing[k]);
    }
  }
  merged.push("MATCH," + groupNames.select);
  config.rules = merged;

  // DNS: preserve existing user values and only fill missing fields.
  var dns = config.dns && typeof config.dns === "object" ? config.dns : {};
  if (dns.enable === undefined) dns.enable = true;
  if (!dns["enhanced-mode"]) dns["enhanced-mode"] = "fake-ip";
  if (typeof dns["fake-ip-range"] !== "string") dns["fake-ip-range"] = "198.18.0.1/16";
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
  dns["nameserver-policy"] = policy;
  if (dns["respect-rules"] === undefined) dns["respect-rules"] = true;
  config.dns = dns;

  return config;
}
