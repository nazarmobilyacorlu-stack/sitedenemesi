import { useState, useEffect, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';

interface ImageLightboxProps {
  images: { url: string; alt: string }[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
}

export default function ImageLightbox({ images, initialIndex = 0, isOpen, onClose }: ImageLightboxProps) {
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number; px: number; py: number } | null>(null);

  useEffect(() => {
    setIndex(initialIndex);
    setZoomed(false);
    setPosition({ x: 0, y: 0 });
  }, [initialIndex, isOpen]);

  const goNext = useCallback(() => {
    setIndex(prev => (prev + 1) % images.length);
    setZoomed(false);
    setPosition({ x: 0, y: 0 });
  }, [images.length]);

  const goPrev = useCallback(() => {
    setIndex(prev => (prev - 1 + images.length) % images.length);
    setZoomed(false);
    setPosition({ x: 0, y: 0 });
  }, [images.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose, goNext, goPrev]);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.deltaY < 0) {
      setZoomed(true);
    } else {
      if (zoomed) {
        setZoomed(false);
        setPosition({ x: 0, y: 0 });
      }
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!zoomed) return;
    e.preventDefault();
    setDragStart({ x: e.clientX, y: e.clientY, px: position.x, py: position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragStart) return;
    setPosition({
      x: dragStart.px + (e.clientX - dragStart.x),
      y: dragStart.py + (e.clientY - dragStart.y),
    });
  };

  const handleMouseUp = () => {
    setDragStart(null);
  };

  // Touch support
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    if (zoomed) {
      const t = e.touches[0];
      setDragStart({ x: t.clientX, y: t.clientY, px: position.x, py: position.y });
    } else {
      setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (zoomed && dragStart) {
      const t = e.touches[0];
      setPosition({
        x: dragStart.px + (t.clientX - dragStart.x),
        y: dragStart.py + (t.clientY - dragStart.y),
      });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (dragStart) {
      setDragStart(null);
      return;
    }
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    if (Math.abs(dx) > 50) {
      if (dx < 0) goNext();
      else goPrev();
    }
    setTouchStart(null);
  };

  if (!isOpen || images.length === 0) return null;

  const current = images[index];

  return (
    <div className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center" onClick={onClose}>
      {/* Close */}
      <button onClick={onClose} className="absolute top-4 right-4 z-10 bg-white/10 hover:bg-white/20 text-white p-2 rounded-full transition-colors border-none cursor-pointer">
        <X size={24} />
      </button>

      {/* Counter */}
      <div className="absolute top-4 left-4 z-10 bg-white/10 text-white px-3 py-1.5 rounded-full text-sm font-medium">
        {index + 1} / {images.length}
      </div>

      {/* Zoom hint */}
      {!zoomed && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-10 bg-white/10 text-white/70 px-4 py-2 rounded-full text-xs flex items-center gap-2 pointer-events-none">
          <ZoomIn size={14} /> Tıklayarak yakınlaştır · Kaydırarak gezin
        </div>
      )}

      {/* Navigation arrows */}
      {images.length > 1 && (
        <>
          <button onClick={(e) => { e.stopPropagation(); goPrev(); }} className="absolute left-3 top-1/2 -translate-y-1/2 z-10 bg-white/10 hover:bg-white/20 text-white p-3 rounded-full transition-colors border-none cursor-pointer">
            <ChevronLeft size={28} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); goNext(); }} className="absolute right-3 top-1/2 -translate-y-1/2 z-10 bg-white/10 hover:bg-white/20 text-white p-3 rounded-full transition-colors border-none cursor-pointer">
            <ChevronRight size={28} />
          </button>
        </>
      )}

      {/* Image */}
      <div
        className="flex items-center justify-center w-full h-full p-4 md:p-12"
        onClick={(e) => e.stopPropagation()}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ cursor: zoomed ? (dragStart ? 'grabbing' : 'grab') : 'zoom-in' }}
      >
        <img
          src={current.url}
          alt={current.alt}
          onClick={() => {
            if (!zoomed) { setZoomed(true); }
            else { setZoomed(false); setPosition({ x: 0, y: 0 }); }
          }}
          draggable={false}
          className="max-w-full max-h-full select-none transition-transform duration-200 rounded-lg"
          style={{
            transform: zoomed
              ? `scale(2.5) translate(${position.x / 2.5}px, ${position.y / 2.5}px)`
              : 'scale(1)',
            objectFit: 'contain',
          }}
        />
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 p-2 bg-black/50 rounded-xl max-w-[90vw] overflow-x-auto" onClick={(e) => e.stopPropagation()}>
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => { setIndex(i); setZoomed(false); setPosition({ x: 0, y: 0 }); }}
              className={`flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden border-2 transition-all cursor-pointer p-0 ${i === index ? 'border-emerald-400 opacity-100' : 'border-transparent opacity-50 hover:opacity-80'}`}
            >
              <img src={img.url} alt={img.alt} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}