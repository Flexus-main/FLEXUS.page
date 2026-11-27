// Об'єднане зображення з PSD (8 або 16 біт, RGB або градації сірого). Альфу відкидаємо: для перегляду важливий колір.
export function decodePSD(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const psb = dv.getUint16(4) === 2;
  const channels = dv.getUint16(12), height = dv.getUint32(14), width = dv.getUint32(18), depth = dv.getUint16(22), mode = dv.getUint16(24);
  if ((depth !== 8 && depth !== 16) || (mode !== 1 && mode !== 3)) throw new Error(`PSD: непідтримуваний формат (${depth} біт, режим ${mode})`);
  let off = 26;
  off += 4 + dv.getUint32(off); // color mode data
  off += 4 + dv.getUint32(off); // image resources
  off += psb ? 8 + Number(dv.getBigUint64(off)) : 4 + dv.getUint32(off); // layers and masks
  const compression = dv.getUint16(off); off += 2;
  const bpc = depth / 8, rowBytes = width * bpc, plane = width * height;
  const used = mode === 3 ? Math.min(channels, 3) : 1;
  const rgba = new Uint8ClampedArray(plane * 4).fill(255);
  const put = (c, y, row) => {
    for (let x = 0; x < width; x++) {
      const v = row[x * bpc];
      const i = (y * width + x) * 4;
      if (mode === 1) { rgba[i] = rgba[i + 1] = rgba[i + 2] = v; } else rgba[i + c] = v;
    }
  };
  if (compression === 0) {
    for (let c = 0; c < used; c++) for (let y = 0; y < height; y++) put(c, y, b.subarray(off + (c * height + y) * rowBytes));
  } else if (compression === 1) {
    const counts = [];
    for (let i = 0; i < channels * height; i++) { counts.push(psb ? dv.getUint32(off) : dv.getUint16(off)); off += psb ? 4 : 2; }
    const row = new Uint8Array(rowBytes);
    for (let c = 0; c < used; c++) {
      for (let y = 0; y < height; y++) {
        const end = off + counts[c * height + y];
        let p = off, o = 0;
        while (p < end && o < rowBytes) {
          const n = (b[p++] << 24) >> 24;
          if (n >= 0) { row.set(b.subarray(p, p + n + 1), o); p += n + 1; o += n + 1; }
          else if (n !== -128) { row.fill(b[p++], o, o + 1 - n); o += 1 - n; }
        }
        put(c, y, row);
        off = end;
      }
    }
  } else throw new Error('PSD: невідоме стиснення');
  return new ImageData(rgba, width, height);
}
