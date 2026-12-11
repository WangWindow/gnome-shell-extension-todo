// SPDX-License-Identifier: CC0-1.0
import js from '@eslint/js';
import globals from 'globals';

export default [
    {
        ignores: [
            'locale/**',
            'schemas/**',
            'node_modules/**',
            '*.zip',
        ],
    },
    js.configs.recommended,
    {
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            globals: {
                ...globals.browser,
                console: 'readonly',
                global: 'readonly',
                TextDecoder: 'readonly',
                TextEncoder: 'readonly',
            },
        },
        rules: {
            'eqeqeq': 'error',
            'no-var': 'error',
            'prefer-const': 'error',
            'no-unused-vars': ['error', {
                varsIgnorePattern: '^_',
                argsIgnorePattern: '^_',
            }],
        },
    },
];
