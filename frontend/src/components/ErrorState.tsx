interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div
      aria-live="assertive"
      className="rounded-2xl border border-rose-200 bg-rose-50/90 p-5 text-rose-800 backdrop-blur"
      role="alert"
    >
      <p className="font-semibold">We couldn't load this information.</p>
      <p className="mt-1 break-words text-sm">{message}</p>
      {onRetry ? (
        <button
          className="mt-4 rounded-full bg-rose-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-rose-800"
          onClick={onRetry}
          type="button"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}
