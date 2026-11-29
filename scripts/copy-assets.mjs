import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const assets = [
  {
    src: join(root, 'nodes', 'LiebreichPulse', 'liebreich.svg'),
    dest: join(root, 'dist', 'nodes', 'LiebreichPulse', 'liebreich.svg'),
  },
  {
    src: join(root, 'nodes', 'LiebreichPulse', 'liebreich.svg'),
    dest: join(root, 'dist', 'nodes', 'LiebreichDirect', 'liebreich.svg'),
  },
];

for (const { src, dest } of assets) {
  if (!existsSync(src)) {
    console.error(`Missing asset: ${src}`);
    process.exit(1);
  }
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest);
  console.log(`copied ${src} -> ${dest}`);
}
