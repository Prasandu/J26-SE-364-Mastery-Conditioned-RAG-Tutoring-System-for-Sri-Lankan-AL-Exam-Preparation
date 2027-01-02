import { Button } from "@/components/Button";

interface StartScreenProps {
  title: string;
  detail: string;
  examples: readonly string[];
  onExample: (example: string) => void;
  /** During a voice chat there is no room for the ball, and the examples cannot be sent. */
  voiceOn?: boolean;
}

/** What a talk shows before its first message. */
export function StartScreen({
  title,
  detail,
  examples,
  onExample,
  voiceOn = false,
}: StartScreenProps) {
  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center text-center">
      {voiceOn ? null : (
        <span aria-hidden="true" className="glass-ball animate-float mb-3 size-12 shrink-0" />
      )}
      <p className="text-lg font-medium text-slate-800">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{detail}</p>
      {voiceOn ? null : (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {examples.map((example) => (
            <Button key={example} onClick={() => onExample(example)} size="sm" variant="secondary">
              {example}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
