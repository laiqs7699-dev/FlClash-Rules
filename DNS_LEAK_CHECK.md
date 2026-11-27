# DNS 防泄漏检查与配置说明

## 先理解：DNS 泄漏是什么

代理只接管网页连接，不代表 DNS 查询也一定走代理。DNS 查询可能来自 Android 系统、浏览器 Secure DNS、应用内 DNS-over-HTTPS（DoH）或 DNS-over-TLS（DoT）。Fake-IP 是 Mihomo 的域名处理模式，不会自动拦截所有绕过 Mihomo 的 DNS 流量。

## 本脚本做了什么

1. 开启 Mihomo DNS，并在未设置时默认使用 Fake-IP。
2. 设置默认引导 DNS 为国内公共 DNS IP，避免解析 DoH 服务域名时产生循环依赖。
3. 普通域名默认使用 Cloudflare / Google DoH。
4. 通过 `respect-rules: true` 让 DNS 出站连接遵守分流规则，并设置 `proxy-server-nameserver` 专门解析代理节点域名。
5. 为中国域名规则集指定 AliDNS / DNSPod，避免国内域名完全依赖海外 DNS。
6. 对广告域名增加 DNS 层面的 `rcode://success` 策略。
7. 默认关闭核心 IPv6，避免 IPv4 代理已接管、IPv6 却从物理网络直出的情况。
8. 若订阅原本已有启用的 TUN 配置，则补充 `any:53`、`tcp://any:53` DNS 劫持，并在未设置时启用 strict-route。

## FlClash / Android 端必须检查

- **使用 TUN/VPN 模式**：仅系统代理模式不能接管所有应用的系统 DNS 和非代理感知流量。
- **Android 私人 DNS**：如果手动指定了 DoT 提供商，它可能绕过 Mihomo DNS。排查时先设为关闭/自动（优先按当前网络情况测试），不要强制绑定一个不受代理接管的私人 DNS。
- **浏览器安全 DNS**：Chrome、Firefox 等浏览器可能自带 DoH。测试时先关闭 Secure DNS 或设为跟随系统；如果保留自定义 DoH，确保 DoH 连接本身也通过代理。
- **IPv6**：脚本默认关闭核心 IPv6。如果你开启了系统 IPv6，但 FlClash/TUN 没有接管 IPv6，仍可能出现出口不一致。不要只看 DNS 测试页面，应同时检查 IPv4 和 IPv6 出口。
- **FlClash 本地 DNS/TUN 覆写**：客户端设置可能覆盖订阅脚本。检查最终运行配置和启动日志，而不只看脚本内容。

## 测试流程

1. 断开其他 VPN/代理，连接 FlClash，并确保处于 Rule 模式、TUN/VPN 已启用。
2. 在浏览器打开 [DNSLeakTest](https://www.dnsleaktest.com/) 做 Extended Test，再打开 [BrowserLeaks DNS](https://browserleaks.com/dns)。
3. 检查解析器列表：不应出现你本地宽带/移动运营商的 DNS。解析器位于代理出口国家或你主动选择的公共 DNS 网络，并不自动代表泄漏。
4. 访问 IP 检测站点，分别检查 IPv4 与 IPv6 出口。若 IPv6 显示本地运营商地址，而 IPv4 是代理出口，则是 IPv6 旁路问题。
5. 分别在 Wi-Fi 和移动数据下测试；切换网络后重新测试。
6. 若仍有泄漏，临时关闭浏览器 Secure DNS、Android 私人 DNS，再测试；然后查看 FlClash 日志中 DNS 连接是否按预期走代理。
7. 调试完成后把日志级别恢复正常。分享日志前删除订阅链接、节点域名、IP、用户名和其他隐私信息。

## 如何判断结果

- **ISP DNS 出现在测试结果中**：可能是系统 DNS、私人 DNS、浏览器 DoH 或 TUN 接管未生效，需要逐项定位。
- **显示 Cloudflare / Google / DNSPod / AliDNS**：这通常是使用了这些公共解析器，不等于 ISP 泄漏；还要核对其出站路径和出口 IP。
- **解析器国家和代理节点国家不同**：不一定是泄漏。DNS 解析器的网络位置与网页流量出口可以不同。
- **IPv6 地址暴露本地运营商**：检查核心 IPv6、系统 IPv6 和 TUN IPv6 接管。不要仅通过更换 DNS 解决。
- **应用能联网但测试站点显示多个解析器**：可能是浏览器/应用使用了自己的 DoH，需分别检查。

## 参考文档

- [Mihomo DNS](https://wiki.metacubex.one/en/config/dns/)
- [Mihomo TUN](https://wiki.metacubex.one/en/config/inbound/tun/)
- [MetaCubeX/meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat)
- [DNSLeakTest](https://www.dnsleaktest.com/)
- [BrowserLeaks DNS](https://browserleaks.com/dns/)
