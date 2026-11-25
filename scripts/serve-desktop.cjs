// Local preview of the real exported browser build. No external bind or cloud hosting.
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(process.argv[2]||'dist/desktop');
const index=path.join(root,'index.html');
if(!fs.existsSync(index))throw Error('Run the Expo web export first.');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.map':'application/json','.bin':'application/octet-stream'};
const server=http.createServer((req,res)=>{
 res.setHeader('Cross-Origin-Opener-Policy','same-origin');
 res.setHeader('Cross-Origin-Embedder-Policy','credentialless');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
 let name;
 try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);res.end();return;}
 let file=path.resolve(root,'.'+name);
 if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){
  if(path.extname(name)){res.writeHead(404);res.end();return;}
  file=index;
 }
 res.setHeader('Content-Type',mime[path.extname(file).toLowerCase()]||'application/octet-stream');
 res.setHeader('Content-Length',fs.statSync(file).size);
 if(req.method==='HEAD'){res.end();return;}
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
});
server.on('error',e=>{console.error('Desktop server:',e.message);process.exitCode=1;});
server.listen(8081,'localhost',()=>console.log('Trainote Desktop: http://localhost:8081/ (keep this terminal open; Ctrl+C stops it)'));
