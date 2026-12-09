const fileInput = document.getElementById("fileInput");
const imageUrl = document.getElementById("imageUrl");
const loadUrlBtn = document.getElementById("loadUrlBtn");
const preview = document.getElementById("preview");

let imageFile = null;
let imageSrc = null;

fileInput.addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
        imageSrc = ev.target.result;
        showPreview(imageSrc);
    };
    reader.readAsDataURL(file);
});

loadUrlBtn.addEventListener("click", () => {
    if (!imageUrl.value) return;
    imageSrc = imageUrl.value;
    showPreview(imageSrc);
});

function showPreview(src) {
    preview.innerHTML = "";
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    img.onload = () => {
        sizes.forEach(size => {
            const canvas = centerCrop(img, size);
            const div = document.createElement("div");
            div.className = "preview-item";
            div.innerHTML = `<p>${size}x${size}</p>`;
            div.appendChild(canvas);
            preview.appendChild(div);
        });
    };
    img.onerror = () => {
        alert("Could not load image. Try downloading it first.");
    };
}

document.getElementById("generateBtn").addEventListener("click", generateIcons);
const sizes = [600, 128, 48, 16];
const icoSizes = [16, 32, 48, 64, 128, 256];

function centerCrop(img, size) {
    const min = Math.min(img.width, img.height);
    const sx = (img.width - min) / 2;
    const sy = (img.height - min) / 2;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(
        img,
        sx,
        sy,
        min,
        min,
        0,
        0,
        size,
        size
    );
    return canvas;
}

function canvasToBlob(canvas, type = "image/png") {
    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error("Could not encode the image."));
        }, type);
    });
}

function canvasToIcoDib(canvas) {
    const { width, height } = canvas;
    const rgba = canvas.getContext("2d").getImageData(0, 0, width, height).data;
    const headerSize = 40;
    const xorStride = width * 4;
    const maskStride = Math.ceil(width / 32) * 4;
    const xorSize = xorStride * height;
    const maskSize = maskStride * height;
    const dib = new Uint8Array(headerSize + xorSize + maskSize);
    const view = new DataView(dib.buffer);

    // ICO DIBs store a BITMAPINFOHEADER with a doubled height: XOR pixels
    // followed by the 1-bit AND transparency mask.
    view.setUint32(0, headerSize, true);
    view.setInt32(4, width, true);
    view.setInt32(8, height * 2, true);
    view.setUint16(12, 1, true);
    view.setUint16(14, 32, true);
    view.setUint32(16, 0, true); // BI_RGB
    view.setUint32(20, xorSize, true);

    const xorStart = headerSize;
    for (let y = 0; y < height; y++) {
        const sourceRow = y * width * 4;
        const targetRow = xorStart + (height - 1 - y) * xorStride;
        for (let x = 0; x < width; x++) {
            const source = sourceRow + x * 4;
            const target = targetRow + x * 4;
            dib[target] = rgba[source + 2];     // Blue
            dib[target + 1] = rgba[source + 1]; // Green
            dib[target + 2] = rgba[source];     // Red
            dib[target + 3] = rgba[source + 3]; // Alpha
        }
    }

    const maskStart = headerSize + xorSize;
    for (let y = 0; y < height; y++) {
        const targetRow = maskStart + (height - 1 - y) * maskStride;
        for (let x = 0; x < width; x++) {
            if (rgba[(y * width + x) * 4 + 3] < 128) {
                dib[targetRow + (x >> 3)] |= 0x80 >> (x & 7);
            }
        }
    }

    return dib;
}

function createIco(images) {
    const headerSize = 6;
    const entrySize = 16;
    const directorySize = headerSize + entrySize * images.length;
    const imageData = images.map(image => image.bytes);
    const totalSize = directorySize + imageData.reduce((sum, bytes) => sum + bytes.length, 0);
    const ico = new Uint8Array(totalSize);
    const view = new DataView(ico.buffer);

    // ICONDIR: reserved = 0, type = 1 (icon), followed by image count.
    view.setUint16(0, 0, true);
    view.setUint16(2, 1, true);
    view.setUint16(4, images.length, true);

    let offset = directorySize;
    images.forEach((image, index) => {
        const entryOffset = headerSize + index * entrySize;
        const dimension = image.size === 256 ? 0 : image.size;
        ico[entryOffset] = dimension;
        ico[entryOffset + 1] = dimension;
        ico[entryOffset + 2] = 0; // Palette colors.
        ico[entryOffset + 3] = 0; // Reserved.
        view.setUint16(entryOffset + 4, 1, true); // Color planes.
        view.setUint16(entryOffset + 6, 32, true); // Bits per pixel.
        view.setUint32(entryOffset + 8, imageData[index].length, true);
        view.setUint32(entryOffset + 12, offset, true);
        ico.set(imageData[index], offset);
        offset += imageData[index].length;
    });

    return new Blob([ico], { type: "image/x-icon" });
}

async function generateIcons() {
    if (!imageSrc) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;
    img.onload = async () => {
        try {
            for (const size of sizes) {
                const blob = await canvasToBlob(centerCrop(img, size));
                downloadBlob(blob, `${size}x${size}.png`);
            }

            const icoImages = icoSizes.map(size => ({
                size,
                bytes: canvasToIcoDib(centerCrop(img, size))
            }));
            downloadBlob(createIco(icoImages), "favicon.ico");
        } catch (error) {
            console.error("Failed to generate icons:", error);
            alert("Could not generate the icons. Try another image.");
        }
    };
    img.onerror = () => {
        alert("Could not load image. Try downloading it first.");
    };
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
