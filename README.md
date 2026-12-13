# Chatbox for HarmonyOS

[![HarmonyOS](https://img.shields.io/badge/HarmonyOS-API_24-2563eb)](#开发环境) [![License](https://img.shields.io/badge/license-GPLv3-16845b)](LICENSE)

**非官方社区移植 · 社区体验版**　基于 [Chatbox CE 1.25.0](https://github.com/chatboxai/chatbox/tree/1120dbe63fce3928f7ec0dd59430cd4269f1b2b9)，在鸿蒙手机上直接运行，无需卓易通。

应用使用 ArkTS 和 ArkWeb 在本地加载 Chatbox 移动端界面，并通过 NetworkKit 处理模型请求。你可以使用自己的 API Key，选择已有服务或添加自定义 HTTPS 接口。界面随应用打包，模型推理仍需连接你选择的服务。

## [下载体验版](https://github.com/liuhaokun7/Chatbox-HarmonyOS/releases/latest)

**[下载 DevEco 工程 ZIP](https://github.com/liuhaokun7/Chatbox-HarmonyOS/releases/latest/download/Chatbox-HarmonyOS-DevEco.zip)**　·　[下载未签名 HAP](https://github.com/liuhaokun7/Chatbox-HarmonyOS/releases/latest/download/Chatbox-HarmonyOS-unsigned.hap)

第一次体验请选 **DevEco 工程 ZIP**。界面已编译好，无需 Git、Node.js 或 pnpm。电脑安装 [DevEco Studio](https://developer.huawei.com/consumer/cn/deveco-studio/) 和 HarmonyOS SDK 6.1.1（API 24）后，按以下步骤操作。

1. 解压 ZIP，用 DevEco Studio 打开包含 `build-profile.json5` 的 **Chatbox-HarmonyOS** 文件夹。
2. 手机开启 USB 调试，连接自己的电脑并确认授权。在 **文件 → 项目结构 → 项目 → 签名配置** 选择 **default**，勾选 **自动生成签名文件**，登录自己的开发者账号后点击 **应用 → 确定**。[华为签名指南](https://developer.huawei.com/consumer/cn/doc/harmonyOS-guides/ide-hmos-signing/)
3. 选择 **entry** 和已连接的手机，点击 **▶ Run**。打开应用后，可在 **设置 → 模型提供方** 中配置自带的 API Key。

> **只有手机？** 当前没有免电脑的安装渠道。HAP 需要自行签名，适合已有签名工具的用户。GitHub 自动附带的 Source code 压缩包需要从源码构建。请保留原应用和独立备份，确认迁移成功后再考虑卸载。

## 当前体验

| 项目 | 验证范围 |
| --- | --- |
| 安装与启动 | HUAWEI Pura 70 Ultra，HarmonyOS 7.0（API 26） |
| 网络与登录 | 真机通过 ArkWeb 授权检查，公开接口返回 HTTP 200，已收到用户登录成功反馈 |
| 模型配置、流式消息和重载恢复 | 使用模拟接口和浏览器触屏环境测试，真实服务兼容性取决于提供方 |
| 语音、附件、备份导入导出、Agent 工作区、后台保活 | 尚未完整适配或验证，欢迎提交复现步骤 |

## 开发环境

已测试 Windows、Git、Node.js 22.22.0、pnpm 10.33.0、DevEco Studio 6.1 及 HarmonyOS SDK 6.1.1（API 24）。首次构建需连接 GitHub 和 npm。请预留足够磁盘空间，前端构建允许 Node 使用最高约 7 GB 堆内存。

## 从源码安装

1. 在电脑上运行以下命令。也可以通过 GitHub 的 **Code → Download ZIP** 解压后，在项目根目录执行最后一行。两种方式都需要 Git。

   ```sh
   git clone https://github.com/liuhaokun7/Chatbox-HarmonyOS.git
   cd Chatbox-HarmonyOS
   pnpm run prepare:mobile
   ```

2. 看到 `Ready` 后，用 DevEco Studio 打开项目根目录。脚本会生成 `build-profile.json5` 和本地前端资源。重新运行不会覆盖已有签名设置。
3. 在自己的测试手机上启用 USB 调试并连接可信电脑。打开 **文件 → 项目结构 → 项目 → 签名配置**，选择 **default**，勾选 **自动生成签名文件**。在本机登录华为开发者账号，按提示完成设备关联并保存。若包名冲突，先修改 `AppScope/app.json5` 的 `bundleName`，再生成签名。
4. 选择 **entry** 和目标手机，点击 **Run**。首次打开可选 **跳过引导 → 设置 → 模型提供方**，填入自己的 API Key 并选择模型。

## 隐私与数据

- 会话和设置保存在应用内的 IndexedDB。密钥没有额外的应用层加密，建议使用额度受限的测试密钥。清除数据、卸载或更换包名可能导致原记录不可用。
- 请求会发送到你选择的模型提供方。应用也会访问 Chatbox 官方服务获取配置等信息。请自行核对目标域名、服务条款与费用。
- 请勿在 Issue、截图或提交中包含真实密钥、邮件验证码、聊天备份、证书、设备标识或个人签名配置。切勿上传本地的 `build-profile.json5`。

## 开发与测试

`scripts/prepare.mjs` 从上游取得固定提交，在 `.work/chatbox` 应用 `renderer/harmony.patch` 和两个网络适配文件，再按上游锁文件安装依赖并构建。构建产物输出到 `entry/src/main/resources/rawfile`。要修改前端，请把改动保存在 `renderer/` 下。只修改临时目录中的文件无法让其他人复现。

```sh
pnpm test
# 可选，在准备好前端资源后运行模拟登录和对话测试
python -m pip install playwright
python -m playwright install chromium
python tests/login_smoke.py
python tests/smoke.py
```

模拟测试阻断外部网络，不需要个人账户或密钥。反馈问题时请附系统版本、机型、复现步骤、预期和实际结果。请先遮挡隐私信息。

## 来源与许可

基于 [Chatbox 社区版](https://github.com/chatboxai/chatbox)，沿用 [GPL-3.0](LICENSE)。界面、应用图标及相关名称来自上游，权利归原作者及相应权利人所有。本项目与 Chatbox 官方无隶属关系。

2026-12-13 的移植修改包括鸿蒙应用入口、本地资源加载、文件选择、来源受限的网络桥接、移动端存储适配和模拟测试。第三方依赖各自遵循其原有许可。
