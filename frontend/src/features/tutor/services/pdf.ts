import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

// A4, in millimetres.
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 10;
const GAP = 4;
const USABLE_WIDTH = PAGE_WIDTH - MARGIN * 2;
const USABLE_HEIGHT = PAGE_HEIGHT - MARGIN * 2;

/** The picture is taken of a copy, where things that fade in would still be invisible. */
function stopAnimations(copy: Document) {
  const style = copy.createElement("style");
  style.textContent = "* { animation: none !important; transition: none !important; }";
  copy.head.append(style);
}

/** The part of a picture from `top`, as a picture of its own. */
function slice(picture: HTMLCanvasElement, top: number, height: number): HTMLCanvasElement {
  const part = document.createElement("canvas");
  part.width = picture.width;
  part.height = height;
  part
    .getContext("2d")
    ?.drawImage(picture, 0, top, picture.width, height, 0, 0, picture.width, height);
  return part;
}

/**
 * Saves the blocks as one PDF, one under the other. A block goes to a new page when it does
 * not fit, and only one taller than a page is cut. Each block is its own picture: a long
 * report in one picture is more than a browser can draw.
 * An element with data-html2canvas-ignore is left out.
 */
export async function savePdf(blocks: HTMLElement[], fileName: string): Promise<void> {
  const pdf = new jsPDF("p", "mm", "a4");
  let top = MARGIN;
  for (const block of blocks) {
    const picture = await html2canvas(block, {
      scale: 2,
      backgroundColor: "#ffffff",
      onclone: stopAnimations,
    });
    const pixelsPerMm = picture.width / USABLE_WIDTH;
    const pageOfPixels = Math.floor(USABLE_HEIGHT * pixelsPerMm);
    if (top > MARGIN && top + picture.height / pixelsPerMm > PAGE_HEIGHT - MARGIN) {
      pdf.addPage();
      top = MARGIN;
    }
    for (let from = 0; from < picture.height; from += pageOfPixels) {
      if (from > 0) {
        pdf.addPage();
        top = MARGIN;
      }
      const part = slice(picture, from, Math.min(pageOfPixels, picture.height - from));
      const height = part.height / pixelsPerMm;
      pdf.addImage(part.toDataURL("image/jpeg", 0.92), "JPEG", MARGIN, top, USABLE_WIDTH, height);
      top += height + GAP;
    }
  }
  pdf.save(fileName);
}
