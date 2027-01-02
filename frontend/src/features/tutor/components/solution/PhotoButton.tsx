import { CameraIcon } from "../icons";

// What the server can open. A phone turns its own photo format into one of these.
const PHOTO_TYPES = "image/jpeg,image/png,image/webp";

interface PhotoButtonProps {
  label: string;
  onPhoto: (photo: File) => void;
  disabled?: boolean;
}

/** Take a photo, or choose one that is already on the device. */
export function PhotoButton({ label, onPhoto, disabled }: PhotoButtonProps) {
  return (
    <label
      className="grid size-10 cursor-pointer place-items-center rounded-full bg-brand-50 text-brand-600 transition focus-within:ring-4 focus-within:ring-brand-400/30 hover:bg-brand-100 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
      title={label}
    >
      <CameraIcon className="size-5" />
      <span className="sr-only">{label}</span>
      <input
        accept={PHOTO_TYPES}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          const photo = event.target.files?.[0];
          event.target.value = ""; // so the same photo can be chosen again
          if (photo) onPhoto(photo);
        }}
        type="file"
      />
    </label>
  );
}
