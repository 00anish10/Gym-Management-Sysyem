"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function CallbackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const pidx = searchParams.get("pidx");
    const statusParam = searchParams.get("status");

    if (!pidx) {
      setStatus("error");
      setMessage("No transaction reference found");
      return;
    }

    if (statusParam === "canceled" || statusParam === "cancelled") {
      setStatus("error");
      setMessage("Payment was cancelled");
      return;
    }

    const verifyPayment = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setStatus("error");
        setMessage("Session expired — please log in again");
        return;
      }

      try {
        const res = await fetch("/api/payments/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ pidx }),
        });

        const data = await res.json();

        if (res.ok && data.success) {
          setStatus("success");
          setMessage(`Payment confirmed! ${data.plan} subscription active until ${data.end_date}.`);
          setTimeout(() => router.push("/dashboard"), 3000);
        } else {
          setStatus("error");
          setMessage(data.error || "Verification failed — please contact support");
        }
      } catch {
        setStatus("error");
        setMessage("Could not reach verification service");
      }
    };

    verifyPayment();
  }, [searchParams, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50">
      <div className="bg-white rounded-2xl border p-8 max-w-md w-full mx-4 text-center">
        {status === "verifying" && (
          <>
            <div className="text-4xl mb-4 animate-pulse">⏳</div>
            <h1 className="text-xl font-bold mb-2">Verifying Payment</h1>
            <p className="text-zinc-500">Please wait while we confirm your transaction...</p>
          </>
        )}
        {status === "success" && (
          <>
            <div className="text-4xl mb-4">✅</div>
            <h1 className="text-xl font-bold mb-2 text-green-600">Payment Successful!</h1>
            <p className="text-zinc-600 mb-4">{message}</p>
            <p className="text-sm text-zinc-400">Redirecting to dashboard...</p>
          </>
        )}
        {status === "error" && (
          <>
            <div className="text-4xl mb-4">❌</div>
            <h1 className="text-xl font-bold mb-2 text-red-600">Payment Issue</h1>
            <p className="text-zinc-600 mb-6">{message}</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => router.push("/subscriptions")}
                className="px-4 py-2 bg-primary text-white rounded-lg text-sm"
              >
                Try Again
              </button>
              <button
                onClick={() => router.push("/dashboard")}
                className="px-4 py-2 border rounded-lg text-sm"
              >
                Go to Dashboard
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="text-zinc-400">Loading...</div>
      </div>
    }>
      <CallbackContent />
    </Suspense>
  );
}
