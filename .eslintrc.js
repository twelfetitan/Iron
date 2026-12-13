module.exports = {
  extends: ['expo'],
  env: {
    jest: true,
  },
  ignorePatterns: ['/dist/*', '/node_modules/*', '/android/*', '/.expo/*'],
  rules: {
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    'react-hooks/exhaustive-deps': 'warn',
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
  },
};
