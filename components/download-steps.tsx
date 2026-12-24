import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {downloaderInstructions} from '@/lib/downloader-instructions';
import type {DownloaderPage, Language} from '@/lib/site-pages';

export function DownloadSteps({page, language}: {page: DownloaderPage; language: Language}) {
  const {title, steps} = downloaderInstructions[page][language];
  return <Card size="sm">
    <CardHeader><CardTitle><h2>{title}</h2></CardTitle></CardHeader>
    <CardContent>
      <ol className="flex list-decimal flex-col gap-2 pl-5">
        {steps.map(([name, text]) => <li key={name}><strong>{name}</strong> {text}</li>)}
      </ol>
    </CardContent>
  </Card>;
}
