import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['node_modules/**', 'dist/**', '.npm-cache/**', '.local/**', 'test-results/**', 'playwright-report/**', '.agents/**', '.codex/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ['**/*.{ts,tsx,mjs}'], languageOptions: { globals: {
    console: 'readonly', process: 'readonly', URL: 'readonly', Buffer: 'readonly', structuredClone: 'readonly',
    document: 'readonly', window: 'readonly', ResizeObserver: 'readonly', HTMLElement: 'readonly', Element: 'readonly', KeyboardEvent: 'readonly',
  } }, rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } },
  { files: ['src/ui/**/*.{ts,tsx}', 'src/app/**/*.tsx'], plugins: { 'react-hooks': hooks }, rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error' } },
  { files: ['src/catalogue/**/*.ts', 'src/exploration/**/*.ts'], rules: {
    'no-restricted-globals': ['error', 'window', 'document', 'fetch', 'navigator', 'localStorage', 'sessionStorage', 'XMLHttpRequest', 'WebSocket', 'self'],
    'no-restricted-syntax': ['error', { selector: 'MemberExpression[object.name="globalThis"]', message: 'Shared rules must not read browser/global environment state.' }],
  } },
];
