"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getAuthHeaders } from "@/lib/getTokenFromClient";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  XCircle,
} from "lucide-react";

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function DemoCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "";
  const queryBookingId = searchParams.get("bookingId") || "";

  const [booking, setBooking] = useState(null);
  const [ready, setReady] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDraft() {
      await Promise.resolve();
      if (!active) return;

      let savedDraft = null;
      if (typeof window !== "undefined") {
        try {
          const raw = sessionStorage.getItem("pending_rental_booking");
          if (raw) savedDraft = JSON.parse(raw);
        } catch {
          savedDraft = null;
        }
      }

      const draftMatches =
        savedDraft &&
        savedDraft.equipmentId &&
        (!queryBookingId || String(savedDraft.bookingId || "") === queryBookingId) &&
        (!sessionId || String(savedDraft.sessionId || "") === sessionId);

      let resolvedBooking = draftMatches ? savedDraft : null;

      // Resume/reload the summary from the server so bookings opened later
      // (e.g. "Pay Now" from My Rentals) still show their full details.
      const fetchBookingId = queryBookingId || savedDraft?.bookingId || "";
      if (!resolvedBooking && fetchBookingId) {
        try {
          const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";
          const res = await fetch(`${baseUrl}/api/bookings/${fetchBookingId}`, {
            headers: await getAuthHeaders(),
            credentials: "include",
            cache: "no-store",
          });
          if (res.ok) {
            const data = await res.json().catch(() => ({}));
            const serverBooking = data?.data || data?.booking || null;
            if (serverBooking) {
              resolvedBooking = {
                ...serverBooking,
                bookingId: String(serverBooking._id || fetchBookingId),
                sessionId,
              };
            }
          }
        } catch {
          // Keep the fallback summary notice below if lookup fails.
        }
      }

      if (active) {
        setBooking(resolvedBooking);
        setReady(true);
      }
    }

    loadDraft();
    return () => {
      active = false;
    };
  }, [queryBookingId, sessionId]);

  const handleDemoPayment = async () => {
    if (!sessionId || processing) return;
    setProcessing(true);
    setErrorMsg("");

    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";
    try {
      const res = await fetch(`${baseUrl}/api/payments/confirm`, {
        method: "POST",
        headers: await getAuthHeaders({ "Content-Type": "application/json" }),
        credentials: "include",
        body: JSON.stringify({ sessionId }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Could not complete the demo payment.");
      }

      router.push(
        `/payment/success?session_id=${encodeURIComponent(sessionId)}`
      );
    } catch (err) {
      setErrorMsg(
        err?.message || "Could not complete the demo payment. Please try again."
      );
      setProcessing(false);
    }
  };

  if (!ready) {
    return (
      <section className="min-h-screen bg-slate-50 py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="h-80 w-full animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </section>
    );
  }

  const cancelHref = sessionId
    ? `/payment/cancel?session_id=${encodeURIComponent(sessionId)}${
        booking?.bookingId || queryBookingId
          ? `&bookingId=${encodeURIComponent(
              booking?.bookingId || queryBookingId
            )}`
          : ""
      }`
    : "/payment/cancel";

  return (
    <section className="min-h-screen bg-slate-50 py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/equipment"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-amber-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Equipment</span>
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-gradient-to-r from-amber-50 via-white to-emerald-50 p-6 sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
              <Sparkles className="h-3.5 w-3.5" />
              Demo Payment Mode
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Complete Your Demo Payment
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              No real card is charged and no external Stripe request is made.
              Clicking the button below simulates a successful payment, marks
              your booking as Paid &amp; Confirmed, and saves the payment record
              in MongoDB.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h2 className="text-base font-extrabold text-slate-900">
                Booking Summary
              </h2>

              {booking ? (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div className="flex items-start justify-between gap-4">
                    <span className="font-semibold text-slate-500">
                      Equipment
                    </span>
                    <span className="text-right font-bold text-slate-900">
                      {booking.equipmentName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
                      <Calendar className="h-4 w-4 text-amber-600" />
                      Rental Period
                    </span>
                    <span className="font-semibold text-slate-800">
                      {formatDate(booking.startDate)} –{" "}
                      {formatDate(booking.endDate)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
                      <Package className="h-4 w-4 text-amber-600" />
                      Required Quantity
                    </span>
                    <span className="font-bold text-slate-900">
                      {booking.requiredQuantity || 1}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
                      <Phone className="h-4 w-4 text-amber-600" />
                      Contact Number
                    </span>
                    <span className="font-semibold text-slate-800">
                      {booking.contactNumber || "—"}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      Delivery Address
                    </span>
                    <span className="max-w-xs text-right font-semibold text-slate-800">
                      {booking.deliveryAddress || "—"}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Booking summary preview is unavailable in this tab, but your
                    pending booking is saved on the server and can still be
                    confirmed below.
                  </span>
                </div>
              )}

              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-800">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  After confirmation, the server records the transaction in the{" "}
                  <span className="font-bold">bookings</span> and{" "}
                  <span className="font-bold">payments</span> collections and
                  decrements available equipment quantity.
                </span>
              </div>
            </div>

            <div className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:col-span-5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <CreditCard className="h-4 w-4 text-amber-600" />
                Payment Summary
              </div>

              <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
                <span className="text-sm font-semibold text-slate-600">
                  Total Rental Amount
                </span>
                <span className="text-2xl font-black text-slate-900">
                  ৳{Number(booking?.totalAmount || 0).toLocaleString()}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600">
                <div className="flex justify-between gap-3">
                  <span>Payment Method</span>
                  <span className="font-bold text-slate-800">
                    Demo Simulated Payment
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Session Reference</span>
                  <span
                    className="max-w-[180px] truncate font-mono font-semibold text-slate-800"
                    title={sessionId}
                  >
                    {sessionId || "Missing session"}
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="mt-auto space-y-2.5 pt-6">
                <button
                  type="button"
                  disabled={!sessionId || processing}
                  onClick={handleDemoPayment}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {processing ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
                      <span>Processing Demo Payment...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Complete Demo Payment</span>
                    </>
                  )}
                </button>

                <Link
                  href={cancelHref}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Cancel Payment</span>
                </Link>

                <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-slate-500">
                  <Lock className="h-3 w-3" />
                  Demo mode: no real money is transferred.
                </p>
              </div>
            </div>
          </div>
        </div>

        {!sessionId && (
          <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-sm sm:flex-row">
            <span className="flex items-center gap-2 text-slate-700">
              <ShoppingBag className="h-4 w-4 text-amber-600" />
              This demo checkout link is missing a session reference.
            </span>
            <Link
              href="/equipment"
              className="inline-flex items-center justify-center rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
            >
              Browse Equipment
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

export default function DemoCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">
          Loading demo checkout...
        </div>
      }
    >
      <DemoCheckoutContent />
    </Suspense>
  );
}
