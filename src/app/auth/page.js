"use client";

import { Suspense, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Card from "@/components/Card";
import Button from "@/components/Button";
import PageHeader from "@/components/PageHeader";
import { useI18n } from "@/i18n/I18nProvider";

const RoleCard = ({ role, title, description, onChoose, cta }) => {
  return (
    <Card title={title} description={description} className="h-full">
      <div className="mt-4">
        <Button className="w-full" onClick={() => onChoose(role)}>
          {cta} {title}
        </Button>
      </div>
    </Card>
  );
};

function AuthRoleSelectInner() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();

  const defaultRole = useMemo(() => {
    const role = params.get("role");
    return role === "farmer" || role === "buyer" || role === "measurer" ? role : "farmer";
  }, [params]);

  useEffect(() => {
    try {
      const token = localStorage.getItem("agriadvisor:token");
      const userRaw = localStorage.getItem("agriadvisor:user");
      if (token && userRaw) {
        const user = JSON.parse(userRaw);
        if (user?.role === "farmer") router.replace("/farmer");
        else if (user?.role === "buyer") router.replace("/buyer");
        else if (user?.role === "measurer") router.replace("/measurer");
      }
    } catch {
      // ignore
    }
  }, [router]);

  const onChoose = (role) => {
    if (role === "buyer") router.push("/buyer/login");
    else if (role === "measurer") router.push("/measurer/login");
    else router.push("/farmer/login");
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("auth.eyebrow")} title={t("auth.title")} description={t("auth.description")} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <RoleCard
          role="farmer"
          title={t("role.farmer.title")}
          description={t("role.farmer.description")}
          onChoose={onChoose}
          cta={t("auth.continueAs")}
        />
        <RoleCard
          role="buyer"
          title={t("role.buyer.title")}
          description={t("role.buyer.description")}
          onChoose={onChoose}
          cta={t("auth.continueAs")}
        />
        <RoleCard
          role="measurer"
          title={t("role.measurer.title")}
          description={t("role.measurer.description")}
          onChoose={onChoose}
          cta={t("auth.continueAs")}
        />
      </div>

      <div className="text-xs text-zinc-600 dark:text-zinc-400">
        {t("auth.selectedDefault")}: <span className="font-medium">{defaultRole}</span>
      </div>
    </div>
  );
}

export default function AuthRoleSelectPage() {
  return (
    <Suspense>
      <AuthRoleSelectInner />
    </Suspense>
  );
}
