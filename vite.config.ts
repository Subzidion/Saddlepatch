/// <reference types="vitest/config" />
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { validateFieldGuide } from './src/guide/validate.ts';

const GUIDE_PATH = fileURLToPath(new URL('./src/data/field-guide.json', import.meta.url));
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
    name: 'saddlepatch-field-guide-check',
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

export default defineConfig({
  plugins: [fieldGuideCheck(), react()],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
