import fs from 'node:fs';
import path from 'node:path';

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;

if (!cloudName || !uploadPreset) {
  console.error(
    'Set CLOUDINARY_CLOUD_NAME and CLOUDINARY_UPLOAD_PRESET before running.'
  );
  process.exit(1);
}

const assetsDir = path.resolve(
  process.cwd(),
  'WaterPurifierApp/assets/products'
);
const files = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.png'));

const mapping = {};
for (const file of files) {
  const buf = fs.readFileSync(path.join(assetsDir, file));
  const form = new FormData();
  form.append('file', new Blob([buf], { type: 'image/png' }), file);
  form.append('upload_preset', uploadPreset);
  form.append('folder', 'califnco/products');

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: 'POST', body: form }
  );
  if (!res.ok) {
    console.error(`Failed ${file}: HTTP ${res.status}`);
    continue;
  }
  const json = await res.json();
  const key = file.replace(/\.png$/, '');
  mapping[key] = json.secure_url;
  console.log(`Uploaded ${key} -> ${json.secure_url}`);
}

fs.writeFileSync(
  path.resolve(process.cwd(), 'automation/cloudinary-urls.json'),
  JSON.stringify(mapping, null, 2)
);
