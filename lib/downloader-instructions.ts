import type {DownloaderPage, Language} from './site-pages';

export const downloaderInstructions: Record<DownloaderPage, Record<Language, {
  title: string;
  steps: ReadonlyArray<readonly [name: string, text: string]>;
}>> = {
  twitter: {
    'zh-CN': {
      title: '如何下载推特视频？',
      steps: [
        ['复制帖子链接。', '打开含视频的公开帖子，从浏览器地址栏复制链接，或在 X 应用中点击「分享」并复制。'],
        ['粘贴链接并查询。', '将链接粘贴到输入框，点击「查询视频」。如果 X 要求登录，请在「Cookie 设置」中填写自己的 X 会话。'],
        ['选择清晰度并下载。', '打开帖子上的「下载」菜单，选择可用的 MP4 版本。'],
      ],
    },
    en: {
      title: 'How do I download a Twitter video?',
      steps: [
        ['Copy the post link.', 'Open a public post containing a video and copy its URL from the address bar or the Share menu in the X app.'],
        ['Paste the link and look up the post.', 'Paste the URL and select Find videos. If X asks you to sign in, enter your own X session in Cookie settings.'],
        ['Choose a quality and download.', 'Open the post’s Download menu and select an available MP4 version.'],
      ],
    },
  },
  instagram: {
    'zh-CN': {
      title: '如何下载 Instagram 视频？',
      steps: [
        ['复制链接。', '打开帖子或 Reel，点击「分享」并复制链接，也可以从浏览器地址栏复制。'],
        ['设置 Cookie 并查询。', '在「Cookie 设置」中填写自己的 Instagram sessionid，再粘贴链接并点击「查询视频」。'],
        ['保存视频。', '打开结果上的「下载」菜单，选择要保存的视频和可用清晰度。'],
      ],
    },
    en: {
      title: 'How do I download an Instagram video?',
      steps: [
        ['Copy the link.', 'Open the post or Reel and copy its link from the Share menu or your browser address bar.'],
        ['Set your cookie and look up the post.', 'Enter your own Instagram sessionid in Cookie settings, paste the link and select Find videos.'],
        ['Save the video.', 'Open the Download menu on the result and choose a video and one of its available resolutions.'],
      ],
    },
  },
};
