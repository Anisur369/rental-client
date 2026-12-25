"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { getAuthHeaders } from "@/lib/getTokenFromClient";
import {
  CreditCard,
  ShieldCheck,
  Calendar,
  MapPin,
  Package,
  Phone,
  FileText,
  ArrowLeft,
  AlertCircle,
  Lock,
  ShoppingBag,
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

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = useSession();

  const [booking, setBooking] = useState(null);
  const [ready, setReady] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDraft() {
      // Defer state updates so they happen asynchronously after mount.
      await Promise.resolve();
      if (!active) return;

      const queryBookingId = searchParams.get("bookingId");

      let savedDraft = null;
      if (typeof window !== "undefined") {
        try {
          const raw = sessionStorage.getItem("pending_rental_booking");
          if (raw) {
            savedDraft = JSON.parse(raw);
          }
        } catch {
          savedDraft = null;
        }
      }

      let resolvedBooking = null;

      if (queryBookingId) {
        // Reload/resume an existing unpaid booking from the server.
        try {
          const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";
          const res = await fetch(`${baseUrl}/api/bookings/${queryBookingId}`, {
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
                bookingId: String(serverBooking._id || queryBookingId),
                sessionId: serverBooking.stripeSessionId || "",
              };
            }
          }
        } catch {
          resolvedBooking = null;
        }

        if (
          !resolvedBooking &&
          savedDraft &&
          savedDraft.equipmentId &&
          String(savedDraft.bookingId || "") === queryBookingId
        ) {
          resolvedBooking = { ...savedDraft, bookingId: queryBookingId };
        }
      } else if (savedDraft && savedDraft.equipmentId) {
        resolvedBooking = savedDraft;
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
  }, [searchParams]);

  const handleStripeCheckout = async () => {
    if (!booking) return;
    setErrorMsg("");
    setProcessing(true);

    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";
    const payload = {
      ...(booking.bookingId ? { bookingId: booking.bookingId } : {}),
      equipmentId: booking.equipmentId,
      equipmentName: booking.equipmentName,
      ownerEmail: booking.ownerEmail || "",
      customerName: session?.user?.name || booking.customerName || "Customer",
      customerEmail: session?.user?.email || booking.customerEmail || "",
      startDate: booking.startDate,
      endDate: booking.endDate,
      requiredQuantity: Number(booking.requiredQuantity || 1),
      contactNumber: booking.contactNumber || "",
      deliveryAddress: booking.deliveryAddress || "",
      additionalNotes: booking.additionalNotes || "",
      rentalType: booking.rentalType || "Daily",
    };

    try {
      const res = await fetch(`${baseUrl}/api/payments/create-checkout-session`, {
        method: "POST",
        headers: await getAuthHeaders({ "Content-Type": "application/json" }),
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(
          errData?.message || "Failed to initialize Stripe Checkout session."
        );
      }

      const data = await res.json();
      if (data?.url) {
        window.location.href = data.url;
        return;
      }

      throw new Error("Stripe checkout URL was not returned by server.");
    } catch (err) {
      setErrorMsg(
        err?.message || "Could not start Stripe Checkout. Please try again."
      );
    } finally {
      setProcessing(false);
    }
  };

  if (isPending || !ready) {
    return (
      <section className="min-h-screen bg-slate-50 py-14">
        <div className="mx-auto max-w-4xl px-4">
          <div className="h-80 w-full animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </section>
    );
  }

  if (!booking) {
    return (
      <section className="flex min-h-[60vh] items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">
            No Pending Booking Found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Choose an equipment item and submit the booking form to continue to
            secure Stripe Checkout.
          </p>
          <Link
            href="/equipment"
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Browse Equipment</span>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-slate-50 py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/equipment"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-amber-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Equipment</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Booking & Delivery Summary */}
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <div className="border-b border-slate-100 pb-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                <CreditCard className="h-3.5 w-3.5" />
                Stripe Checkout
              </span>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
                Rental Booking Summary
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Review your rental details before completing secure payment via
                Stripe.
              </p>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex items-start justify-between gap-4">
                <span className="font-semibold text-slate-500">Equipment</span>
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
                  {formatDate(booking.startDate)} – {formatDate(booking.endDate)}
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

              {booking.additionalNotes && (
                <div className="flex items-start justify-between gap-4 border-t border-slate-200/70 pt-3">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    Notes
                  </span>
                  <span className="max-w-xs text-right text-xs text-slate-600">
                    {booking.additionalNotes}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Total Payable & Stripe Action */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Payment Breakdown
              </h2>

              <div className="mt-4 space-y-2.5 border-b border-slate-100 pb-4 text-sm text-slate-600">
                <div className="flex justify-between">
                  <span>Rental Type</span>
                  <span className="font-semibold text-slate-800">
                    {booking.rentalType || "Daily"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Booking Status</span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                    Pending Payment
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-sm font-bold text-slate-700">
                  Total Amount
                </span>
                <span className="text-3xl font-black text-slate-900">
                  ৳{Number(booking.totalAmount || 0).toLocaleString()}
                </span>
              </div>

              <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Payments are processed securely via Stripe. Upon completion,
                  your booking and transaction record are saved automatically.
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                disabled={processing}
                onClick={handleStripeCheckout}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                <span>
                  {processing
                    ? "Redirecting to Stripe..."
                    : "Pay with Stripe"}
                </span>
              </button>

              <Link
                href="/payment/cancel"
                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel Payment
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function PaymentCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">
          Loading checkout...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
