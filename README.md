# FlClash-Rules

FlClash / Mihomo 的 JavaScript 订阅覆写脚本。保留原订阅节点和 Proxy Providers，增加服务策略组、路由规则与基础 DNS 默认项。

## 文件

- [主脚本](./FlClash_Full_Routing_Override.js)
- [更新日志](./CHANGELOG.md)

## 功能

- 中国大陆域名与 IP 优先直连。
- 局域网、私有网段直连。
- 广告域名拦截（依赖当前 Mihomo geodata 中存在 `category-ads-all`）。
- AI 服务：OpenAI / ChatGPT、Claude、Gemini、Perplexity、Hugging Face、Poe、Cursor 等显式域名规则。
- Google、YouTube、Telegram、GitHub、Netflix、Spotify、Twitter/X、Facebook、Instagram、Discord 独立策略组。
- 其他非中国大陆流量交给「🚀 节点选择」。
- 从当前订阅动态读取节点和 Proxy Providers，不包含任何机场订阅地址或节点凭据。
- DNS 只补齐缺失字段，尽量保留订阅中已有的 DNS 设置。

## Raw 脚本地址

`https://raw.githubusercontent.com/laiqs7699-dev/FlClash-Rules/main/FlClash_Full_Routing_Override.js`

## 使用方法

1. 在 FlClash 的脚本管理入口添加上述 Raw URL，或复制主脚本完整内容新建脚本。
2. 在目标订阅的扩展 / 覆写设置中选择 **Script（脚本）** 模式，并关联刚添加的脚本。仅保存脚本并不代表已对订阅生效。
3. 预览最终配置，确认策略组、规则和原订阅节点正常后再应用。
4. 如使用脚本管理 DNS，请关闭 FlClash 中会覆盖脚本 DNS 的额外 DNS 覆写选项；不同版本菜单名称可能不同。
5. 如启动失败或网络异常，取消该订阅的脚本关联即可回退到原订阅配置。

## 重要兼容性说明

- 入口为 `function main(config) { ...; return config; }`。
- 这是 Override Script，不是可直接作为完整 YAML 订阅导入的文件。
- 建议使用支持 JavaScript Override 的 FlClash 版本及兼容的 Mihomo 内核。
- geosite 分类名称取决于 Mihomo geodata 数据源和版本；若某个 GEOSITE 规则报错，可先删除对应服务规则或更新 geodata。
- 广告规则可能误拦截少量网站资源，也不能保证拦截所有 App 内广告。
- 国内服务若使用海外 CDN / IP，可能需要针对性增加直连规则。
- AI 服务域名会变化，脚本会持续维护；个别服务仍可能需要在对应策略组中手动选择可用节点。
- DNS 解析器可用性受网络环境影响。若 DNS 异常，先关闭脚本 DNS 覆写或恢复订阅原 DNS，再检查核心日志。
- 首次启用前请备份订阅配置，并通过预览检查，不建议直接在重要网络环境中盲目应用。

## 参考

- [FlClash](https://github.com/chen08209/FlClash)
- [Mihomo 文档](https://wiki.metacubex.one/)
