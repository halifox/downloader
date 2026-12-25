import {ArrowRightIcon, CameraIcon, FilmIcon, PlayIcon, VideoIcon} from 'lucide-react';
import Link from 'next/link';
import {DownloaderShell} from '@/components/downloader-shell';
import {buttonVariants} from '@/components/ui/button';
import {pagePath, sitePages, type Language} from '@/lib/site-pages';

export function DownloaderHome({language}: {language: Language}) {
  const t = (chinese: string, english: string) => language === 'en' ? english : chinese;
  const platforms = [
    {
      name: 'X (Twitter)',
      icon: FilmIcon,
      description: t('查询单条帖子的 MP4 视频，或从账号时间线勾选并批量下载。', 'Find MP4 videos in a single post or select videos from an account timeline to download in bulk.'),
      href: pagePath('twitter', language),
      action: t('打开推特视频下载器', 'Open Twitter downloader'),
    },
    {
      name: 'Instagram',
      icon: CameraIcon,
      description: t('使用 Instagram Cookie 查询 Reel 或帖子中的视频，并保存为 MP4。', 'Use an Instagram cookie to find videos in a Reel or post and save them as MP4.'),
      href: pagePath('instagram', language),
      action: t('打开 Instagram 视频下载器', 'Open Instagram downloader'),
    },
    {
      name: 'TikTok',
      icon: PlayIcon,
      description: t('通过视频或分享链接查询并保存可下载的 MP4。', 'Look up a video or share link and save an available MP4.'),
      href: pagePath('tiktok', language),
      action: t('打开 TikTok 视频下载器', 'Open TikTok downloader'),
    },
    {
      name: 'Facebook',
      icon: VideoIcon,
      description: t('查询公开的 Facebook 视频或 Reel，预览并保存可用的 MP4。', 'Look up a public Facebook video or Reel, preview it and save an available MP4.'),
      href: pagePath('facebook', language),
      action: t('打开 Facebook 视频下载器', 'Open Facebook downloader'),
    },
  ];

  return (
    <DownloaderShell page="home" language={language}>
      <div className="@container mx-auto w-full max-w-6xl px-4 py-6 lg:px-6">
        <section className="rounded-3xl bg-zinc-950 bg-[radial-gradient(ellipse_at_top_right,#155e75,transparent_70%)] px-7 py-12 text-white sm:px-12 sm:py-16">
          <h2 className="text-3xl font-semibold tracking-tight @min-[40rem]:text-5xl">
            {t('X、Instagram、TikTok 和 Facebook 媒体下载', 'Download media from X, Instagram, TikTok and Facebook')}
          </h2>
          <p className="mt-4 max-w-xl leading-7 text-zinc-300">
            {sitePages.home[language].description}
          </p>
        </section>

        <section aria-labelledby="platforms-heading" className="mt-8">
          <h2 id="platforms-heading" className="mb-4 text-lg font-semibold">{t('选择平台', 'Choose a platform')}</h2>
          <div className="grid gap-4 @min-[36rem]:grid-cols-2 @min-[58rem]:grid-cols-4">
            {platforms.map(({name, icon: Icon, description, href, action}) => (
              <article key={name} className="flex flex-col rounded-2xl border border-border bg-card p-5 text-card-foreground">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <span className="grid size-10 place-items-center rounded-xl bg-muted">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="font-semibold">{name}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
                <div className="mt-auto pt-5">
                  <Link href={href} className={buttonVariants({size: 'sm'})}>
                    {action} <ArrowRightIcon aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </DownloaderShell>
  );
}
