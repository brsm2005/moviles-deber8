const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Excluye la carpeta src/infrastructure/supabase directamente con un arreglo de RegExp
config.resolver.blockList = [
  /src[\/\\]infrastructure[\/\\]supabase[\/\\].*/,
];

module.exports = config;