export default function Card({ title, description, children, className = "" }) {
  return (
    <section
      className={`rounded-2xl border border-zinc-200/70 bg-gradient-to-b from-white to-zinc-50/40 p-5 shadow-sm shadow-zinc-900/5 ring-1 ring-zinc-900/5 dark:border-white/10 dark:from-zinc-900 dark:to-white/5 dark:shadow-black/30 dark:ring-white/10 ${className}`}
    >
      {(title || description) && (
        <div className="mb-4">
          {title && (
            <h3 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-white">
              {title}
            </h3>
          )}
          {description && (
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
          )}
        </div>
      )}
      {children}
    </section>
  );
}
