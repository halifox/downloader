'use client';

import type {FormEvent, ReactNode, Ref} from 'react';
import {ClipboardPasteIcon, LoaderCircleIcon} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {Checkbox} from '@/components/ui/checkbox';
import {Field, FieldGroup, FieldLabel} from '@/components/ui/field';
import {InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput} from '@/components/ui/input-group';

type Translate = (chinese: string, english: string) => string;

export function DownloaderLayout({children, guide}: {children: ReactNode; guide: ReactNode}) {
  return <div className="@container/main flex flex-1 flex-col">
    <div className="mx-auto grid w-full max-w-7xl items-start gap-4 px-4 py-4 md:gap-6 md:py-6 lg:px-6 @min-[56rem]/main:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
      {guide}
    </div>
  </div>;
}

export function DownloaderQuery({t, input, value, onChange, label, placeholder, loading, disabled = loading,
  submitLabel, onSubmit, onPaste, onCookies}: {
  t: Translate; input: Ref<HTMLInputElement>; value: string; onChange: (value: string) => void;
  label: string; placeholder: string; loading: boolean; disabled?: boolean; submitLabel: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void; onPaste: () => void; onCookies?: () => void;
}) {
  return <Card className="mx-auto w-full max-w-5xl">
    <CardContent>
      <form onSubmit={onSubmit}>
        <FieldGroup><Field>
          <FieldLabel htmlFor="target" className="sr-only">{label}</FieldLabel>
          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <InputGroup className="basis-full sm:min-w-0 sm:flex-1">
              <InputGroupInput id="target" ref={input} className="min-w-0" placeholder={placeholder}
                value={value} onChange={event => onChange(event.target.value)} maxLength={2048} autoComplete="off" spellCheck={false} required disabled={disabled} />
              <InputGroupAddon align="inline-end">
                <InputGroupButton type="button" size="icon-xs" aria-label={t('粘贴', 'Paste')} title={t('粘贴', 'Paste')} disabled={disabled} onClick={onPaste}>
                  <ClipboardPasteIcon aria-hidden="true" />
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            <Button type="submit" className="w-28 shrink-0" disabled={disabled} aria-busy={loading}>
              {loading ? t('正在读取…', 'Loading…') : submitLabel}
            </Button>
            {onCookies && <Button type="button" variant="outline" className="shrink-0" aria-haspopup="dialog" onClick={onCookies}>
              {t('Cookie 设置', 'Cookie settings')}
            </Button>}
          </div>
        </Field></FieldGroup>
      </form>
    </CardContent>
  </Card>;
}

export function PostResultsHeader({t, available, selected, postCount, expanded, busy, progress,
  onSelectAll, onExpandAll, onCollapseAll, onDownload}: {
  t: Translate; available: number; selected: number; postCount: number; expanded: number; busy: boolean;
  progress?: {current: number; total: number}; onSelectAll: (checked: boolean) => void;
  onExpandAll: () => void; onCollapseAll: () => void; onDownload: () => void;
}) {
  return <CardHeader>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <Checkbox aria-label={t('全选可下载帖子', 'Select all downloadable posts')} disabled={!available}
          checked={available > 0 && selected === available} indeterminate={selected > 0 && selected < available} onCheckedChange={onSelectAll} />
        <CardTitle>{t('帖子', 'Posts')}</CardTitle>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" disabled={expanded === postCount} onClick={onExpandAll}>
          {t('全部展开', 'Expand all')}
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={expanded === 0} onClick={onCollapseAll}>
          {t('全部折叠', 'Collapse all')}
        </Button>
        <Button type="button" size="sm" disabled={busy || !selected} aria-busy={Boolean(progress)} onClick={onDownload}>
          {progress ? <><LoaderCircleIcon className="animate-spin" aria-hidden="true" />{t('准备中', 'Preparing')} {progress.current} / {progress.total}</>
            : selected ? t('批量下载（' + selected + ' 条）', 'Download selected (' + selected + ')') : t('批量下载', 'Batch download')}
        </Button>
      </div>
    </div>
  </CardHeader>;
}
