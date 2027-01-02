import type { Citation } from "../../types/tutor";

/**
 * The pages of the NIE books that an answer used. The number is the page of the PDF file,
 * which is 8 to 11 more than the number printed on the page.
 */
export function CitationList({ citations }: { citations: Citation[] }) {
  return (
    <ul className="list-inside list-disc">
      {citations.map((c, i) => (
        <li key={i}>
          {c.document_title}
          {c.unit && `, Unit ${c.unit}`}
          {c.page_number && `, PDF page ${c.page_number}`}
          {c.section && ` — ${c.section}`}
        </li>
      ))}
    </ul>
  );
}
