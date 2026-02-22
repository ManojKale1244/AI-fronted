"use client";

import Link from "next/link";
import Card from "@/components/Card";
import Button from "@/components/Button";
import { useI18n } from "@/i18n/I18nProvider";

const Feature = ({ title, description }) => {
  const { t } = useI18n();
  return (
    <Card title={title} description={description} className="h-full">
      <div className="mt-2 flex items-center justify-between">
        <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {t("home.featureTagLeft")}
        </div>
        <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("home.featureTagRight")}</div>
      </div>
    </Card>
  );
};

export default function Home() {
  const { t } = useI18n();
  return (
    <div className="relative">
      <section className="relative overflow-hidden rounded-3xl border border-zinc-200/70 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-zinc-950 md:p-12">
        <div className="pointer-events-none absolute inset-0 opacity-70 [background:radial-gradient(1200px_circle_at_20%_0%,rgba(16,185,129,0.20),transparent_45%),radial-gradient(900px_circle_at_80%_30%,rgba(59,130,246,0.12),transparent_50%)]" />

        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300">
            {t("home.pill")}
          </div>

          <h1 className="mt-5 max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-zinc-950 dark:text-white md:text-5xl">
            {t("home.heroTitle1")}
            <span className="text-emerald-600 dark:text-emerald-400"> {t("home.heroTitle2")}</span>
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-600 dark:text-zinc-300 md:text-lg">
            {t("home.heroDesc")}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/farmer/login">
              <Button className="w-full sm:w-auto">{t("home.ctaFarmer")}</Button>
            </Link>
            <Link href="/buyer/login">
              <Button variant="secondary" className="w-full sm:w-auto">
                {t("home.ctaBuyer")}
              </Button>
            </Link>
            <Link href="/auth">
              <Button variant="ghost" className="w-full sm:w-auto">
                {t("home.ctaDashboard")}
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 text-sm text-zinc-600 dark:text-zinc-400 sm:grid-cols-3">
            <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
              <p className="font-semibold text-zinc-900 dark:text-white">{t("home.kpi1Title")}</p>
              <p className="mt-1">{t("home.kpi1Desc")}</p>
            </div>
            <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
              <p className="font-semibold text-zinc-900 dark:text-white">{t("home.kpi2Title")}</p>
              <p className="mt-1">{t("home.kpi2Desc")}</p>
            </div>
            <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
              <p className="font-semibold text-zinc-900 dark:text-white">{t("home.kpi3Title")}</p>
              <p className="mt-1">{t("home.kpi3Desc")}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
              {t("home.sectionTitle")}
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {t("home.sectionDesc")}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Feature
            title={t("home.feature1Title")}
            description={t("home.feature1Desc")}
          />
          <Feature
            title={t("home.feature2Title")}
            description={t("home.feature2Desc")}
          />
          <Feature
            title={t("home.feature3Title")}
            description={t("home.feature3Desc")}
          />
        </div>
      </section>
    </div>
  );
}
