import { GlassOrb } from "@/components/GlassOrb";

/** What a browser without WebGL sees in place of the 3D scene. */
export function StillPicture() {
  return (
    <div className="flex size-full items-start justify-center pt-28 lg:items-center lg:justify-end lg:pt-0 lg:pr-[9%]">
      <GlassOrb className="w-56 opacity-90 sm:w-72 lg:w-[26rem]" />
    </div>
  );
}
