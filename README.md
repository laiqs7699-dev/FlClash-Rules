# FlClash-Rules

面向 FlClash / Mihomo 的 JavaScript 覆写脚本，目标是尽量不改动机场订阅原始节点，同时补充分流策略组、规则和 DNS 优化。

## 文件

- `FlClash_Full_Routing_Override.js`：主覆写脚本。
- `CHANGELOG.md`：版本记录。

## 功能概览

- 中国大陆域名（GEOSITE,CN）和中国大陆 IP（GEOIP,CN）优先直连。
- 私有地址和局域网地址直连。
- 广告域名规则拦截（依赖 Mihomo 内置 geosite 数据库）。
- AI 服务、Google、YouTube、Telegram、GitHub、国际流媒体、海外社交分别设置策略组。
- 其他非中国大陆流量进入「🚀 节点选择」。
- 根据订阅中的节点或 proxy-providers 动态生成「♻️ 自动选择」和策略组，不写死机场节点名称。
- DNS 尽量保留订阅原设置；在缺少相关字段时补充 Fake-IP、国内 DNS 和 nameserver-policy。

## 导入方式

1. 在 FlClash 中打开「工具/设置」里的脚本管理入口（不同版本菜单名称可能略有差异）。
2. 添加脚本，选择通过 URL 远程下载，或复制本仓库 JS 文件的完整内容。
3. 回到对应订阅的「覆写/扩展」设置，将模式切换为「脚本」，并选中刚添加的脚本。
4. 先使用预览功能检查生成的策略组和规则，再应用配置。
5. 在代理组中选择「🚀 节点选择」或某个服务专属组。

脚本原始链接：

`https://raw.githubusercontent.com/laiqs7699-dev/FlClash-Rules/main/FlClash_Full_Routing_Override.js`

## 重要说明

- 本脚本是**订阅覆写脚本**，不是可直接作为完整订阅导入的 YAML 配置。
- 需要使用支持 JavaScript 覆写脚本的 FlClash 版本和 Mihomo 核心。
- 广告拦截依赖 Mihomo 当前使用的 geosite 数据库；域名规则无法覆盖所有应用内广告或 IP 广告。
- DNS 字段会尽量保留订阅原值，但不同机场配置和 FlClash/Mihomo 版本可能存在差异。首次使用请先备份原配置并预览；若出现启动错误，关闭该覆写即可恢复原订阅。
- 「中国大陆直连」依赖 geosite-cn / geoip-cn 数据准确性；个别国内服务使用海外 CDN 或海外 IP 时，仍可能需要自定义规则。
- 规则集不包含任何节点、订阅地址、账号或密钥。

## 规则来源与参考

- [FlClash](https://github.com/chen08209/FlClash)
- [Mihomo 文档](https://wiki.metacubex.one/)
- [MetaCubeX/meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat)
