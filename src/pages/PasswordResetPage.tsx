import { useState } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form';

function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="min-h-dvh flex items-center justify-center bg-slate-50 text-slate-900 px-4">
    <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <div className="flex items-center gap-3 mb-6"><ShieldCheck className="h-6 w-6 text-indigo-600" /><h1 className="text-xl font-bold tracking-tight">{title}</h1></div>
      {children}
    </div>
  </div>;
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/auth/password-reset/request', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error || 'Không thể gửi yêu cầu.'); return; }
      setSent(true);
    } catch {
      setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
    } finally { setLoading(false); }
  };

  return <AuthCard title="Quên mật khẩu">
    {sent ? <div role="status" className="space-y-4">
      <p className="text-sm text-slate-600">Nếu email được đăng ký, hướng dẫn đặt lại mật khẩu sẽ được gửi đến hộp thư của bạn.</p>
      <Button asChild variant="outline" className="w-full"><Link to="/login"><ArrowLeft className="h-4 w-4 mr-2" />Trở về đăng nhập</Link></Button>
    </div> : <>
      {error && <div role="alert" className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-100">{error}</div>}
      <p className="text-sm text-slate-600 mb-4">Nhập email đã đăng ký tài khoản quản trị. Nếu tìm thấy tài khoản, chúng tôi sẽ gửi liên kết đặt lại mật khẩu.</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="reset-email">Email</Label><Input id="reset-email" type="email" required value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" className="bg-slate-50" /></div>
        <Button type="submit" variant="primary" className="w-full" disabled={loading}>{loading ? 'Đang gửi...' : 'Gửi liên kết'}</Button>
      </form>
      <div className="mt-4 text-center"><Link to="/login" className="text-sm text-indigo-600 hover:text-indigo-700">Trở về đăng nhập</Link></div>
    </>}
  </AuthCard>;
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { token?: string };
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (password !== confirmation) { setError('Mật khẩu xác nhận không khớp.'); return; }
    if (!search.token) { setError('Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.'); return; }
    setLoading(true);
    try {
      const response = await fetch('/api/auth/password-reset/confirm', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: search.token, password }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error || 'Không thể cập nhật mật khẩu.'); return; }
      setComplete(true);
    } catch {
      setError('Không thể kết nối máy chủ. Vui lòng thử lại.');
    } finally { setLoading(false); }
  };

  if (complete) return <AuthCard title="Đã cập nhật mật khẩu">
    <p role="status" className="text-sm text-slate-600 mb-5">Mật khẩu của bạn đã được thay đổi. Hãy đăng nhập bằng mật khẩu mới.</p>
    <Button onClick={() => navigate({ to: '/login' })} variant="primary" className="w-full">Đăng nhập</Button>
  </AuthCard>;

  return <AuthCard title="Tạo mật khẩu mới">
    {error && <div role="alert" className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-100">{error}</div>}
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2"><Label htmlFor="new-password">Mật khẩu mới</Label><Input id="new-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} className="bg-slate-50" /><p className="text-xs text-slate-500">Ít nhất 8 ký tự.</p></div>
      <div className="space-y-2"><Label htmlFor="confirm-password">Nhập lại mật khẩu mới</Label><Input id="confirm-password" type="password" required minLength={8} autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} className="bg-slate-50" /></div>
      <Button type="submit" variant="primary" className="w-full" disabled={loading}>{loading ? 'Đang cập nhật...' : 'Đặt lại mật khẩu'}</Button>
    </form>
    <div className="mt-4 text-center"><Link to="/login" className="text-sm text-indigo-600 hover:text-indigo-700">Trở về đăng nhập</Link></div>
  </AuthCard>;
}
