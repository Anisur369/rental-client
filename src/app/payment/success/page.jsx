"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getAuthHeaders } from "@/lib/getTokenFromClient";
import {
  CheckCircle2,
  Receipt,
  Calendar,
  CreditCard,
  ArrowRight,
  ShoppingBag,
  Package,
  AlertCircle,
  ArrowLeft,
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

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "";
  const isDemoPayment = sessionId.startsWith("demo_");

  const [record, setRecord] = useState(null);
  const [confirming, setConfirming] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    async function verifyAndSaveBooking() {
      if (!sessionId) {
        if (active) {
          setErrorMsg("Missing Stripe payment session reference.");
          setConfirming(false);
        }
        return;
      }

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";
      if (!baseUrl) {
        if (active) {
          setErrorMsg("API server URL is not configured.");
          setConfirming(false);
        }
        return;
      }

      try {
        const res = await fetch(`${baseUrl}/api/payments/confirm`, {
          method: "POST",
          headers: await getAuthHeaders({ "Content-Type": "application/json" }),
          credentials: "include",
          body: JSON.stringify({ sessionId }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data?.message || "Could not verify your Stripe payment session."
          );
        }

        const serverRecord = data?.data || data?.booking || data?.payment;
        if (!serverRecord) {
          throw new Error("Payment was not verified by the server.");
        }

        if (active) {
          setRecord({
            ...serverRecord,
            transactionId:
              serverRecord.transactionId || serverRecord.sessionId || sessionId,
            totalAmount: Number(
              serverRecord.totalAmount ?? serverRecord.amount ?? 0
            ),
            paymentStatus: serverRecord.paymentStatus || "Paid",
            bookingStatus: serverRecord.bookingStatus || "Confirmed",
          });
          setErrorMsg("");
          if (typeof window !== "undefined") {
            sessionStorage.removeItem("pending_rental_booking");
            sessionStorage.removeItem("last_payment_record");
          }
        }
      } catch (err) {
        if (active) {
          setErrorMsg(
            err?.message ||
              "We could not verify your payment. If you were charged, please check My Rentals."
          );
        }
      } finally {
        if (active) {
          setConfirming(false);
        }
      }
    }

    verifyAndSaveBooking();
    return () => {
      active = false;
    };
  }, [sessionId]);

  if (confirming) {
    return (
      <section className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.12),transparent_60%)]" />
        <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
          <h1 className="mt-5 text-xl font-extrabold text-slate-900">
            Verifying your payment...
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Please wait while we confirm your Stripe payment and update your
            booking.
          </p>
        </div>
      </section>
    );
  }

  if (errorMsg || !record) {
    return (
      <section className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(244,63,94,0.1),transparent_60%)]" />
        <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600 ring-8 ring-rose-50">
            <AlertCircle className="h-9 w-9" />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
            Payment Not Verified
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
            We could not confirm this payment
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {errorMsg ||
              "The payment session is invalid or has not been completed."}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/dashboard/my-rentals"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>View My Rentals</span>
            </Link>
            <Link
              href="/equipment"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Browse Equipment</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.12),transparent_60%)]" />

      <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        {/* Success Icon & Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 ring-8 ring-emerald-50">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
            <Receipt className="h-3.5 w-3.5" />
            {isDemoPayment ? "Demo Payment Completed" : "Payment Completed"}
          </span>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Rental Booking Confirmed!
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isDemoPayment
              ? "Your demo payment completed successfully, your booking is confirmed, and the transaction details were saved to MongoDB."
              : "Your Stripe payment succeeded, your booking status is updated, and your transaction details have been recorded."}
          </p>
        </div>

        {/* Transaction & Booking Details */}
        <div className="mt-6 space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-5 text-sm">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200/70 pb-3">
            <span className="font-semibold text-slate-500">
              Transaction / Session ID
            </span>
            <span className="max-w-[220px] truncate font-mono text-xs font-bold text-slate-900">
              {record.transactionId}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
              <Package className="h-4 w-4 text-amber-600" />
              Equipment
            </span>
            <span className="text-right font-bold text-slate-900">
              {record.equipmentName}
            </span>
          </div>

          {(record.startDate || record.endDate) && (
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
                <Calendar className="h-4 w-4 text-amber-600" />
                Rental Period
              </span>
              <span className="font-semibold text-slate-800">
                {formatDate(record.startDate)} – {formatDate(record.endDate)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-4">
            <span className="font-semibold text-slate-500">
              Booking Status
            </span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              {record.bookingStatus || "Confirmed"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-slate-200/70 pt-3">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
              <CreditCard className="h-4 w-4 text-amber-600" />
              Amount Paid
            </span>
            <span className="text-xl font-black text-slate-900">
              ৳{Number(record.totalAmount || 0).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/dashboard/my-rentals"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>View My Rentals</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            href="/equipment"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
          >
            Browse More
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">
          Confirming payment...
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
