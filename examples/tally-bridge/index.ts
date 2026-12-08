/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import WebSocket from 'ws';

const target=process.env.GOPURA_BRIDGE_URL;
const token=process.env.GOPURA_BRIDGE_TOKEN;
const tallyUrl=process.env.TALLY_URL??'http://127.0.0.1:9000';
const reconnectMs=Math.max(250,Number(process.env.GOPURA_BRIDGE_RECONNECT_MS??1500));
const allowed=new Set(['companies','ledgers','balance','vouchers','stock']);
if(!target||!token) throw new Error('Set GOPURA_BRIDGE_URL and GOPURA_BRIDGE_TOKEN');
let socket:WebSocket|undefined,stopped=false,reconnectTimer:NodeJS.Timeout|undefined;
function scheduleReconnect(){if(stopped||reconnectTimer)return;reconnectTimer=setTimeout(()=>{reconnectTimer=undefined;connect()},reconnectMs)}
async function requestTally(operation:string,payload:Record<string,unknown>){
  const query=new URLSearchParams({operation});for(const [key,value] of Object.entries(payload))if(value!==undefined&&value!==null)query.set(key,String(value));
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
  try{const response=await fetch(`${tallyUrl.replace(/\/$/,'')}/?${query}`,{signal:controller.signal}),body=await response.text();if(!response.ok)throw new Error(`Fake Tally returned HTTP ${response.status}`);if(Buffer.byteLength(body,'utf8')>200*1024)throw new Error('Tally XML response exceeds 200KB');if(!/^\s*<\s*(?:ENVELOPE|TALLY|RESPONSE)\b/i.test(body))throw new Error('Tally response was not XML');return body}finally{clearTimeout(timer)}
}
function connect(){
  if(stopped)return;socket=new WebSocket(target!,{headers:{authorization:`Bearer ${token}`},maxPayload:216*1024});
  socket.on('open',()=>process.stdout.write('Tally bridge connected\n'));
  socket.on('message',async data=>{let message:any;try{message=JSON.parse(String(data))}catch{socket?.close(1007,'Invalid JSON');return}
    if(message.type==='bridge.handshake'){if(message.version!==1||typeof message.nonce!=='string'||message.correlationId!==message.nonce){socket?.close(1008,'Invalid handshake');return}socket?.send(JSON.stringify({type:'bridge.handshake_ack',version:1,nonce:message.nonce,correlationId:message.correlationId}));return}
    if(message.type!=='bridge.request')return;const correlationId=String(message.correlationId??''),operation=String(message.operation??'');
    if(message.version!==1||!correlationId||!allowed.has(operation)){socket?.send(JSON.stringify({type:'bridge.response',version:1,correlationId,ok:false,error:'Operation is not allowlisted'}));return}
    try{const xml=await requestTally(operation,message.payload&&typeof message.payload==='object'?message.payload:{});socket?.send(JSON.stringify({type:'bridge.response',version:1,correlationId,ok:true,xml}))}catch(error){socket?.send(JSON.stringify({type:'bridge.response',version:1,correlationId,ok:false,error:error instanceof Error?error.message:'Tally request failed'}))}
  });
  socket.on('close',()=>{if(!stopped){process.stdout.write('Tally bridge offline; retrying\n');scheduleReconnect()}});socket.on('error',()=>{});
}
function stop(){stopped=true;if(reconnectTimer)clearTimeout(reconnectTimer);socket?.close(1000,'Bridge stopped')}
process.once('SIGINT',stop);process.once('SIGTERM',stop);connect();
