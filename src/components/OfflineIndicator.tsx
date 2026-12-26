import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 right-4 z-40 mx-auto flex max-w-md items-center gap-2.5 rounded-xl border border-amber-500/40 bg-[#1c1917]/95 px-4 py-2.5 text-xs font-medium text-amber-200 shadow-xl backdrop-blur-md md:bottom-5 md:right-auto md:w-auto animate-pop-in"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
      <span>Оффлайн-режим — тренажёр и история работают из кеша</span>
    </div>
  );
}
