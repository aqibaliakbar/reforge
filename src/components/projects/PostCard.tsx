'use client';

import { useState, useMemo } from 'react';
import { Copy, Check, Edit3, Save, X } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { POST_TYPE_LABELS, POST_TYPE_DESCRIPTIONS } from '@/types';
import type { GeneratedPost } from '@/types';

const POST_TYPE_BADGE: Record<string, string> = {
  educational: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
  story:       'bg-rose-500/15 text-rose-400 border-rose-500/25',
  contrarian:  'bg-orange-500/15 text-orange-400 border-orange-500/25',
  listicle:    'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
  personal:    'bg-amber-500/15 text-amber-400 border-amber-500/25',
};

// Left accent stripe 
const POST_TYPE_STRIPE: Record<string, string> = {
  educational: 'bg-blue-500',
  story:       'bg-rose-500',
  contrarian:  'bg-orange-500',
  listicle:    'bg-emerald-500',
  personal:    'bg-amber-500',
};

// CTA left border
const POST_TYPE_CTA_BORDER: Record<string, string> = {
  educational: 'border-blue-500/40',
  story:       'border-rose-500/40',
  contrarian:  'border-orange-500/40',
  listicle:    'border-emerald-500/40',
  personal:    'border-amber-500/40',
};

const LINKEDIN_HOOK_LIMIT = 210;
const LINKEDIN_POST_LIMIT = 3000;

interface PostCardProps {
  post: GeneratedPost;
  index: number;
  featured?: boolean;
}

export function PostCard({ post, index, featured = false }: PostCardProps) {
  const [editing, setEditing]         = useState(false);
  const [saving, setSaving]           = useState(false);
  const [copied, setCopied]           = useState(false);
  const [currentPost, setCurrentPost] = useState(post);
  const [draft, setDraft]             = useState({ hook: post.hook, content: post.content, cta: post.cta });

  const charStats = useMemo(() => {
    const total   = `${currentPost.hook}\n\n${currentPost.content}\n\n${currentPost.cta}`.length;
    const hookLen = currentPost.hook.length;
    return { total, hookLen, hookOver: hookLen > LINKEDIN_HOOK_LIMIT, totalOver: total > LINKEDIN_POST_LIMIT };
  }, [currentPost]);

  const draftCharStats = useMemo(() => {
    const hookLen = draft.hook.length;
    const total   = `${draft.hook}\n\n${draft.content}\n\n${draft.cta}`.length;
    return { hookLen, total, hookOver: hookLen > LINKEDIN_HOOK_LIMIT };
  }, [draft]);

  const scoreColor    = currentPost.score >= 80 ? 'text-emerald-400' : currentPost.score >= 65 ? 'text-amber-400' : 'text-rose-400';
  const scoreBarColor = currentPost.score >= 80 ? 'bg-emerald-500' : currentPost.score >= 65 ? 'bg-amber-500' : 'bg-rose-500';
  const totalBarColor = charStats.total > 2600 ? 'bg-rose-500' : charStats.total > 1800 ? 'bg-amber-500' : 'bg-emerald-500/70';

  const stripe    = POST_TYPE_STRIPE[currentPost.type]     ?? POST_TYPE_STRIPE.educational;
  const badge     = POST_TYPE_BADGE[currentPost.type]      ?? POST_TYPE_BADGE.educational;
  const ctaBorder = POST_TYPE_CTA_BORDER[currentPost.type] ?? POST_TYPE_CTA_BORDER.educational;

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/posts/${currentPost.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? 'Failed to save');
      }
      const data = await res.json();
      setCurrentPost(data.post);
      setEditing(false);
      toast.success('Post saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setDraft({ hook: currentPost.hook, content: currentPost.content, cta: currentPost.cta });
    setEditing(false);
  }

  async function handleCopy() {
    const fullText = `${currentPost.hook}\n\n${currentPost.content}\n\n${currentPost.cta}`;
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Card className="group relative overflow-hidden transition-all duration-200 animate-fade-in">
      {/* Left accent stripe */}
      <div className={`absolute left-0 top-0 h-full w-[3px] ${stripe}`} />

      <CardHeader className="pb-3 pl-6 pr-4 pt-4">
        {/* Type · rank · score row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {featured && (
              <span className="inline-flex items-center rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                Top Performer
              </span>
            )}
            <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${badge}`}>
              {POST_TYPE_LABELS[currentPost.type]}
            </span>
            <span className="text-xs text-muted-foreground">#{index + 1}</span>
            {currentPost.is_edited && (
              <span className="text-xs italic text-muted-foreground">edited</span>
            )}
          </div>

          {/* Score meter */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="flex flex-col items-end gap-1">
              <span className={`text-sm font-bold leading-none ${scoreColor}`}>{currentPost.score}</span>
              <div className="h-1 w-14 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full [width:var(--score-w)] ${scoreBarColor}`}
                  style={{ '--score-w': `${currentPost.score}%` } as React.CSSProperties}
                />
              </div>
            </div>
            <span className="text-[11px] text-muted-foreground">score</span>
          </div>
        </div>

        <p className="mt-1 text-xs text-muted-foreground">{POST_TYPE_DESCRIPTIONS[currentPost.type]}</p>
      </CardHeader>

      <CardContent className="pb-4 pl-6 pr-4">
        {editing ? (
          <div className="space-y-4">
            {/* Hook field */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Hook</label>
                <span className={`text-xs tabular-nums ${draftCharStats.hookOver ? 'text-amber-400' : 'text-muted-foreground'}`}>
                  {draftCharStats.hookLen} / {LINKEDIN_HOOK_LIMIT}
                </span>
              </div>
              <Input
                value={draft.hook}
                onChange={(e) => setDraft((d) => ({ ...d, hook: e.target.value }))}
                className="text-sm font-medium"
              />
              {draftCharStats.hookOver && (
                <p className="mt-1 text-xs text-amber-400">Exceeds preview limit — LinkedIn will show "see more" earlier</p>
              )}
            </div>

            {/* Content field */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Content</label>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {draftCharStats.total.toLocaleString()} / 3,000
                </span>
              </div>
              <Textarea
                value={draft.content}
                onChange={(e) => setDraft((d) => ({ ...d, content: e.target.value }))}
                rows={10}
                className="text-sm leading-relaxed"
              />
            </div>

            {/* CTA field */}
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Call to Action</label>
              <Input
                value={draft.cta}
                onChange={(e) => setDraft((d) => ({ ...d, cta: e.target.value }))}
                className="text-sm"
              />
            </div>

            <div className="flex gap-2">
              <Button size="sm" onClick={handleSave} disabled={saving}>
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save'}
              </Button>
              <Button size="sm" variant="ghost" onClick={handleCancel} disabled={saving}>
                <X className="h-3.5 w-3.5" />
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Hook */}
            <div className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-4 py-3">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
                Hook · first line in feed
              </p>
              <p className="text-sm font-semibold leading-snug text-foreground">
                {currentPost.hook}
              </p>
            </div>

            {/* Body */}
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">
              {currentPost.content}
            </p>

            {/* CTA  */}
            <div className={`rounded-r-md border-l-2 py-1 pl-3 ${ctaBorder}`}>
              <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
                Call to Action
              </p>
              <p className="text-sm font-medium text-foreground/90">{currentPost.cta}</p>
            </div>

            {/* Footer — char counter + actions */}
            <div className="flex items-center justify-between gap-3 border-t border-border/40 pt-3">
              {/* Progress bar */}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-center gap-2">
                  <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className={`h-full rounded-full [width:var(--bar-w)] ${totalBarColor}`}
                      style={{ '--bar-w': `${Math.min(100, (charStats.total / LINKEDIN_POST_LIMIT) * 100)}%` } as React.CSSProperties}
                    />
                  </div>
                  <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                    {charStats.total.toLocaleString()} / 3,000
                  </span>
                </div>
                {charStats.hookOver && (
                  <p className="text-[11px] text-amber-400">Hook may be truncated in feed</p>
                )}
              </div>

              {/* Actions */}
              <div className="flex shrink-0 items-center gap-1">
                <Button size="sm" variant="ghost" onClick={() => setEditing(true)} className="h-7 gap-1 px-2.5 text-xs">
                  <Edit3 className="h-3 w-3" />
                  Edit
                </Button>
                <Button size="sm" variant="outline" onClick={handleCopy} className="h-7 gap-1 px-2.5 text-xs">
                  {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
