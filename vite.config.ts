/// <reference types="vitest/config" />
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { validateFieldGuide } from './src/guide/validate.ts';

const GUIDE_PATH = fileURLToPath(new URL('./src/data/orca.json', import.meta.url));
const PUBLIC_DIR = fileURLToPath(new URL('./public', import.meta.url));
const photoExists = (path: string) => existsSync(PUBLIC_DIR + path);

// Fails the build (and dev server start) if the Field Guide is invalid.
function fieldGuideCheck(): Plugin {
  const check = () => {
    let data: unknown;
    try {
      data = JSON.parse(readFileSync(GUIDE_PATH, 'utf8'));
    } catch (e) {
      return [`Could not parse ${GUIDE_PATH}: ${(e as Error).message}`];
    }
    return validateFieldGuide(data, { photoExists });
  };
  return {
    name: 'saddlepatch-card-data-check',
    buildStart() {
      const errors = check();
      if (errors.length) this.error(`Field Guide is invalid:\n  ${errors.join('\n  ')}`);
    },
    hotUpdate({ file }) {
      if (file !== GUIDE_PATH) return;
      const errors = check();
      if (errors.length) this.environment.logger.error(`Field Guide is invalid:\n  ${errors.join('\n  ')}`);
    },
  };
}

// Static hosts like GitHub Pages can't send every address to index.html.
// After a build, give each card its own copy of index.html so direct links
// work, and use it as 404.html so any other address still loads the app.
function staticRoutes(): Plugin {
  let outDir = 'dist';
  return {
    name: 'saddlepatch-static-routes',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const index = `${outDir}/index.html`;
      const { system, designs } = JSON.parse(readFileSync(GUIDE_PATH, 'utf8')) as {
        system: { id: string };
        designs: { slug: string }[];
      };
      for (const { slug } of designs) {
        mkdirSync(`${outDir}/${system.id}/${slug}`, { recursive: true });
        copyFileSync(index, `${outDir}/${system.id}/${slug}/index.html`);
      }
      copyFileSync(index, `${outDir}/404.html`);
    },
  };
}

// The masthead's "Updated December 2026.": the month the site was built.
const UPDATED = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

export default defineConfig({
  // Set BASE_PATH (e.g. "/saddlepatch/") when the site isn't at the root of its domain.
  base: process.env.BASE_PATH ?? '/',
  define: { __UPDATED__: JSON.stringify(UPDATED) },
  plugins: [fieldGuideCheck(), react(), staticRoutes()],
  // AT Proto's development OAuth client only accepts a 127.0.0.1 redirect.
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
