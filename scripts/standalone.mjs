import { readFile,writeFile } from 'node:fs/promises';
const src=new URL('../www/',import.meta.url);
const [html,css,engine,timeline,app,atlas]=await Promise.all([
  ...['index.html','style.css','engine.js','timeline.js','app.js'].map(x=>readFile(new URL(x,src),'utf8')),
  readFile(new URL('assets/cute-fantasy-atlas.png',src))
]);
const embedded='data:image/png;base64,'+atlas.toString('base64');
const inline=code=>code.replace(/^import .*?from .*?;\s*$/gm,'').replace(/^export /gm,'');
const script=[engine,timeline,app].map(inline).join('\n').replace("'assets/cute-fantasy-atlas.png'",()=>JSON.stringify(embedded));
const result=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="app.js"></script>',()=>'<script>'+script+'</script>');
const target=process.argv[2]||new URL('../playtest.html',import.meta.url);
await writeFile(target,result);
console.log('Standalone preview created with embedded art');
