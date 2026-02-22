"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Card from "@/components/Card";
import Input from "@/components/Input";
import Button from "@/components/Button";
import PageHeader from "@/components/PageHeader";
import { useI18n } from "@/i18n/I18nProvider";
import { login } from "@/services/api";

export default function FarmerLoginPage() {
  const { t } = useI18n();
  const router = useRouter();
  const role = "farmer";

  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onChange = (key) => (e) => setForm((p) => ({ ...p, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await login({ email: form.email, password: form.password, role });
      localStorage.setItem("agriadvisor:token", data.token);
      localStorage.setItem("agriadvisor:user", JSON.stringify(data.user));
      router.push("/farmer");
    } catch (err) {
      const message = err?.response?.data?.message || err.message || "Login failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-xl space-y-6">
      <PageHeader eyebrow={t("login.farmerEyebrow")} title={t("login.title")} description={t("login.farmerDesc")} />

      <Card>
        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4">
          <Input label={t("common.email")} value={form.email} onChange={onChange("email")} placeholder="e.g. name@gmail.com" />
          <Input
            label={t("common.password")}
            value={form.password}
            onChange={onChange("password")}
            placeholder="••••••••"
            type="password"
          />

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/farmer/signup"
              className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300"
            >
              {t("login.createFarmerAccount")}
            </Link>
            <Button type="submit" disabled={loading}>
              {loading ? t("login.loggingIn") : t("login.action")}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
