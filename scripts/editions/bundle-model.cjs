const path = require('node:path');
const deps = path.resolve('gamesWeb/viceBayHorizon/node_modules');
const esbuild = require(require.resolve('esbuild',{paths:[deps]}));
esbuild.buildSync({
  entryPoints:['scenes3d/naiwaModel/viewer.mjs'], outfile:process.argv[2],
  bundle:true,minify:true,legalComments:'inline',nodePaths:[deps],
});
