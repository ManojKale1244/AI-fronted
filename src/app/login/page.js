"use client";

import { Suspense, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();

  const role = useMemo(() => {
    const r = params.get("role");
    return r === "buyer" || r === "farmer" || r === "measurer" ? r : "farmer";
  }, [params]);

  useEffect(() => {
    if (role === "buyer") router.replace("/buyer/login");
    else if (role === "measurer") router.replace("/measurer/login");
    else router.replace("/farmer/login");
  }, [router, role]);

  return null;
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
