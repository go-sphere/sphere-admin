import { cn } from "@sphere/ui/utils";
import { ImageIcon, ImageOff } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { messages } from "../locale";

const ImageViewer = lazy(async () => ({
  default: (await import("./image-viewer")).ImageViewer,
}));

/** A small picture that opens in full size, or an icon when there is none or it cannot be loaded. */
export function Thumbnail(props: {
  src: string | undefined;
  /** What the picture shows, such as the name of the record. */
  alt: string;
  /** Pictures to page through once it is open. src is one of them. */
  gallery?: readonly string[];
  /** Such as "size-20", in place of size-12. */
  className?: string;
}) {
  const { src, alt, gallery, className } = props;
  const t = messages();
  const [failed, setFailed] = useState<string>();
  const [open, setOpen] = useState(false);
  const frame = cn(
    "flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-secondary text-secondary-foreground",
    className,
  );
  if (!src || src === failed) {
    const Icon = src ? ImageOff : ImageIcon;
    return (
      <span role="img" aria-label={src ? t.pictureFailed(alt) : t.noPicture(alt)} className={frame}>
        <Icon className="size-4 opacity-60" />
      </span>
    );
  }
  const images = gallery ?? [src];
  return (
    <>
      <button
        type="button"
        aria-label={t.viewPicture(alt)}
        className={cn(
          frame,
          "cursor-zoom-in outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        )}
        onClick={() => setOpen(true)}
      >
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
          onError={() => setFailed(src)}
        />
      </button>
      {open && (
        <Suspense fallback={null}>
          <ImageViewer
            images={images}
            index={Math.max(0, images.indexOf(src))}
            onClosed={() => setOpen(false)}
          />
        </Suspense>
      )}
    </>
  );
}
