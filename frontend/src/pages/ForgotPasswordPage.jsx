import { useState } from "react";
import { Link } from "react-router-dom";
import { api, formatApiErrorDetail } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSubmitted(true);
      toast.success("If that email exists, we sent a reset link.");
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-16" data-testid="forgot-page">
      <div className="w-full max-w-sm">
        <Link to="/login" className="overline text-zinc-500 hover:text-zinc-900">← Back to sign in</Link>
        <h1 className="font-display text-4xl font-bold tracking-tight mt-6">Reset password</h1>
        <p className="text-sm text-zinc-500 mt-2">Enter the email tied to your account and we'll send a reset link.</p>

        {submitted ? (
          <div className="mt-8 border border-zinc-200 bg-white rounded-md p-5 text-sm">
            <div className="font-semibold mb-1">Check your inbox.</div>
            <p className="text-zinc-500">If an account exists for <span className="font-medium text-zinc-900">{email}</span>, the link will arrive shortly. For this demo, the reset link is printed to the server console — admins can also fetch it from the API.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4" data-testid="forgot-form">
            <div>
              <Label className="text-xs uppercase tracking-wider">Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-2 h-11 rounded-md" data-testid="forgot-email" />
            </div>
            <Button type="submit" disabled={loading} className="w-full h-11 bg-zinc-900 hover:bg-zinc-800 rounded-md" data-testid="forgot-submit">
              {loading ? "Sending…" : "Send reset link"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
