// All data fetching goes through API routes (server-side, uses service role key)
// Admin operations include JWT token for authentication

function getAdminToken(): string | null {
  try {
    return localStorage.getItem('admin_token');
  } catch {
    return null;
  }
}

function authHeaders(): Record<string, string> {
  const token = getAdminToken();
  if (token) return { 'Authorization': `Bearer ${token}` };
  return {};
}

export async function fetchProducts(filters: Record<string, any> = {}) {
  const params = new URLSearchParams();
  if (filters.id) params.set('id', filters.id);
  if (filters.slug) params.set('slug', filters.slug);
  if (filters.category_id) params.set('category_id', filters.category_id);
  if (filters.is_featured !== undefined) params.set('is_featured', String(filters.is_featured));
  if (filters.is_active !== undefined) params.set('is_active', String(filters.is_active));
  if (filters.search) params.set('search', filters.search);

  const qs = params.toString();
  const headers: Record<string, string> = { ...authHeaders() };
  const res = await fetch(`/api/products${qs ? '?' + qs : ''}`, { headers });
  if (!res.ok) { console.error('fetchProducts error:', res.status); return []; }
  const data = await res.json();
  return data || [];
}

export async function fetchCategories() {
  const res = await fetch('/api/categories');
  if (!res.ok) { console.error('fetchCategories error:', res.status); return []; }
  const data = await res.json();
  return data || [];
}

export async function fetchBanners() {
  const res = await fetch('/api/banners');
  if (!res.ok) { console.error('fetchBanners error:', res.status); return []; }
  const data = await res.json();
  return data || [];
}

export async function fetchOrders() {
  const res = await fetch('/api/orders', { headers: { ...authHeaders() } });
  if (!res.ok) {
    if (res.status === 401) { logoutAdmin(); return []; }
    console.error('fetchOrders error:', res.status); return [];
  }
  const data = await res.json();
  return data || [];
}

export async function fetchOrderById(id: number) {
  const res = await fetch(`/api/orders?id=${id}`, { headers: { ...authHeaders() } });
  if (!res.ok) {
    if (res.status === 401) { logoutAdmin(); return null; }
    console.error('fetchOrderById error:', res.status); return null;
  }
  const data = await res.json();
  return data || null;
}

export async function fetchPages() {
  const res = await fetch('/api/pages', { headers: { ...authHeaders() } });
  if (!res.ok) {
    if (res.status === 401) { logoutAdmin(); return []; }
    console.error('fetchPages error:', res.status); return [];
  }
  const data = await res.json();
  return data || [];
}

export async function fetchPageBySlug(slug: string) {
  const res = await fetch(`/api/pages?slug=${slug}`);
  if (!res.ok) { console.error('fetchPageBySlug error:', res.status); return null; }
  const data = await res.json();
  return data || null;
}

export async function fetchSettings() {
  const res = await fetch('/api/settings', { headers: { ...authHeaders() } });
  if (!res.ok) { console.error('fetchSettings error:', res.status); return {}; }
  const data = await res.json();
  return data || {};
}

export async function apiPost(url: string, body: any) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...authHeaders() };
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    if (res.status === 401) { logoutAdmin(); throw new Error('Oturum süresi doldu. Lütfen tekrar giriş yapın.'); }
    const err = await res.json().catch(() => ({ error: `API error: ${res.status}` }));
    throw new Error(err.error || `API error: ${res.status}`);
  }
  return res.json();
}

export async function apiPut(url: string, body: any) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...authHeaders() };
  const res = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    if (res.status === 401) { logoutAdmin(); throw new Error('Oturum süresi doldu. Lütfen tekrar giriş yapın.'); }
    const err = await res.json().catch(() => ({ error: `API error: ${res.status}` }));
    throw new Error(err.error || `API error: ${res.status}`);
  }
  return res.json();
}

export async function apiDelete(url: string, body: any) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...authHeaders() };
  const res = await fetch(url, {
    method: 'DELETE',
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    if (res.status === 401) { logoutAdmin(); throw new Error('Oturum süresi doldu. Lütfen tekrar giriş yapın.'); }
    const err = await res.json().catch(() => ({ error: `API error: ${res.status}` }));
    throw new Error(err.error || `API error: ${res.status}`);
  }
  return res.json();
}

export async function uploadImage(file: File): Promise<string> {
  const reader = new FileReader();
  return new Promise((resolve, reject) => {
    reader.onload = async () => {
      const base64 = (reader.result as string).split(',')[1];
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json', ...authHeaders() };
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers,
          body: JSON.stringify({ fileName: file.name, fileBase64: base64, contentType: file.type }),
        });
        if (res.status === 401) { logoutAdmin(); reject(new Error('Oturum süresi doldu')); return; }
        if (res.ok) {
          const { url } = await res.json();
          resolve(url);
        } else {
          reject(new Error('Upload failed'));
        }
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function logoutAdmin() {
  localStorage.removeItem('admin_token');
  localStorage.removeItem('admin_auth');
  window.location.href = '/admin/login';
}

export function isAdminLoggedIn(): boolean {
  const token = getAdminToken();
  if (!token) return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1]));
    if (payload.exp && payload.exp < Date.now()) {
      logoutAdmin();
      return false;
    }
    return payload.role === 'admin';
  } catch {
    return false;
  }
}