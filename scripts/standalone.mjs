import { readFile,writeFile } from 'node:fs/promises';
const src=new URL('../www/',import.meta.url);
const [html,css,engine,app,atlas]=await Promise.all([
  ...['index.html','style.css','engine.js','app.js'].map(x=>readFile(new URL(x,src),'utf8')),
  readFile(new URL('assets/cute-fantasy-atlas.png',src))
]);
const embedded='data:image/png;base64,'+atlas.toString('base64');
const script=engine.replace(/^export /gm,'')+'\n'+app.replace(/^import .*?from .*?;\s*$/m,'').replace("'assets/cute-fantasy-atlas.png'",()=>JSON.stringify(embedded));
const result=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="app.js"></script>',()=>'<script>'+script+'</script>');
const target=process.argv[2]||new URL('../playtest.html',import.meta.url);
await writeFile(target,result);
console.log('Standalone preview created with embedded art');
