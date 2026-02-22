"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Card from "@/components/Card";
import Input from "@/components/Input";
import Button from "@/components/Button";
import { reverseGeocode } from "@/utils/reverseGeocode";
import { useI18n } from "@/i18n/I18nProvider";
import FloatingAssistant from "@/components/FloatingAssistant";
import {
  createBuyer,
  getMyBuyer,
  getMyLeads,
  getIncomingOffers,
  updateOfferStatus,
  getResidueListings,
  createOrder,
  getMyOrders,
  listMeasurers,
} from "@/services/api";

const initialState = {
  name: "",
  organization: "",
  state: "",
  district: "",
  interestedIn: "",
  cropTypes: "",
  requiredQuantityTons: "",
  pricePerTon: "",
  lat: "",
  lng: "",
  phone: "",
  email: "",
};

export default function BuyerPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [form, setForm] = useState(initialState);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [locLoading, setLocLoading] = useState(false);
  const watchIdRef = useRef(null);
  const [liveLoc, setLiveLoc] = useState({ status: "idle", lat: null, lng: null, accuracy: null, updatedAt: null });
  const [livePlace, setLivePlace] = useState({ status: "idle", label: "" });
  const lastPlaceKeyRef = useRef("");
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [buyerProfile, setBuyerProfile] = useState(null);
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [leadsError, setLeadsError] = useState("");
  const [leads, setLeads] = useState([]);
  const [needsBuyerProfile, setNeedsBuyerProfile] = useState(false);

  const [marketLoading, setMarketLoading] = useState(false);
  const [marketError, setMarketError] = useState("");
  const [marketData, setMarketData] = useState(null);
  const [filters, setFilters] = useState({
    radiusKm: "50",
    cropType: "",
    priceMin: "",
    priceMax: "",
    minQuantityTons: "",
    sort: "nearest",
  });
  const [selectedListing, setSelectedListing] = useState(null);
  const [requestQty, setRequestQty] = useState("");
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState("");

  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [myOrders, setMyOrders] = useState([]);

  const [offersLoading, setOffersLoading] = useState(true);
  const [offersError, setOffersError] = useState("");
  const [incomingOffers, setIncomingOffers] = useState([]);

  const [measurerSearchLoading, setMeasurerSearchLoading] = useState(false);
  const [measurerSearchError, setMeasurerSearchError] = useState("");
  const [measurers, setMeasurers] = useState([]);
  const [selectedMeasurer, setSelectedMeasurer] = useState(null);

  useEffect(() => {
    try {
      const token = localStorage.getItem("agriadvisor:token");
      if (!token) {
        router.replace("/buyer/login");
        return;
      }

      const u = JSON.parse(localStorage.getItem("agriadvisor:user") || "null");
      const role = u?.role;
      if (role && role !== "buyer") {
        if (role === "farmer") router.replace("/farmer");
        else if (role === "measurer") router.replace("/measurer");
        else router.replace("/auth");
      }
    } catch {
      router.replace("/buyer/login");
    }
  }, [router]);

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      setLeadsLoading(true);
      setLeadsError("");
      setNeedsBuyerProfile(false);
      try {
        const res = await getMyLeads();
        if (!mounted) return;
        setNeedsBuyerProfile(Boolean(res?.needsBuyerProfile));
        setLeads(Array.isArray(res?.leads) ? res.leads : []);
      } catch (err) {
        if (!mounted) return;
        const status = err?.response?.status;
        const message =
          status === 403
            ? "Forbidden: please login using a Buyer account."
            : err?.response?.data?.message || err.message || "Failed to load requests";
        setLeadsError(message);
        setLeads([]);
      } finally {
        if (mounted) setLeadsLoading(false);
      }
    };

    run();
    return () => {
      mounted = false;
    };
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

  const startLiveTracking = async () => {
    setError("");
    setSuccess("");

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

  const refreshProfile = async () => {
    setProfileLoading(true);
    setProfileError("");
    try {
      const res = await getMyBuyer();
      setBuyerProfile(res?.buyer || null);
    } catch (err) {
      const status = err?.response?.status;
      const message =
        status === 403
          ? "Forbidden: please login using a Buyer account."
          : err?.response?.data?.message || err.message || "Failed to load profile";
      setProfileError(message);
      setBuyerProfile(null);
    } finally {
      setProfileLoading(false);
    }
  };

  const badgeClassForStatus = (s) => {
    if (s === "Pending") return "bg-amber-500/15 text-amber-800 ring-amber-600/20 dark:text-amber-200";
    if (s === "Accepted" || s === "Confirmed") return "bg-emerald-500/15 text-emerald-800 ring-emerald-600/20 dark:text-emerald-200";
    if (s === "Rejected") return "bg-red-500/15 text-red-800 ring-red-600/20 dark:text-red-200";
    return "bg-zinc-500/10 text-zinc-700 ring-zinc-600/10 dark:text-zinc-200";
  };

  useEffect(() => {
    refreshProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshOrders = async () => {
    setOrdersLoading(true);
    setOrdersError("");
    try {
      const res = await getMyOrders();
      setMyOrders(Array.isArray(res?.orders) ? res.orders : []);
    } catch (e) {
      const message = e?.response?.data?.message || e.message || "Failed to load your orders";
      setOrdersError(message);
      setMyOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    refreshOrders();
    const id = setInterval(() => refreshOrders(), 10000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshIncomingOffers = async () => {
    setOffersLoading(true);
    setOffersError("");
    try {
      const res = await getIncomingOffers();
      setIncomingOffers(Array.isArray(res?.offers) ? res.offers : []);
    } catch (e) {
      const status = e?.response?.status;
      const message =
        status === 403
          ? "Forbidden: please login using a Buyer account."
          : e?.response?.data?.message || e.message || "Failed to load incoming offers";
      setOffersError(message);
      setIncomingOffers([]);
    } finally {
      setOffersLoading(false);
    }
  };

  useEffect(() => {
    refreshIncomingOffers();
    const id = setInterval(() => refreshIncomingOffers(), 10000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onOfferDecision = async (offerId, offerStatus) => {
    setOffersError("");
    try {
      await updateOfferStatus(offerId, offerStatus);
      refreshIncomingOffers();
    } catch (e) {
      const message = e?.response?.data?.message || e.message || "Failed to update offer";
      setOffersError(message);
    }
  };

  const onFilterChange = (key) => (e) => {
    setFilters((p) => ({ ...p, [key]: e.target.value }));
  };

  const refreshMarket = async () => {
    setMarketLoading(true);
    setMarketError("");
    setMarketData(null);
    setSelectedListing(null);
    setOrderError("");
    setOrderSuccess("");

    if (typeof window === "undefined" || !navigator?.geolocation) {
      setMarketError("Geolocation is not supported in this browser.");
      setMarketLoading(false);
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

      const params = {
        lat,
        lng,
        radiusKm: filters.radiusKm || undefined,
        cropType: filters.cropType || undefined,
        priceMin: filters.priceMin || undefined,
        priceMax: filters.priceMax || undefined,
        minQuantityTons: filters.minQuantityTons || undefined,
        sort: filters.sort || "nearest",
        limit: 30,
      };

      const res = await getResidueListings(params);
      setMarketData(res);
      const listings = Array.isArray(res?.listings) ? res.listings : [];
      if (listings.length) {
        setSelectedListing((prev) => (prev?.farmerId ? prev : listings[0]));
      }
    } catch (e) {
      const status = e?.response?.status;
      const message =
        status === 403
          ? "Forbidden: please login using a Buyer account."
          : e?.response?.data?.message || e.message || "Failed to load nearby listings";
      setMarketError(message);
    } finally {
      setMarketLoading(false);
    }
  };

  useEffect(() => {
    refreshMarket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSendPurchaseRequest = async () => {
    setOrderError("");
    setOrderSuccess("");

    const qty = Number(requestQty);
    if (!selectedListing?.farmerId) {
      setOrderError("Select a listing first");
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setOrderError("Enter a valid quantity (tons)");
      return;
    }

    setOrderLoading(true);
    try {
      await createOrder({
        farmerId: selectedListing.farmerId,
        quantityTons: qty,
        distanceInKm: typeof selectedListing.distanceInKm === "number" ? selectedListing.distanceInKm : undefined,
      });
      setOrderSuccess("Purchase request sent successfully.");
      setRequestQty("");
      refreshOrders();
    } catch (e) {
      const status = e?.response?.status;
      const message =
        status === 403
          ? "Forbidden: please login using a Buyer account."
          : e?.response?.data?.message || e.message || "Failed to send purchase request";
      setOrderError(message);
    } finally {
      setOrderLoading(false);
    }
  };

  const onChange = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const useMyLocation = async () => {
    setError("");
    setSuccess("");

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

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const requiredQuantityTonsNum = form.requiredQuantityTons.trim() ? Number(form.requiredQuantityTons) : undefined;
      const pricePerTonNum = form.pricePerTon.trim() ? Number(form.pricePerTon) : undefined;

      const latNum = form.lat.trim() ? Number(form.lat) : NaN;
      const lngNum = form.lng.trim() ? Number(form.lng) : NaN;
      const coordinates = Number.isFinite(latNum) && Number.isFinite(lngNum) ? [lngNum, latNum] : undefined;

      const buyer = await createBuyer({
        name: form.name,
        organization: form.organization,
        state: form.state,
        district: form.district,
        interestedIn: form.interestedIn
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        cropTypes: form.cropTypes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        requiredQuantityTons: requiredQuantityTonsNum,
        pricePerTon: pricePerTonNum,
        coordinates,
        contact: {
          phone: form.phone || undefined,
          email: form.email || undefined,
        },
      });

      localStorage.setItem("agriadvisor:lastBuyer", JSON.stringify(buyer));
      setSuccess("Buyer profile created successfully.");
      setForm(initialState);
      refreshProfile();
    } catch (err) {
      const message = err?.response?.data?.message || err.message || "Something went wrong";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <FloatingAssistant
        onComplete={(payload, meta) => {
          setForm((p) => {
            const next = { ...p };

            // If user said field size, use it as a sensible default demand quantity (tons) ONLY if empty.
            if (typeof payload?.fieldSize === "number" && !next.requiredQuantityTons) {
              next.requiredQuantityTons = String(payload.fieldSize);
            }

            // If crop type was provided, put into cropTypes filter/profile field if empty.
            if (payload?.cropType && !next.cropTypes) {
              next.cropTypes = String(payload.cropType);
            }

            const loc = meta?.locationParts;
            const gps = loc?.gps;
            if (gps && typeof gps.lat === "number" && typeof gps.lng === "number") {
              next.lat = String(gps.lat);
              next.lng = String(gps.lng);
            }

            if (loc?.state && !next.state) next.state = String(loc.state);
            if (loc?.district && !next.district) next.district = String(loc.district);

            if (payload?.location && !next.district && !next.state) {
              next.district = String(payload.location);
            }

            return next;
          });
        }}
      />
      <div className="mb-6">
        <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{t("buyer.eyebrow")}</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">{t("buyer.pageTitle")}</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{t("buyer.pageDesc")}</p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("ui.kpiIncomingOffers")}</div>
          <div className="mt-1 text-2xl font-semibold text-zinc-950 dark:text-white">{incomingOffers.length}</div>
        </div>
        <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("ui.kpiMyOrders")}</div>
          <div className="mt-1 text-2xl font-semibold text-zinc-950 dark:text-white">{myOrders.length}</div>
        </div>
        <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("ui.kpiFarmerRequests")}</div>
          <div className="mt-1 text-2xl font-semibold text-zinc-950 dark:text-white">{leads.length}</div>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Button type="button" className="w-full" onClick={refreshMarket} disabled={marketLoading}>
          {marketLoading ? t("buyer.searching") : t("buyer.findNearbyListings")}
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
            title={t("buyer.intakeTitle")}
            description={t("buyer.intakeDesc")}
          >
            <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label={t("common.name")}
                value={form.name}
                onChange={onChange("name")}
                onVoiceResult={(text) => setForm((p) => ({ ...p, name: text }))}
                placeholder="e.g. Priya"
              />
              <Input
                label={t("buyer.organization")}
                value={form.organization}
                onChange={onChange("organization")}
                onVoiceResult={(text) => setForm((p) => ({ ...p, organization: text }))}
                placeholder="e.g. Biofuel Plant"
              />
              <Input
                label={t("common.state")}
                value={form.state}
                onChange={onChange("state")}
                onVoiceResult={(text) => setForm((p) => ({ ...p, state: text }))}
                placeholder="e.g. Haryana"
              />
              <Input
                label={t("common.district")}
                value={form.district}
                onChange={onChange("district")}
                onVoiceResult={(text) => setForm((p) => ({ ...p, district: text }))}
                placeholder="e.g. Karnal"
              />
              <Input
                label={t("buyer.interestedIn")}
                value={form.interestedIn}
                onChange={onChange("interestedIn")}
                onVoiceResult={(text) => setForm((p) => ({ ...p, interestedIn: text }))}
                placeholder="e.g. pellets, biochar"
              />
              <Input
                label={t("buyer.cropTypes")}
                value={form.cropTypes}
                onChange={onChange("cropTypes")}
                onVoiceResult={(text) => setForm((p) => ({ ...p, cropTypes: text }))}
                placeholder="e.g. rice, wheat"
              />
              <Input
                label={t("buyer.requiredQty")}
                value={form.requiredQuantityTons}
                onChange={onChange("requiredQuantityTons")}
                placeholder="e.g. 20"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
              />
              <Input
                label={t("farmer.pricePerTon")}
                value={form.pricePerTon}
                onChange={onChange("pricePerTon")}
                placeholder="e.g. 2500"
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
                  placeholder="e.g. 29.0588"
                  inputMode="decimal"
                />
                <Input
                  label={t("common.longitude")}
                  value={form.lng}
                  onChange={onChange("lng")}
                  placeholder="e.g. 76.0856"
                  inputMode="decimal"
                />
              </div>
              <div className="md:col-span-2">
                <Button type="button" variant="secondary" disabled={locLoading} onClick={useMyLocation} className="w-full">
                  {locLoading ? t("common.gettingLocation") : t("common.useMyLocation")}
                </Button>
              </div>
              <Input label={t("buyer.phone")} value={form.phone} onChange={onChange("phone")} placeholder="e.g. 98xxxxxxx" />
              <Input
                label={t("common.email")}
                value={form.email}
                onChange={onChange("email")}
                onVoiceResult={(text) => setForm((p) => ({ ...p, email: text }))}
                placeholder="e.g. name@company.com"
                className="md:col-span-2"
              />

              {error && (
                <div className="md:col-span-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                  {error}
                </div>
              )}
              {success && (
                <div className="md:col-span-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-200">
                  {success}
                </div>
              )}

              <div className="md:col-span-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                  {loading ? t("buyer.saving") : t("buyer.createProfile")}
                </Button>
              </div>
            </form>
          </Card>

          <div className="mt-6">
            <Card title={t("buyer.yourProfile")} description={t("buyer.profileDesc")}>
              {profileLoading ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("buyer.loadingProfile")}</div>
              ) : profileError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                  {profileError}
                </div>
              ) : !buyerProfile ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">
                  {t("buyer.noProfile")}
                </div>
              ) : (
                <div className="space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
                  <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("buyer.profileName")}</div>
                    <div className="mt-1 font-semibold text-zinc-950 dark:text-white">{buyerProfile.name}</div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("buyer.organization")}</div>
                      <div className="mt-1 font-semibold text-zinc-950 dark:text-white">
                        {buyerProfile.organization || "-"}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("buyer.profileLocation")}</div>
                      <div className="mt-1 font-semibold text-zinc-950 dark:text-white">
                        {(buyerProfile.district || "-") + ", " + (buyerProfile.state || "-")}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("buyer.profileInterestedIn")}</div>
                    <div className="mt-1 font-semibold text-zinc-950 dark:text-white">
                      {Array.isArray(buyerProfile.interestedIn) && buyerProfile.interestedIn.length
                        ? buyerProfile.interestedIn.join(", ")
                        : "-"}
                    </div>
                  </div>
                </div>
              )}
            </Card>

            <Card title={t("buyer.incomingOffersTitle")} description={t("buyer.incomingOffersDesc")}>
              {offersLoading ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("buyer.loadingOffers")}</div>
              ) : offersError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                  {offersError}
                </div>
              ) : incomingOffers.length === 0 ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("buyer.noOffers")}</div>
              ) : (
                <div className="space-y-3">
                  {incomingOffers.slice(0, 6).map((o) => (
                    <div
                      key={o._id}
                      className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-zinc-950 dark:text-white">{o?.farmer?.name || t("common.farmer")}</div>
                          <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                            {o?.farmer?.district || ""}{o?.farmer?.district ? ", " : ""}{o?.farmer?.state || ""}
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

                      <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("buyer.qty")}</div>
                          <div className="font-semibold text-zinc-950 dark:text-white">{o.offerQuantityTons || "-"} t</div>
                        </div>
                        <div>
                          <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("buyer.price")}</div>
                          <div className="font-semibold text-zinc-950 dark:text-white">
                            {o.offerPricePerTon ? `₹${o.offerPricePerTon}/t` : "-"}
                          </div>
                        </div>
                      </div>

                      {o.offerMessage ? (
                        <div className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">{o.offerMessage}</div>
                      ) : null}

                      {o.offerStatus === "Pending" ? (
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <Button type="button" className="w-full" onClick={() => onOfferDecision(o._id, "Accepted")}>
                            {t("common.accept")}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            className="w-full"
                            onClick={() => onOfferDecision(o._id, "Rejected")}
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
          </div>

          <div className="mt-6">
            <Card title={t("buyer.marketplaceTitle")} description={t("buyer.marketplaceDesc")}>
              <div className="grid grid-cols-1 gap-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <Input label={t("buyer.radiusKm")} value={filters.radiusKm} onChange={onFilterChange("radiusKm")} placeholder="50" />
                  <Input
                    label={t("buyer.cropFilter")}
                    value={filters.cropType}
                    onChange={onFilterChange("cropType")}
                    onVoiceResult={(text) => setFilters((p) => ({ ...p, cropType: text }))}
                    placeholder="e.g. rice"
                  />
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-zinc-900 dark:text-zinc-100">{t("buyer.sort")}</span>
                    <select
                      value={filters.sort}
                      onChange={onFilterChange("sort")}
                      className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm text-zinc-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-zinc-950 dark:text-white"
                    >
                      <option value="nearest">{t("buyer.sortNearest")}</option>
                      <option value="price_low">{t("buyer.sortPriceLow")}</option>
                      <option value="qty_high">{t("buyer.sortQtyHigh")}</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <Input
                    label={t("buyer.minQty")}
                    value={filters.minQuantityTons}
                    onChange={onFilterChange("minQuantityTons")}
                    onVoiceResult={(text) => setFilters((p) => ({ ...p, minQuantityTons: text }))}
                    placeholder="e.g. 5"
                  />
                  <Input label={t("buyer.priceMin")} value={filters.priceMin} onChange={onFilterChange("priceMin")} placeholder="e.g. 1500" />
                  <Input label={t("buyer.priceMax")} value={filters.priceMax} onChange={onFilterChange("priceMax")} placeholder="e.g. 3000" />
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button type="button" className="w-full" onClick={refreshMarket} disabled={marketLoading}>
                    {marketLoading ? t("buyer.searching") : t("buyer.findNearbyListings")}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      setSelectedListing(null);
                      setOrderError("");
                      setOrderSuccess("");
                    }}
                  >
                    {t("buyer.clearSelection")}
                  </Button>
                </div>

                {marketError ? (
                  <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                    {marketError}
                  </div>
                ) : null}

                {marketData?.recommended ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-100">
                    {t("buyer.recommended")}: <span className="font-semibold">{marketData.recommended.farmerName}</span>
                    {typeof marketData.recommended.distanceInKm === "number" ? (
                      <span> • {marketData.recommended.distanceInKm.toFixed(1)} km</span>
                    ) : null}
                  </div>
                ) : null}

                {Array.isArray(marketData?.listings) && marketData.listings.length ? (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {marketData.listings.slice(0, 10).map((l) => {
                      const selected = selectedListing?.farmerId === l.farmerId;
                      return (
                        <button
                          key={l.farmerId}
                          type="button"
                          onClick={() => {
                            setSelectedListing(l);
                            setOrderError("");
                            setOrderSuccess("");
                          }}
                          className={`text-left rounded-2xl border p-4 transition ${selected
                            ? "border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-500/10"
                            : "border-zinc-200/70 bg-white dark:border-white/10 dark:bg-zinc-950"
                            }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-base font-semibold text-zinc-950 dark:text-white">{l.farmerName}</div>
                              <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                                {l.district}, {l.state}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              {marketData?.recommended?.farmerId === l.farmerId ? (
                                <div className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                                  Recommended
                                </div>
                              ) : null}
                              {typeof l.distanceInKm === "number" ? (
                                <div className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold text-white dark:bg-white dark:text-zinc-900">
                                  {l.distanceInKm.toFixed(1)} km
                                </div>
                              ) : null}
                            </div>
                          </div>

                          <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                            <div>
                              <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("common.cropType")}</div>
                              <div className="font-semibold text-zinc-950 dark:text-white">{l.cropType}</div>
                            </div>
                            <div>
                              <div className="text-xs text-zinc-500 dark:text-zinc-400">Qty</div>
                              <div className="font-semibold text-zinc-950 dark:text-white">{l.availableQuantityTons} t</div>
                            </div>
                            <div>
                              <div className="text-xs text-zinc-500 dark:text-zinc-400">Price</div>
                              <div className="font-semibold text-zinc-950 dark:text-white">₹{l.pricePerTon}/t</div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : marketLoading ? null : (
                  <div className="text-sm text-zinc-600 dark:text-zinc-400">
                    {t("buyer.noListings")}
                  </div>
                )}

                <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                  <div className="text-sm font-semibold text-zinc-950 dark:text-white">{t("buyer.purchaseRequestTitle")}</div>
                  <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {t("buyer.purchaseRequestDesc")}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                    <Input
                      label={t("buyer.selectedFarmer")}
                      value={selectedListing?.farmerName || ""}
                      readOnly
                      placeholder={t("buyer.chooseListing")}
                    />
                    <Input
                      label={t("buyer.quantityTons")}
                      value={requestQty}
                      onChange={(e) => setRequestQty(e.target.value)}
                      onVoiceResult={(text) => setRequestQty(text)}
                      placeholder="e.g. 5"
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                    />
                    <div className="flex items-end">
                      <Button
                        type="button"
                        className="w-full"
                        onClick={onSendPurchaseRequest}
                        disabled={orderLoading || !selectedListing?.farmerId}
                      >
                        {orderLoading ? t("buyer.sendingRequest") : t("buyer.sendRequest")}
                      </Button>
                    </div>
                  </div>

                  {orderError ? (
                    <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                      {orderError}
                    </div>
                  ) : null}
                  {orderSuccess ? (
                    <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-200">
                      {orderSuccess}
                    </div>
                  ) : null}
                </div>
              </div>
            </Card>
          </div>

          <div className="mt-6">
            <Card title={t("buyer.myOrdersTitle")} description={t("buyer.myOrdersDesc")}>
              {ordersLoading ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("buyer.loadingOrders")}</div>
              ) : ordersError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                  {ordersError}
                </div>
              ) : myOrders.length === 0 ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">
                  {t("buyer.noOrders")}
                  <div className="mt-2">
                    <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={refreshMarket}>
                      {t("buyer.findNearbyListings")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {myOrders.slice(0, 8).map((o) => (
                    <div
                      key={o._id}
                      className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-zinc-950 dark:text-white">
                            {o?.farmer?.name || t("common.farmer")}
                          </div>
                          <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                            Qty: {o.quantityTons} tons • Crop: {o.cropType || o?.farmer?.cropType || "-"}
                          </div>
                        </div>
                        <div
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ${badgeClassForStatus(
                            o.status
                          )}`}
                        >
                          {o.status}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="space-y-6">
            <Card title={t("ui.buyerMeasurerTitle")} description={t("ui.buyerMeasurerDesc")}>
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
                          onClick={() => setSelectedMeasurer(m)}
                          className={`text-left rounded-2xl border p-4 transition ${selected
                            ? "border-emerald-200 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-500/10"
                            : "border-zinc-200/70 bg-white dark:border-white/10 dark:bg-zinc-950"
                            }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-base font-semibold text-zinc-950 dark:text-white">{m.name || t("nav.measurer")}</div>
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
                  <div className="text-sm font-semibold text-zinc-950 dark:text-white">{t("measurement.selectedMeasurer")}</div>
                  <div className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
                    {selectedMeasurer?.name ? selectedMeasurer.name : t("measurement.chooseMeasurer")}
                  </div>
                  {selectedMeasurer?.phone ? (
                    <div className="mt-3">
                      <a
                        className="inline-flex w-full items-center justify-center rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                        href={`tel:${selectedMeasurer.phone}`}
                      >
                        {t("ui.callMeasurer")}
                      </a>
                    </div>
                  ) : null}
                  <div className="mt-3 text-xs text-zinc-600 dark:text-zinc-400">
                    {t("ui.buyerMeasurerTip")}
                  </div>
                </div>
              </div>
            </Card>

            <Card title={t("buyer.liveLocationTitle")} description={t("buyer.liveLocationDesc")}>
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

            <Card title={t("buyer.farmerRequestsTitle")} description={t("buyer.farmerRequestsDesc")}>
              {leadsLoading ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">{t("buyer.loadingRequests")}</div>
              ) : leadsError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200">
                  {leadsError}
                </div>
              ) : needsBuyerProfile ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-100">
                  {t("buyer.needsProfile")}
                </div>
              ) : leads.length === 0 ? (
                <div className="text-sm text-zinc-600 dark:text-zinc-400">
                  {t("buyer.noRequests")}
                </div>
              ) : (
                <div className="space-y-3">
                  {leads.slice(0, 6).map((lead) => (
                    <div
                      key={lead._id}
                      className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-zinc-950 dark:text-white">
                            {lead?.farmer?.name || t("common.farmer")}
                          </div>
                          <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                            {lead?.farmer?.district || ""}{lead?.farmer?.district ? ", " : ""}{lead?.farmer?.state || ""}
                          </div>
                        </div>
                        <div className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold text-white dark:bg-white dark:text-zinc-900">{t("buyer.newBadge")}</div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <div className="text-xs text-zinc-500 dark:text-zinc-400">Crop</div>
                          <div className="font-semibold text-zinc-950 dark:text-white">
                            {lead?.farmer?.cropType || "-"}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-zinc-500 dark:text-zinc-400">{t("buyer.land")}</div>
                          <div className="font-semibold text-zinc-950 dark:text-white">
                            {typeof lead?.farmer?.landSize === "number" ? `${lead.farmer.landSize} ${t("buyer.acres")}` : "-"}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {leads.length > 6 && (
                    <div className="text-xs text-zinc-600 dark:text-zinc-400">{t("buyer.showingLatest6")}</div>
                  )}
                </div>
              )}
            </Card>

            <Card title={t("buyer.whyRegisterTitle")} description={t("buyer.whyRegisterDesc")}>
              <div className="space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
                <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                  <p className="font-semibold text-zinc-900 dark:text-white">{t("buyer.why1Title")}</p>
                  <p className="mt-1">{t("buyer.why1Desc")}</p>
                </div>
                <div className="rounded-2xl border border-zinc-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
                  <p className="font-semibold text-zinc-900 dark:text-white">{t("buyer.why2Title")}</p>
                  <p className="mt-1">{t("buyer.why2Desc")}</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
