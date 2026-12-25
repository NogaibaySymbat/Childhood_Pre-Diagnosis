const MAX_BYTES = 10 * 1024 * 1024;
const SAMPLE_WIDTH = 320;
// Limits were chosen by the team for this demo, on a 0 to 255 brightness scale.
const TOO_DARK = 60;
const TOO_BRIGHT = 225;
const MIN_SHARPNESS = 25;

export interface PhotoQuality { light: string; sharpness: string; good: boolean }

export function photoError(file: File) {
  if (!["image/jpeg", "image/png"].includes(file.type)) return "Choose a JPEG or PNG photo.";
  if (file.size > MAX_BYTES) return "Choose a photo of up to 10 MB.";
  return "";
}

/** Measure light and sharpness on this device. The photo is never uploaded. */
export async function measurePhoto(url: string): Promise<PhotoQuality> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const width = Math.min(SAMPLE_WIDTH, image.naturalWidth);
  const height = Math.max(1, Math.round((image.naturalHeight * width) / image.naturalWidth));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  const gray = new Float32Array(width * height);
  let total = 0;
  for (let i = 0; i < gray.length; i++) {
    gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    total += gray[i];
  }
  const brightness = total / gray.length;

  // The variance of the Laplacian is low when edges are blurred.
  let sum = 0;
  let squares = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const edge = gray[i - 1] + gray[i + 1] + gray[i - width] + gray[i + width] - 4 * gray[i];
      sum += edge;
      squares += edge * edge;
      count++;
    }
  }
  const variance = count ? squares / count - (sum / count) ** 2 : 0;
  const isSharp = variance >= MIN_SHARPNESS;
  const light = brightness < TOO_DARK ? "The photo is dark" : brightness > TOO_BRIGHT ? "The photo is too bright" : "The light is good";
  return {
    light,
    sharpness: isSharp ? "The photo is sharp" : "The photo looks blurred",
    good: isSharp && light === "The light is good",
  };
}
