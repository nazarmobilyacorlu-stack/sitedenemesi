import { useEffect } from 'react';
import { useSettings } from '../contexts/SettingsContext';

export default function ThemeStyle() {
  const { settings } = useSettings();

  useEffect(() => {
    const root = document.documentElement;
    const primary = settings.theme_primary_color || '#10b981';
    const secondary = settings.theme_secondary_color || '#6366f1';
    const bg = settings.theme_bg_color || '#030712';

    root.style.setProperty('--color-primary', primary);
    root.style.setProperty('--color-secondary', secondary);
    root.style.setProperty('--color-bg', bg);

    // Generate color variants
    const toRgb = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return `${r} ${g} ${b}`;
    };

    root.style.setProperty('--color-primary-rgb', toRgb(primary));
    root.style.setProperty('--color-secondary-rgb', toRgb(secondary));
    root.style.setProperty('--color-bg-rgb', toRgb(bg));
  }, [settings.theme_primary_color, settings.theme_secondary_color, settings.theme_bg_color]);

  return null;
}