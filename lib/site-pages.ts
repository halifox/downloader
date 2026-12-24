export const languages = ['en', 'zh-CN'] as const;
export type Language = (typeof languages)[number];

export const brand = { 'zh-CN': '哈狸下载站', en: 'HaliDownloader' };
export const repositoryUrl = 'https://github.com/halifox/downloader';

export const sitePages = {
  home: {
    path: '/',
    'zh-CN': {
      heading: '哈狸下载站',
      title: '哈狸下载站｜X（Twitter）和 Instagram 视频下载器',
      description: '在浏览器中预览和保存 X（Twitter）帖子视频、图片和 GIF 动图，以及 Instagram Reels 和帖内视频。',
    },
    en: {
      heading: 'HaliDownloader',
      title: 'HaliDownloader | X (Twitter) and Instagram Video Downloader',
      description: 'Preview and download X (Twitter) videos, photos and GIFs, plus Instagram Reels and post videos, in your browser.',
    },
  },
  twitter: {
    path: '/twitter',
    'zh-CN': {
      heading: '推特视频下载器（X Downloader）',
      title: '推特视频下载器｜下载 X（Twitter）视频和图片',
      description: '粘贴 X（Twitter）公开帖子链接，预览并下载 MP4 视频、GIF 动图和图片，或查询账号时间线后批量保存。',
    },
    en: {
      heading: 'Twitter Video Downloader (X Downloader)',
      title: 'Twitter Video Downloader | Save X Videos as MP4',
      description: 'Paste a public X (Twitter) post link to save MP4 videos, GIFs and photos, or browse an account timeline to download posts in bulk.',
    },
  },
  instagram: {
    path: '/instagram',
    'zh-CN': {
      heading: 'Instagram 视频下载器',
      title: 'Instagram 视频下载器｜下载 Reels 和帖子视频',
      description: '使用自己的 Instagram 登录会话查询 Reels、视频帖子和轮播帖。预览视频并选择可用清晰度保存为 MP4。',
    },
    en: {
      heading: 'Instagram Video Downloader',
      title: 'Instagram Video Downloader | Save Reels and Posts as MP4',
      description: 'Use your Instagram session to look up Reels, video posts and carousels. Preview videos and save available MP4 versions.',
    },
  },
} as const;

export type SitePage = keyof typeof sitePages;
export type DownloaderPage = Exclude<SitePage, 'home'>;

export function pagePath(page: SitePage, language: Language) {
  const path = sitePages[page].path;
  return language === 'en' ? path : (path === '/' ? '/zh' : '/zh' + path);
}
