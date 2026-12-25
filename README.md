<div align="center">

  <img src="public/icon.svg" alt="哈狸下载站图标" width="96" />

# 哈狸下载站

面向 X（Twitter）、Instagram、TikTok 和 Facebook 的媒体下载工具，可在浏览器中预览和保存图片、视频等媒体文件。

[![Built with vinext](https://img.shields.io/badge/built%20with-vinext-646CFF)](#从源码运行与构建)
[![Cloudflare Workers](https://img.shields.io/badge/runtime-Cloudflare%20Workers-F38020)](#从源码运行与构建)
[![License](https://img.shields.io/badge/license-GPL--3.0-lightgrey)](LICENSE)

[平台支持](#平台支持) · [功能](#功能概览) · [使用](#使用说明) · [运行与构建](#从源码运行与构建) · [数据与隐私](#数据与隐私)

</div>

---

> [!IMPORTANT]
> 本项目是供个人使用的非官方工具。请仅下载你有权保存的内容。需要填写登录会话时，请使用本地实例或自己控制的部署环境。

## 平台支持

| 平台 | 支持状态 |
| --- | --- |
| X（Twitter） | 已支持公开帖子和用户时间线查询，以及图片、视频和 GIF 动图下载 |
| Instagram | 填写 Instagram `sessionid` 后查询 Reel 或视频帖子，支持轮播视频下载 |
| TikTok | 使用公开视频链接或分享短链接查询、预览和保存可下载的 MP4 |
| Facebook | 使用公开的 Watch、Reel、视频页或分享短链接查询、预览和保存可用的 MP4 |

## 功能概览

### X（Twitter）

- 通过帖子链接查询单条 X 公开帖子。
- 通过用户名或用户主页链接浏览公开时间线，按页加载更多帖子。
- 在帖子列表中预览图片、播放视频，并从 X 提供的 MP4 版本中选择清晰度。
- 勾选多条帖子，批量下载其中的图片和视频。
- 在下载页切换中文或英文界面。

## 使用说明

### X（Twitter）

1. 打开下载页 `/twitter`。收到登录提示时，在 **Cookie 设置** 中填写并保存自己的 X 会话值 `auth_token` 和 `ct0`。页面提供查找说明。
2. 粘贴帖子链接并点击 **查询视频**。要浏览用户时间线，输入用户名或主页链接，再点击 **查看帖子**。
3. 展开帖子预览媒体，通过 **下载** 菜单选择图片或视频清晰度，也可以勾选多条帖子后点击 **批量下载**。

### X（Twitter）使用限制

- 单帖和用户时间线优先使用访客会话。X 要求登录或访客令牌接口不可用时，会尝试使用有效的 X 会话。当前支持公开帖子，暂不支持私密账号和直播下载。
- 用户时间线使用 X 网页端的分页游标，能加载的历史范围取决于 X 返回的结果。
- X 网页接口可能变更或限流。遇到限流时请稍后重试。

### TikTok

1. 打开 /tiktok 或 /zh/tiktok，粘贴公开视频链接或 TikTok 分享短链接。
2. 点击 **查询视频** 并预览结果。TikTok 为该视频提供 MP4 下载地址时，可从 **下载** 菜单保存。

查询无需登录。短链接解析和媒体传输需要部署环境能访问 TikTok 及其媒体服务。

### Facebook

1. 打开 `/facebook` 或 `/zh/facebook`，粘贴公开视频、Reel 或分享短链接，点击 **查询视频**。
2. 在结果里预览视频，或打开 **下载** 菜单，保存 Facebook 提供的 MP4 版本。查询无需登录，可用清晰度取决于视频页面。

## 从源码运行与构建

### 环境要求

- Node.js 22.12 或更高版本
- pnpm，版本以 `package.json` 中的 `packageManager` 为准
- 使用 X 下载功能时，需要能够访问 X 及其媒体服务

### 获取并运行

```bash
git clone https://github.com/halifox/downloader.git
cd downloader
pnpm install
pnpm run dev
```

打开终端输出的本地地址，再从首页进入下载页。

### 构建与预览

```bash
pnpm run build
pnpm run start
```

仓库提供 `pnpm run deploy` 脚本，用于将项目部署到自己控制的 Cloudflare Workers 环境。Worker 配置见 [cloudflare.config.ts](cloudflare.config.ts)。

### 公开部署与搜索收录

公开部署时，在构建或部署命令的环境中设置 `NEXT_PUBLIC_SITE_URL` 为站点的正式 HTTPS 根地址，例如 `https://downloader.example.com`。修改该值后需要重新构建。配置后，首页和下载器页面会输出 canonical、语言版本、分享卡片和结构化数据，`/robots.txt` 会声明 `/sitemap.xml`。私有实例可保留默认的 `noindex`。

英文是默认语言，使用 `/`、`/twitter`、`/instagram`、`/tiktok`、`/facebook`。简体中文使用 `/zh`、`/zh/twitter`、`/zh/instagram`、`/zh/tiktok`、`/zh/facebook`。上线后可在 Google Search Console 提交正式域名下的 `/sitemap.xml`。

### X（Twitter）服务端配置

当 X 网页端的操作 ID 变更时，可在服务端覆盖内置值。

| 环境变量 | 用途 |
| --- | --- |
| `X_POST_QUERY_ID` | 单条帖子查询的 `TweetResultByRestId` 操作 ID |
| `X_GUEST_POST_QUERY_ID` | 访客单帖查询的 `TweetResultByRestId` 操作 ID |
| `X_USER_TWEETS_QUERY_ID` | 用户时间线查询的 `UserTweets` 操作 ID |

### 技术栈

- **应用与构建** · React、TypeScript、vinext、Vite
- **界面** · shadcn/ui、Tailwind CSS
- **服务端运行环境** · Cloudflare Workers

## 数据与隐私

### X（Twitter）会话

- 浏览器将会话值保存在当前站点的 `localStorage`。清空 **Cookie 设置** 中的两个输入框并保存，即可移除已保存的会话值。页面语言由 URL 决定。
- 查询时，浏览器通过同源 POST 请求将会话值发送给 Worker。Worker 将会话值转发到固定的 `x.com` 上游，并禁止自动跟随重定向。
- 请关闭部署环境中对查询请求体的采集，并避免收集他人的 X 登录凭据。提交问题时，请先移除截图和日志中的会话值。

## 许可证与第三方内容

本项目源代码采用 GNU GPL v3.0。 [许可证全文](LICENSE)

X 网页接口的请求结构参考了 Open-Xdownload。仓库随源码保留其 MIT 许可声明。 [第三方声明](THIRD-PARTY-NOTICES) · [Open-Xdownload](https://github.com/chenbin3625/open-Xdownload)

帖子及媒体的版权归相应权利人所有。

## 参与贡献

欢迎提交 Issue 或 Pull Request。反馈问题时，请附上浏览器版本、运行方式、复现步骤及错误信息。
