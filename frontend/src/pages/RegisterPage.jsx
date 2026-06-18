import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function RegisterPage() {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await register(email, password, name);
    setLoading(false);
    if (res.ok) {
      toast.success(`Welcome, ${res.user.name}`);
      navigate("/", { replace: true });
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid lg:grid-cols-2" data-testid="register-page">
      <div className="flex items-center justify-center px-6 py-16 order-2 lg:order-1">
        <form onSubmit={submit} className="w-full max-w-sm" data-testid="register-form">
          <Link to="/" className="overline text-zinc-500 hover:text-zinc-900">← Back to shop</Link>
          <h1 className="font-display text-4xl font-bold tracking-tight mt-6">Create account</h1>
          <p className="text-sm text-zinc-500 mt-2">Join Shopflow. A new kind of commerce experience.</p>

          <div className="mt-8 space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-wider">Full name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required className="mt-2 h-11 rounded-md" data-testid="register-name" />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-2 h-11 rounded-md" data-testid="register-email" />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="mt-2 h-11 rounded-md" data-testid="register-password" />
              <p className="text-xs text-zinc-400 mt-1">At least 6 characters.</p>
            </div>
          </div>

          <Button type="submit" disabled={loading} className="mt-6 w-full h-11 bg-zinc-900 hover:bg-zinc-800 rounded-md" data-testid="register-submit">
            {loading ? "Creating…" : "Create account"}
          </Button>

          <p className="text-xs text-zinc-500 mt-6 text-center">
            Already have one?{" "}
            <Link to="/login" className="text-zinc-900 underline" data-testid="goto-login">Sign in</Link>
          </p>
        </form>
      </div>
      <div className="hidden lg:block relative bg-zinc-900 order-1 lg:order-2 grain">
        <img src="https://images.pexels.com/photos/6612284/pexels-photo-6612284.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=900&w=900"
          alt="" className="absolute inset-0 w-full h-full object-cover opacity-90" />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <div className="overline text-zinc-300 mb-2">New here</div>
          <h2 className="font-display text-4xl font-bold leading-tight">Curated commerce,<br />delivered to your door.</h2>
        </div>
      </div>
    </div>
  );
}
