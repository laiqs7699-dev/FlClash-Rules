# FlClash-Rules

面向 FlClash / Mihomo 的普通节点（`proxies`）订阅覆写脚本。扫描当前配置中的节点名称，只为实际识别到的地区创建策略组；不依赖 `proxy-providers`。

## 快速入口

- 主脚本：[FlClash_Full_Routing_Override.js](./FlClash_Full_Routing_Override.js)
- DNS 防泄漏指南：[DNS_LEAK_CHECK.md](./DNS_LEAK_CHECK.md)
- 更新日志：[CHANGELOG.md](./CHANGELOG.md)

Raw 地址：

`https://raw.githubusercontent.com/laiqs7699-dev/FlClash-Rules/main/FlClash_Full_Routing_Override.js`

## 功能表

| 模块 | 功能 | 说明 |
|---|---|---|
| 总策略 | 节点总选择 | 在全局自动测速、故障自动切换、各地区组之间切换；不再生成全局手动选择组 |
| 手动节点 | 不单独生成全局手动组 | 具体节点可在对应地区组内直接选择；无法识别地区的节点仍由全局自动/故障组覆盖 |
| 自动测速 | 全局自动测速 | 按延迟测试可用节点；隐藏于前端列表，供其他策略引用；检测间隔 900 秒、超时 3 秒 |
| 故障切换 | 故障自动切换 | 当前线路失败后切换到其他可用节点 |
| 地区分组 | 动态识别常见国家/地区名称、城市、缩写及国家旗帜 | 每个识别到的地区只创建一个可见 `select` 组；默认选项为隐藏的地区自动测速组，也可直接选择该地区的具体节点 |
| AI | OpenAI、ChatGPT、Claude、Gemini、Perplexity、Hugging Face、Poe、Cursor、Windsurf、Grok、Mistral 等 | 可单独选择手动节点、自动、故障切换或地区组 |
| Google / YouTube | 独立策略组 | 可分别选择地区或节点 |
| 通讯与开发 | Telegram、GitHub | 独立策略组 |
| 媒体与社交 | Netflix、Spotify、Disney+、Prime Video、X、Facebook、Instagram、Discord、Reddit、WhatsApp、TikTok | 独立策略组 |
| 游戏 | Steam、Epic、Xbox、PlayStation、Nintendo | 独立策略组 |
| 国内流量 | 国内域名和 IP 直连 | 使用内核 GEOSITE + GEOIP，不再额外加载重复的中国域名 MRS |
| 广告 | 广告域名拦截 | 路由规则 REJECT + DNS rcode 拦截 |
| DNS | 默认保留订阅原有 DNS 配置；可手动启用脚本 DNS 加固 | 默认不强制开启 Fake-IP、DoH 或 DNS 劫持，避免覆盖原配置 |
| IPv6 | 默认关闭核心 IPv6 | 防止代理不承载 IPv6 时从物理网络旁路；可在脚本中关闭此选项 |

## 地区组如何工作

脚本执行时扫描 `config.proxies`。地区识别优先匹配内置的中文/英文国家名称、常见城市和缩写；同时支持国家/地区旗帜 Emoji、常见 ISO 两位国家代码，以及以两位大写地区代码加节点编号命名的节点（例如 `AL-01`）。遇到未内置名称的旗帜或地区代码时，会按代码动态创建地区组。每个地区只生成一个可见 `select` 组：首项是隐藏的地区 `url-test` 自动测速组，其余选项是该地区的具体节点，因此可自动选择，也可直接手动固定节点。无法识别且没有旗帜的自定义命名节点不会丢失，仍可在全局手动节点组中选择；不会额外生成「其他地区」组。订阅更新后重新执行脚本即可按最新节点重建地区组。

AI、Google、YouTube 等服务组都可以选择：隐藏的全局自动测速、故障自动切换、各个地区组或 DIRECT。每个地区组仍可直接选择具体节点，不再提供全局手动选择组。`hidden: true` 是否从 FlClash 界面隐藏，取决于当前前端版本是否读取 Mihomo 的隐藏组标记。

## DNS 防泄漏说明

脚本设置 DNS 规则和加密解析器，但**单靠脚本不能保证绝对零泄漏**。请同时查看 [DNS_LEAK_CHECK.md](./DNS_LEAK_CHECK.md)：

- FlClash 使用 TUN/VPN 模式接管系统流量；检查 DNS hijack / strict-route 是否生效。
- Android 系统「私人 DNS」不要强制指定一个绕过代理的 DoT 服务；排查时建议暂时关闭后测试。
- 浏览器 Secure DNS / 应用内 DoH 可能绕过系统 DNS 设置，需要关闭、设为跟随系统，或确保其连接也通过代理。
- DNS 测试应在连接 VPN 后进行，并区分 DNS 解析器位置与真正的 ISP DNS 泄漏。
- 如果你需要 IPv6，请先确认 IPv6 DNS 与 IPv6 流量均经过 TUN/代理，再将脚本中的 `HARDEN_IPV6` 改为 `false`。

## 安装

1. 备份当前订阅和覆写设置。
2. 在 FlClash 的脚本管理入口添加 Raw 地址，或复制主脚本全文。
3. 在目标订阅的覆写设置中选择 Script 模式并关联脚本。
4. 确认 FlClash 处于 Rule 模式，并启用 TUN/VPN 接管。
5. 预览最终配置，检查地区组、服务组和规则引用，再应用。
6. 如果内核启动失败，取消该订阅的脚本关联即可回退。

## 兼容性与限制

- 本版本面向普通 `proxies` 节点列表；如果配置仅有 `proxy-providers`，请勿使用此动态扫描版本。
- 使用 Mihomo / Meta 内核的 Proxy Group、Rule Provider、DNS 与 TUN 字段。
- 地区分组依赖节点命名；脚本不能从节点 IP 精确反推真实地理位置。
- 自动测速依赖节点名称筛选结果和测试地址可达性；某些机场限制测速或屏蔽测试站点时，自动组结果会不准确。
- 中国域名直接使用内核 GEOSITE 数据，不再额外下载 cn.mrs；若原配置明确设置了 geodata-loader，则尊重原值，否则补充 memconservative（Mihomo 默认内存保守加载模式）。
- 个别 geosite 标签依赖 Mihomo geodata 版本；如果启动日志提示未知标签，应删除对应标签规则或更新 geodata。
- 广告拦截可能误伤少数网站资源，无法保证拦截所有 App 内广告。
- 关闭 IPv6 可能影响 IPv6-only 网络；只有确认 IPv6 代理链路完整时才建议重新开启。
- 规则组和 默认不注入 DNS 加固配置；如需启用，可在脚本顶部将 ENABLE_DNS_HARDENING 改为 true。启用后仍需检查最终运行配置与 FlClash 本地 DNS/TUN 设置。

## 参考

- [FlClash](https://github.com/chen08209/FlClash)
- [Mihomo DNS 文档](https://wiki.metacubex.one/en/config/dns/)
- [Mihomo Proxy Groups 文档](https://wiki.metacubex.one/en/config/proxy-groups/)
- [Mihomo TUN 文档](https://wiki.metacubex.one/en/config/inbound/tun/)
- [MetaCubeX/meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat)
