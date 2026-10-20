// 測試用的假圖檔：只拼出 src/lib/images.ts 會讀的結構（檔頭、尺寸、EXIF／GPS／XMP 區段），不是能顯示的圖。tests/images.test.ts 與 tests/check-head.test.ts 共用。
const u16 = (n: number, le = false) => { const b = Buffer.alloc(2); if (le) b.writeUInt16LE(n); else b.writeUInt16BE(n); return b; };
const u32 = (n: number, le = false) => { const b = Buffer.alloc(4); if (le) b.writeUInt32LE(n); else b.writeUInt32BE(n); return b; };

/** TIFF（EXIF 本體）：IFD0 只有一個 tag；gps＝true 時那個 tag 是 GPS IFD 的指標（0x8825），否則是 Orientation（0x0112） */
export function tiff(gps: boolean): Buffer {
  const entry = Buffer.concat([u16(gps ? 0x8825 : 0x0112, true), u16(gps ? 4 : 3, true), u32(1, true), u32(gps ? 0 : 1, true)]);
  return Buffer.concat([Buffer.from('II'), u16(0x2a, true), u32(8, true), u16(1, true), entry, u32(0, true)]);
}

export interface FakeOptions {
  width?: number;
  height?: number;
  /** 帶 EXIF（不含 GPS） */
  exif?: boolean;
  /** 帶 EXIF，且 EXIF 裡有 GPS 位置 */
  gps?: boolean;
  /** 帶 XMP */
  xmp?: boolean;
  /** 帶 IPTC（只有 JPEG） */
  iptc?: boolean;
}

export function jpeg({ width = 800, height = 600, exif, gps, xmp, iptc }: FakeOptions = {}): Buffer {
  const seg = (marker: number, payload: Buffer) => Buffer.concat([Buffer.from([0xff, marker]), u16(payload.length + 2), payload]);
  const parts: Buffer[] = [Buffer.from([0xff, 0xd8])];
  if (exif || gps) parts.push(seg(0xe1, Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff(Boolean(gps))])));
  if (xmp) parts.push(seg(0xe1, Buffer.from('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta/>', 'latin1')));
  if (iptc) parts.push(seg(0xed, Buffer.from('Photoshop 3.0\0', 'latin1')));
  parts.push(seg(0xc0, Buffer.concat([Buffer.from([8]), u16(height), u16(width), Buffer.from([1, 1, 0x11, 0])])));
  parts.push(seg(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0xff, 0xd9]));
  return Buffer.concat(parts);
}

export function png({ width = 800, height = 600, exif, gps, xmp }: FakeOptions = {}): Buffer {
  const chunk = (type: string, data: Buffer) => Buffer.concat([u32(data.length), Buffer.from(type, 'ascii'), data, u32(0)]);
  const parts: Buffer[] = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])];
  parts.push(chunk('IHDR', Buffer.concat([u32(width), u32(height), Buffer.from([8, 2, 0, 0, 0])])));
  if (exif || gps) parts.push(chunk('eXIf', tiff(Boolean(gps))));
  if (xmp) parts.push(chunk('iTXt', Buffer.from('XML:com.adobe.xmp\0\0\0\0\0<x:xmpmeta/>', 'latin1')));
  parts.push(chunk('IDAT', Buffer.alloc(4)), chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}

export function webp({ width = 800, height = 600, exif, gps, xmp }: FakeOptions = {}): Buffer {
  const chunk = (type: string, data: Buffer) => Buffer.concat([Buffer.from(type, 'ascii'), u32(data.length, true), data, data.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0)]);
  const dim = (n: number) => { const b = Buffer.alloc(3); b.writeUIntLE(n - 1, 0, 3); return b; };
  const body = [chunk('VP8X', Buffer.concat([Buffer.from([0, 0, 0, 0]), dim(width), dim(height)]))];
  if (exif || gps) body.push(chunk('EXIF', Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff(Boolean(gps))])));
  if (xmp) body.push(chunk('XMP ', Buffer.from('<x:xmpmeta/>')));
  const payload = Buffer.concat([Buffer.from('WEBP', 'ascii'), ...body]);
  return Buffer.concat([Buffer.from('RIFF', 'ascii'), u32(payload.length, true), payload]);
}
