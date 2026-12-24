'use client';

import {ChevronRightIcon} from 'lucide-react';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {DownloadSteps} from '@/components/download-steps';

const questions = [
  ['Can I download Twitter videos from private accounts?', 'The downloader supports public posts.'],
  ['How do I download a Twitter video on iPhone or Android?', 'In the X app, tap Share and copy the post link. Paste it into the downloader in your browser and select a quality from the results.'],
  ['Does Twitter Downloader have any limits?', 'X may temporarily rate-limit requests. If that happens, wait and try again.'],
  ['How do I save a Twitter video as MP4?', 'Search for a public post containing a video or animated GIF and choose an MP4 version provided by X. Live streams are currently unsupported.'],
  ['Do I need to sign up?', 'Public post and profile lookups try guest access first. Enter your X session information in Cookie settings if the downloader asks you to sign in.'],
  ['How do I download videos from multiple X posts?', 'Enter an X username or profile URL and select View posts. Select the posts you want, then click Batch download to save their media. Use Load more to browse older posts when available.'],
];

const chineseQuestions = [
  ['能下载私密账号的推特视频吗？', '下载器支持公开帖子。'],
  ['如何在 iPhone 或安卓手机上下载推特视频？', '在 X 应用中点击「分享」，复制帖子链接。用浏览器打开下载器，粘贴链接后，从结果中选择清晰度。'],
  ['推特视频下载器有使用限制吗？', 'X 可能会暂时限制请求频率。遇到限流时，请稍后重试。'],
  ['如何将推特视频保存为 MP4？', '查询包含视频或 GIF 动图的公开帖子，选择 X 提供的 MP4 版本下载。目前暂不支持直播下载。'],
  ['需要注册吗？', '查询公开帖子或账号时会先尝试访客访问。如果页面提示登录，请在「Cookie 设置」中填写 X 会话信息。'],
  ['怎么批量保存多条推特帖子的视频？', '输入 X 用户名或账号主页链接并点击「查看帖子」。勾选要保存的帖子，再点击「批量下载」。如果还有更早的帖子，可以点击「加载更多」继续浏览。'],
];

export function DownloaderGuide({english}: {english: boolean}) {
  const t = (chinese: string, translation: string) => english ? translation : chinese;

  return <aside className="flex min-w-0 flex-col gap-4" lang={english ? 'en' : 'zh-CN'}>
    <Card size="sm">
      <CardHeader><CardTitle><h2>{t('推特视频下载器支持哪些内容？', 'What can I download from X?')}</h2></CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p>{t('用手机或电脑浏览器预览 X 公开帖子中的媒体，保存 MP4 视频、GIF 动图和图片。可按单条帖子查询，也可从账号时间线选中多条帖子批量保存。', 'Preview media from public X posts on your phone or computer and save MP4 videos, GIFs and photos. Look up one post or select multiple posts from an account timeline to download their media in bulk.')}</p>
        <p>{t('帖子链接格式', 'Post link format')}</p>
        <code className="break-all">https://x.com/username/status/1234567890</code>
      </CardContent>
    </Card>
    <DownloadSteps page="twitter" language={english ? 'en' : 'zh-CN'} />
    <Card size="sm">
      <CardHeader><CardTitle><h2>{t('常见问题', 'Frequently Asked Questions')}</h2></CardTitle></CardHeader>
      <CardContent className="divide-y divide-border">
        {(english ? questions : chineseQuestions).map(([question, answer], index) => <FaqItem key={questions[index][0]} title={question}>
          <p className="text-muted-foreground">{answer}</p>
        </FaqItem>)}
      </CardContent>
    </Card>
  </aside>;
}

export function FaqItem({title, children}: {title: string; children: React.ReactNode}) {
  return <details className="group/faq">
    <summary className="flex w-full cursor-pointer list-none items-center justify-between gap-2 rounded-sm py-2 text-left font-medium focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
      {title}
      <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 transition-transform group-open/faq:rotate-90" />
    </summary>
    <div className="flex flex-col gap-3 pb-3 text-sm">{children}</div>
  </details>;
}
