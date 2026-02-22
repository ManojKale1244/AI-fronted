"use client";

import { Suspense, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function SignupInner() {
  const router = useRouter();
  const params = useSearchParams();

  const role = useMemo(() => {
    const r = params.get("role");
    return r === "buyer" || r === "farmer" || r === "measurer" ? r : "farmer";
  }, [params]);

  useEffect(() => {
    if (role === "buyer") router.replace("/buyer/signup");
    else if (role === "measurer") router.replace("/measurer/signup");
    else router.replace("/farmer/signup");
  }, [router, role]);

  return null;
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupInner />
    </Suspense>
  );
}
