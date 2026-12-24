'use client';

import {ChevronRightIcon} from 'lucide-react';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {Collapsible, CollapsibleContent, CollapsibleTrigger} from '@/components/ui/collapsible';

const questions = [
  ['Can I download Twitter videos from private accounts?', 'The downloader supports public posts.'],
  ['How do I download a Twitter video on iPhone or Android?', 'In the X app, tap Share and copy the post link. Paste it into the downloader in your browser and select a quality from the results.'],
  ['Does Twitter Downloader have any limits?', 'X may temporarily rate-limit requests. If that happens, wait and try again.'],
  ['How do I save a Twitter video as MP4?', 'Search for a public post containing a video or animated GIF and choose an MP4 version provided by X. Live streams are currently unsupported.'],
  ['Do I need to sign up?', 'No. You only need to enter your X session information in Cookie settings when looking up posts by username. You can look up an individual public post using its link directly.'],
];

const chineseQuestions = [
  ['能下载私密账号的推特视频吗？', '下载器支持公开帖子。'],
  ['如何在 iPhone 或安卓手机上下载推特视频？', '在 X 应用中点击「分享」，复制帖子链接。用浏览器打开下载器，粘贴链接后，从结果中选择清晰度。'],
  ['推特视频下载器有使用限制吗？', 'X 可能会暂时限制请求频率。遇到限流时，请稍后重试。'],
  ['如何将推特视频保存为 MP4？', '查询包含视频或 GIF 动图的公开帖子，选择 X 提供的 MP4 版本下载。目前暂不支持直播下载。'],
  ['需要注册吗？', '无需注册。只有按用户名查询帖子时，才需要在「Cookie 设置」中填写 X 会话信息。查询单条公开帖子，直接粘贴帖子链接即可。'],
];

export function DownloaderGuide({english}: {english: boolean}) {
  const t = (chinese: string, translation: string) => english ? translation : chinese;

  return <aside className="flex min-w-0 flex-col gap-4" lang={english ? 'en' : 'zh-CN'}>
    <Card size="sm">
      <CardHeader><CardTitle>{t('推特视频下载器是怎么工作的？', 'How does our Twitter Downloader work?')}</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p>{t('用手机或电脑浏览器即可将 X 公开帖子中的视频保存为 MP4。粘贴含视频的帖子链接，即可查看可下载的清晰度。', 'Use a mobile or desktop browser to save videos from public X posts as MP4. Paste a link to a single post containing a video to see the available qualities.')}</p>
        <p>{t('有效链接示例', 'Example of a valid link')}</p>
        <code className="break-all">https://x.com/Eminem/status/943590594491772928</code>
      </CardContent>
    </Card>
    <Card size="sm">
      <CardHeader><CardTitle>{t('如何使用推特视频下载器？', 'How do I use the Twitter downloader?')}</CardTitle></CardHeader>
      <CardContent>
        <ol className="flex list-decimal flex-col gap-2 pl-5">
          <li><strong>{t('复制帖子链接。', 'Copy the post link.')}</strong> {t('从浏览器地址栏复制，或在 X 应用中点击「分享」。', 'Use the address bar or tap Share in the X app.')}</li>
          <li><strong>{t('粘贴链接。', 'Paste the link.')}</strong> {t('将链接粘贴到输入框，再点击「查询视频」。', 'Paste it into the input field and click Find videos.')}</li>
          <li><strong>{t('下载视频。', 'Download the video.')}</strong> {t('为想保存的每个视频选择清晰度。', 'Pick an available quality for each video you want to save.')}</li>
        </ol>
      </CardContent>
    </Card>
    <Card size="sm">
      <CardHeader><CardTitle>{t('常见问题', 'Frequently Asked Questions')}</CardTitle></CardHeader>
      <CardContent className="divide-y divide-border">
        {(english ? questions : chineseQuestions).map(([question, answer], index) => <FaqItem key={questions[index][0]} title={question}>
          <p className="text-muted-foreground">{answer}</p>
        </FaqItem>)}
      </CardContent>
    </Card>
  </aside>;
}

function FaqItem({title, children}: {title: string; children: React.ReactNode}) {
  return <Collapsible>
    <CollapsibleTrigger className="group flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm py-2 text-left font-medium focus-visible:outline-ring">
      {title}
      <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 transition-transform group-aria-expanded:rotate-90" />
    </CollapsibleTrigger>
    <CollapsibleContent className="flex flex-col gap-3 pb-3 text-sm">{children}</CollapsibleContent>
  </Collapsible>;
}
