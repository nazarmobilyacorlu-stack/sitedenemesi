import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, Lock, Mail, ShieldAlert } from 'lucide-react';
import { apiPost } from '../../lib/api';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await apiPost('/api/admin-auth', { email, password });
      if (data.token) {
        localStorage.setItem('admin_token', data.token);
        localStorage.setItem('admin_auth', JSON.stringify({ email: data.email, loggedIn: true }));
        navigate('/admin');
      } else {
        setError('Giriş yapılamadı');
      }
    } catch (err: any) {
      setError(err.message || 'E-posta veya şifre hatalı');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Store className="mx-auto text-emerald-400 mb-3" size={48} />
          <h1 className="text-3xl font-bold text-white">Admin Panel</h1>
          <p className="text-gray-400 mt-2">Yönetim paneline giriş yapın</p>
        </div>
        <form onSubmit={handleSubmit} className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
          {error && (
            <div className="bg-red-900/30 border border-red-800 text-red-400 px-4 py-2 rounded-lg text-sm flex items-center gap-2">
              <ShieldAlert size={16} /> {error}
            </div>
          )}
          <div>
            <label className="text-gray-300 text-sm font-medium mb-1 block">E-posta</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="admin@shopverse.com" autoComplete="email" className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
            </div>
          </div>
          <div>
            <label className="text-gray-300 text-sm font-medium mb-1 block">Şifre</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••" autoComplete="current-password" className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-600 text-white py-3 rounded-lg font-semibold transition-colors border-none cursor-pointer">
            {loading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>
        <p className="text-gray-500 text-xs text-center mt-4">Varsayılan: admin@shopverse.com / admin123</p>
      </div>
    </div>
  );
}