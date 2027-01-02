import { Button } from "@/components/Button";
import { useId, useState, type ClipboardEvent, type FormEvent } from "react";

import { MAX_QUESTION_LENGTH, readQuestionPhoto } from "../../services/teachingApi";
import type { Language } from "../../types/tutor";
import { MicButton } from "../voice/MicButton";
import { PhotoButton } from "./PhotoButton";

// The server refuses a shorter question.
const MIN_QUESTION_LENGTH = 3;

// Sinhala strings are a draft translation until reviewed by an A/L Chemistry teacher.
const LABELS = {
  en: {
    question: "Your question",
    placeholder: "Type or paste a Chemistry question here...",
    photo: "Add a photo of the question",
    clear: "Clear",
    solve: "Solve step by step",
    solving: "Solving...",
    reading: "Reading the photo...",
    checkText: "Check the text and correct it if needed. Then press Solve.",
    noQuestion: "No question was found in that photo. Try a closer, clearer one.",
    photoNote:
      "You can also speak, or add a photo of the question only. An AI reads the photo, and it is not saved.",
    examples: "Try an example:",
  },
  si: {
    question: "ඔබේ ප්‍රශ්නය",
    placeholder: "රසායන විද්‍යා ප්‍රශ්නය මෙහි ලියන්න, නැතහොත් paste කරන්න...",
    photo: "ප්‍රශ්නයේ ඡායාරූපයක් එක් කරන්න",
    clear: "මකන්න",
    solve: "පියවරෙන් පියවර විසඳන්න",
    solving: "විසඳමින් පවතී...",
    reading: "ඡායාරූපය කියවමින් පවතී...",
    checkText: "පෙළ නිවැරදිදැයි බලන්න, අවශ්‍ය නම් නිවැරදි කරන්න. ඉන්පසු විසඳන්න ඔබන්න.",
    noQuestion: "එම ඡායාරූපයේ ප්‍රශ්නයක් හමු නොවීය. ළඟින් ගත් පැහැදිලි ඡායාරූපයක් උත්සාහ කරන්න.",
    photoNote:
      "ඔබට කතා කිරීමට හෝ ප්‍රශ්නයේ පමණක් ඡායාරූපයක් එක් කිරීමට ද හැකිය. ඡායාරූපය AI මගින් කියවන අතර, එය save කරන්නේ නැත.",
    examples: "උදාහරණයක් උත්සාහ කරන්න:",
  },
} as const;

const EXAMPLES = [
  {
    name: "Concentration",
    question:
      "26.5 g of Na2CO3 is made up to 250 cm3 of solution. Find its concentration in mol dm-3. (Na = 23, C = 12, O = 16)",
  },
  {
    name: "pH of a weak acid",
    question: "Find the pH of 0.10 mol dm-3 CH3COOH. Ka = 1.8 x 10^-5 mol dm-3.",
  },
  {
    name: "Ionisation energy",
    question: "Why is the first ionisation energy of oxygen lower than that of nitrogen?",
  },
  {
    name: "Organic conversion",
    question: "How can ethanoic acid be made from ethanol? Give the reagents and the equation.",
  },
];

interface QuestionBoxProps {
  question: string;
  /** The student typed or pasted something. */
  onChange: (question: string) => void;
  /** Words from the microphone or a photo. */
  onAdd: (text: string) => void;
  onSolve: () => void;
  solving: boolean;
  language: Language;
}

/** Where a question goes in: typed, pasted, spoken, or read from a photo. */
export function QuestionBox({
  question,
  onChange,
  onAdd,
  onSolve,
  solving,
  language,
}: QuestionBoxProps) {
  const labels = LABELS[language];
  const id = useId();
  const [reading, setReading] = useState(false);
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState("");
  const busy = solving || reading;

  function add(text: string) {
    onAdd(text);
    setProblem("");
    setNote(labels.checkText);
  }

  async function readPhoto(photo: File) {
    setNote("");
    setProblem("");
    setReading(true);
    try {
      const text = await readQuestionPhoto(photo);
      if (text) add(text);
      else setProblem(labels.noQuestion);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setReading(false);
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    // Word copies a picture of the text along with the text. The text is better.
    if (busy || event.clipboardData.getData("text/plain")) return;
    const picture = [...event.clipboardData.files].find((file) => file.type.startsWith("image/"));
    if (!picture) return;
    event.preventDefault();
    void readPhoto(picture);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNote("");
    setProblem("");
    onSolve();
  }

  return (
    <form
      className="rounded-3xl border border-white/80 bg-white/80 p-5 shadow-glass backdrop-blur-xl sm:p-6"
      lang={language}
      onSubmit={handleSubmit}
    >
      <label className="text-sm font-medium text-slate-700" htmlFor={id}>
        {labels.question}
      </label>
      <textarea
        className="field mt-2 max-h-96 min-h-28 w-full resize-y px-4 py-3 text-sm leading-relaxed"
        disabled={reading}
        id={id}
        maxLength={MAX_QUESTION_LENGTH}
        onChange={(event) => onChange(event.target.value)}
        onPaste={handlePaste}
        placeholder={labels.placeholder}
        rows={4}
        value={question}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <MicButton disabled={busy} language={language} onTranscribed={add} />
        <PhotoButton disabled={busy} label={labels.photo} onPhoto={readPhoto} />
        {question ? (
          <Button
            disabled={busy}
            onClick={() => onChange("")}
            size="sm"
            type="button"
            variant="ghost"
          >
            {labels.clear}
          </Button>
        ) : null}
        <Button
          className="ml-auto"
          disabled={busy || question.trim().length < MIN_QUESTION_LENGTH}
          type="submit"
        >
          {solving ? labels.solving : labels.solve}
        </Button>
      </div>
      {reading || note ? (
        <p className="mt-3 text-sm text-brand-700" role="status">
          {reading ? labels.reading : note}
        </p>
      ) : null}
      {problem ? (
        <p className="mt-3 text-sm text-rose-700" role="alert">
          {problem}
        </p>
      ) : null}
      <p className="mt-3 text-xs text-slate-500">{labels.photoNote}</p>
      {question ? null : (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-500">{labels.examples}</span>
          {EXAMPLES.map((example) => (
            <Button
              key={example.name}
              onClick={() => onChange(example.question)}
              size="sm"
              type="button"
              variant="secondary"
            >
              {example.name}
            </Button>
          ))}
        </div>
      )}
    </form>
  );
}
