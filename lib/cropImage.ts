export const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.setAttribute("crossOrigin", "anonymous");
    image.src = url;
  });

export async function getCroppedImg(
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number },
  rotation = 0,
): Promise<string | null> {
  const image = await createImage(imageSrc);
  const sourceCanvas = document.createElement("canvas");
  const sourceCtx = sourceCanvas.getContext("2d");

  if (!sourceCtx) return null;

  const rotRad = (rotation * Math.PI) / 180;
  const { width: bWidth, height: bHeight } = {
    width:
      Math.abs(Math.cos(rotRad) * image.width) +
      Math.abs(Math.sin(rotRad) * image.height),
    height:
      Math.abs(Math.sin(rotRad) * image.width) +
      Math.abs(Math.cos(rotRad) * image.height),
  };

  sourceCanvas.width = bWidth;
  sourceCanvas.height = bHeight;

  sourceCtx.translate(bWidth / 2, bHeight / 2);
  sourceCtx.rotate(rotRad);
  sourceCtx.translate(-image.width / 2, -image.height / 2);

  sourceCtx.drawImage(image, 0, 0);

  const sx = Math.max(0, Math.floor(pixelCrop.x));
  const sy = Math.max(0, Math.floor(pixelCrop.y));
  const sw = Math.min(
    Math.max(1, Math.floor(pixelCrop.width)),
    sourceCanvas.width - sx,
  );
  const sh = Math.min(
    Math.max(1, Math.floor(pixelCrop.height)),
    sourceCanvas.height - sy,
  );

  if (sw <= 0 || sh <= 0) return null;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  canvas.width = sw;
  canvas.height = sh;
  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

  return new Promise((resolve) => {
    canvas.toBlob(
      (file) => {
        if (file) {
          resolve(URL.createObjectURL(file));
        } else {
          resolve(null);
        }
      },
      "image/jpeg",
      0.92,
    );
  });
}
