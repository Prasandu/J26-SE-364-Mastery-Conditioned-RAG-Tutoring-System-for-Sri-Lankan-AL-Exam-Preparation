import { ChemText } from "@/components/ChemText";

// **bold** and *italic*. A star with a space beside it, as in n * V, is not a mark.
const MARKED = /(\*\*(?=\S).+?(?<=\S)\*\*|(?<![\w*])\*(?=[^\s*])[^*\n]+(?<=\S)\*(?![\w*]))/g;

/**
 * Text that an AI wrote: bold, italics, list lines and Chemistry formulas. Nothing else is
 * read as markdown, and nothing becomes HTML. The parent keeps the line breaks
 * (whitespace-pre-wrap).
 */
export function FormattedText({ text }: { text: string }) {
  const parts = text.replace(/^[-*] /gm, "• ").split(MARKED);
  return (
    <>
      {parts.map((part, index) => {
        // split() puts every marked part at an odd place.
        if (index % 2 === 0) return <ChemText key={index} text={part} />;
        const bold = part.startsWith("**");
        const words = <ChemText text={bold ? part.slice(2, -2) : part.slice(1, -1)} />;
        return bold ? <strong key={index}>{words}</strong> : <em key={index}>{words}</em>;
      })}
    </>
  );
}
