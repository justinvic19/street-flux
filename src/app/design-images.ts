import { validateCatalogue } from '../catalogue';
import type { CheckedDesignImage } from '../catalogue';

/** Hash the exact bytes Vite packaged inline, without requesting an image. */
async function checkPackagedDesignImage(src: string): Promise<CheckedDesignImage | undefined> {
  const encoded = /^data:image\/(?:png|jpeg|webp|avif);base64,([A-Za-z0-9+/]+={0,2})$/.exec(src)?.[1];
  if (!encoded || !globalThis.crypto?.subtle) return undefined;
  try {
    const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    return { sha256, src };
  } catch {
    return undefined;
  }
}

/** Validate against explicitly registered, locally packaged images. */
export async function validatePackagedCatalogue(input: unknown, images: ReadonlyMap<string, string>) {
  const checkedImages = new Map<string, CheckedDesignImage>();
  await Promise.all(Array.from(images, async ([path, src]) => {
    const checked = await checkPackagedDesignImage(src);
    if (checked) checkedImages.set(path, checked);
  }));
  return validateCatalogue(input, checkedImages);
}
