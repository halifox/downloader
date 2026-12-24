import {notFound} from 'next/navigation';
import {DownloaderLayout} from '@/components/downloader-layout';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from '@/components/ui/card';
import {Field, FieldGroup, FieldLabel} from '@/components/ui/field';
import {Input} from '@/components/ui/input';
import {downloadPlatforms} from '@/lib/download-platforms';

export default async function PlatformDownloader({params}: {params: Promise<{platform: string}>}) {
 const {platform} = await params;
 if (!Object.hasOwn(downloadPlatforms, platform)) notFound();
 const entry = downloadPlatforms[platform as keyof typeof downloadPlatforms];
 const {label, hint} = entry;

 if ('official' in entry) return <DownloaderLayout active={platform}>
  <Card>
   <CardHeader><CardTitle><h1>{label}</h1></CardTitle><CardDescription>{hint}</CardDescription></CardHeader>
   <CardFooter><a className="underline" href={entry.official} target="_blank" rel="noreferrer">前往平台使用官方下载</a></CardFooter>
  </Card>
 </DownloaderLayout>;

 return <DownloaderLayout active={platform}>
  <Card>
   <CardHeader>
    <CardTitle><h1>{label}</h1></CardTitle>
    <CardDescription>支持上游提供的完整视频文件。请仅下载你有权保存的内容。</CardDescription>
   </CardHeader>
   <CardContent>
    <form id="download-video" method="post" action="/api/download">
     <input type="hidden" name="platform" value={platform} />
     <FieldGroup>
      <Field>
       <FieldLabel htmlFor="video-url">视频链接</FieldLabel>
       <Input id="video-url" name="url" type="url" required maxLength={2048}
        autoComplete="off" spellCheck={false} aria-describedby="video-hint" placeholder="https://…" />
       <p id="video-hint" className="text-sm text-muted-foreground">{hint}</p>
      </Field>
     </FieldGroup>
    </form>
   </CardContent>
   <CardFooter>
    <Button type="submit" form="download-video">下载视频</Button>
   </CardFooter>
  </Card>
 </DownloaderLayout>;
}
