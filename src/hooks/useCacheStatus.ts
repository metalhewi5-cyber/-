import {useCallback, useEffect, useState} from 'react';

export interface CacheInfo {
  supported: boolean;
  swActive: boolean;
  cachedFilesCount: number;
  cacheNames: string[];
  updateAvailable: boolean;
  checking: boolean;
  lastChecked: number | null;
}

export function useCacheStatus() {
  const [info, setInfo] = useState<CacheInfo>({
    supported: typeof window !== 'undefined' && 'caches' in window && 'serviceWorker' in navigator,
    swActive: false,
    cachedFilesCount: 0,
    cacheNames: [],
    updateAvailable: false,
    checking: false,
    lastChecked: null,
  });

  const inspect = useCallback(async () => {
    if (typeof window === 'undefined' || !('caches' in window) || !('serviceWorker' in navigator)) {
      return;
    }

    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const cacheKeys = await window.caches.keys();
      let count = 0;
      for (const key of cacheKeys) {
        const cache = await window.caches.open(key);
        const requests = await cache.keys();
        count += requests.length;
      }

      setInfo((prev) => ({
        ...prev,
        supported: true,
        swActive: Boolean(reg?.active),
        cachedFilesCount: count,
        cacheNames: cacheKeys,
        updateAvailable: Boolean(reg?.waiting),
        lastChecked: Date.now(),
      }));
    } catch {
      // Ignore cache API errors in restricted browser contexts
    }
  }, []);

  useEffect(() => {
    inspect();
    const timer = window.setTimeout(inspect, 1500);
    const onControllerChange = () => {
      inspect();
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    }
    return () => {
      window.clearTimeout(timer);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      }
    };
  }, [inspect]);

  const checkForUpdate = useCallback(async () => {
    if (!('serviceWorker' in navigator)) return;
    setInfo((prev) => ({...prev, checking: true}));
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update();
      }
      await inspect();
    } finally {
      setInfo((prev) => ({...prev, checking: false}));
    }
  }, [inspect]);

  const resetCacheAndReload = useCallback(async () => {
    try {
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } finally {
      window.location.reload();
    }
  }, []);

  return {
    info,
    inspect,
    checkForUpdate,
    resetCacheAndReload,
  };
}
