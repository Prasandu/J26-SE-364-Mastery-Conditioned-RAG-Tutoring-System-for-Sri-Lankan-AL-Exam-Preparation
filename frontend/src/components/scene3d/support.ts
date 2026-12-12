/** Whether this browser can draw the 3D pictures at all. */
export function canDraw3d(): boolean {
  return typeof window !== "undefined" && "WebGL2RenderingContext" in window;
}
