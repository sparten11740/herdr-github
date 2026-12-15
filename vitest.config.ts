import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const fake = (name: string): string => fileURLToPath(new URL(`./test/fakes/${name}.ts`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      herdr: fake('herdr'),
      'gpui-kit': fake('gpui'),
      'gpui-base': fake('gpui'),
    },
  },
  test: {
    include: ['test/**/*.test.ts'],
  },
});
