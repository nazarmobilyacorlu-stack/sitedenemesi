import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import App from './App.tsx'

window.addEventListener('error', (e) => {
  console.error('Global error:', e.error);
  const root = document.getElementById('root');
  if (root && root.innerHTML === '') {
    root.innerHTML = '<div style="padding:40px;text-align:center;color:#10b981;font-family:system-ui"><h1 style="font-size:24px;margin-bottom:8px">Bir hata oluştu</h1><p style="color:#9ca3af">Sayfa yüklenirken bir sorun oluştu. Lütfen sayfayı yenileyin.</p><button onclick="location.reload()" style="margin-top:16px;padding:8px 24px;background:#10b981;color:white;border:none;border-radius:8px;cursor:pointer;font-size:16px">Yenile</button></div>';
  }
});

try {
  createRoot(document.getElementById('root')!).render(
    <HelmetProvider>
      <App />
    </HelmetProvider>
  );
} catch (err) {
  console.error('React render error:', err);
  document.getElementById('root')!.innerHTML = '<div style="padding:40px;text-align:center;color:#10b981"><h1>Yükleme hatası</h1><button onclick="location.reload()" style="margin-top:16px;padding:8px 24px;background:#10b981;color:white;border:none;border-radius:8px;cursor:pointer">Yenile</button></div>';
}