export default function Button({
  children,
  type = "button",
  variant = "primary",
  className = "",
  disabled,
  onClick,
}) {
  const base =
    "inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors shadow-sm ring-1 ring-black/5 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 dark:ring-white/10";

  const variants = {
    primary: "bg-emerald-600 text-white hover:bg-emerald-700",
    secondary:
      "border border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:hover:bg-white/10",
    ghost: "text-zinc-900 hover:bg-zinc-100 dark:text-white dark:hover:bg-white/10",
    danger: "bg-red-600 text-white hover:bg-red-700 focus:ring-red-500/40",
  };

  return (
    <button
      type={type}
      className={`${base} ${variants[variant] || variants.primary} ${className}`}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
