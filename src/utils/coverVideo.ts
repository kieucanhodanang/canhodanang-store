/** Only public HTTPS YouTube URLs and direct playable video files. */
export function parseCoverVideo(raw?: string | null) {
  try {
    const u = new URL(String(raw || '').trim());
    if (u.protocol !== 'https:') return null;
    const host = u.hostname.toLowerCase();
    const id = host === 'youtu.be' ? u.pathname.split('/').filter(Boolean)[0] :
      ['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'].includes(host)
        ? (u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/)?.[1]) : null;
    if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
      return { kind: 'youtube' as const, id, src: 'https://www.youtube-nocookie.com/embed/' + id, thumbnail: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' };
    }
    if (/\.(mp4|webm)$/i.test(u.pathname)) return { kind: 'file' as const, src: u.href, thumbnail: undefined };
  } catch {}
  return null;
}

/** Keep source uploads intact; derive card and social image at content-load time. */
export function withVideoCover<T extends { contentVideoUrl?: string | null; image?: string | null; imageAlt?: string | null; ogImage?: string | null; title: string }>(data: T) {
  const video = parseCoverVideo(data.contentVideoUrl);
  if (video?.kind !== 'youtube') return { ...data, originalCoverImage: data.image, originalCoverAlt: data.imageAlt, image: data.image || '/images/property-placeholder.svg' };
  return { ...data, originalCoverImage: data.image, originalCoverAlt: data.imageAlt, image: video.thumbnail, imageAlt: data.imageAlt?.trim() || 'Video: ' + data.title, ogImage: video.thumbnail };
}
