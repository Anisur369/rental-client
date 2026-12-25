"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getAuthHeaders } from "@/lib/getTokenFromClient";
import { useUserRole } from "@/lib/useUserRole";
import { signOut } from "@/lib/auth-client";
import {
  ArrowLeft,
  Heart,
  CalendarCheck,
  MapPin,
  Tag,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Mail,
  Phone,
  ShieldCheck,
  FileText,
  X,
  CreditCard,
  Package,
} from "lucide-react";

function calculateRentalUnits(startDate, endDate, rentalType) {
  if (!startDate || !endDate) return 0;
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffMs = end.getTime() - start.getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 0;

  const totalDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)) + 1);

  if (rentalType === "Weekly") {
    return Math.max(1, Math.ceil(totalDays / 7));
  }
  if (rentalType === "Monthly") {
    return Math.max(1, Math.ceil(totalDays / 30));
  }
  return totalDays;
}

export default function EquipmentDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { session, isPending, role, loadingRole, isSuspended } = useUserRole();
  const equipmentId = params?.id;
  const isCustomer = role === "Customer";

  const [equipment, setEquipment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState(null);

  // Favorites state
  const [isFavorited, setIsFavorited] = useState(false);
  const [favoriteId, setFavoriteId] = useState(null);
  const [favLoading, setFavLoading] = useState(false);

  // Booking modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [requiredQuantity, setRequiredQuantity] = useState(1);
  const [contactNumber, setContactNumber] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  // Protect Private Route without redirecting while session is still resolving
  useEffect(() => {
    if (!isPending && !session?.user && equipmentId) {
      router.replace(
        `/sign-in?callbackUrl=${encodeURIComponent(`/equipment/${equipmentId}`)}`
      );
    }
  }, [isPending, session, equipmentId, router]);

  // Sign out and redirect accounts that were suspended mid-session.
  useEffect(() => {
    if (!isSuspended) return undefined;

    let active = true;
    async function handleSuspendedAccount() {
      try {
        await signOut();
      } catch {
        // Session may already be revoked.
      }
      if (!active) return;
      if (typeof window !== "undefined") {
        localStorage.removeItem("userRole");
      }
      router.replace("/sign-in?error=suspended");
    }

    handleSuspendedAccount();
    return () => {
      active = false;
    };
  }, [isSuspended, router]);

  // Fetch Equipment Details
  useEffect(() => {
    if (!equipmentId || isPending || !session?.user) return;

    let active = true;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";

    async function loadDetails() {
      setLoading(true);
      setLoadError("");
      try {
        const res = await fetch(`${baseUrl}/api/equipment/${equipmentId}`, {
          headers: await getAuthHeaders(),
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.message || "Equipment not found");
        }

        const data = await res.json();
        const item = data?.data || data?.equipment || data;
        if (!item || !item.name) throw new Error("Equipment not found");
        if (active) {
          setEquipment(item);
        }
      } catch (err) {
        if (active) {
          setEquipment(null);
          setLoadError(err?.message || "Equipment not found");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    async function loadFavoriteStatus() {
      if (loadingRole || role !== "Customer") {
        if (active) {
          setIsFavorited(false);
          setFavoriteId(null);
        }
        return;
      }
      try {
        const res = await fetch(
          `${baseUrl}/api/favorites?email=${encodeURIComponent(
            session.user.email || ""
          )}`,
          {
            headers: await getAuthHeaders(),
            credentials: "include",
            cache: "no-store",
          }
        );
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data) ? data : data?.data || [];
        const match = list.find(
          (fav) => String(fav.equipmentId) === String(equipmentId)
        );
        if (active && match) {
          setIsFavorited(true);
          setFavoriteId(match._id || match.id || null);
        }
      } catch {
        // Ignore favorites lookup failure; the page still works.
      }
    }

    loadDetails();
    loadFavoriteStatus();
    return () => {
      active = false;
    };
  }, [equipmentId, isPending, session, role, loadingRole]);

  const billingUnits = useMemo(() => {
    return calculateRentalUnits(
      startDate,
      endDate,
      equipment?.rentalType || "Daily"
    );
  }, [startDate, endDate, equipment?.rentalType]);

  const totalAmount = useMemo(() => {
    const rate = Number(equipment?.rentalPrice || 0);
    const qty = Math.max(1, Number(requiredQuantity || 1));
    return billingUnits * rate * qty;
  }, [billingUnits, equipment?.rentalPrice, requiredQuantity]);

  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  const handleAddToFavorites = async () => {
    if (!equipment || favLoading || !isCustomer) return;
    setFavLoading(true);
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";
    const targetId = favoriteId || equipment._id || equipmentId;

    try {
      if (isFavorited) {
        const res = await fetch(`${baseUrl}/api/favorites/${targetId}`, {
          method: "DELETE",
          headers: await getAuthHeaders(),
          credentials: "include",
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData?.message || "Could not remove favorite");
        }
        setIsFavorited(false);
        setFavoriteId(null);
        showToast("success", "Removed from your favorites list.");
        return;
      }

      const res = await fetch(`${baseUrl}/api/favorites`, {
        method: "POST",
        headers: await getAuthHeaders({ "Content-Type": "application/json" }),
        credentials: "include",
        body: JSON.stringify({
          equipmentId: equipment._id || equipmentId,
          equipmentName: equipment.name,
          category: equipment.category,
          location: equipment.location,
          rentalPrice: equipment.rentalPrice,
          rentalType: equipment.rentalType,
          availableQuantity: equipment.availableQuantity,
          image: equipment.image,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.message || "Could not save favorite");
      }

      const data = await res.json().catch(() => ({}));
      setFavoriteId(data?.data?._id || null);
      setIsFavorited(true);
      showToast("success", "Added to your favorites list!");
    } catch (err) {
      showToast(
        "error",
        err.message || "Failed to update favorites. Please try again."
      );
    } finally {
      setFavLoading(false);
    }
  };

  const handleBookingConfirm = async (e) => {
    e.preventDefault();
    setBookingError("");

    if (!isCustomer) {
      setBookingError("Only Customer accounts can book equipment.");
      return;
    }

    const available = Number(equipment?.availableQuantity ?? 0);
    const qty = Number(requiredQuantity);

    if (!startDate || !endDate) {
      setBookingError("Please select both rental start and end dates.");
      return;
    }

    if (new Date(endDate) < new Date(startDate)) {
      setBookingError("Rental end date cannot be earlier than start date.");
      return;
    }

    if (qty < 1 || qty > available) {
      setBookingError(
        `Requested quantity must be between 1 and ${available} available units.`
      );
      return;
    }

    if (!contactNumber.trim() || !deliveryAddress.trim()) {
      setBookingError("Contact number and delivery address are required.");
      return;
    }

    setBookingSubmitting(true);
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";

    const bookingPayload = {
      equipmentId: equipment._id || equipmentId,
      equipmentName: equipment.name,
      ownerEmail: equipment.owner?.email || equipment.ownerEmail || "",
      customerName: session?.user?.name,
      customerEmail: session?.user?.email,
      startDate,
      endDate,
      requiredQuantity: qty,
      contactNumber: contactNumber.trim(),
      deliveryAddress: deliveryAddress.trim(),
      additionalNotes: additionalNotes.trim(),
      totalAmount,
      rentalType: equipment.rentalType || "Daily",
      clientTotal: totalAmount,
    };

    try {
      const res = await fetch(`${baseUrl}/api/payments/create-checkout-session`, {
        method: "POST",
        headers: await getAuthHeaders({ "Content-Type": "application/json" }),
        credentials: "include",
        body: JSON.stringify(bookingPayload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.message || "Unable to initiate Stripe payment");
      }

      const data = await res.json();
      if (data?.url) {
        try {
          sessionStorage.setItem(
            "pending_rental_booking",
            JSON.stringify({
              ...bookingPayload,
              equipmentName: equipment.name,
              category: equipment.category,
              ownerName: equipment.owner?.name || equipment.ownerName || "",
              totalAmount: data.totalAmount ?? totalAmount,
              billingUnits: data.billingUnits ?? billingUnits,
              durationLabel: data.durationLabel || "",
              bookingId: data.bookingId || "",
              sessionId: data.sessionId || "",
            })
          );
        } catch {
          // sessionStorage is only used for displaying summary on the payment pages.
        }
        window.location.href = data.url;
        return;
      }

      throw new Error("Stripe checkout URL was not returned by server.");
    } catch (err) {
      setBookingError(
        err.message || "Payment initialization failed. Please try again."
      );
    } finally {
      setBookingSubmitting(false);
    }
  };

  if (isPending || loadingRole || loading) {
    return (
      <section className="min-h-screen bg-slate-50 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="h-96 animate-pulse rounded-2xl bg-slate-200 lg:col-span-6" />
            <div className="space-y-4 lg:col-span-6">
              <div className="h-6 w-1/3 animate-pulse rounded bg-slate-200" />
              <div className="h-10 w-3/4 animate-pulse rounded bg-slate-200" />
              <div className="h-24 w-full animate-pulse rounded bg-slate-200" />
              <div className="h-12 w-full animate-pulse rounded-xl bg-slate-200" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!session?.user) {
    return null;
  }

  if (!equipment) {
    return (
      <section className="flex min-h-[60vh] items-center justify-center bg-slate-50 px-4 py-14">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">
            Equipment Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {loadError ||
              "The equipment you are looking for does not exist or is no longer available."}
          </p>
          <Link
            href="/equipment"
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Browse All Equipment</span>
          </Link>
        </div>
      </section>
    );
  }

  const availableQty = Number(equipment.availableQuantity ?? 0);
  const isAvailable = availableQty > 0;
  const ownerName =
    equipment.owner?.name || equipment.ownerName || "Verified Equipment Owner";
  const ownerEmail =
    equipment.owner?.email || equipment.ownerEmail || "owner@equiprent.com";
  const ownerPhone =
    equipment.owner?.phone || equipment.ownerPhone || "+880 1700-000000";

  return (
    <section className="min-h-screen bg-slate-50 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Toast Notification Banner */}
        {feedback && (
          <div
            className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold shadow-sm ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="ml-4 text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Back Link */}
        <div className="mb-6">
          <Link
            href="/equipment"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-amber-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to All Equipment</span>
          </Link>
        </div>

        {/* Top Main Grid: Equipment Image + Core Details */}
        <div className="grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 lg:grid-cols-12">
          {/* Left: Equipment Image */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <img
                src={equipment.image}
                alt={equipment.name}
                className="h-72 w-full object-cover sm:h-[420px]"
              />
              <span
                className={`absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold shadow-sm ${
                  isAvailable
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                }`}
              >
                {isAvailable ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    In Stock ({availableQty} available)
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-4 w-4" />
                    Currently Unavailable
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Right: Equipment Info & Action Buttons */}
          <div className="flex flex-col lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                <Tag className="h-3.5 w-3.5" />
                {equipment.category}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                {equipment.rentalType || "Daily"} Rental
              </span>
              {equipment.condition && (
                <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                  Condition: {equipment.condition}
                </span>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {equipment.name}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-amber-600" />
                {equipment.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Package className="h-4 w-4 text-amber-600" />
                Available Qty: <strong className="text-slate-900">{availableQty}</strong>
              </span>
            </div>

            {/* Pricing Box */}
            <div className="mt-5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                Rental Rate
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-3xl font-black text-slate-900">
                  ৳{Number(equipment.rentalPrice).toLocaleString()}
                </span>
                <span className="text-sm font-semibold text-slate-600">
                  / {equipment.rentalType || "Day"}
                </span>
              </div>
            </div>

            {/* Description */}
            <div className="mt-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                Description
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                {equipment.description}
              </p>
            </div>

            {(equipment.brand || equipment.model) && (
              <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm">
                {equipment.brand && (
                  <div>
                    <span className="text-xs text-slate-500">Brand</span>
                    <p className="font-bold text-slate-900">{equipment.brand}</p>
                  </div>
                )}
                {equipment.model && (
                  <div>
                    <span className="text-xs text-slate-500">Model</span>
                    <p className="font-bold text-slate-900">{equipment.model}</p>
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons: Customer-only booking and favorites */}
            <div className="mt-auto pt-6">
              {isCustomer ? (
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => setIsModalOpen(true)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                  >
                    <CalendarCheck className="h-4 w-4" />
                    <span>{isAvailable ? "Book Now" : "Out of Stock"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={favLoading}
                    onClick={handleAddToFavorites}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl border px-5 py-3.5 text-sm font-bold transition cursor-pointer ${
                      isFavorited
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-slate-300 bg-white text-slate-800 hover:border-rose-300 hover:bg-rose-50/50 hover:text-rose-700"
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        isFavorited ? "fill-rose-600 text-rose-600" : ""
                      }`}
                    />
                    <span>
                      {favLoading
                        ? "Saving..."
                        : isFavorited
                        ? "Remove from Favorites"
                        : "Add to Favorites"}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
                  <p className="font-bold">
                    Booking and favorites are available to Customers only
                  </p>
                  <p className="mt-1 text-xs font-medium text-amber-800">
                    You are signed in as {role}. Use your {role} dashboard to
                    manage your work on the platform.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Two Cards: Owner Information + Rental Terms & Conditions */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Owner Information */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <UserCheck className="h-5 w-5 text-amber-600" />
              <h2>Owner Information</h2>
            </div>

            <div className="mt-4 flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-lg font-extrabold text-amber-800">
                {ownerName.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-bold text-slate-900">{ownerName}</p>
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="text-xs text-slate-500">Verified Equipment Provider</p>
              </div>
            </div>

            <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-slate-400" />
                <span>{ownerEmail}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-slate-400" />
                <span>{ownerPhone}</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-slate-400" />
                <span>{equipment.location}</span>
              </li>
            </ul>
          </div>

          {/* Rental Terms and Conditions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <FileText className="h-5 w-5 text-amber-600" />
              <h2>Rental Terms and Conditions</h2>
            </div>

            <div className="mt-4 whitespace-pre-line rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
              {equipment.termsAndConditions ||
                "Standard platform rental terms apply. Equipment must be returned on time and in its original working condition."}
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {isModalOpen && isCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Book Equipment
                </h2>
                <p className="text-xs text-slate-500">{equipment.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleBookingConfirm} className="mt-5 space-y-4">
              {bookingError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {bookingError}
                </div>
              )}

              {/* Start Date & End Date */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Rental Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Rental End Date *
                  </label>
                  <input
                    type="date"
                    required
                    min={startDate || undefined}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Required Quantity & Contact Number */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Required Quantity (Max {availableQty}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={availableQty}
                    value={requiredQuantity}
                    onChange={(e) => setRequiredQuantity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Contact Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Delivery Address */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Delivery Address *
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House, Road, Area, City"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>

              {/* Additional Notes */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Additional Notes
                </label>
                <textarea
                  rows="3"
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  placeholder="Preferred delivery time or special instructions..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                />
              </div>

              {/* Live Price Calculation Summary */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm">
                <div className="flex items-center justify-between text-slate-700">
                  <span>
                    Duration ({equipment.rentalType || "Daily"} units):
                  </span>
                  <span className="font-semibold">{billingUnits}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-slate-700">
                  <span>Rate &times; Quantity:</span>
                  <span className="font-semibold">
                    ৳{Number(equipment.rentalPrice).toLocaleString()} &times;{" "}
                    {Math.max(1, Number(requiredQuantity || 1))}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-amber-200 pt-2.5 text-base font-extrabold text-slate-900">
                  <span>Total Rental Amount:</span>
                  <span>৳{totalAmount.toLocaleString()}</span>
                </div>
              </div>

              {/* Submit / Cancel Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingSubmitting || totalAmount <= 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>
                    {bookingSubmitting
                      ? "Redirecting to Stripe..."
                      : "Confirm & Proceed to Payment"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}