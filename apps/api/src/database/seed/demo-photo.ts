import sharp from "sharp";

const SIZE_PX = 600;

/** A flat-colour portrait placeholder with the initial, as PNG bytes. */
export function createDemoPhoto(
  initial: string,
  color: string,
): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE_PX}" height="${SIZE_PX}">
    <rect width="100%" height="100%" fill="${color}"/>
    <text x="50%" y="50%" font-family="sans-serif" font-size="280" fill="white"
      text-anchor="middle" dominant-baseline="central">${initial}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}
