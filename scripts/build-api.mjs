import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

async function buildApi() {
  const bundle = await rolldown({
    input: path.join(rootDir, 'server', 'vercelHandler.ts'),
    platform: 'node',
    external: (id) => {
      if (id.startsWith('node:')) return true;
      if (!id.startsWith('.') && !path.isAbsolute(id)) return true;
      return false;
    },
  });

  try {
    await bundle.write({
      file: path.join(rootDir, 'api', 'index.js'),
      format: 'esm',
      inlineDynamicImports: true,
    });
  } finally {
    await bundle.close();
  }

  console.log('Built self-contained Vercel function: api/index.js');
}

buildApi().catch((err) => {
  console.error('Failed to build api/index.js:', err);
  process.exit(1);
});
