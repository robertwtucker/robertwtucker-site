import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import astro from 'eslint-plugin-astro'
import prettierRecommended from 'eslint-plugin-prettier/recommended'
import globals from 'globals'
import { defineConfig } from 'eslint/config'

export default defineConfig(
  { ignores: ['dist/', '.astro/', 'node_modules/'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  astro.configs.recommended,
  prettierRecommended,
  {
    // eslint-plugin-astro lints each <script> as a virtual file; Prettier can't format those
    // fragments, and the .astro file as a whole is already checked by prettier/prettier.
    files: ['**/*.astro/*.js', '**/*.astro/*.ts'],
    rules: { 'prettier/prettier': 'off' },
  },
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      // Carried over from the Next-era config.
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
    },
  }
)
