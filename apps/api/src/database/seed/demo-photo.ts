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

const POST_WIDTH_PX = 1080;
const POST_HEIGHT_PX = 1350;

/** A 4:5 gradient with a big headline, standing in for a training photo (PNG bytes). */
export function createDemoPostPhoto(
  headline: string,
  color: string,
): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${POST_WIDTH_PX}" height="${POST_HEIGHT_PX}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#121212"/>
    </linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <text x="50%" y="50%" font-family="sans-serif" font-weight="bold" font-size="190"
      fill="white" text-anchor="middle" dominant-baseline="central">${headline}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}
