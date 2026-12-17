// Lint: what the TypeScript compiler (strict, no unused code) does not already catch.
// The rules that matter most for a game that must never freeze are the promise ones: a rejected
// promise nobody waits for is an error nobody sees. Pipeline files (src/data/*.json, shaders, assets)
// are not linted; they come from the pipeline and are validated by zod.
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'android/**', 'ios/**', 'node_modules/**', 'public/**', 'release/**', 'sound-preview/**', 'test-results/**', 'tools/**', 'design/**', 'assets_ai/**', 'src/shaders/**', 'src/world-assets.js', '.cache/**', '*.cjs'] },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // A promise nobody waits for must say so with `void`, or have a .catch.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
      '@typescript-eslint/await-thenable': 'error',
      // Async methods that satisfy a Promise-returning interface (the mock store) have nothing to wait for.
      '@typescript-eslint/require-await': 'off',
      // The compiler already reports unused code.
      '@typescript-eslint/no-unused-vars': 'off',
      // The data and the browser hooks are typed by zod and by the Window declaration.
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  {
    files: ['tests/**', 'scripts/**', '*.config.ts'],
    rules: {
      '@typescript-eslint/no-floating-promises': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      // Tests read untyped JSON and await values that may or may not be promises.
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/await-thenable': 'off',
    },
  },
);
