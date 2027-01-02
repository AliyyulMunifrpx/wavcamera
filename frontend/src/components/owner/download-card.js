// 54 x 85,6 mm pada 600 dpi.
const WIDTH = 1276;
const HEIGHT = 2022;

async function toDataUrl(url) {
  // cache "reload": hindari memakai cache <image> yang diambil tanpa CORS.
  const response = await fetch(url, { mode: "cors", cache: "reload" });
  if (!response.ok) throw new Error("Gambar kartu gagal diunduh.");
  const blob = await response.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function downloadCardPng(svg, filename) {
  const clone = svg.cloneNode(true);
  clone.removeAttribute("class");
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", WIDTH);
  clone.setAttribute("height", HEIGHT);

  // SVG yang dirender sebagai gambar tidak bisa memuat file luar,
  // jadi background dan logo ditanam dulu sebagai data URL.
  await Promise.all(
    [...clone.querySelectorAll("image")].map(async (image) => {
      const href = image.getAttribute("href");
      if (href && !href.startsWith("data:")) {
        image.setAttribute("href", await toDataUrl(href));
      }
    }),
  );

  const source = new XMLSerializer().serializeToString(clone);
  const picture = new Image();
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
  await picture.decode();

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.getContext("2d").drawImage(picture, 0, 0, WIDTH, HEIGHT);

  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("Gagal membuat file PNG.");

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
