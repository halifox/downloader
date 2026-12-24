import { ArrowDownIcon, ArrowRightIcon, FilmIcon, LayersIcon } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-6 py-5 font-semibold">
          <img src="/icon.svg" width={32} height={32} alt="" />
          哈狸下载站
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-12 sm:py-20">
        <section className="relative isolate overflow-hidden rounded-3xl bg-zinc-950 px-7 py-12 text-white sm:px-12 sm:py-16">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#155e75,transparent_65%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute right-12 top-1/2 hidden size-44 -translate-y-1/2 rotate-12 place-items-center rounded-[2rem] border border-cyan-300/30 bg-cyan-300/10 text-cyan-200 lg:grid">
            <ArrowDownIcon className="size-20" strokeWidth={1.3} />
          </div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">X（Twitter）下载器</h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-zinc-300 sm:text-lg">
            粘贴公开帖子链接下载视频，或输入用户名浏览该账号的帖子并批量下载。
          </p>
          <a href="/twitter" className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-cyan-300 px-5 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-200">
            打开下载器 <ArrowRightIcon className="size-4" aria-hidden="true" />
          </a>
        </section>

        <section aria-label="支持的下载方式" className="mt-5 grid gap-4 sm:grid-cols-2">
          <article className="rounded-2xl border border-border bg-card p-6 text-card-foreground">
            <FilmIcon className="mb-4 size-5" aria-hidden="true" />
            <h2 className="font-semibold">下载单条帖子的视频</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">复制帖子链接，查询后选择可用的 MP4 清晰度。</p>
          </article>
          <article className="rounded-2xl border border-border bg-card p-6 text-card-foreground">
            <LayersIcon className="mb-4 size-5" aria-hidden="true" />
            <h2 className="font-semibold">从账号时间线批量下载</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">粘贴主页链接或输入 @用户名，勾选想保存的帖子。</p>
          </article>
        </section>
      </main>
    </div>
  );
}
