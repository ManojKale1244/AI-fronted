"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Card from "@/components/Card";
import Input from "@/components/Input";
import Button from "@/components/Button";
import FloatingAssistant from "@/components/FloatingAssistant";
import {
  createFarmer,
  generateRecommendation,
  getIncomingOrders,
  updateOrderStatus,
  matchBuyers,
  createOffer,
  getSentOffers,
  me,
  listMeasurers,
  createMeasurementRequest,
  getMyFarmerMeasurementRequests,
  verifyMeasurement,
} from "@/services/api";
import { reverseGeocode } from "@/utils/reverseGeocode";
import { useI18n } from "@/i18n/I18nProvider";

const initialState = {
  name: "",
  state: "",
  district: "",
  cropType: "",
  landSize: "",
  equipment: "",
  availableResidueTons: "",
  pricePerTon: "",
  lat: "",
  lng: "",
};

export default function FarmerPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [form, setForm] = useState(initialState);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState([]);
  const [locLoading, setLocLoading] = useState(false);
  const watchIdRef = useRef(null);
  const [liveLoc, setLiveLoc] = useState({ status: "idle", lat: null, lng: null, accuracy: null, updatedAt: null });
  const [livePlace, setLivePlace] = useState({ status: "idle", label: "" });
  const lastPlaceKeyRef = useRef("");

  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [incomingOrders, setIncomingOrders] = useState([]);

  const [buyerSearchLoading, setBuyerSearchLoading] = useState(false);
  const [buyerSearchError, setBuyerSearchError] = useState("");
  const [buyerMatches, setBuyerMatches] = useState([]);
  const [selectedBuyer, setSelectedBuyer] = useState(null);
  const [offerQty, setOfferQty] = useState("");
  const [offerPrice, setOfferPrice] = useState("");
  const [offerMessage, setOfferMessage] = useState("");
  const [offerLoading, setOfferLoading] = useState(false);
  const [offerError, setOfferError] = useState("");
  const [offerSuccess, setOfferSuccess] = useState("");

  const [sentOffersLoading, setSentOffersLoading] = useState(true);
  const [sentOffersError, setSentOffersError] = useState("");
  const [sentOffers, setSentOffers] = useState([]);

  const [measurerSearchLoading, setMeasurerSearchLoading] = useState(false);
  const [measurerSearchError, setMeasurerSearchError] = useState("");
  const [measurers, setMeasurers] = useState([]);
  const [selectedMeasurer, setSelectedMeasurer] = useState(null);

  const [measurementReqLoading, setMeasurementReqLoading] = useState(false);
  const [measurementReqError, setMeasurementReqError] = useState("");
  const [measurementReqSuccess, setMeasurementReqSuccess] = useState("");
  const [measurementReqNotes, setMeasurementReqNotes] = useState("");

  const [myMeasurementsLoading, setMyMeasurementsLoading] = useState(true);
  const [myMeasurementsError, setMyMeasurementsError] = useState("");
  const [myMeasurements, setMyMeasurements] = useState([]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const token = localStorage.getItem("agriadvisor:token");
        if (!token) {
          router.replace("/farmer/login");
          return;
        }

        const res = await me();
        const role = res?.user?.role;
        if (!cancelled && role !== "farmer") {
          router.replace("/farmer/login");
        }
      } catch {
        if (!cancelled) router.replace("/farmer/login");
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const equipmentList = useMemo(() => {
    return form.equipment
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [form.equipment]);

  const onChange = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const useMyLocation = async () => {
    setError("");

    if (typeof window === "undefined" || !navigator?.geolocation) {
      setError("Geolocation is not supported in this browser.");
      return;
    }

    setLocLoading(true);
    try {
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000,
        });
      });

      const lat = pos?.coords?.latitude;
      const lng = pos?.coords?.longitude;
      if (typeof lat !== "number" || typeof lng !== "number") throw new Error("Failed to read location");

      setForm((p) => ({ ...p, lat: String(lat), lng: String(lng) }));
    } catch (e) {
      const message = e?.message || "Could not get location permission";
      setError(message);
    } finally {
      setLocLoading(false);
    }
  };

  const refreshIncomingOrders = async () => {
    setOrdersLoading(true);
    setOrdersError("");
    try {
      const res = await getIncomingOrders();
      setIncomingOrders(Array.isArray(res?.orders) ? res.orders : []);
    } catch (e) {
      const message = e?.response?.data?.message || e.message || "Failed to load incoming orders";
      setOrdersError(message);
      setIncomingOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    refreshIncomingOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshSentOffers = async () => {
    setSentOffersLoading(true);
    setSentOffersError("");
    try {
      const res = await getSentOffers();
      setSentOffers(Array.isArray(res?.offers) ? res.offers : []);
    } catch (e) {
      const message = e?.response?.data?.message || e.message || "Failed to load sent offers";
      setSentOffersError(message);
      setSentOffers([]);
    } finally {
      setSentOffersLoading(false);
    }
  };

  useEffect(() => {
    refreshSentOffers();
    const id = setInterval(() => refreshSentOffers(), 10000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshMyMeasurements = async () => {
    setMyMeasurementsLoading(true);
    setMyMeasurementsError("");
    try {
      const res = await getMyFarmerMeasurementRequests();
      setMyMeasurements(Array.isArray(res?.requests) ? res.requests : []);
    } catch (e) {
      const status = e?.response?.status;
      const message =
        status === 403
          ? "Forbidden: please login using a Farmer account."
          : e?.response?.data?.message || e.message || "Failed to load measurement requests";
      setMyMeasurementsError(message);
      setMyMeasurements([]);
    } finally {
      setMyMeasurementsLoading(false);
    }
  };

  useEffect(() => {
    refreshMyMeasurements();
    const id = setInterval(() => refreshMyMeasurements(), 10000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const findNearbyMeasurers = async () => {
    setMeasurerSearchLoading(true);
    setMeasurerSearchError("");
    setMeasurers([]);
    setSelectedMeasurer(null);

    if (typeof window === "undefined" || !navigator?.geolocation) {
      setMeasurerSearchError("Geolocation is not supported in this browser.");
      setMeasurerSearchLoading(false);
      return;
    }

    try {
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000,
        });
      });

      const lat = pos?.coords?.latitude;
      const lng = pos?.coords?.longitude;
      if (typeof lat !== "number" || typeof lng !== "number") throw new Error("Failed to read location");

      const res = await listMeasurers({
        lat,
        lng,
        radiusKm: 50,
        state: form.state || undefined,
        district: form.district || undefined,
      });

      const list = Array.isArray(res?.measurers) ? res.measurers : [];
      setMeasurers(list);
      if (list.length) setSelectedMeasurer(list[0]);
    } catch (e) {
      const message = e?.response?.data?.message || e.message || "Failed to load nearby measurers";
      setMeasurerSearchError(message);
    } finally {
      setMeasurerSearchLoading(false);
    }
  };

  const onCreateMeasurementRequest = async () => {
    setMeasurementReqError("");
    setMeasurementReqSuccess("");

    if (!selectedMeasurer?._id) {
      setMeasurementReqError("Select a measurer first");
      return;
    }

    setMeasurementReqLoading(true);
    try {
      await createMeasurementRequest({
        measurerProfileId: selectedMeasurer._id,
        notes: measurementReqNotes || undefined,
      });
      setMeasurementReqSuccess("Measurement request sent.");
      setMeasurementReqNotes("");
      refreshMyMeasurements();
    } catch (e) {
      const status = e?.response?.status;
      const message =
        status === 403
          ? "Forbidden: please login using a Farmer account."
          : e?.response?.data?.message || e.message || "Failed to send request";
      setMeasurementReqError(message);
    } finally {
      setMeasurementReqLoading(false);
    }
  };

  const onVerifyMeasurement = async (requestId, accept) => {
    try {
      await verifyMeasurement(requestId, accept);
    } catch {
      // ignore
    } finally {
      refreshMyMeasurements();
    }
  };

  const findNearbyBuyers = async () => {
    setBuyerSearchError("");
    setOfferError("");
    setOfferSuccess("");

    const latNum = form.lat.trim() ? Number(form.lat) : NaN;
    const lngNum = form.lng.trim() ? Number(form.lng) : NaN;
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      setBuyerSearchError("Please set your location (lat/lng) first.");
      return;
    }

    setBuyerSearchLoading(true);
    try {
      const supplyTonsNum = form.availableResidueTons.trim() ? Number(form.availableResidueTons) : undefined;
      const res = await matchBuyers({
        coordinates: [lngNum, latNum],
        cropType: form.cropType || undefined,
        supplyTons: Number.isFinite(supplyTonsNum) ? supplyTonsNum : undefined,
        maxRadiusKm: 50,
        limit: 10,
      });
      const matches = Array.isArray(res?.matches) ? res.matches : [];
      setBuyerMatches(matches);
      if (matches.length) {
        setSelectedBuyer((prev) => (prev?.buyerId ? prev : matches[0]));
      } else {
        setSelectedBuyer(null);
      }
    } catch (e) {
      const message = e?.response?.data?.message || e.message || "Failed to find nearby buyers";
      setBuyerSearchError(message);
      setBuyerMatches([]);
      setSelectedBuyer(null);
    } finally {
      setBuyerSearchLoading(false);
    }
  };

  const onSendOffer = async () => {
    setOfferError("");
    setOfferSuccess("");

    if (!selectedBuyer?.buyerId) {
      setOfferError("Select a buyer first");
      return;
    }

    const qty = offerQty.trim() ? Number(offerQty) : undefined;
    const price = offerPrice.trim() ? Number(offerPrice) : undefined;

    if (qty !== undefined && (!Number.isFinite(qty) || qty <= 0)) {
      setOfferError("Enter a valid offer quantity (tons)");
      return;
    }
    if (price !== undefined && (!Number.isFinite(price) || price <= 0)) {
      setOfferError("Enter a valid offer price per ton");
      return;
    }

    setOfferLoading(true);
    try {
      await createOffer({
        buyerId: selectedBuyer.buyerId,
        offerQuantityTons: qty,
        offerPricePerTon: price,
        offerMessage: offerMessage || undefined,
      });
      setOfferSuccess("Offer sent to buyer.");
      setOfferQty("");
      setOfferPrice("");
      setOfferMessage("");
      refreshSentOffers();
    } catch (e) {
      const message = e?.response?.data?.message || e.message || "Failed to send offer";
      setOfferError(message);
    } finally {
      setOfferLoading(false);
    }
  };

  const startLiveTracking = async () => {
    setError("");

    if (typeof window === "undefined" || !navigator?.geolocation) {
      setLiveLoc((p) => ({ ...p, status: "error" }));
      setError("Geolocation is not supported in this browser.");
      return;
    }

    if (watchIdRef.current !== null) return;

    setLiveLoc((p) => ({ ...p, status: "tracking" }));

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos?.coords?.latitude;
        const lng = pos?.coords?.longitude;
        const accuracy = pos?.coords?.accuracy;
        if (typeof lat !== "number" || typeof lng !== "number") return;
        setLiveLoc({ status: "tracking", lat, lng, accuracy: typeof accuracy === "number" ? accuracy : null, updatedAt: Date.now() });
      },
      (e) => {
        setLiveLoc((p) => ({ ...p, status: "error" }));
        setError(e?.message || "Location permission denied");
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );

    watchIdRef.current = id;
  };

  const stopLiveTracking = () => {
    if (typeof window === "undefined") return;
    if (watchIdRef.current === null) return;
    try {
      navigator.geolocation.clearWatch(watchIdRef.current);
    } catch {
      // ignore
    }
    watchIdRef.current = null;
    setLiveLoc((p) => ({ ...p, status: "idle" }));
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        try {
          navigator.geolocation.clearWatch(watchIdRef.current);
        } catch {
          // ignore
        }
      }
    };
  }, []);

  useEffect(() => {
    const lat = liveLoc.lat;
    const lng = liveLoc.lng;
    if (typeof lat !== "number" || typeof lng !== "number") {
      setLivePlace((p) => ({ ...p, status: "idle", label: "" }));
      lastPlaceKeyRef.current = "";
      return;
    }

    const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    if (key === lastPlaceKeyRef.current) return;
    lastPlaceKeyRef.current = key;

    const controller = new AbortController();
    setLivePlace((p) => ({ ...p, status: "loading" }));

    reverseGeocode({ lat, lng, signal: controller.signal })
      .then((label) => {
        setLivePlace({ status: "ready", label: label || "" });
      })
      .catch(() => {
        setLivePlace({ status: "error", label: "" });
      });

    return () => controller.abort();
  }, [liveLoc.lat, liveLoc.lng]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors([]);

    if (!form.name.trim() || !form.state.trim() || !form.district.trim() || !form.cropType.trim()) {
      setError("Please fill all required fields.");
      return;
    }

    const land = Number(form.landSize);
    if (!Number.isFinite(land) || land <= 0) {
      setError("Land Size must be a positive number (in acres).");
      return;
    }

    setLoading(true);

    try {
      const availableResidueTonsNum = form.availableResidueTons.trim() ? Number(form.availableResidueTons) : undefined;
      const pricePerTonNum = form.pricePerTon.trim() ? Number(form.pricePerTon) : undefined;

      const latNum = form.lat.trim() ? Number(form.lat) : NaN;
      const lngNum = form.lng.trim() ? Number(form.lng) : NaN;
      const coordinates = Number.isFinite(latNum) && Number.isFinite(lngNum) ? [lngNum, latNum] : undefined;

      const farmer = await createFarmer({
        name: form.name,
        state: form.state,
        district: form.district,
        cropType: form.cropType,
        landSize: land,
        equipment: equipmentList,
        availableResidueTons: availableResidueTonsNum,
        pricePerTon: pricePerTonNum,
        coordinates,
      });

      const rec = await generateRecommendation(farmer._id);

      localStorage.setItem("agriadvisor:lastFarmer", JSON.stringify(farmer));
      localStorage.setItem("agriadvisor:lastRecommendation", JSON.stringify(rec));

      router.push("/dashboard");
    } catch (err) {
      const res = err?.response?.data;
      const message = res?.message || err.message || "Something went wrong";
      setError(message);

      if (Array.isArray(res?.errors)) {
        setFieldErrors(
          res.errors
            .map((e) => e?.msg)
            .filter(Boolean)
            .slice(0, 6)
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const onUpdateOrder = async (orderId, status) => {
    setOrdersError("");
    try {
      await updateOrderStatus(orderId, status);
      refreshIncomingOrders();
    } catch (e) {
      const message = e?.response?.data?.message || e.message || "Failed to update order";
      setOrdersError(message);
    }
  };

  const badgeClassForStatus = (s) => {
    if (s === "Pending") return "bg-amber-500/15 text-amber-800 ring-amber-600/20 dark:text-amber-200";
    if (s === "Accepted" || s === "Confirmed") return "bg-emerald-500/15 text-emerald-800 ring-emerald-600/20 dark:text-emerald-200";
    if (s === "Rejected") return "bg-red-500/15 text-red-800 ring-red-600/20 dark:text-red-200";
    return "bg-zinc-500/10 text-zinc-700 ring-zinc-600/10 dark:text-zinc-200";
  };

  return (
    <div>
      <FloatingAssistant
        variant="farmer"
        onUpdate={(partial) => {
          setForm((p) => {
            const next = { ...p };
            if (typeof partial?.name === "string") next.name = partial.name;
            if (typeof partial?.state === "string") next.state = partial.state;
            if (typeof partial?.district === "string") next.district = partial.district;
            if (typeof partial?.cropType === "string") next.cropType = partial.cropType;
            if (typeof partial?.landSize === "number") next.landSize = String(partial.landSize);
            if (Array.isArray(partial?.equipment)) next.equipment = partial.equipment.join(", ");
            if (typeof partial?.availableResidue === "number") next.availableResidue = String(partial.availableResidue);
            if (typeof partial?.pricePerTon === "number") next.pricePerTon = String(partial.pricePerTon);
            return next;
          });
        }}
        onComplete={(payload, meta) => {
          setForm((p) => {
            const next = { ...p };
            if (typeof payload?.fieldSize === "number") next.landSize = String(payload.fieldSize);
            if (payload?.cropType) next.cropType = String(payload.cropType);
            if (Array.isArray(payload?.equipment)) next.equipment = payload.equipment.join(", ");

            if (meta?.name && !next.name) next.name = String(meta.name);

            const loc = meta?.locationParts;
            const gps = loc?.gps;
            if (gps && typeof gps.lat === "number" && typeof gps.lng === "number") {
              next.lat = String(gps.lat);
              next.lng = String(gps.lng);
            }

            if (loc?.state && !next.state) next.state = String(loc.state);
            if (loc?.district && !next.district) next.district = String(loc.district);

            if (payload?.location && !next.district && !next.state) {
              // Best-effort: place the free-form location into district if structured parts not detected.
              next.district = String(payload.location);
            }

            return next;
          });
        }}
      />
      <div className="mb-6">
        <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{t("farmer.eyebrow")}</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">{t("farmer.pageTitle")}</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{t("farmer.pageDesc")}</p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("ui.kpiIncomingOrders")}</div>
          <div className="mt-1 text-2xl font-semibold text-zinc-950 dark:text-white">{incomingOrders.length}</div>
        </div>
        <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("ui.kpiSentOffers")}</div>
          <div className="mt-1 text-2xl font-semibold text-zinc-950 dark:text-white">{sentOffers.length}</div>
        </div>
        <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("ui.kpiMeasurementRequests")}</div>
          <div className="mt-1 text-2xl font-semibold text-zinc-950 dark:text-white">{myMeasurements.length}</div>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Button type="button" className="w-full" onClick={findNearbyBuyers} disabled={buyerSearchLoading}>
          {buyerSearchLoading ? t("farmer.searchingBuyers") : t("farmer.findNearbyBuyers")}
        </Button>
        <Button type="button" className="w-full" onClick={findNearbyMeasurers} disabled={measurerSearchLoading}>
          {measurerSearchLoading ? t("ui.searching") : t("measurement.findNearbyMeasurers")}
        </Button>
        <Button type="button" className="w-full" onClick={startLiveTracking} disabled={liveLoc.status === "tracking"}>
          {t("common.startTracking")}
        </Button>
        <Button type="button" variant="secondary" className="w-full" onClick={stopLiveTracking}>
          {t("common.stop")}
        </Button>
        <Link href="/auth" className="w-full">
          <Button type="button" variant="ghost" className="w-full">
            {t("ui.switchRole")}
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Card
            title={t("farmer.intakeTitle")}
            description={t("farmer.intakeDesc")}
          >
            <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label={t("common.name")}
                value={form.name}
                onChange={onChange("name")}
                onVoiceResult={(v) => setForm((p) => ({ ...p, name: v }))}
                placeholder="e.g. Ramesh Kumar"
              />
              <Input
                label={t("common.state")}
                value={form.state}
                onChange={onChange("state")}
                onVoiceResult={(v) => setForm((p) => ({ ...p, state: v }))}
                placeholder="e.g. Punjab"
              />
              <Input
                label={t("common.district")}
                value={form.district}
                onChange={onChange("district")}
                onVoiceResult={(v) => setForm((p) => ({ ...p, district: v }))}
                placeholder="e.g. Ludhiana"
              />
              <Input
                label={t("common.cropType")}
                value={form.cropType}
                onChange={onChange("cropType")}
                onVoiceResult={(v) => setForm((p) => ({ ...p, cropType: v }))}
                placeholder="e.g. rice, wheat"
              />
              <Input
                label={t("farmer.landSize")}
                value={form.landSize}
                onChange={onChange("landSize")}
                onVoiceResult={(v) => setForm((p) => ({ ...p, landSize: v }))}
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
              />
              <Input
                label={t("farmer.equipment")}
                value={form.equipment}
                onChange={onChange("equipment")}
                onVoiceResult={(v) => setForm((p) => ({ ...p, equipment: v }))}
                placeholder="e.g. Tractor, Happy Seeder"
              />
              <Input
                label={t("farmer.availableResidue")}
                value={form.availableResidueTons}
                onChange={onChange("availableResidueTons")}
                onVoiceResult={(v) => setForm((p) => ({ ...p, availableResidueTons: v }))}
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
              />
              <Input
                label={t("farmer.pricePerTon")}
                value={form.pricePerTon}
                onChange={onChange("pricePerTon")}
                onVoiceResult={(v) => setForm((p) => ({ ...p, pricePerTon: v }))}
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
              />

              <div className="md:col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label={t("common.latitude")}
                  value={form.lat}
                  onChange={onChange("lat")}
                  onVoiceResult={(v) => setForm((p) => ({ ...p, lat: v }))}
                  placeholder="e.g. 29.0588"
                  inputMode="decimal"
                />
                <Input
                  label={t("common.longitude")}
                  value={form.lng}
                  onChange={onChange("lng")}
                  onVoiceResult={(v) => setForm((p) => ({ ...p, lng: v }))}
                  placeholder="e.g. 76.0856"
                  inputMode="decimal"
                />
              </div>
              <div className="md:col-span-2">
                <Button type="button" variant="secondary" disabled={locLoading} onClick={useMyLocation} className="w-full">
                  {locLoading ? t("common.gettingLocation") : t("common.useMyLocation")}
                </Button>
              </div>

              {error && (
                <div className="md:col-span-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                  <div className="font-semibold">{error}</div>
                  {fieldErrors.length > 0 && (
                    <ul className="mt-2 list-disc pl-5">
                      {fieldErrors.map((m, idx) => (
                        <li key={idx}>{m}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="md:col-span-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-zinc-600 dark:text-zinc-400">
                  API: <span className="font-medium">{process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}</span>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                  <Link href="/dashboard" className="w-full sm:w-auto">
                    <Button variant="secondary" type="button" className="w-full sm:w-auto">
                      {t("farmer.viewDashboard")}
                    </Button>
                  </Link>
                  <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                    {loading ? t("farmer.generating") : t("farmer.generate")}
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <div className="space-y-6">
            <Card title={t("farmer.liveLocationTitle")} description={t("farmer.liveLocationDesc")}>
              <div className="grid grid-cols-1 gap-3">
                <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 text-sm dark:border-white/10 dark:bg-white/5">
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("common.currentArea")}</div>
                  <div className="mt-1 font-semibold text-zinc-950 dark:text-white">
                    {liveLoc.status !== "tracking" && !livePlace.label
                      ? t("common.notStarted")
                      : livePlace.status === "loading"
                        ? t("common.findingLocation")
                        : livePlace.label || t("common.locationDetected")}
                  </div>
                </div>

                <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 text-sm dark:border-white/10 dark:bg-white/5">
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("common.accuracy")}</div>
                  <div className="mt-1 font-semibold text-zinc-950 dark:text-white">
                    {typeof liveLoc.accuracy === "number" ? `${Math.round(liveLoc.accuracy)} m` : "-"}
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button onClick={startLiveTracking} type="button" disabled={liveLoc.status === "tracking"} className="w-full">
                    {t("common.startTracking")}
                  </Button>
                  <Button onClick={stopLiveTracking} type="button" variant="secondary" className="w-full">
                    {t("common.stop")}
                  </Button>
                </div>
                <div className="text-xs text-zinc-600 dark:text-zinc-400">
                  {t("common.status")}: <span className="font-medium">{liveLoc.status}</span>
                </div>
              </div>
            </Card>

            <Card title={t("farmer.whatYouGetTitle")} description={t("farmer.whatYouGetDesc")}>
              <div className="space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
                <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                  <p className="font-semibold text-zinc-900 dark:text-white">{t("farmer.wg1Title")}</p>
                  <p className="mt-1">{t("farmer.wg1Desc")}</p>
                </div>
                <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                  <p className="font-semibold text-zinc-900 dark:text-white">{t("farmer.wg2Title")}</p>
                  <p className="mt-1">{t("farmer.wg2Desc")}</p>
                </div>
                <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                  <p className="font-semibold text-zinc-900 dark:text-white">{t("farmer.wg3Title")}</p>
                  <p className="mt-1">{t("farmer.wg3Desc")}</p>
                </div>
              </div>
            </Card>

            <Card title={t("farmer.purchaseRequestsTitle")} description={t("farmer.purchaseRequestsDesc")}>
              {ordersLoading ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("farmer.loadingRequests")}</div>
              ) : ordersError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                  {ordersError}
                </div>
              ) : incomingOrders.length === 0 ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">
                  {t("farmer.noRequests")}
                  <div className="mt-2">
                    <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={findNearbyBuyers}>
                      {t("farmer.findNearbyBuyers")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {incomingOrders.slice(0, 6).map((o) => (
                    <div
                      key={o._id}
                      className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-zinc-950 dark:text-white">
                            {o?.buyerUser?.name || t("common.buyer")}
                          </div>
                          <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                            Qty: {o.quantityTons} tons • Status: {o.status}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          {o.pricePerTon ? (
                            <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">₹{o.pricePerTon}/ton</div>
                          ) : null}
                          <div
                            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ${badgeClassForStatus(
                              o.status
                            )}`}
                          >
                            {o.status}
                          </div>
                        </div>
                      </div>

                      {o.status === "Pending" ? (
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <Button type="button" className="w-full" onClick={() => onUpdateOrder(o._id, "Confirmed")}>
                            {t("common.accept")}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            className="w-full"
                            onClick={() => onUpdateOrder(o._id, "Rejected")}
                          >
                            {t("common.reject")}
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card title={t("measurement.requestsTitle")} description={t("measurement.requestsDesc")}>
              {myMeasurementsLoading ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("measurement.loadingRequests")}</div>
              ) : myMeasurementsError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                  {myMeasurementsError}
                </div>
              ) : myMeasurements.length === 0 ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">
                  {t("measurement.noRequests")}
                  <div className="mt-2">
                    <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={findNearbyMeasurers}>
                      {t("measurement.findNearbyMeasurers")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {myMeasurements.slice(0, 6).map((r) => (
                    <div key={r._id} className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-zinc-950 dark:text-white">{r?.measurerUser?.name || "Measurer"}</div>
                          <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                            {t("measurement.statusLabel")}: {r.status}
                            {typeof r.measuredQuantityTons === "number" ? ` • ${t("measurement.measuredLabel")}: ${r.measuredQuantityTons} t` : ""}
                          </div>
                        </div>
                        <div className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ${badgeClassForStatus(
                          r.status === "requested" ? "Pending" : r.status === "verified" ? "Confirmed" : r.status === "rejected" ? "Rejected" : "Pending"
                        )}`}>
                          {r.status}
                        </div>
                      </div>

                      {r.status === "measured" ? (
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <Button type="button" className="w-full" onClick={() => onVerifyMeasurement(r._id, true)}>
                            {t("measurement.verify")}
                          </Button>
                          <Button type="button" variant="secondary" className="w-full" onClick={() => onVerifyMeasurement(r._id, false)}>
                            {t("common.reject")}
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card title={t("measurement.findMeasurersTitle")} description={t("measurement.findMeasurersDesc")}>
              <div className="grid grid-cols-1 gap-3">
                <Button type="button" onClick={findNearbyMeasurers} disabled={measurerSearchLoading} className="w-full">
                  {measurerSearchLoading ? t("ui.searching") : t("measurement.findNearbyMeasurers")}
                </Button>

                {measurerSearchError ? (
                  <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                    {measurerSearchError}
                  </div>
                ) : null}

                {measurers.length ? (
                  <div className="grid grid-cols-1 gap-3">
                    {measurers.slice(0, 6).map((m) => {
                      const selected = selectedMeasurer?._id === m._id;
                      return (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() => {
                            setSelectedMeasurer(m);
                            setMeasurementReqError("");
                            setMeasurementReqSuccess("");
                          }}
                          className={`text-left rounded-2xl border p-4 transition ${selected
                            ? "border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-500/10"
                            : "border-zinc-200/70 bg-white dark:border-white/10 dark:bg-zinc-950"
                            }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-base font-semibold text-zinc-950 dark:text-white">{m.name || "Measurer"}</div>
                              <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{m.phone || ""}</div>
                              <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                                {(m.district || "-") + ", " + (m.state || "-")}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("ui.noMeasurersFound")}</div>
                )}

                <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                  <div className="text-sm font-semibold text-zinc-950 dark:text-white">{t("measurement.sendRequestTitle")}</div>
                  <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{t("measurement.sendRequestDesc")}</div>

                  <div className="mt-4 grid grid-cols-1 gap-3">
                    <Input label={t("measurement.selectedMeasurer")} value={selectedMeasurer?.name || ""} readOnly placeholder={t("measurement.chooseMeasurer")} />
                    <Input
                      label={t("measurement.notesOptional")}
                      value={measurementReqNotes}
                      onChange={(e) => setMeasurementReqNotes(e.target.value)}
                      onVoiceResult={(v) => setMeasurementReqNotes(v)}
                      placeholder={t("measurement.notesPlaceholder")}
                    />
                    <Button type="button" className="w-full" onClick={onCreateMeasurementRequest} disabled={measurementReqLoading || !selectedMeasurer?._id}>
                      {measurementReqLoading ? t("measurement.sending") : t("measurement.requestMeasurement")}
                    </Button>
                  </div>

                  {measurementReqError ? (
                    <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                      {measurementReqError}
                    </div>
                  ) : null}
                  {measurementReqSuccess ? (
                    <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-200">
                      {measurementReqSuccess}
                    </div>
                  ) : null}
                </div>
              </div>
            </Card>

            <Card title={t("farmer.findBuyersTitle")} description={t("farmer.findBuyersDesc")}>
              <div className="grid grid-cols-1 gap-3">
                <Button type="button" onClick={findNearbyBuyers} disabled={buyerSearchLoading} className="w-full">
                  {buyerSearchLoading ? t("farmer.searchingBuyers") : t("farmer.findNearbyBuyers")}
                </Button>

                {buyerSearchError ? (
                  <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                    {buyerSearchError}
                  </div>
                ) : null}

                {buyerMatches.length ? (
                  <div className="grid grid-cols-1 gap-3">
                    {buyerMatches.slice(0, 6).map((b) => {
                      const selected = selectedBuyer?.buyerId === b.buyerId;
                      return (
                        <button
                          key={b.buyerId}
                          type="button"
                          onClick={() => {
                            setSelectedBuyer(b);
                            setOfferError("");
                            setOfferSuccess("");
                          }}
                          className={`text-left rounded-2xl border p-4 transition ${selected
                            ? "border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-500/10"
                            : "border-zinc-200/70 bg-white dark:border-white/10 dark:bg-zinc-950"
                            }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-base font-semibold text-zinc-950 dark:text-white">{b.buyerName}</div>
                              <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{b.organization || "-"}</div>
                            </div>
                            <div className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold text-white dark:bg-white dark:text-zinc-900">
                              {typeof b.distanceInKm === "number" ? `${b.distanceInKm.toFixed(1)} km` : ""}
                            </div>
                          </div>
                          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                            <div>
                              <div className="text-xs text-zinc-500 dark:text-zinc-400">Demand</div>
                              <div className="font-semibold text-zinc-950 dark:text-white">{b.requiredQuantity} t</div>
                            </div>
                            <div>
                              <div className="text-xs text-zinc-500 dark:text-zinc-400">Price</div>
                              <div className="font-semibold text-zinc-950 dark:text-white">₹{b.pricePerTon}/t</div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-sm text-zinc-600 dark:text-zinc-400">No buyers found yet.</div>
                )}

                <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                  <div className="text-sm font-semibold text-zinc-950 dark:text-white">{t("farmer.sendOffer")}</div>
                  <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">Select a buyer above and send your offer.</div>

                  <div className="mt-4 grid grid-cols-1 gap-3">
                    <Input label="Selected buyer" value={selectedBuyer?.buyerName || ""} readOnly placeholder="Choose a buyer" />
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Input
                        label={t("farmer.offerQtyLabel")}
                        value={offerQty}
                        onChange={(e) => setOfferQty(e.target.value)}
                        onVoiceResult={(v) => setOfferQty(v)}
                        placeholder="e.g. 5"
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                      />
                      <Input
                        label="Offer price per ton"
                        value={offerPrice}
                        onChange={(e) => setOfferPrice(e.target.value)}
                        onVoiceResult={(v) => setOfferPrice(v)}
                        placeholder="e.g. 2400"
                        type="number"
                        min="0"
                        step="1"
                        inputMode="numeric"
                      />
                    </div>
                    <Input
                      label="Message (optional)"
                      value={offerMessage}
                      onChange={(e) => setOfferMessage(e.target.value)}
                      onVoiceResult={(v) => setOfferMessage(v)}
                      placeholder="e.g. Can deliver within 2 days"
                    />
                    <Button type="button" className="w-full" onClick={onSendOffer} disabled={offerLoading || !selectedBuyer?.buyerId}>
                      {offerLoading ? t("farmer.sendingOffer") : t("farmer.sendOffer")}
                    </Button>
                  </div>

                  {offerError ? (
                    <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                      {offerError}
                    </div>
                  ) : null}
                  {offerSuccess ? (
                    <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-200">
                      {offerSuccess}
                    </div>
                  ) : null}
                </div>
              </div>
            </Card>

            <Card title={t("farmer.sentOffersTitle")} description={t("farmer.sentOffersDesc")}>
              {sentOffersLoading ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("farmer.loadingSentOffers")}</div>
              ) : sentOffersError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                  {sentOffersError}
                </div>
              ) : sentOffers.length === 0 ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">
                  {t("farmer.noSentOffers")}
                  <div className="mt-2">
                    <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={findNearbyBuyers}>
                      {t("farmer.findNearbyBuyers")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {sentOffers.slice(0, 6).map((o) => (
                    <div key={o._id} className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-zinc-950 dark:text-white">{o?.buyer?.name || t("common.buyer")}</div>
                          <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                            Qty: {o.offerQuantityTons || "-"} • Price: {o.offerPricePerTon ? `₹${o.offerPricePerTon}/t` : "-"}
                          </div>
                        </div>
                        <div
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ${badgeClassForStatus(
                            o.offerStatus || "Pending"
                          )}`}
                        >
                          {o.offerStatus || "Pending"}
                        </div>
                      </div>
                      {o.offerMessage ? <div className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">{o.offerMessage}</div> : null}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div >
  );
}
