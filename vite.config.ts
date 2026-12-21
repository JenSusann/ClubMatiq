
import adapter from '@sveltejs/adapter-netlify';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';
import packageJson from './package.json' with { type: 'json' };

export default defineConfig({
  plugins: [
    sveltekit({
      compilerOptions: {
        // Runes-Modus für das Projekt aktivieren
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes('node_modules')
            ? undefined
            : true
      },

      // Skriptquellen auf eigene Herkunft und SvelteKit-Nonces/Hashes beschränken.
      // Bilder, Styles und Verbindungen bleiben bewusst kompatibel mit QR, Downloads und Cloudinary.
      csp: {
        mode: 'auto',
        directives: {
          'script-src': ['self'],
          'object-src': ['none'],
          'base-uri': ['self'],
          'frame-ancestors': ['self'],
          'form-action': ['self']
        }
      },

      // Netlify-Adapter für das Deployment
      adapter: adapter()
    })
  ],

  // Softwareversion aus package.json übernehmen
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version)
  },

  test: {
    environment: 'node',

    include: [
      'tests/unit/**/*.test.ts'
    ],
    
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary', 'json'],
      include: [
        'src/routes/api/**/*.ts',
        'src/lib/**/*.ts',
        'src/hooks.server.ts'
      ],
      exclude: [
        '**/*.d.ts',
        '**/*.test.ts',
        '**/*.spec.ts'
      ],
      reportsDirectory: './coverage/unit'
    }
  }
});
