import { Button } from "@sphere/ui/button";
import { cn } from "@sphere/ui/utils";
import { useMutation } from "@tanstack/react-query";
import { FileIcon, ImagePlus, ImageUp, Upload, X } from "lucide-react";
import { type Accept, ErrorCode, useDropzone } from "react-dropzone";
import { toast } from "sonner";
import { messages } from "../locale";
import { formatBytes } from "../parts/format";
import { IconButton } from "../parts/icon-button";
import { runAll } from "../parts/run-all";
import { Spinner } from "../parts/spinner";
import { Thumbnail } from "../parts/thumbnail";
import { type FieldProps, Frame, useField } from "./fields";

/** Marks the uploads of a form. FormCard does not save while one is running. */
export const UPLOAD_KEY = ["sphere-form-upload"];

export interface UploadedFile {
  name: string;
  url: string;
}

interface UploadProps extends FieldProps {
  /** Stores a file and returns its URL. */
  upload: (file: File) => Promise<string>;
  /** In bytes. */
  maxSize?: number;
}

const IMAGES: Accept = { "image/*": [] };

/**
 * Takes files that are chosen, dropped on the root element or pasted into it, checks and uploads them.
 * onUploaded gets those that worked, in the order they were given. A toast says why others did not.
 */
function useUploads(options: {
  upload: (file: File) => Promise<string>;
  onUploaded: (files: UploadedFile[]) => void;
  /** How many more files fit. */
  room: number;
  accept?: Accept;
  maxSize?: number;
}) {
  const { upload, onUploaded, room, accept, maxSize } = options;
  const action = useMutation({
    mutationKey: UPLOAD_KEY,
    mutationFn: async (files: File[]) => {
      const done: UploadedFile[] = [];
      await runAll(files, async (file, index) => {
        done[index] = { name: file.name, url: await upload(file) };
      }).finally(() => {
        // Without the gaps that failures leave.
        const uploaded = done.filter(Boolean);
        if (uploaded.length > 0) onUploaded(uploaded);
      });
    },
  });
  const zone = useDropzone({
    accept,
    maxSize,
    maxFiles: Number.isFinite(room) ? room : 0,
    multiple: room > 1,
    disabled: action.isPending || room < 1,
    // The label opens the file dialog.
    noClick: true,
    noKeyboard: true,
    onDropAccepted: (files) => action.mutate(files),
    onDropRejected: (rejections) => {
      const reasons = rejections.flatMap(({ errors }) => errors.map(({ message }) => message));
      toast.error([...new Set(reasons)].slice(0, 3).join(". "));
    },
    getErrorMessage: ({ code, message }, file) => {
      const t = messages();
      if (code === ErrorCode.FileTooLarge)
        return t.fileTooLarge(file.name, formatBytes(maxSize ?? 0));
      if (code === ErrorCode.FileInvalidType) return t.fileWrongType(file.name);
      if (code === ErrorCode.TooManyFiles) return t.tooManyFiles(room);
      return message;
    },
  });
  return { ...zone, uploading: action.isPending };
}

/** Keeps the input for the keyboard and screen readers. What the user sees is its label. */
const hiddenInput = { className: "peer sr-only", style: {}, tabIndex: 0, "aria-label": undefined };
const focusRing =
  "peer-focus-visible:border-ring peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50";
const dropping = "border-ring bg-accent";

/** The URL of an uploaded picture, or "". */
export function ImageField({ upload, maxSize, ...frame }: UploadProps) {
  const { field, value, control, ...state } = useField<string>(frame);
  const t = messages();
  const { getRootProps, getInputProps, isDragActive, uploading } = useUploads({
    upload,
    maxSize,
    accept: IMAGES,
    room: 1,
    onUploaded: ([image]) => image && field.handleChange(image.url),
  });
  return (
    <Frame {...frame} state={{ ...state, id: control.id }}>
      <div
        {...getRootProps({
          className: cn(
            "-m-2 flex items-center gap-4 rounded-lg border border-transparent border-dashed p-2",
            isDragActive && dropping,
          ),
        })}
      >
        {value && !uploading ? (
          <Thumbnail src={value} alt={frame.label} className="size-14 rounded-lg" />
        ) : (
          <span className="flex size-14 shrink-0 items-center justify-center rounded-lg border bg-secondary text-secondary-foreground">
            {uploading ? <Spinner /> : <ImageUp className="size-5" />}
          </span>
        )}
        <input {...getInputProps({ ...control, ...hiddenInput })} />
        <Button asChild variant="outline" size="sm" className={focusRing}>
          <label htmlFor={control.id}>{uploading ? t.uploading : t.chooseImage}</label>
        </Button>
        {value && !uploading && (
          <Button type="button" variant="ghost" size="sm" onClick={() => field.handleChange("")}>
            {t.remove}
          </Button>
        )}
      </div>
    </Frame>
  );
}

/** The URLs of several uploaded pictures. */
export function ImagesField(props: UploadProps & { max?: number }) {
  const { upload, maxSize, max = Number.POSITIVE_INFINITY, ...frame } = props;
  const { field, value, control, ...state } = useField<string[]>(frame);
  const t = messages();
  const room = max - value.length;
  const { getRootProps, getInputProps, isDragActive, uploading } = useUploads({
    upload,
    maxSize,
    accept: IMAGES,
    room,
    onUploaded: (images) =>
      field.handleChange((current) => [...current, ...images.map(({ url }) => url)]),
  });
  return (
    <Frame {...frame} state={{ ...state, id: control.id }}>
      <div {...getRootProps({ className: "flex flex-wrap gap-3" })}>
        {value.map((url, index) => (
          <div key={url} className="relative">
            <Thumbnail
              src={url}
              alt={`${frame.label} ${index + 1}`}
              gallery={value}
              className="size-20 rounded-lg"
            />
            <IconButton
              icon={X}
              label={t.removeNamed(`${frame.label} ${index + 1}`)}
              variant="outline"
              className="-top-2 -right-2 absolute size-6 rounded-full bg-popover dark:bg-popover [&_svg]:size-3.5!"
              onClick={() => field.handleChange(value.filter((other) => other !== url))}
            />
          </div>
        ))}
        {room > 0 && (
          <div>
            <input {...getInputProps({ ...control, ...hiddenInput })} />
            <label
              htmlFor={control.id}
              className={cn(
                "flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-input border-dashed text-muted-foreground text-xs hover:bg-accent",
                focusRing,
                isDragActive && dropping,
              )}
            >
              {uploading ? <Spinner /> : <ImagePlus className="size-5" />}
              {uploading ? t.uploading : t.addImage}
            </label>
          </div>
        )}
      </div>
    </Frame>
  );
}

/** The names and URLs of uploaded files. */
export function FilesField(
  props: UploadProps & {
    max?: number;
    /** Types with their extensions, such as `{ "application/pdf": [".pdf"] }`. */
    accept?: Accept;
  },
) {
  const { upload, maxSize, max = Number.POSITIVE_INFINITY, accept, ...frame } = props;
  const { field, value, control, ...state } = useField<UploadedFile[]>(frame);
  const t = messages();
  const room = max - value.length;
  const { getRootProps, getInputProps, isDragActive, uploading } = useUploads({
    upload,
    maxSize,
    accept,
    room,
    onUploaded: (files) => field.handleChange((current) => [...current, ...files]),
  });
  return (
    <Frame {...frame} state={{ ...state, id: control.id }}>
      <div {...getRootProps({ className: "flex flex-col gap-2" })}>
        {value.map(({ name, url }) => (
          <div key={url} className="flex h-10 items-center gap-3 rounded-md border pr-1 pl-3">
            <FileIcon className="size-4 shrink-0 text-muted-foreground" />
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="mr-auto truncate rounded-sm text-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {name}
            </a>
            <IconButton
              icon={X}
              label={t.removeNamed(name)}
              size="icon-sm"
              onClick={() => field.handleChange(value.filter((other) => other.url !== url))}
            />
          </div>
        ))}
        {room > 0 && (
          <div>
            <input {...getInputProps({ ...control, ...hiddenInput })} />
            <label
              htmlFor={control.id}
              className={cn(
                "flex h-16 cursor-pointer items-center justify-center gap-2 rounded-md border border-input border-dashed px-4 text-muted-foreground text-sm hover:bg-accent",
                focusRing,
                isDragActive && dropping,
              )}
            >
              {uploading ? <Spinner /> : <Upload className="size-4" />}
              {uploading ? t.uploading : t.chooseFiles}
            </label>
          </div>
        )}
      </div>
    </Frame>
  );
}
