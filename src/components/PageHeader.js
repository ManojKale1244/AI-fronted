export default function PageHeader({ eyebrow, title, description, className = "" }) {
  return (
    <div className={className}>
      {eyebrow ? (
        <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{eyebrow}</div>
      ) : null}
      {title ? (
        <h1 className={`mt-1 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white ${eyebrow ? "" : "mt-0"}`}>
          {title}
        </h1>
      ) : null}
      {description ? (
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
      ) : null}
    </div>
  );
}
