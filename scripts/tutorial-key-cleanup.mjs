/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {request} from '@playwright/test';
import fs from 'node:fs/promises';
const base=process.env.GOPURA_PREVIEW_URL;if(!base)throw Error('Actual managed Preview origin required');
const api=await request.newContext({baseURL:base,extraHTTPHeaders:{'X-Requested-With':'Gopura'}});
const login=await api.post('/api/v1/auth/login',{data:{email:'owner@navya.demo',password:'Demo@12345'}});if(!login.ok())throw Error('Fictional owner sign-in failed: '+login.status());
const ws=(await (await api.get('/api/v1/workspaces')).json()).items.find(x=>x.name==='Navya Agents');if(!ws)throw Error('Expected fictional workspace absent');
const headers={'X-Workspace-Id':String(ws.id)};
const toolsets=(await (await api.get('/api/v1/toolsets',{headers})).json()).items;
const own=toolsets.filter(x=>x.name==='Tutorial invoice checker'&&/^tutorial-invoice-20261204\d{6}$/.test(x.slug));
const ids=new Set(own.map(x=>Number(x.id)));
const keys=(await (await api.get('/api/v1/keys',{headers})).json()).items;
const active=keys.filter(k=>ids.has(Number(k.toolset_id))&&k.environment==='test'&&!k.revoked_at);
const revoked=[];for(const k of active){const r=await api.post(`/api/v1/keys/${k.id}/revoke`,{headers,data:{}});if(!r.ok())throw Error('Tutorial-only revocation failed');revoked.push(k.id);}
const after=(await (await api.get('/api/v1/keys',{headers})).json()).items;
const remaining=after.filter(k=>ids.has(Number(k.toolset_id))&&k.environment==='test'&&!k.revoked_at).length;
await api.post('/api/v1/auth/logout',{data:{}});await api.dispose();
await fs.writeFile('tutorial/KEY_CLEANUP.json',JSON.stringify({scope:'Only this task date/prefix/name disposable tutorial toolsets; no seed or unrelated keys',fixtureToolsets:own.map(x=>({id:x.id,slug:x.slug})),revoked,remainingActive:remaining,status:remaining?'FAIL':'PASS',generatedAt:new Date().toISOString()},null,2)+'\n');console.log('Tutorial key cleanup:',revoked.length,'revoked;',remaining,'remaining active');if(remaining)process.exitCode=1;
