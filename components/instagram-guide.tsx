'use client';

import {FaqItem} from '@/components/downloader-guide';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';

export function InstagramGuide({english}: {english: boolean}) {
  const t = (chinese: string, translation: string) => english ? translation : chinese;
  const questions = [
    [t('需要登录 Instagram 吗？', 'Do I need to sign in to Instagram?'),
      t('需要。在浏览器登录 Instagram 后，将 sessionid 填到本页的「Cookie 设置」。如果会话失效，请更新该值。', 'Yes. Sign in to Instagram in your browser and enter your sessionid in Cookie settings on this page. Update it if the session expires.')],
    [t('支持哪些链接？', 'Which links are supported?'),
      t('可查询你的 Instagram 会话能访问的 Reel 和含视频的帖子。支持 /reel/、/reels/ 和 /p/ 链接。', 'Look up Reels and posts containing video that your Instagram session can access. Both /reel/ and /reels/ links work, along with /p/ links.')],
    [t('可以选择清晰度吗？', 'Can I choose the video quality?'),
      t('可以从「下载」菜单选择 Instagram 提供的 MP4 版本。可用清晰度因帖子而异。', 'Choose an MP4 version provided by Instagram in the Download menu. Available resolutions vary by post.')],
    [t('怎么保存轮播帖里的多个视频？', 'How do I save multiple videos from a carousel?'),
      t('在下载菜单中选择单个视频，或勾选帖子并点击「批量下载」保存该帖的视频。', 'Select individual videos from the Download menu, or select the post and click Batch download to save its videos.')],
    [t('为什么查询失败？', 'Why did my lookup fail?'),
      t('先确认当前 Instagram 账号能打开原帖，并检查 Cookie 是否失效。如果提示限流，请稍后重试。', 'Check that your Instagram account can open the post and that your cookie is still valid. If Instagram rate-limits the lookup, try again later.')],
  ];

  return <aside className="flex min-w-0 flex-col gap-4" lang={english ? 'en' : 'zh-CN'}>
    <Card size="sm">
      <CardHeader><CardTitle>{t('Instagram 视频下载器是什么？', 'What is an Instagram Video Downloader?')}</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p>{t('在手机或电脑浏览器中查询 Instagram Reel 或帖子，预览视频并保存为 MP4。含多个视频的轮播帖也可以逐条保存。', 'Look up an Instagram Reel or post in your phone or desktop browser, preview its videos, and save them as MP4 files. You can save individual videos from a carousel.')}</p>
        <p>{t('链接格式示例', 'Example link format')}</p>
        <code className="break-all">https://www.instagram.com/reel/Chunk8-jurw/</code>
      </CardContent>
    </Card>
    <Card size="sm">
      <CardHeader><CardTitle>{t('如何下载 Instagram 视频？', 'How do I download Instagram videos?')}</CardTitle></CardHeader>
      <CardContent>
        <ol className="flex list-decimal flex-col gap-2 pl-5">
          <li><strong>{t('复制链接。', 'Copy the link.')}</strong> {t('打开帖子或 Reel，点击「分享」并复制链接，也可以从浏览器地址栏复制。', 'Open the post or Reel and copy its link from the Share menu or your browser address bar.')}</li>
          <li><strong>{t('粘贴并查询。', 'Paste the link and search.')}</strong> {t('先在「Cookie 设置」中填写 sessionid，再把链接粘贴到输入框，点击「查询视频」。', 'Enter your sessionid in Cookie settings, then paste the link and click Find videos.')}</li>
          <li><strong>{t('保存视频。', 'Save the video.')}</strong> {t('打开结果上的「下载」菜单，选择要保存的视频和可用清晰度。', 'Open the Download menu on the result and choose a video and one of its available resolutions.')}</li>
        </ol>
      </CardContent>
    </Card>
    <Card size="sm">
      <CardHeader><CardTitle>{t('常见问题', 'Frequently Asked Questions')}</CardTitle></CardHeader>
      <CardContent className="divide-y divide-border">
        {questions.map(([question, answer]) => <FaqItem key={question} title={question}>
          <p className="text-muted-foreground">{answer}</p>
        </FaqItem>)}
      </CardContent>
    </Card>
  </aside>;
}
