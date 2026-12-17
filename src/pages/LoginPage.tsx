import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { getToken, setToken, setUser, removeToken } from "@/lib/auth";
import { LogIn, LogOut, ShieldCheck, ArrowLeft } from "lucide-react";
import { Input, Label } from "@/components/ui/form";

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [user, setCurrentUser] = useState<{ id: number; email: string; role: string } | null>(null);
  const [checkingSession, setCheckingSession] = useState(Boolean(getToken()));

  useEffect(() => {
    const token = getToken();
    if (!token) {
      removeToken();
      setCheckingSession(false);
      return;
    }
    const controller = new AbortController();
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then(async response => {
      if (response.ok) {
        const data = await response.json();
        if (!controller.signal.aborted) {
          setUser(data.user);
          setCurrentUser(data.user);
        }
      } else if (!controller.signal.aborted && (response.status === 401 || response.status === 403)) {
        removeToken();
        setCurrentUser(null);
      }
    }).catch(() => {
      // Leave the login form available if session validation cannot connect.
    }).finally(() => {
      if (!controller.signal.aborted) setCheckingSession(false);
    });
    return () => controller.abort();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.api.auth.login.$post({
        json: { email: email.trim().toLowerCase(), password },
      });
      if (!res.ok) {
        const err = (await res.json()) as { error: string };
        setError(err.error || "Invalid email or password");
        setLoading(false);
        return;
      }
      const data = await res.json();
      setToken(data.token);
      setUser(data.user);
      setCurrentUser(data.user);
      navigate({ to: "/" });
    } catch {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.api.auth.logout.$post();
    } catch {
      // ignore
    }
    removeToken();
    setCurrentUser(null);
    setError("");
    navigate({ to: "/login" });
  };

  if (checkingSession) {
    return <div role="status" className="p-6 text-center text-sm text-slate-500">Đang kiểm tra đăng nhập…</div>;
  }

  if (user) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-slate-50 text-slate-900 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <ShieldCheck className="h-6 w-6 text-indigo-600" />
            <h1 className="text-xl font-bold tracking-tight leading-tight">
              Đã đăng nhập
            </h1>
          </div>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Bạn đang đăng nhập với tư vị quản trị viên:{" "}
            <span className="font-medium">{user.email}</span>
          </p>
          <div className="space-y-3">
            <Button
              onClick={handleLogout}
              variant="destructive"
              className="w-full"
            >
              <LogOut className="h-4 w-4 mr-2" /> Đăng xuất
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link to="/">
                <ArrowLeft className="h-4 w-4 mr-2" /> Trở về trang chủ
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-slate-50 text-slate-900 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <ShieldCheck className="h-6 w-6 text-indigo-600" />
          <h1 className="text-xl font-bold tracking-tight leading-tight">
            Đăng nhập Quản Trị
          </h1>
        </div>
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-100">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@htkv.vn"
              className="bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="login-password">Mật khẩu</Label>
              <Link to="/forgot-password" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
                Quên mật khẩu?
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={loading}
          >
            {loading ? "Đăng nhập..." : "Đăng nhập"}
          </Button>
        </form>
      </div>
    </div>
  );
}
