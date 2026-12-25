import { useEffect, useState } from "react";
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import { messages } from "../locale";

const none = () => null;

/** Pictures in full size, with zoom. Loaded by Thumbnail when it is first opened. */
export function ImageViewer(props: {
  images: readonly string[];
  index: number;
  onClosed: () => void;
}) {
  const { images, index, onClosed } = props;
  const t = messages();
  const [open, setOpen] = useState(true);
  // A dialog below listens on the document and would close as well.
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape, { capture: true });
    return () => window.removeEventListener("keydown", closeOnEscape, { capture: true });
  }, []);
  return (
    <Lightbox
      open={open}
      close={() => setOpen(false)}
      // Lets it fade out and give the focus back first.
      on={{ exited: onClosed }}
      slides={images.map((src) => ({ src }))}
      index={index}
      labels={{
        Close: t.close,
        Previous: t.previous,
        Next: t.next,
        "Zoom in": t.zoomIn,
        "Zoom out": t.zoomOut,
      }}
      plugins={[Zoom]}
      // Beyond the pixels of the picture, for small ones.
      zoom={{ maxZoomPixelRatio: 4 }}
      carousel={{ finite: true }}
      controller={{ closeOnBackdropClick: true }}
      render={images.length > 1 ? undefined : { buttonPrev: none, buttonNext: none }}
    />
  );
}
