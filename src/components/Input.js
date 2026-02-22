import VoiceDictationButton from "@/components/VoiceDictationButton";

export default function Input({ label, error, className = "", onVoiceResult, ...props }) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {label}
        </span>
      )}
      <div className="flex items-center gap-2">
        <input
          className={`h-11 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm text-zinc-900 shadow-sm outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500 ${error ? "border-red-300 focus:border-red-500 focus:ring-red-500/20" : ""
            } ${className}`}
          {...props}
        />
        {typeof onVoiceResult === "function" ? (
          <VoiceDictationButton
            onResult={(t) => {
              try {
                onVoiceResult(String(t || "").trim());
              } catch {
                // ignore
              }
            }}
          />
        ) : null}
      </div>
      {error && <span className="mt-1 block text-xs font-medium text-red-600 dark:text-red-300">{error}</span>}
    </label>
  );
}
