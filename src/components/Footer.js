"use client";

import { useI18n } from "@/i18n/I18nProvider";

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-zinc-200/70 py-10 dark:border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 text-sm text-zinc-600 dark:text-zinc-400 md:flex-row md:items-center md:justify-between">
        <div className="font-medium text-zinc-700 dark:text-zinc-300">AgriAdvisor</div>
        <div>
          © {new Date().getFullYear()} {t("footer.rights")}
        </div>
      </div>
    </footer>
  );
}
