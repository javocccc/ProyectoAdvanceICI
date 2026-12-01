// Babel transforma TSX para Jest; TypeScript sigue validando el código con npm run build.
module.exports = { presets: [
  ['@babel/preset-env', { targets: { node: 'current' } }],
  ['@babel/preset-react', { runtime: 'automatic' }],
  '@babel/preset-typescript',
] };
