import js from '@eslint/js';
import globals from 'globals';

// Lints the harness scripts. Projects extend this with their app configuration (TypeScript, React, a11y).
export default [
  {
    ignores: ['node_modules', 'coverage', 'dist', '.claude/skills/**/assets/**'],
  },
  {
    files: ['**/*.{js,mjs}'],
    ...js.configs.recommended,
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: globals.node,
    },
  },
];
