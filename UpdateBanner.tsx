import { useEffect, useState } from 'react';

// Bu dəyərləri GitHub quraşdırması (build-apk.yml) qurulma zamanı özü doldurur.
const CURRENT_BUILD = Number(import.meta.env.VITE_BUILD_NUMBER ?? 0) || 0;
const UPDATE_REPO = String(import.meta.env.VITE_UPDATE_REPO ?? '');

interface ReleaseAsset {
  name?: string;
  browser_download_url?: string;
}

interface ReleaseInfo {
  tag_name?: string;
  assets?: ReleaseAsset[];
}

export interface AvailableUpdate {
  build: number;
  url: string;
}

/** GitHub "latest release" cavabına baxıb, daha yeni versiya varsa onu qaytarır. */
export function pickUpdate(
  release: ReleaseInfo | null | undefined,
  currentBuild: number
): AvailableUpdate | null {
  if (!release || typeof release.tag_name !== 'string') return null;
  const match = /build-(\d+)/.exec(release.tag_name);
  if (!match) return null;
  const build = Number(match[1]);
  if (!Number.isFinite(build) || build <= currentBuild) return null;
  const apk = (release.assets ?? []).find(
    (a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk')
  );
  if (!apk || !apk.browser_download_url) return null;
  return { build, url: apk.browser_download_url };
}

export function UpdateBanner() {
  const [update, setUpdate] = useState<AvailableUpdate | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Hazırlıq rejimində (kompüterdə) və ya versiya nömrəsi yoxdursa yoxlama aparılmır.
    if (!UPDATE_REPO || CURRENT_BUILD <= 0) return;

    let cancelled = false;

    const check = async () => {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 10000);
      try {
        const res = await fetch(
          `https://api.github.com/repos/${UPDATE_REPO}/releases/latest`,
          { signal: controller.signal, headers: { Accept: 'application/vnd.github+json' } }
        );
        if (!res.ok) return;
        const data = (await res.json()) as ReleaseInfo;
        if (!cancelled) setUpdate(pickUpdate(data, CURRENT_BUILD));
      } catch {
        // İnternet yoxdursa səssiz keç.
      } finally {
        window.clearTimeout(timer);
      }
    };

    void check();

    const onVisible = () => {
      if (document.visibilityState === 'visible') void check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!update || dismissed) return null;

  return (
    <div
      className="fixed inset-x-0 top-0 z-[100] flex justify-center px-3"
      style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 8px)' }}
    >
      <div className="w-full max-w-[480px] flex items-center gap-3 rounded-2xl bg-[#1c1c1e] border border-white/15 px-4 py-3 shadow-lg">
        <div className="flex-1 text-sm text-white">Yeni versiya var</div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="text-sm text-white/60 px-2 py-1"
        >
          Sonra
        </button>
        <a
          href={update.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold bg-[#0a84ff] text-white rounded-full px-4 py-1.5"
        >
          Yüklə
        </a>
      </div>
    </div>
  );
}
