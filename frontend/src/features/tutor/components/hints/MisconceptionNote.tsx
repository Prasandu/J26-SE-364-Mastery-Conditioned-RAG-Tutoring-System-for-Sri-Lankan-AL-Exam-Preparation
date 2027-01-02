/** The gentle "It looks like you may have ..." note after a wrong answer, when one was found. */
export function MisconceptionNote({ note }: { note: string | null }) {
  if (!note) return null;

  return (
    <p
      className="mt-2 w-fit rounded-2xl bg-brand-50 px-3 py-1.5 text-xs text-brand-800"
      role="note"
    >
      {note} The next hint will focus on this.
    </p>
  );
}
