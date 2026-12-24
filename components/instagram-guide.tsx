'use client';

import {FaqItem} from '@/components/downloader-guide';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';

export function InstagramGuide({english}: {english: boolean}) {
  const t = (chinese: string, translation: string) => english ? translation : chinese;
  const questions = [
    [t('Instagram 视频下载器可以做什么？', 'What can this Instagram video downloader do?'),
      t('粘贴一条 Reel 或视频帖子链接，就可以查询帖内视频，在浏览器里预览，并把可用的视频版本保存为 MP4。', 'Paste a Reel or video post link to find and preview its videos, then save an available version as an MP4.')],
    [t('如何在 iPhone 上下载 Instagram 视频？', 'How do I download an Instagram video on iPhone?'),
      t('在 Instagram App 里点「分享」并复制链接。打开本页，设置 Cookie，粘贴链接并查询，再从「下载」菜单保存。下载完成后，可在浏览器的下载列表或「文件」App 中查找。', 'Tap Share in the Instagram app and copy the link. Open this page, set your cookie, paste the link, and look up the post. Save the video from the Download menu, then look for it in your browser’s downloads or the Files app.')],
    [t('下载的视频是什么格式？', 'What file format can I download?'),
      t('视频以 MP4 文件保存，可以直接用支持 MP4 的播放器打开。', 'Videos are saved as MP4 files and can be opened in a player that supports MP4.')],
    [t('支持哪些设备？', 'Which devices can I use?'),
      t('可在 iPhone、安卓手机、平板和电脑的浏览器里使用。下载完成后，文件位置取决于浏览器的下载设置。', 'Use the downloader in a browser on your iPhone, Android phone, tablet, or computer. Your browser’s download settings determine where files are saved.')],
    [t('可以下载照片、限时动态或音频吗？', 'Can I download photos, Stories, or audio?'),
      t('当前保存 Reel 和帖子里的 MP4 视频。图文混排的轮播帖只提供其中的视频。照片、限时动态和单独的音频文件暂不支持。', 'The downloader saves MP4 videos from Reels and posts. For mixed carousels, it saves the video items. Photo downloads, Stories, and audio extraction are currently unsupported.')],
    [t('可以下载任意账号的帖子吗？', 'Can I download posts from any account?'),
      t('查询取决于当前 Instagram 会话的访问权限以及帖子是否仍然可用。可以先用该账号在 Instagram 打开原帖，确认能看到视频。', 'Availability depends on what your Instagram session can access and whether the post is still available. Open the original post in Instagram with that account to check whether you can see the video.')],
    [t('可以保存视频供自己离线观看吗？', 'Can I save a video to watch offline?'),
      t('可以将自己发布或获准下载的视频保存到设备上离线观看。转发、重新上传或商用前，请确认你有相应权限。', 'You can save videos you posted or have permission to download for offline viewing. Make sure you have permission before reposting, reuploading, or using them commercially.')],
    [t('需要登录 Instagram 吗？', 'Do I need to sign in to Instagram?'),
      t('需要。在浏览器登录 Instagram 后，将 sessionid 填到本页的「Cookie 设置」。如果会话失效，请更新该值。', 'Yes. Sign in to Instagram in your browser and enter your sessionid in Cookie settings on this page. Update it if the session expires.')],
    [t('支持哪些链接？', 'Which links are supported?'),
      t('可查询你的 Instagram 会话能访问的 Reel 和含视频的帖子。支持 /reel/、/reels/ 和 /p/ 链接。', 'Look up Reels and posts containing video that your Instagram session can access. Both /reel/ and /reels/ links work, along with /p/ links.')],
    [t('可以选择清晰度吗？', 'Can I choose the video quality?'),
      t('可以从「下载」菜单选择 Instagram 提供的 MP4 版本。想保存最高画质时，选择菜单里分辨率最高的一项。可用清晰度因帖子而异。', 'Choose an MP4 version provided by Instagram in the Download menu. For the best available quality, pick the highest resolution listed. Available resolutions vary by post.')],
    [t('查询或下载有次数限制吗？', 'Are there limits on lookups or downloads?'),
      t('Instagram 可能会暂时限制查询频率。遇到「暂时限流」时，请稍后再试。', 'Instagram may temporarily limit lookup requests. If you see a rate-limit message, wait and try again.')],
    [t('为什么视频在播放，而没有保存？', 'Why is the video playing instead of downloading?'),
      t('点击视频画面会播放预览。要保存文件，请点帖子上的「下载」菜单并选择一个版本，然后查看浏览器的下载列表。', 'Clicking the video starts the preview. To save a file, open the post’s Download menu, choose a version, and check your browser’s downloads list.')],
    [t('这个下载器收费吗？', 'Is this downloader free to use?'),
      t('本页面的查询和下载功能免费使用。查询需要在「Cookie 设置」中填写 Instagram 登录会话。', 'Lookups and downloads on this page are free to use. Set your Instagram session cookie before looking up a post.')],
    [t('可以通过帖子链接直接查询吗？', 'Can I look up a video using a post link?'),
      t('可以。设置 Cookie 后，粘贴含视频的 /p/ 帖子链接或 /reel/、/reels/ 链接，再点击「查询视频」。', 'Yes. After setting your cookie, paste a /p/ link to a post containing video or a /reel/ or /reels/ link, then click Find videos.')],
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
      <CardHeader><CardTitle>{t('Instagram 视频下载功能', 'Instagram video download features')}</CardTitle></CardHeader>
      <CardContent>
        <dl className="flex flex-col gap-3">
          <div>
            <dt className="font-medium">{t('帖子视频', 'Post videos')}</dt>
            <dd className="text-muted-foreground">{t('粘贴含视频的 /p/ 链接，预览帖内视频并保存为 MP4。', 'Paste a /p/ link to preview videos from the post and save them as MP4 files.')}</dd>
          </div>
          <div>
            <dt className="font-medium">{t('Reels 短视频', 'Reels')}</dt>
            <dd className="text-muted-foreground">{t('支持 /reel/ 和 /reels/ 链接，可在下载菜单中选择可用的视频版本。', 'Use a /reel/ or /reels/ link and choose an available video version from the Download menu.')}</dd>
          </div>
          <div>
            <dt className="font-medium">{t('轮播帖视频', 'Carousel videos')}</dt>
            <dd className="text-muted-foreground">{t('可逐个预览和下载视频，也可勾选帖子批量保存。', 'Preview and download individual videos, or select the post to save its videos in a batch.')}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
    <Card size="sm">
      <CardHeader><CardTitle>{t('使用特点', 'Using the downloader')}</CardTitle></CardHeader>
      <CardContent>
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>{t('在手机、平板或电脑的浏览器中使用，无需安装扩展。', 'Works in a browser on a phone, tablet, or computer with no extension required.')}</li>
          <li>{t('可从 Instagram 提供的 MP4 版本中选择清晰度。', 'Choose from the MP4 resolutions Instagram makes available.')}</li>
          <li>{t('可在「Cookie 设置」中保存、更新或清除本浏览器的登录会话。', 'Use Cookie settings to save, update, or clear your Instagram session in this browser.')}</li>
        </ul>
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
