"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Card from "@/components/Card";
import Button from "@/components/Button";
import PageHeader from "@/components/PageHeader";
import { useI18n } from "@/i18n/I18nProvider";
import { formatMoney, formatNumber } from "@/utils/format";
import { getLatestRecommendation } from "@/services/api";

const EmptyState = ({ children }) => {
  const { t } = useI18n();
  return (
    <div className="space-y-6">
      <Card
        title={t("dashboard.noRecTitle")}
        description={t("dashboard.noRecDesc")}
      >
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Link href="/farmer">
            <Button className="w-full sm:w-auto">{t("dashboard.goToFarmer")}</Button>
          </Link>
          <Link href="/">
            <Button variant="secondary" className="w-full sm:w-auto">
              {t("dashboard.backHome")}
            </Button>
          </Link>
        </div>
      </Card>

      {children}
    </div>
  );
};

export default function DashboardPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [role, setRole] = useState("");

  useEffect(() => {
    try {
      const token = localStorage.getItem("agriadvisor:token");
      if (!token) router.replace("/auth");
    } catch {
      router.replace("/auth");
    }
  }, [router]);

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem("agriadvisor:user") || "null");
      setRole(u?.role || "");
    } catch {
      setRole("");
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getLatestRecommendation();
        if (!mounted) return;
        setData(res?.recommendation ? { recommendation: res.recommendation, farmer: res.recommendation.farmer, residue: res.recommendation } : null);
      } catch (err) {
        if (!mounted) return;
        const message = err?.response?.data?.message || err.message || "Failed to load dashboard";
        setError(message);
        setData(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    run();
    return () => {
      mounted = false;
    };
  }, []);

  const ranked = useMemo(() => data?.recommendation?.rankedOptions || [], [data]);

  const best = ranked[0] || data?.recommendation?.bestOption;

  if (loading) {
    return (
      <Card title={t("dashboard.loadingTitle")} description={t("dashboard.loadingDesc")}>
        <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("dashboard.pleaseWait")}</div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card title={t("dashboard.errorTitle")} description={t("dashboard.errorDesc")}>
        <div className="text-sm text-red-700 dark:text-red-200">{error}</div>
      </Card>
    );
  }

  if (!data) return <EmptyState />;

  if (role && role !== "farmer") {
    return (
      <Card title={t("nav.dashboard")} description={t("dashboard.description")}>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Link href={role === "buyer" ? "/buyer" : "/auth"}>
            <Button className="w-full sm:w-auto">Go to my area</Button>
          </Link>
          <Link href="/">
            <Button variant="secondary" className="w-full sm:w-auto">
              {t("dashboard.backHome")}
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <PageHeader
          eyebrow={t("dashboard.eyebrow")}
          title={t("dashboard.title")}
          description={t("dashboard.description")}
        />
        <Link href="/farmer">
          <Button variant="secondary">{t("dashboard.newInput")}</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card title={t("dashboard.residueTitle")} description={t("dashboard.residueDesc")}>
          <div className="text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white">
            {formatNumber(data?.residue?.residueTons, 3)} <span className="text-base">tons</span>
          </div>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Factor: {formatNumber(data?.residue?.factorTonsPerAcre, 2)} tons/acre • Crop: {data?.residue?.cropType}
          </p>
        </Card>

        <Card title={t("dashboard.bestTitle")} description={t("dashboard.bestDesc")}>
          {best ? (
            <>
              <div className="text-xl font-semibold text-zinc-950 dark:text-white">{best.label}</div>
              <div className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Net profit: <span className="font-semibold">{formatMoney(best.netProfit)}</span>
              </div>
              <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                ROI: <span className="font-semibold">{formatNumber(best.roiPercent, 2)}%</span>
              </div>
            </>
          ) : (
            <div className="text-sm text-zinc-600 dark:text-zinc-400">No data</div>
          )}
        </Card>

        <Card title={t("dashboard.farmerTitle")} description={t("dashboard.farmerDesc")}>
          <div className="text-sm text-zinc-700 dark:text-zinc-300">
            <div className="font-semibold text-zinc-950 dark:text-white">{data?.farmer?.name}</div>
            <div className="mt-1">
              {data?.farmer?.district}, {data?.farmer?.state}
            </div>
            <div className="mt-1">Land: {formatNumber(data?.farmer?.landSize, 2)} acres</div>
          </div>
        </Card>
      </div>

      <Card
        title={t("dashboard.rankedTitle")}
        description={t("dashboard.rankedDesc")}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {ranked.map((opt, idx) => (
            <div
              key={opt.key}
              className={`rounded-2xl border p-4 ${idx === 0
                ? "border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-500/10"
                : "border-zinc-200/70 bg-white dark:border-white/10 dark:bg-zinc-950"
                }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-base font-semibold text-zinc-950 dark:text-white">{opt.label}</div>
                  <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">Option #{idx + 1}</div>
                </div>
                {idx === 0 && (
                  <div className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                    Best
                  </div>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">Revenue</div>
                  <div className="font-semibold text-zinc-950 dark:text-white">{formatMoney(opt.revenue)}</div>
                </div>
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">Costs</div>
                  <div className="font-semibold text-zinc-950 dark:text-white">{formatMoney(opt.costs)}</div>
                </div>
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">Net profit</div>
                  <div className="font-semibold text-zinc-950 dark:text-white">{formatMoney(opt.netProfit)}</div>
                </div>
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">ROI %</div>
                  <div className="font-semibold text-zinc-950 dark:text-white">
                    {formatNumber(opt.roiPercent, 2)}%
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
