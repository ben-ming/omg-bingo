// src/engine/AssetLoader.ts
//
// ============================================================
// 【离线资源预加载器】（单例）
//
// 需求：进入游戏前，先把图床（如 img.fastmirror.net）上的所有图片
//       （背景图 / 立绘）全部下载下来并缓存，之后游戏【完全离线运行】。
//
// 机制：
//   1. 开机加载画面调用 ensureLoaded()，自动收集 config 里的所有外链资源
//      （BACKGROUNDS_CONFIG 背景图 + SPRITES_CONFIG 立绘，未来新增自动带上），
//      去重后逐张下载。
//   2. 每张图下载后：存进 Cache Storage（断网刷新也能从缓存读），
//      同时转成 blob 本地地址（URL.createObjectURL）。
//   3. 之后游戏里所有 <img> 都通过 resolve(原URL) 换成本地地址 → 不再请求图床。
//
// 容错：某张图下载失败时【跳过不阻塞】，游戏回退显示原外链 URL / 默认渐变，
//       其余资源照常离线可用。
// ============================================================

import { BACKGROUNDS_CONFIG, SPRITES_CONFIG } from '../config';

const ASSET_CACHE = 'omg-bingo-assets-v1';

// 自动收集所有需要预下载的外链资源（去重）
function collectAssetUrls(): string[] {
  const urls = new Set<string>();
  // 背景图（config 里配的外链 URL）
  Object.values(BACKGROUNDS_CONFIG).forEach((u) => { if (u) urls.add(u); });
  // 立绘（config 里配的外链 URL，目前为空，以后加了立绘自动带上）
  Object.values(SPRITES_CONFIG).forEach((rec) => {
    Object.values(rec).forEach((u) => { if (u) urls.add(u); });
  });
  return [...urls];
}

class AssetLoader {
  // 原 URL → 本地 blob 地址
  private map = new Map<string, string>();
  private loaded = false;
  // 防并发：StrictMode 开发模式会触发两次 effect，保证只下载一次
  private inflight: Promise<boolean> | null = null;

  /**
   * 预下载全部资源（幂等）。
   * @param onProgress 每下载完一张回调一次（loaded, total, url）
   */
  ensureLoaded(onProgress?: (loaded: number, total: number, url: string) => void): Promise<boolean> {
    if (this.loaded) return Promise.resolve(true);
    if (this.inflight) return this.inflight;

    this.inflight = this.doLoad(onProgress);
    return this.inflight;
  }

  private async doLoad(onProgress?: (loaded: number, total: number, url: string) => void): Promise<boolean> {
    const urls = collectAssetUrls();
    const total = urls.length;
    let done = 0;

    for (const url of urls) {
      try {
        const local = await this.loadOne(url);
        if (local) this.map.set(url, local);
      } catch {
        // 单张失败不阻塞整体，游戏会回退到原外链 / 默认渐变
      }
      done += 1;
      onProgress?.(done, total, url);
    }

    this.loaded = true;
    return true;
  }

  // 下载单张：先查缓存 → 没有再联网下载并写入缓存 → 返回本地 blob 地址
  private async loadOne(url: string): Promise<string | null> {
    // ① 优先读浏览器缓存（第二次进入直接秒开，零联网）
    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(ASSET_CACHE);
        const cached = await cache.match(url);
        if (cached) {
          const blob = await cached.blob();
          return URL.createObjectURL(blob);
        }
      } catch { /* 缓存不可用则继续联网 */ }
    }

    // ② 联网下载（图床，CORS 图片一般允许跨域读取）
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
    const blob = await res.blob();

    // ③ 写入 Cache Storage，下次直接命中
    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(ASSET_CACHE);
        await cache.put(url, new Response(blob, {
          headers: { 'Content-Type': blob.type || 'image/jpeg' },
        }));
      } catch { /* 写缓存失败不影响本次使用 */ }
    }

    return URL.createObjectURL(blob);
  }

  /**
   * 把 config 里的原始外链 URL 换成已下载的本地地址。
   * 未预下载 / 下载失败的资源原样返回（回退原外链）。
   */
  resolve(url?: string): string | undefined {
    if (!url) return undefined;
    return this.map.get(url) ?? url;
  }

  /** 是否已全部加载完成 */
  isReady(): boolean {
    return this.loaded;
  }
}

// 全局单例：整个游戏共享同一份缓存映射
export const assetLoader = new AssetLoader();
