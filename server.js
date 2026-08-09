const express = require('express');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { ExpressPeerServer } = require('peer');

const app = express();
const server = http.createServer(app);
app.use(express.json());
app.use(function(req,res,next){
  res.header('Access-Control-Allow-Origin','*');
  res.header('Access-Control-Allow-Headers','*');
  if(req.method==='OPTIONS') return res.sendStatus(204);
  next();
});
const peerServer = ExpressPeerServer(server);
app.use('/peerjs', peerServer);

app.use(express.static(path.join(__dirname, 'public')));

const KEYS_FILE = path.join(__dirname, 'keys.json');
function loadKeys(){ try{ return JSON.parse(fs.readFileSync(KEYS_FILE,'utf8')); }catch(e){ return {}; } }
function saveKeys(db){ try{ fs.writeFileSync(KEYS_FILE, JSON.stringify(db,null,2)); }catch(e){ console.log('Error:', e.message); } }
function tokenOk(req){ return process.env.ADMIN_TOKEN && req.query.token === process.env.ADMIN_TOKEN; }

app.get('/api/verify', function(req,res){
  const k = String(req.query.key||'').trim().toUpperCase();
  const db = loadKeys();
  if(db[k] && db[k].activa) res.json({valid:true, name:db[k].name});
  else res.json({valid:false});
});

app.get('/api/admin/add', function(req,res){
  if(!tokenOk(req)) return res.status(403).json({error:'Token incorrecto'});
  const name = String(req.query.name||'Cliente').slice(0,60);
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s=''; for(let i=0;i<8;i++) s += abc[Math.floor(Math.random()*abc.length)];
  const key = 'DUS-' + s.slice(0,4) + '-' + s.slice(4);
  const db = loadKeys();
  db[key] = { name:name, creada:new Date().toISOString(), activa:true };
  saveKeys(db);
  res.json({ok:true, clave:key, cliente:name});
});

app.get('/api/admin/list', function(req,res){
  if(!tokenOk(req)) return res.status(403).json({error:'Token incorrecto'});
  res.json(loadKeys());
});

app.post('/api/admin/restore', function(req,res){
  if(!tokenOk(req)) return res.status(403).json({error:'Token incorrecto'});
  if(!req.body || typeof req.body !== 'object') return res.status(400).json({error:'JSON inválido'});
  saveKeys(req.body);
  res.json({ok:true, total:Object.keys(req.body).length});
});

app.get('/api/admin/deactivate', function(req,res){
  if(!tokenOk(req)) return res.status(403).json({error:'Token incorrecto'});
  const k = String(req.query.key||'').trim().toUpperCase();
  const db = loadKeys();
  if(db[k]){ db[k].activa=false; saveKeys(db); res.json({ok:true, clave:k}); }
  else res.json({ok:false, error:'Clave no encontrada'});
});

app.get('/api/hello', function(req,res){
  res.json({ok:true, app:'DateUltraSoccer Server', hora:new Date().toISOString()});
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, function(){ console.log('Servidor DateUltraSoccer activo en puerto '+PORT); });
