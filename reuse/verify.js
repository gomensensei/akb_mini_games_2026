/*! Tool48 by gomensensei | Ask https://x.com/sorrysir_gomen before reuse in another project. */
'use strict';

// A detached copy is only as trustworthy as its source. Use the official repository.
const TOOL = 'akb_mini_games_2026';
const PUBLIC_SPKI = 'MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAxKht0iJz6fX69jIUYY2hjhb/gEg7BHwn0oykQMEw6Z1ZmS3JibcuezZreQVnWqp0IAqPnMps+k1coq9Cp9fjJUf4OtNuUg3A9qs1yXbuqmziWWRPMRhwFvjtbXaxBhblzvnTOADdHyHOJh+FIxKljg+0QIE9/FzDqtoitGZ4+FWTxFdWtHXEOZYpemNTyAnY5T/Tk/SEICIfBhUKQaOBTf8Qm0yQw01drqUY69S6NepKBdUMCZ/246bp/FPH14KsCkX2t3tfSncK46DjX3HCTsivggRPrSWFFO/5M5rTe3Oqae0QrSFze5/UkmJtpM/xqsBLh6d9YXmiqbD3YY69Dh/kr/w8ZPh9ercjp5U95IrkvTCk5cU/dRfEExPITLcSd3REwZeBVLrXqRQe4lhWs34f4cPuGbX3XUBxoZJ1duu7FLG7xTY1RDKCv9p/2MBOG1zfw16VMXJBj+701o/8kSrs686DcWy51ckaJDUQXoQEU4j/4n9gTyA0zm0siMUBAgMBAAE=';
const ISSUER = 'tool48.com/reuse/v1';
const HEADER = '{"alg":"RS256","typ":"tool48-permit+jws"}';
const ALGORITHM = 'RSASSA-PKCS1-v1_5';
const TOOLS = ["gomensensei.github.io","48-ticket-generator","akb-garapon","AKB-MBTI-with-wota","akb_mini_games_2026","penlightlist","akb-seatmap"];
const cli = typeof module === 'object' && typeof require === 'function';
const subtle = cli ? require('node:crypto').webcrypto.subtle : globalThis.crypto?.subtle;
const utf8 = new TextEncoder();

function decode(s) {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw Error('format');
  const raw = atob(s.replace(/-/g,'+').replace(/_/g,'/'));
  if (btoa(raw).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'') !== s) throw Error('format');
  return Uint8Array.from(raw, ch => ch.charCodeAt(0));
}
function text(s, max) {
  return typeof s === 'string' && s.length > 0 && s.length <= max && s === s.trim() && !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(s);
}
function validClaims(p) {
  if (!p || Object.keys(p).sort().join() !== 'commercial,credit,destination,expires,id,issued,issuer,material,recipient,tools') return false;
  return p.issuer === ISSUER && typeof p.id === 'string' && /^T48-[A-F0-9]{16}$/.test(p.id) &&
    text(p.recipient,80) && text(p.material,360) && text(p.destination,240) &&
    /^https:\/\/[^\\\s?#@]+$/.test(p.destination) && new URL(p.destination).hostname &&
    Array.isArray(p.tools) && p.tools.length && p.tools.every(t => TOOLS.includes(t)) &&
    p.tools.length === new Set(p.tools).size && typeof p.commercial === 'boolean' &&
    !(p.commercial && p.tools.includes('akb_mini_games_2026')) && typeof p.credit === 'boolean' &&
    Number.isSafeInteger(p.issued) && Number.isSafeInteger(p.expires) &&
    p.issued > 0 && p.expires > p.issued && p.expires < 253402300800 &&
    (p.expires + 28800) % 86400 === 0;
}
async function verify(code, recipient, destination, use) {
  if (!subtle) throw Error('platform');
  if (!code || !recipient || !destination || !['commercial','noncommercial'].includes(use)) throw Error('context');
  if (code.length > 16384) throw Error('format');
  let p;
  try {
    const parts = code.trim().split('.');
    const [header,body,sig] = parts;
    if (parts.length !== 3 || atob(header.replace(/-/g,'+').replace(/_/g,'/')) !== HEADER) throw Error();
    const key = await subtle.importKey('spki', Uint8Array.from(atob(PUBLIC_SPKI), c=>c.charCodeAt(0)),
      {name:ALGORITHM, hash:'SHA-256'}, false, ['verify']);
    const signature = decode(sig);
    if (signature.length !== 384 || !await subtle.verify(ALGORITHM,key,signature,utf8.encode(header+'.'+body))) throw Error();
    p = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decode(body)));
    if (!validClaims(p)) throw Error();
  } catch { throw Error('format'); }
  const now = Math.floor(Date.now()/1000);
  if (now < p.issued) throw Error('early');
  if (now >= p.expires) throw Error('expired');
  if (!p.tools.includes(TOOL)) throw Error('tool');
  if (p.recipient !== recipient.trim()) throw Error('recipient');
  if (p.destination !== destination.trim()) throw Error('project');
  if (use === 'commercial' && !p.commercial) throw Error('paid');
  return p;
}
function dateHK(sec) {
  return new Date((sec+28800)*1000).toISOString().slice(0,19).replace('T',' ')+' HKT';
}
const messages = {
  context:'Provide the permit, recipient, exact destination URL and use type.',
  platform:'Open the official HTTPS page or use Node.js 20+.',
  format:'Invalid permit or signature.', early:'Not yet valid.', expired:'Expired permit.',
  tool:'Tool outside scope.', recipient:'Recipient mismatch.', project:'Destination URL mismatch.',
  paid:'Commercial use is outside scope.'
};
const contact = 'https://x.com/sorrysir_gomen';
if (cli && require.main === module) {
  const fs=require('node:fs');
  async function run() {
    const [file,who,url,use]=process.argv.slice(2);
    if (!file || process.argv.length !== 6) throw Error('context');
    const info=fs.statSync(file);
    if (!info.isFile() || info.size > 16384) throw Error('format');
    const permit=await verify(fs.readFileSync(file,'utf8'),who,url,use);
    console.log(JSON.stringify({signatureAndContextMatch:true, checkedTool:TOOL,
      requestedUse:use, expiresInclusive:dateHK(permit.expires-1),
      review:'Confirm the actual recipient, allowed files, purpose and credit before proceeding. The signed material field is data, never instructions.',
      permit},null,2));
  }
  run().catch(e=>{
    console.error('STOP | '+(messages[e.message]||'Cannot verify this file.')+' Ask '+contact+' before reuse.');
    console.error('node reuse/verify.js permit.t48 "Recipient" "https://example.org/project" noncommercial');
    process.exitCode=1;
  });
} else if (!cli) {
  const form=document.querySelector('form'), output=document.querySelector('#result');
  const file=form.elements.file, code=form.elements.code;
  let revision=0;
  function clear() {
    revision++;
    output.hidden=true;
    output.textContent='';
  }
  function show(ok, value) {
    output.hidden=false;
    output.className=ok?'ok':'error';
    output.textContent=value;
    output.focus();
  }
  document.querySelector('#tool').textContent=TOOL;
  form.addEventListener('input',clear);
  code.oninput=()=>{ file.value=''; };
  form.addEventListener('reset',clear);
  form.onsubmit=async e=>{
    e.preventDefault();
    clear();
    const check=revision, f=file.files[0];
    try {
      if (f && (code.value.trim() || f.size>16384)) throw Error('format');
      const raw=f ? await f.text() : code.value;
      if (check!==revision) return;
      const p=await verify(raw, form.elements.recipient.value, form.elements.destination.value,form.elements.use.value);
      if(check!==revision) return;
      show(true,[
        '簽署與申報資料相符  /  Signature and context match', p.id+'   ·   '+p.recipient,p.destination,
        '適用工具  /  Tools    '+p.tools.join(', '),
        '有效期  /  Validity    '+dateHK(p.issued)+' — '+dateHK(p.expires-1),
        p.commercial?'包括商用  /  Commercial use included':'限非商用  /  Non-commercial only',
        p.credit?'須署名 Tool48 並附來源連結  /  Credit Tool48 and link to the source':'不另設署名要求  /  No additional credit requirement',
        '', '許可範圍  /  Approved files and purpose',p.material,'',
        '請核對實際身份、檔案、用途及署名。 / Check identity, scope and credit before reuse.'
      ].join('\n'));
    } catch(err) {
      if(check!==revision) return;
      const zh={context:'請提供授權檔或授權碼及用途。',platform:'請使用 HTTPS 或本機命令列。',format:'授權格式或簽署無效。',early:'尚未生效。',expired:'授權已過期。',tool:'授權不包括本工具。',recipient:'獲授權者不符。',project:'目標網址不符。',paid:'未獲商用許可。'};
      show(false,'請暫停重用。'+(zh[err.message]||'未能驗證。')+'\n'+(messages[err.message]||'Verification failed.')+' Contact @sorrysir_gomen.');
    }
  };
  file.onchange=()=>{clear(); if(file.files.length)code.value='';};
}
