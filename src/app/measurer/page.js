"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/components/Card";
import Input from "@/components/Input";
import Button from "@/components/Button";
import PageHeader from "@/components/PageHeader";
import { useI18n } from "@/i18n/I18nProvider";
import {
  getMyMeasurerMeasurementRequests,
  submitMeasurement,
  upsertMyMeasurerProfile,
} from "@/services/api";

export default function MeasurerDashboardPage() {
  const { t } = useI18n();
  const router = useRouter();

  const [profile, setProfile] = useState({ phone: "", addressLine: "", state: "", district: "", active: true });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState("");
  const [requests, setRequests] = useState([]);

  const [measurements, setMeasurements] = useState({});

  useEffect(() => {
    try {
      const token = localStorage.getItem("agriadvisor:token");
      if (!token) {
        router.replace("/measurer/login");
        return;
      }

      const u = JSON.parse(localStorage.getItem("agriadvisor:user") || "null");
      const role = u?.role;
      if (role && role !== "measurer") {
        if (role === "farmer") router.replace("/farmer");
        else if (role === "buyer") router.replace("/buyer");
        else router.replace("/auth");
      }
    } catch {
      router.replace("/measurer/login");
    }
  }, [router]);

  const refreshRequests = async () => {
    setRequestsLoading(true);
    setRequestsError("");
    try {
      const res = await getMyMeasurerMeasurementRequests();
      setRequests(Array.isArray(res?.requests) ? res.requests : []);
    } catch (e) {
      const status = e?.response?.status;
      const message =
        status === 403 ? "Forbidden: please login using a Measurer account." : e?.response?.data?.message || e.message || "Failed to load requests";
      setRequestsError(message);
      setRequests([]);
    } finally {
      setRequestsLoading(false);
    }
  };

  useEffect(() => {
    refreshRequests();
    const id = setInterval(() => refreshRequests(), 10000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onProfileChange = (key) => (e) => {
    const value = key === "active" ? e.target.checked : e.target.value;
    setProfile((p) => ({ ...p, [key]: value }));
  };

  const onSaveProfile = async () => {
    setProfileError("");
    setProfileSuccess("");
    setProfileLoading(true);
    try {
      let lat = undefined;
      let lng = undefined;
      if (typeof window !== "undefined" && navigator?.geolocation) {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 60000,
          });
        });
        lat = pos?.coords?.latitude;
        lng = pos?.coords?.longitude;
      }

      await upsertMyMeasurerProfile({
        ...profile,
        lat: typeof lat === "number" ? lat : undefined,
        lng: typeof lng === "number" ? lng : undefined,
      });
      setProfileSuccess("Profile saved.");
    } catch (e) {
      const message = e?.response?.data?.message || e.message || "Failed to save profile";
      setProfileError(message);
    } finally {
      setProfileLoading(false);
    }
  };

  const onSubmitMeasurement = async (reqId) => {
    const val = measurements[reqId];
    const qty = Number(val);
    if (!Number.isFinite(qty) || qty <= 0) return;

    try {
      await submitMeasurement(reqId, { measuredQuantityTons: qty });
      setMeasurements((p) => ({ ...p, [reqId]: "" }));
      refreshRequests();
    } catch {
      refreshRequests();
    }
  };

  const badgeClassForStatus = (s) => {
    if (s === "requested") return "bg-amber-500/15 text-amber-800 ring-amber-600/20 dark:text-amber-200";
    if (s === "measured") return "bg-sky-500/15 text-sky-800 ring-sky-600/20 dark:text-sky-200";
    if (s === "verified") return "bg-emerald-500/15 text-emerald-800 ring-emerald-600/20 dark:text-emerald-200";
    if (s === "rejected") return "bg-red-500/15 text-red-800 ring-red-600/20 dark:text-red-200";
    return "bg-zinc-500/10 text-zinc-700 ring-zinc-600/10 dark:text-zinc-200";
  };

  const requested = useMemo(() => requests.filter((r) => r.status === "requested"), [requests]);
  const others = useMemo(() => requests.filter((r) => r.status !== "requested"), [requests]);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("nav.measurer")} title={t("measurer.dashboardTitle")} description={t("measurer.dashboardDesc")} />

      <Card title={t("measurer.profileTitle")} description={t("measurer.profileDesc")}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input label={t("measurer.phone")} value={profile.phone} onChange={onProfileChange("phone")} placeholder="e.g. 98xxxxxxx" />
          <Input label={t("measurer.address")} value={profile.addressLine} onChange={onProfileChange("addressLine")} placeholder="e.g. Weighing center" />
          <Input label={t("common.state")} value={profile.state} onChange={onProfileChange("state")} placeholder="e.g. Haryana" />
          <Input label={t("common.district")} value={profile.district} onChange={onProfileChange("district")} placeholder="e.g. Karnal" />
          <label className="flex items-center gap-3 text-sm text-zinc-900 dark:text-zinc-100">
            <input type="checkbox" checked={Boolean(profile.active)} onChange={onProfileChange("active")} />
            {t("measurer.active")}
          </label>

          {profileError ? (
            <div className="md:col-span-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
              {profileError}
            </div>
          ) : null}
          {profileSuccess ? (
            <div className="md:col-span-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-200">
              {profileSuccess}
            </div>
          ) : null}

          <div className="md:col-span-2 flex justify-end">
            <Button type="button" disabled={profileLoading} onClick={onSaveProfile}>
              {profileLoading ? t("measurer.saving") : t("measurer.saveProfile")}
            </Button>
          </div>
        </div>
      </Card>

      <Card title={t("measurer.newRequestsTitle")} description={t("measurer.newRequestsDesc")}>
        {requestsLoading ? (
          <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("measurer.loadingRequests")}</div>
        ) : requestsError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
            {requestsError}
          </div>
        ) : requested.length === 0 ? (
          <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("measurer.noNewRequests")}</div>
        ) : (
          <div className="space-y-3">
            {requested.map((r) => (
              <div key={r._id} className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-zinc-950 dark:text-white">{r?.farmerUser?.name || t("common.farmer")}</div>
                    <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{r?.notes || ""}</div>
                  </div>
                  <div className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ${badgeClassForStatus(r.status)}`}>
                    {r.status}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-end">
                  <Input
                    label={t("measurer.measuredQtyTons")}
                    value={measurements[r._id] || ""}
                    onChange={(e) => setMeasurements((p) => ({ ...p, [r._id]: e.target.value }))}
                    placeholder="e.g. 2.5"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                  />
                  <div className="sm:col-span-2">
                    <Button type="button" className="w-full" onClick={() => onSubmitMeasurement(r._id)}>
                      {t("measurer.submitMeasurement")}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title={t("measurer.historyTitle")} description={t("measurer.historyDesc")}>
        {others.length === 0 ? (
          <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("measurer.noHistory")}</div>
        ) : (
          <div className="space-y-3">
            {others.slice(0, 10).map((r) => (
              <div key={r._id} className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-zinc-950 dark:text-white">{r?.farmerUser?.name || t("common.farmer")}</div>
                    <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                      {typeof r.measuredQuantityTons === "number" ? `${t("measurement.measuredLabel")}: ${r.measuredQuantityTons} t` : ""}
                    </div>
                  </div>
                  <div className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ${badgeClassForStatus(r.status)}`}>
                    {r.status}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="flex justify-end">
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            localStorage.removeItem("agriadvisor:token");
            localStorage.removeItem("agriadvisor:user");
            router.push("/auth");
          }}
        >
          {t("nav.logout")}
        </Button>
      </div>
    </div>
  );
}
