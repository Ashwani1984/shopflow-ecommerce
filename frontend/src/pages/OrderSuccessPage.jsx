import { useEffect, useRef, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { api, money } from "@/lib/api";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/context/CartContext";

export default function OrderSuccessPage() {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const [status, setStatus] = useState("polling"); // polling | paid | failed | expired
  const [data, setData] = useState(null);
  const navigate = useNavigate();
  const { refreshCart } = useCart();
  const attempts = useRef(0);

  useEffect(() => {
    if (!sessionId) { setStatus("failed"); return; }
    let active = true;

    const poll = async () => {
      if (!active) return;
      try {
        const { data: res } = await api.get(`/checkout/status/${sessionId}`);
        if (!active) return;
        setData(res);
        if (res.payment_status === "paid") {
          setStatus("paid");
          refreshCart();
          return;
        }
        if (res.status === "expired") {
          setStatus("expired");
          return;
        }
        attempts.current += 1;
        if (attempts.current >= 12) {
          setStatus("timeout");
          return;
        }
        setTimeout(poll, 2000);
      } catch (e) {
        setStatus("failed");
      }
    };
    poll();
    return () => { active = false; };
  }, [sessionId, refreshCart]);

  return (
    <div className="max-w-xl mx-auto px-6 py-20 text-center" data-testid="order-success-page">
      {status === "polling" && (
        <>
          <Loader2 className="w-10 h-10 mx-auto animate-spin text-zinc-400" />
          <h1 className="font-display text-3xl font-bold mt-6">Confirming your payment…</h1>
          <p className="text-sm text-zinc-500 mt-2">Hold tight — this usually takes a few seconds.</p>
        </>
      )}
      {status === "paid" && (
        <>
          <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500" data-testid="order-success-icon" />
          <h1 className="font-display text-4xl font-bold mt-6">Thank you for your order!</h1>
          {data?.order && (
            <p className="text-sm text-zinc-500 mt-3">
              Tracking code <span className="font-mono-tab text-zinc-900 font-semibold">{data.order.tracking_code}</span>
              {" · "}Total <span className="font-mono-tab text-zinc-900 font-semibold">{money(data.order.total)}</span>
            </p>
          )}
          <div className="mt-8 flex items-center justify-center gap-3">
            {data?.order && (
              <Button onClick={() => navigate(`/orders/${data.order.id}`)} className="bg-zinc-900 hover:bg-zinc-800 rounded-md h-11 px-6" data-testid="success-view-order">
                View order
              </Button>
            )}
            <Link to="/shop"><Button variant="outline" className="rounded-md h-11 px-6 border-zinc-300">Continue shopping</Button></Link>
          </div>
        </>
      )}
      {(status === "failed" || status === "expired" || status === "timeout") && (
        <>
          <XCircle className="w-12 h-12 mx-auto text-red-500" />
          <h1 className="font-display text-3xl font-bold mt-6">Payment {status === "expired" ? "expired" : status === "timeout" ? "still processing" : "failed"}</h1>
          <p className="text-sm text-zinc-500 mt-2">
            {status === "timeout"
              ? "We're still waiting on Stripe — your order will appear in your account when payment confirms."
              : "No charge has been made. You can try again from the checkout page."}
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link to="/cart"><Button className="bg-zinc-900 hover:bg-zinc-800 rounded-md h-11 px-6">Back to cart</Button></Link>
            <Link to="/orders"><Button variant="outline" className="rounded-md h-11 px-6 border-zinc-300">View orders</Button></Link>
          </div>
        </>
      )}
    </div>
  );
}
