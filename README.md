# downloader

私有 X 帖子浏览器，基于 vinext、Cloudflare Workers、shadcn/ui 和 pnpm。

在项目目录运行 pnpm install、pnpm run dev。生产构建运行 pnpm run build。本项目未部署。

仅在自己控制的本地或私有部署使用。页面提供 Cookie 查找说明。会话值保存在当前网站在浏览器中的 localStorage，重新打开后自动恢复。清空输入框并保存可删除对应的值。查询时，会话值随同源 POST 传给 Worker，再转发给固定的 x.com 上游。Worker 不跟随重定向。不要在部署上开启请求体采集，也不要收集其他人的 X 登录凭据。

按 X 网页端 UserTweets 游标逐页加载，不保证全部历史。该接口可能限流或变更；可在服务端通过 X_USER_TWEETS_QUERY_ID 配置操作 ID。请求结构参考 MIT 项目 https://github.com/chenbin3625/open-Xdownload 。

本项目采用 [GNU GPL v3.0](LICENSE)。[上游 Open-Xdownload 的 MIT 许可声明](THIRD-PARTY-NOTICES)随源码保留。
