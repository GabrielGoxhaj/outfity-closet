import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, FolderOpen, ImagePlus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { FieldError } from "./field-error";

const ACCEPT = ["image/jpeg", "image/png", "image/webp"];
export const isUsablePhoto = (file: File) =>
  ACCEPT.includes(file.type) && file.size <= 10 * 1024 * 1024;

/** Asks where the photo comes from: the camera, or a file on the device. */
export function PhotoPicker({
  preview,
  error,
  onPick,
}: {
  preview: string;
  error?: string | undefined;
  onPick: (file: File) => void;
}) {
  const { t } = useI18n();
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [webcam, setWebcam] = useState(false);
  const picked = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be picked again
    if (file) onPick(file);
  };
  // Phones open their own camera app. Computers ignore `capture` and would show
  // the file picker, so they get a live camera view instead.
  const openCamera = () => {
    if (window.matchMedia("(pointer: coarse)").matches) cameraInput.current?.click();
    else setWebcam(true);
  };
  return (
    <div
      className="photo-field"
      role="group"
      aria-labelledby="photo-label"
      aria-describedby={error ? "photo-error" : undefined}
      data-invalid={error ? "" : undefined}
    >
      <p className="field photo-label" id="photo-label">
        <span>
          {t.photo.label}
          <span className="required" aria-hidden>
            *
          </span>
          <span className="sr-only"> ({t.required})</span>
        </span>
      </p>
      <div className="upload-field">
        {preview ? (
          <img src={preview} alt={t.photo.preview} />
        ) : (
          <>
            <ImagePlus size={26} />
            <span>{t.photo.hint}</span>
          </>
        )}
        <div className="photo-actions">
          <button type="button" className="small-button" onClick={openCamera}>
            <Camera size={16} />
            {t.photo.camera}
          </button>
          <button type="button" className="small-button" onClick={() => fileInput.current?.click()}>
            <FolderOpen size={16} />
            {t.photo.files}
          </button>
        </div>
      </div>
      <input
        ref={cameraInput}
        hidden
        data-testid="camera-input"
        type="file"
        accept={ACCEPT.join(",")}
        capture="environment"
        onChange={picked}
      />
      <input
        ref={fileInput}
        hidden
        data-testid="file-input"
        type="file"
        accept={ACCEPT.join(",")}
        onChange={picked}
      />
      {error && <FieldError id="photo-error">{error}</FieldError>}
      {webcam && (
        <WebcamDialog
          onClose={() => setWebcam(false)}
          onPhoto={(file) => {
            setWebcam(false);
            onPick(file);
          }}
        />
      )}
    </div>
  );
}

function WebcamDialog({
  onClose,
  onPhoto,
}: {
  onClose: () => void;
  onPhoto: (file: File) => void;
}) {
  const { t } = useI18n();
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"starting" | "live" | "unavailable">("starting");
  useEffect(() => {
    let closed = false;
    let stream: MediaStream | undefined;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    const open = async () => {
      try {
        // Undefined on pages served without HTTPS, which also lands in the catch.
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        if (closed) return stop();
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        setState("live");
      } catch {
        if (!closed) setState("unavailable");
      }
    };
    void open();
    return () => {
      closed = true;
      stop();
    };
  }, []);
  const capture = () => {
    const source = video.current;
    if (!source) return;
    const canvas = document.createElement("canvas");
    canvas.width = source.videoWidth;
    canvas.height = source.videoHeight;
    canvas.getContext("2d")?.drawImage(source, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) onPhoto(new File([blob], "camera.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.9,
    );
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="outfity-dialog">
        <DialogTitle>{t.photo.camera}</DialogTitle>
        <DialogDescription>{t.photo.cameraText}</DialogDescription>
        {state === "unavailable" ? (
          <p role="alert" className="form-message">
            {t.photo.unavailable}
          </p>
        ) : (
          <video ref={video} className="camera-view" muted playsInline />
        )}
        {state !== "unavailable" && (
          <button
            type="button"
            className="primary-button full"
            disabled={state !== "live"}
            onClick={capture}
          >
            <Camera size={17} />
            {state === "live" ? t.photo.capture : t.photo.starting}
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}
