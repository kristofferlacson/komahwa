import { useState } from 'react';
import { cn } from '@/lib/cn.ts';

interface CoverProps {
  src: string | null;
  /** Shown as lettering when there is no cover image yet. */
  name: string;
  isSample?: boolean;
  /** Load at once instead of lazily; use for the one cover at the top of a screen. */
  eager?: boolean;
  /** The cover's own dominant colour. It fills the frame until the image arrives. */
  tint?: string | null;
  className?: string;
}

/**
 * A title's cover at the 2:3 poster ratio. The frame is sized by CSS before the image arrives,
 * so nothing shifts when it loads. The image is decorative: the title's name always sits beside it.
 */
export function Cover({ src, name, isSample = false, eager = false, tint, className }: CoverProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const showImage = src !== null && !failed;
  // Catalogue covers live on another site. It is not told which PANEL page asked for them.
  const external = src !== null && /^https?:\/\//.test(src);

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
          src={src}
          alt=""
          referrerPolicy={external ? 'no-referrer' : undefined}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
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
    </div>
  );
}
