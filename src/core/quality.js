// Ultra never uses the frame-time controller. Limit the multisampled drawing
// buffer independently of screen aspect ratio and the browser's zoom level.
export function dimensions(width, height, dpr, quality, cap, maxSize) {
  const scale =
    quality === 3
      ? Math.min(
          Math.max(2, dpr),
          maxSize / Math.max(width, height),
          Math.sqrt(16777216 / (width * height)),
        )
      : Math.min(1, [cap, 854, 1280][quality] / width);
  return [Math.max(1, Math.floor(width * scale)), Math.max(1, Math.floor(height * scale))];
}
export function applyQuality(renderer, world, p) {
  const gl = renderer.getContext();
  const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  const maxSize = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), ...viewport);
  const q = p.options.quality;
  const [w, h] = dimensions(innerWidth, innerHeight, devicePixelRatio, q, p.cap, maxSize);
  if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false);
  world.cam.aspect = innerWidth / innerHeight;
  world.cam.updateProjectionMatrix();
  world.setFiltering(q === 3 ? renderer.capabilities.getMaxAnisotropy() : 0);
  const size = gl.drawingBufferWidth + ' × ' + gl.drawingBufferHeight;
  document.getElementById('pixelSize').textContent = size + (q === 3 ? ' · Ultra fija' : '');
}
