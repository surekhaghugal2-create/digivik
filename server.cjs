// Zero-dependency local-only static server.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname,port=Number(process.env.PORT||5175);
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.ico':'image/x-icon'};
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=pathname==='/'?'index.html':decodeURIComponent(pathname).replace(/^\/+/, '');
  const target=path.resolve(root,file);
  if(!target.startsWith(root+path.sep)&&target!==path.resolve(root,'index.html')){res.writeHead(403).end('Forbidden');return;}
  fs.readFile(target,(err,data)=>{if(err){res.writeHead(404).end('Not found');return;}
    res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(data);});
});
server.listen(port,'127.0.0.1',()=>console.log(`DIGIVIK_WorkFlow ready: http://localhost:${port}`));
server.on('error',e=>{console.error('Unable to start server:',e.message);process.exitCode=1;});
