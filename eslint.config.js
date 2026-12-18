import js from '@eslint/js';
import globals from 'globals';

// Flat config for ESLint 10. Same rules as the old .eslintrc (eslint:recommended,
// module source, ES2023, Node globals).
export default [
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },
];
