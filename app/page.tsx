'use client';
import {useEffect,useState,useRef,type FormEvent} from 'react';
import {Button} from '@/components/ui/button';
import {Card,CardHeader,CardTitle,CardDescription,CardContent,CardFooter} from '@/components/ui/card';
import {Field,FieldGroup,FieldLabel} from '@/components/ui/field';
import {Input} from '@/components/ui/input';
import {Alert,AlertDescription} from '@/components/ui/alert';
import {Badge} from '@/components/ui/badge';
import {Sidebar,SidebarContent,SidebarGroup,SidebarHeader,SidebarInset,SidebarMenu,SidebarMenuBadge,SidebarMenuButton,SidebarMenuItem,SidebarProvider,SidebarTrigger} from '@/components/ui/sidebar';
import type {Post} from '@/lib/timeline';

const upcomingDownloaders = ['Instagram 下载器', 'TikTok 视频下载器', 'Facebook 下载器'];

function CookieField({id, name, label, disabled}: {
 id: string;
 name: string;
 label: string;
 disabled: boolean;
}) {
 const [visible, setVisible] = useState(false);
 const [value, setValue] = useState('');
 const storageKey = 'x_downloader:session:' + name;

 useEffect(() => {
  try {
   setValue(sessionStorage.getItem(storageKey) ?? '');
  } catch {
   // The form still works when browser storage is blocked.
  }
 }, [storageKey]);

 function remember(value: string) {
  setValue(value);
  try {
   if (value) sessionStorage.setItem(storageKey, value);
   else sessionStorage.removeItem(storageKey);
  } catch {
   // Keep the entered value usable even if it cannot be saved.
  }
 }

 return <Field>
  <FieldLabel htmlFor={id}>{label}</FieldLabel>
  <div className="flex items-center gap-2">
   <Input id={id} name={name} value={value} type={visible ? 'text' : 'password'} autoComplete="off"
    onChange={event => remember(event.currentTarget.value)}
    autoCapitalize="none" spellCheck={false} maxLength={512} required disabled={disabled} />
   <Button type="button" variant="outline" aria-controls={id}
    aria-label={`${visible ? '隐藏' : '显示'} ${label}`} onClick={() => setVisible(value => !value)}>
    {visible ? '隐藏' : '显示'}
   </Button>
  </div>
 </Field>;
}

export default function Home(){
 const [posts,setPosts]=useState<Post[]>([]),[next,setNext]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(false),[done,setDone]=useState(false);
 const session=useRef<{username:string;authToken:string;csrf:string}|null>(null);
 const seen=useRef(new Set<string>());
 async function read(cursor:string){
  if(!session.current||loading)return;
  setLoading(true);setError('');
  try{
   const response=await fetch('/api/posts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...session.current,cursor})});
   const data=await response.json() as {error?:string;posts?:Post[];next?:string};
   if(!response.ok)throw new Error(data.error||'查询失败。');
   setPosts(prev=>[...new Map([...prev,...(data.posts??[])].map(p=>[p.id,p])).values()]);
   if(cursor)seen.current.add(cursor);
   const nextCursor=data.next??'';
   setNext(seen.current.has(nextCursor)?'':nextCursor);setDone(true);
  }catch(e){setError(e instanceof Error?e.message:'查询失败。');}finally{setLoading(false);}
 }
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(loading)return;
  const f=new FormData(e.currentTarget);
  session.current={username:String(f.get('username')).trim(),authToken:String(f.get('authToken')).trim(),csrf:String(f.get('csrf')).trim()};
  seen.current.clear();setPosts([]);setNext('');setDone(false);void read('');
 }
 return <SidebarProvider>
  <Sidebar variant="inset">
   <SidebarHeader className="px-4 py-3 font-semibold">Media Downloader</SidebarHeader>
   <SidebarContent>
    <SidebarGroup>
     <nav aria-label="平台下载器">
      <SidebarMenu>
       <SidebarMenuItem>
        <SidebarMenuButton isActive render={<a href="/" aria-current="page" />}>X 下载器</SidebarMenuButton>
       </SidebarMenuItem>
       {upcomingDownloaders.map(label => <SidebarMenuItem key={label}>
        <SidebarMenuButton type="button" disabled className="pr-12">{label}</SidebarMenuButton>
        <SidebarMenuBadge>待开放</SidebarMenuBadge>
       </SidebarMenuItem>)}
      </SidebarMenu>
     </nav>
    </SidebarGroup>
   </SidebarContent>
  </Sidebar>
  <SidebarInset>
   <header className="flex h-12 items-center gap-2 border-b px-4">
    <SidebarTrigger aria-label="切换侧栏" />
    <span className="text-sm font-medium">X 时间线</span>
   </header>
   <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-10">
  <header className="flex flex-col gap-3"><div><Badge variant="outline">X 时间线浏览器</Badge></div><h1 className="text-4xl font-semibold tracking-tight">Media Downloader</h1><p className="text-muted-foreground">按用户名逐页查看帖子和附带视频。</p></header>
  <Card><CardHeader><CardTitle>读取用户时间线</CardTitle><CardDescription>仅在自己的本地或私有部署使用。会话值保存在当前标签页，刷新后自动恢复。清空输入框可移除保存的值。</CardDescription></CardHeader>
  <CardContent className="flex flex-col gap-4">
   <details className="text-sm"><summary className="cursor-pointer font-medium">如何找到 X Cookie？</summary><ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-muted-foreground"><li>在桌面浏览器登录 x.com。</li><li>打开开发者工具 → Application（应用）→ Storage → Cookies → https://x.com。</li><li>分别复制 auth_token 和 ct0 的 Value，填到对应输入框。不要贴到聊天、截图或公开网页。</li></ol></details>
   <form id="lookup" autoComplete="off" onSubmit={submit}><FieldGroup>
    <Field><FieldLabel htmlFor="username">目标用户名</FieldLabel><Input id="username" name="username" placeholder="@username" maxLength={16} required disabled={loading}/></Field>
    <div className="grid gap-4 sm:grid-cols-2">
     <CookieField id="auth" name="authToken" label="auth_token" disabled={loading} />
     <CookieField id="csrf" name="csrf" label="ct0" disabled={loading} />
    </div>
   </FieldGroup></form>
  </CardContent><CardFooter><Button type="submit" form="lookup" disabled={loading}>{loading?'正在读取…':'查看帖子'}</Button></CardFooter></Card>
  {error&&<Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
  {done&&<section className="flex flex-col gap-4" aria-label="帖子查询结果">
   <h2 className="text-lg font-semibold" aria-live="polite">已加载 {posts.length} 条帖子</h2>
   {posts.map(p=><Card key={p.id}><CardHeader><CardTitle>{p.author?'@'+p.author:'帖子'}</CardTitle><CardDescription>{p.date&&new Date(p.date).toLocaleString('zh-CN')}</CardDescription></CardHeader>
    <CardContent className="flex flex-col gap-4"><p className="whitespace-pre-wrap break-words">{p.text}</p>{p.videos.map((v,i)=>v.url?<video key={i} controls playsInline preload="none" src={v.url} poster={v.poster||undefined} className="max-h-96 w-full rounded-lg bg-muted"/>:<p key={i} className="text-sm text-muted-foreground">此帖含视频，X 未提供可直接播放的 MP4。</p>)}</CardContent>
    <CardFooter><a className="text-sm underline underline-offset-4" href={'https://x.com/i/status/'+p.id} target="_blank" rel="noreferrer">在 X 查看原帖 ↗</a></CardFooter></Card>)}
   {next?<Button variant="outline" onClick={()=>void read(next)} disabled={loading}>{loading?'正在读取…':'加载更多'}</Button>:<p className="text-sm text-muted-foreground">已到达当前接口可返回的末尾，不代表账号的完整历史。</p>}
  </section>}
   </div>
  </SidebarInset>
 </SidebarProvider>;
}
