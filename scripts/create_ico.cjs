const fs = require('fs');
const path = require('path');

const width = 32;
const height = 32;
const bmpHeight = height * 2;
const pixelDataSize = width * height * 4;
const maskSize = Math.ceil(width / 32) * 4 * height;
const bmpDataSize = 40 + pixelDataSize + maskSize;
const totalSize = 22 + bmpDataSize;

const buf = Buffer.alloc(totalSize);

// ICONDIR
buf.writeUInt16LE(0, 0); // reserved
buf.writeUInt16LE(1, 2); // type 1 = icon
buf.writeUInt16LE(1, 4); // 1 image

// ICONDIRENTRY
buf.writeUInt8(width, 6);
buf.writeUInt8(height, 7);
buf.writeUInt8(0, 8); // color count
buf.writeUInt8(0, 9); // reserved
buf.writeUInt16LE(1, 10); // planes
buf.writeUInt16LE(32, 12); // bit count
buf.writeUInt32LE(bmpDataSize, 14); // bytes in res
buf.writeUInt32LE(22, 18); // image offset

// BITMAPINFOHEADER (offset 22)
const biOffset = 22;
buf.writeUInt32LE(40, biOffset); // biSize
buf.writeInt32LE(width, biOffset + 4);
buf.writeInt32LE(bmpHeight, biOffset + 8);
buf.writeUInt16LE(1, biOffset + 12); // planes
buf.writeUInt16LE(32, biOffset + 14); // bit count
buf.writeUInt32LE(0, biOffset + 16); // BI_RGB
buf.writeUInt32LE(pixelDataSize + maskSize, biOffset + 20); // biSizeImage
buf.writeInt32LE(0, biOffset + 24);
buf.writeInt32LE(0, biOffset + 28);
buf.writeUInt32LE(0, biOffset + 32);
buf.writeUInt32LE(0, biOffset + 36);

// Pixel data starts at 22 + 40 = 62 (BMP is bottom-up)
const pixelOffset = 62;
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const ny = height - 1 - y;
    
    // Rounded rectangle with radius 6
    let inBox = false;
    if (x >= 2 && x <= 29 && ny >= 2 && ny <= 29) {
      const rx = (x < 8) ? 8 - x : (x > 23 ? x - 23 : 0);
      const ry = (ny < 8) ? 8 - ny : (ny > 23 ? ny - 23 : 0);
      if (rx * rx + ry * ry <= 6 * 6) {
        inBox = true;
      }
    }
    
    // Clean medical cross in center
    const inHBar = (x >= 9 && x <= 22 && ny >= 13 && ny <= 18);
    const inVBar = (x >= 13 && x <= 18 && ny >= 9 && ny <= 22);
    const inCross = inHBar || inVBar;
    
    const idx = pixelOffset + (y * width + x) * 4;
    if (inCross && inBox) {
      // White cross
      buf[idx] = 255;
      buf[idx + 1] = 255;
      buf[idx + 2] = 255;
      buf[idx + 3] = 255;
    } else if (inBox) {
      // MedLectures Orange #F05A0A (BGRA)
      buf[idx] = 10;
      buf[idx + 1] = 90;
      buf[idx + 2] = 240;
      buf[idx + 3] = 255;
    } else {
      // Transparent
      buf[idx] = 0;
      buf[idx + 1] = 0;
      buf[idx + 2] = 0;
      buf[idx + 3] = 0;
    }
  }
}

// AND mask is left as zeros (full 32-bit alpha support)

const targetPath = path.join(__dirname, '..', 'medlectures.ico');
fs.writeFileSync(targetPath, buf);
console.log('medlectures.ico successfully generated at:', targetPath);
