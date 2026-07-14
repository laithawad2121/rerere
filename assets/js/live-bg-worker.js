'use strict';

self.onmessage = function (event) {
  const data = event.data || {};
  const id = data.id;

  try {
    const pixels = new Uint8ClampedArray(data.buffer);
    const background = data.background || { r: 255, g: 255, b: 255 };
    const hardThreshold = Number(data.hardThreshold) || 27;
    const feather = Number(data.feather) || 54;

    for (let index = 0; index < pixels.length; index += 4) {
      const currentAlpha = pixels[index + 3];
      if (currentAlpha === 0) continue;

      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const redDiff = red - background.r;
      const greenDiff = green - background.g;
      const blueDiff = blue - background.b;
      const distance = Math.sqrt((redDiff * redDiff) + (greenDiff * greenDiff) + (blueDiff * blueDiff));
      const luminance = (red * .2126) + (green * .7152) + (blue * .0722);
      const maxChannel = Math.max(red, green, blue);
      const minChannel = Math.min(red, green, blue);
      const saturation = maxChannel - minChannel;
      const likelyLightBackground = luminance > 232 && saturation < 34;
      const likelySampledBackground = distance < hardThreshold + feather;

      if (!likelyLightBackground && !likelySampledBackground) continue;

      const distanceAlpha = Math.min(1, Math.max(0, (distance - hardThreshold) / feather));
      const lightAlpha = Math.min(1, Math.max(0, (255 - luminance) / 25));
      const nextAlpha = Math.round(Math.max(distanceAlpha, lightAlpha) * 255);
      pixels[index + 3] = Math.min(currentAlpha, nextAlpha);
    }

    self.postMessage({ id: id, buffer: pixels.buffer }, [pixels.buffer]);
  } catch (error) {
    self.postMessage({ id: id, error: error && error.message ? error.message : 'processing-error' });
  }
};
