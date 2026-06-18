import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { api, formatApiErrorDetail } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(params.get("token") || "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      toast.success("Password reset. Please sign in.");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-16" data-testid="reset-page">
      <div className="w-full max-w-sm">
        <Link to="/login" className="overline text-zinc-500 hover:text-zinc-900">← Back to sign in</Link>
        <h1 className="font-display text-4xl font-bold tracking-tight mt-6">Set new password</h1>
        <p className="text-sm text-zinc-500 mt-2">Paste your reset token and choose a new password.</p>

        <form onSubmit={submit} className="mt-8 space-y-4" data-testid="reset-form">
          <div>
            <Label className="text-xs uppercase tracking-wider">Reset token</Label>
            <Input value={token} onChange={(e) => setToken(e.target.value)} required className="mt-2 h-11 rounded-md font-mono-tab text-xs" data-testid="reset-token" />
          </div>
          <div>
            <Label className="text-xs uppercase tracking-wider">New password</Label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="mt-2 h-11 rounded-md" data-testid="reset-password" />
          </div>
          <div>
            <Label className="text-xs uppercase tracking-wider">Confirm</Label>
            <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={6} className="mt-2 h-11 rounded-md" data-testid="reset-confirm" />
          </div>
          <Button type="submit" disabled={loading} className="w-full h-11 bg-zinc-900 hover:bg-zinc-800 rounded-md" data-testid="reset-submit">
            {loading ? "Updating…" : "Update password"}
          </Button>
        </form>
      </div>
    </div>
  );
}
