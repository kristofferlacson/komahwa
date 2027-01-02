import { useEffect, useRef, useState } from 'react';
import type { Maturity } from '@shared/contract.ts';
import { artUrl, MATURITY_LABEL } from '@/lib/format.ts';
import { cn } from '@/lib/cn.ts';

/** The mark of a mature title. "18+" is a solid light chip and "Suggestive" a quiet dark one, so they are never taken for each other. */
export function MatureMark({ maturity, className }: { maturity: Maturity; className?: string }) {
  if (maturity === 'general') return null;
  return (
    <span className={cn('rounded-sm px-1.5 py-0.5 font-sans text-xs font-semibold tracking-normal [text-shadow:none]', maturity === 'explicit' ? 'bg-ink text-ground' : 'bg-raised text-ink', className)}>
      {MATURITY_LABEL[maturity]}
    </span>
  );
}

/**
 * Covers on screen that wait for their sharp picture, the first one first. Only a few are fetched at
 * a time: a browser asks for six things at once, and the small pictures of what comes next, a
 * quarter of the weight, must not have to wait for these.
 */
const waiting = new Set<() => Promise<void>>();
const AT_ONCE = 3;
let underway = 0;

async function fetchSharp() {
  const [next] = waiting;
  if (!next || underway === AT_ONCE) return;
  waiting.delete(next);
  underway += 1;
  await next();
  underway -= 1;
  void fetchSharp();
}

interface CoverProps {
  src: string | null;
  /** Shown as lettering when there is no cover image yet. */
  name: string;
  /** Marks the cover of a mature title. Leave it out where the cover is too small for it, and say it in the text beside it. */
  maturity?: Maturity;
  isSample?: boolean;
  /** Load at once instead of lazily; use for the one cover at the top of a screen. */
  eager?: boolean;
  /** The cover's own dominant colour. It fills the frame until the image arrives. */
  tint?: string | null;
  /** Part of a backdrop: it stays with the small picture, however sharp the screen. */
  backdrop?: boolean;
  className?: string;
}

/**
 * A title's cover at the 2:3 poster ratio. The frame is sized by CSS before the image arrives,
 * so nothing shifts when it loads. The image is decorative: the title's name always sits beside it.
 * It comes in small first, at about a third of the weight, so a screen full of covers is there soon.
 */
export function Cover({ src, name, maturity = 'general', isSample = false, eager = false, tint, backdrop = false, className }: CoverProps) {
  const image = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sharp, setSharp] = useState(false);
  const best = artUrl(src, 460);
  const picture = sharp ? best : artUrl(src, 230);
  const showImage = picture !== null && !failed;
  // A cover loaded straight from another site: that site is not told which Komahwa page asked for it.
  const external = picture !== null && /^https?:\/\//.test(picture);

  // Where the screen shows clearly more than the small picture's 230 pixels, the sharp one takes its place while the cover is on screen.
  useEffect(() => {
    const cover = image.current;
    if (!loaded || sharp || backdrop || !cover || !best || best === picture || cover.width * devicePixelRatio < 276) return;
    const load = () => {
      const ahead = new Image();
      ahead.src = best;
      // One that does not come leaves the small one standing.
      return ahead.decode().then(() => setSharp(true), () => {});
    };
    const watch = new IntersectionObserver((entries) => {
      if (entries.at(-1)?.isIntersecting) waiting.add(load);
      else waiting.delete(load);
      void fetchSharp();
    });
    watch.observe(cover);
    return () => {
      waiting.delete(load);
      watch.disconnect();
    };
  }, [loaded, sharp, backdrop, best, picture]);

  return (
    <div
      className={cn(
        'relative aspect-[2/3] overflow-hidden rounded-cover bg-card',
        // A hairline keeps a cover from melting into the dark ground it sits on.
        'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_var(--cover-edge)]',
        className,
      )}
      style={tint && showImage ? { backgroundColor: tint } : undefined}
    >
      {showImage ? (
        <img
          ref={image}
          src={picture}
          alt=""
          referrerPolicy={external ? 'no-referrer' : undefined}
          loading={eager ? 'eager' : 'lazy'}
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => (sharp ? setSharp(false) : setFailed(true))}
          // Under a mouse, the picture leans in a little inside its frame when the thing it belongs to is pointed at.
          className={cn('size-full object-cover transition-[opacity,scale] duration-300 ease-out pointer-fine:group-hover:scale-[1.04]', loaded ? 'opacity-100' : 'opacity-0')}
        />
      ) : (
        // The box is a size container, so the lettering scales with this cover and not with the window.
        <div className="@container flex size-full items-end bg-raised p-[10%]">
          <span className="line-clamp-4 text-[clamp(0.75rem,11cqw,1.25rem)] leading-[1.15] font-title text-ink-2">{name}</span>
        </div>
      )}
      {isSample && (
        <span className="absolute top-1.5 left-1.5 rounded-sm bg-ground/85 px-1.5 py-0.5 text-xs font-semibold text-ink">Sample</span>
      )}
      <MatureMark maturity={maturity} className="absolute bottom-1.5 left-1.5" />
    </div>
  );
}
