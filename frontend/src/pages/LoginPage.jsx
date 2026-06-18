import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (res.ok) {
      toast.success(`Welcome back, ${res.user.name}`);
      navigate(["admin", "superadmin", "manager"].includes(res.user.role) ? "/admin" : from, { replace: true });
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid lg:grid-cols-2" data-testid="login-page">
      <div className="hidden lg:block relative bg-zinc-900 grain">
        <img src="https://images.pexels.com/photos/14973938/pexels-photo-14973938.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=900&w=900"
          alt="" className="absolute inset-0 w-full h-full object-cover opacity-90" />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <div className="overline text-zinc-300 mb-2">Welcome back</div>
          <h2 className="font-display text-4xl font-bold leading-tight">Continue your journey<br />with Shopflow.</h2>
        </div>
      </div>
      <div className="flex items-center justify-center px-6 py-16">
        <form onSubmit={submit} className="w-full max-w-sm" data-testid="login-form">
          <Link to="/" className="overline text-zinc-500 hover:text-zinc-900">← Back to shop</Link>
          <h1 className="font-display text-4xl font-bold tracking-tight mt-6">Sign in</h1>
          <p className="text-sm text-zinc-500 mt-2">Welcome back. Enter your credentials to continue.</p>

          <div className="mt-8 space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-wider">Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" required className="mt-2 h-11 rounded-md" data-testid="login-email" />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required className="mt-2 h-11 rounded-md" data-testid="login-password" />
            </div>
          </div>

          <Button type="submit" disabled={loading} className="mt-6 w-full h-11 bg-zinc-900 hover:bg-zinc-800 rounded-md" data-testid="login-submit">
            {loading ? "Signing in…" : "Sign in"}
          </Button>

          <div className="mt-4 text-xs text-center">
            <Link to="/forgot-password" className="text-zinc-500 hover:text-zinc-900 underline-offset-4 hover:underline" data-testid="goto-forgot">Forgot your password?</Link>
          </div>

          <p className="text-xs text-zinc-500 mt-6 text-center">
            Don't have an account?{" "}
            <Link to="/register" className="text-zinc-900 underline" data-testid="goto-register">Create one</Link>
          </p>

          <div className="mt-10 border-t border-zinc-200 pt-6 text-xs text-zinc-500 space-y-1">
            <div className="overline text-zinc-400 mb-2">Demo credentials</div>
            <div><span className="text-zinc-700 font-medium">Admin:</span> admin@shopflow.com / Admin@123</div>
            <div><span className="text-zinc-700 font-medium">User:</span> user@shopflow.com / User@123</div>
          </div>
        </form>
      </div>
    </div>
  );
}
