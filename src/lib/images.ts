/**
 * 照片處理規則與檢查（委託人 2026-10-19）：之後放進 repo 的照片要去除 EXIF（尤其 GPS），寬度上限 2000px，輸出 webp。
 * 純函式（Buffer 進、結果出），不依賴 Astro 或第三方套件；tests/images.test.ts 用手工拼的假檔案驗證，scripts/check-head.ts 掃 build 出來的 dist。
 *
 * 處理流程（不裝新套件）：
 *   - 照片放在 src/assets/photos/；作品檔的 photos[].src 用相對路徑引用（Astro 的 image()）。
 *   - 頁面用 Astro 內建的 <Image>（src/components/StoryShot.astro）：sharp 輸出時不帶任何中繼資料（EXIF、GPS、XMP 都不會進輸出檔），
 *     寬度由 PHOTO.widths 決定（最大 PHOTO.maxWidth），格式 webp。
 *   - 檢查兩道：（1）repo 裡的原檔本身不能帶 EXIF／GPS、寬度 ≤2000px（tests/images.test.ts 掃 src/assets 與 src/content，原檔進 git 之前就要處理乾淨）；
 *     （2）build 後 dist 裡的圖檔不能有 EXIF／XMP／GPS、寬度 ≤2000px、照片一律是 webp（scripts/check-head.ts 的 E-IMG-01）。
 * 去掉 EXIF 的做法（給委託人）：用相片軟體「匯出」時勾選移除位置資訊與中繼資料；或把檔案丟給 build 以外的工具（例如 macOS 預覽「匯出」不勾選保留 EXIF）。
 */

export const PHOTO = {
  /** 輸出寬度上限（px） */
  maxWidth: 2000,
  /** 輸出格式 */
  format: 'webp',
  /** srcset 的寬度（最大不超過 maxWidth；原圖比較窄時，Astro 只輸出不大於原圖的寬度） */
  widths: [640, 1000, 1600, 2000],
  quality: 80,
} as const;

/** 人像照片（PhotoSlot 的 portrait：首頁封面、關於我）的 srcset 寬度（D-C229）。
 *  顯示寬度：桌面封面 360px、關於我 260px、手機封面拍立得約 130px（375 寬）。PHOTO.widths 最小 640，手機 2 倍螢幕也拿 640；
 *  補 320、480 讓手機拿到符合顯示大小的版本，720 給桌面 2 倍螢幕（360 × 2），1000 給 3 倍螢幕與放大 */
export const PORTRAIT_WIDTHS = [320, 480, 720, 1000] as const;

export type ImageKind = 'jpeg' | 'png' | 'webp' | 'gif' | 'avif' | 'heic' | 'tiff' | 'svg' | 'unknown';

export function kindOf(b: Buffer): ImageKind {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (b.length >= 6 && /^GIF8[79]a$/.test(b.toString('ascii', 0, 6))) return 'gif';
  if (b.length >= 12 && b.toString('ascii', 4, 8) === 'ftyp') return /avif|avis/.test(b.toString('ascii', 8, 12)) ? 'avif' : 'heic';
  if (b.length >= 4 && (b.subarray(0, 4).equals(Buffer.from([0x49, 0x49, 0x2a, 0x00])) || b.subarray(0, 4).equals(Buffer.from([0x4d, 0x4d, 0x00, 0x2a])))) return 'tiff';
  if (b.subarray(0, 512).toString('utf8').includes('<svg')) return 'svg';
  return 'unknown';
}

/** 圖檔裡帶的中繼資料種類：exif（含 GPS 的來源）、xmp、iptc、gps（EXIF 裡的 GPS IFD）。沒有就是空陣列 */
export function metadataOf(b: Buffer): string[] {
  const found = new Set<string>();
  const kind = kindOf(b);
  if (kind === 'jpeg') {
    // 逐一走過 marker 區段（SOI 之後；到 SOS 為止）
    let i = 2;
    while (i + 4 <= b.length && b[i] === 0xff) {
      const marker = b[i + 1];
      if (marker === 0xda || marker === 0xd9) break;
      const len = b.readUInt16BE(i + 2);
      const seg = b.subarray(i + 4, i + 2 + len);
      if (marker === 0xe1) {
        if (seg.toString('latin1', 0, 6) === 'Exif\0\0') {
          found.add('exif');
          if (hasGpsIfd(seg.subarray(6))) found.add('gps');
        } else if (seg.toString('latin1', 0, 28).startsWith('http://ns.adobe.com/xap/1.0/')) found.add('xmp');
      }
      if (marker === 0xed && seg.toString('latin1', 0, 14) === 'Photoshop 3.0\0') found.add('iptc');
      i += 2 + len;
    }
  } else if (kind === 'png') {
    let i = 8;
    while (i + 12 <= b.length) {
      const len = b.readUInt32BE(i);
      const type = b.toString('ascii', i + 4, i + 8);
      if (type === 'eXIf') {
        found.add('exif');
        if (hasGpsIfd(b.subarray(i + 8, i + 8 + len))) found.add('gps');
      }
      if (type === 'iTXt' && b.toString('latin1', i + 8, i + 8 + 17) === 'XML:com.adobe.xmp') found.add('xmp');
      if (type === 'IEND') break;
      i += 12 + len;
    }
  } else if (kind === 'webp') {
    let i = 12;
    while (i + 8 <= b.length) {
      const type = b.toString('ascii', i, i + 4);
      const len = b.readUInt32LE(i + 4);
      if (type === 'EXIF') {
        found.add('exif');
        const data = b.subarray(i + 8, i + 8 + len);
        if (hasGpsIfd(data.toString('latin1', 0, 6) === 'Exif\0\0' ? data.subarray(6) : data)) found.add('gps');
      }
      if (type === 'XMP ') found.add('xmp');
      i += 8 + len + (len % 2);
    }
  } else if (kind === 'heic' || kind === 'avif' || kind === 'tiff') {
    // 這些格式不在處理範圍內（Astro 輸出 webp）；一律視為可能帶中繼資料，要求先轉成 jpeg／png／webp 並去掉 EXIF
    found.add('exif');
  }
  return [...found];
}

/** TIFF 結構（EXIF 的本體）的 IFD0 裡有沒有 GPS 指標（tag 0x8825） */
function hasGpsIfd(tiff: Buffer): boolean {
  if (tiff.length < 8) return false;
  const le = tiff.toString('ascii', 0, 2) === 'II';
  const u16 = (o: number) => (le ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o));
  const u32 = (o: number) => (le ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o));
  const ifd = u32(4);
  if (ifd + 2 > tiff.length) return false;
  const n = u16(ifd);
  for (let k = 0; k < n; k++) {
    const e = ifd + 2 + k * 12;
    if (e + 12 > tiff.length) break;
    if (u16(e) === 0x8825) return true;
  }
  return false;
}

/** 圖的寬高（px）；讀不出來回傳 undefined */
export function dimensionsOf(b: Buffer): { width: number; height: number } | undefined {
  const kind = kindOf(b);
  if (kind === 'png' && b.length >= 24) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (kind === 'jpeg') {
    let i = 2;
    while (i + 9 <= b.length && b[i] === 0xff) {
      const marker = b[i + 1];
      const len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      i += 2 + len;
    }
    return undefined;
  }
  if (kind === 'webp' && b.length >= 30) {
    const type = b.toString('ascii', 12, 16);
    if (type === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (type === 'VP8L') {
      const bits = b.readUInt32LE(21);
      return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
    }
    if (type === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  }
  return undefined;
}

/** 一個圖檔的問題清單（空陣列＝合格）。asset＝repo 裡的原檔（可以是 jpeg、png、webp）；output＝build 輸出（照片一律是 webp） */
export function imageProblems(b: Buffer, mode: 'asset' | 'output'): string[] {
  const out: string[] = [];
  const kind = kindOf(b);
  if (kind === 'svg' || kind === 'gif') return out; // 向量與動圖不是照片，不在這裡管
  const meta = metadataOf(b);
  if (meta.includes('gps')) out.push('帶 GPS 位置（EXIF）：一定要去掉');
  if (meta.length) out.push(`帶中繼資料（${meta.join('、')}）：照片要去除 EXIF／XMP／IPTC 才能放進 repo`);
  const d = dimensionsOf(b);
  if (d && d.width > PHOTO.maxWidth) out.push(`寬度 ${d.width}px，超過上限 ${PHOTO.maxWidth}px`);
  if (mode === 'output' && kind !== 'webp') out.push(`輸出格式是 ${kind}，照片一律輸出 webp（<Image format="webp">）`);
  return out;
}
