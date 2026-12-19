// A local privacy screen. Firestore access is always checked separately.
const credentialKey='pos-white-credential'
const privacyState='pos-white-masked'
const randomBytes=()=>crypto.getRandomValues(new Uint8Array(32))
const encodeBytes=b=>btoa(String.fromCharCode(...new Uint8Array(b)))
const decodeBytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const b64URL=b=>encodeBytes(b).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')
async function deviceAvailable(){
 if(!window.isSecureContext||!window.PublicKeyCredential||!location.hostname||location.hostname==='127.0.0.1')return false
 try{return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()}catch{return false}
}
async function showDeviceStatus(){
 const hint=document.getElementById('bioMsg')
 if(!hint)return
 const enabled=!!localStorage.getItem(credentialKey)
 const can=await deviceAvailable()
 if(!hint.isConnected)return
 hint.textContent=can?(enabled?'本機已啟用。顯示私人資料或退出遮罩時，會要求裝置驗證。':'可使用裝置鎖，例如指紋、面容或密碼。只適用於這個瀏覽器。'):'此環境未能使用裝置驗證。請使用支援裝置鎖的瀏覽器及安全網址。'
 const control=document.querySelector('[data-act="toggle:biometric"]')
 if(control)control.disabled=!can&&!enabled
}
const hashBytes=async bytes=>new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
async function checkClient(credential,challenge,method){
 const res=credential.response
 const client=JSON.parse(new TextDecoder().decode(res.clientDataJSON))
 if(credential.type!=='public-key'||client.origin!==location.origin||client.crossOrigin||client.type!==method||client.challenge!==b64URL(challenge))throw Error('origin')
 const data=new Uint8Array(method==='webauthn.get'?res.authenticatorData:res.getAuthenticatorData())
 const rp=await hashBytes(new TextEncoder().encode(location.hostname))
 if(data.length<37||(data[32]&5)!==5||!rp.every((v,i)=>data[i]===v))throw Error('unverified')
 return data
}
// WebAuthn returns ES256 signatures as DER, Web Crypto expects fixed width r,s.
function signatureBytes(buffer){
 const bytes=new Uint8Array(buffer),pair=new Uint8Array(64)
 if(bytes[0]!==48||bytes[1]!==bytes.length-2||bytes.length>72)throw Error('signature')
 let offset=2
 for(const end of [32,64]){
  if(bytes[offset++]!==2)throw Error('integer')
  let len=bytes[offset++]
  if(len>33||!len||offset+len>bytes.length||bytes[offset]&128)throw Error('length')
  if(len===33){if(bytes[offset++]!==0)throw Error('size');len--}
  pair.set(bytes.subarray(offset,offset+len),end-len)
  offset+=len
 }
 if(offset!==bytes.length)throw Error('size')
 return pair
}
async function deviceCheck(){
 const key=localStorage.getItem(credentialKey)
 if(!key)return false
 try{
  const challenge=randomBytes()
  const credential=await navigator.credentials.get({publicKey:{challenge,userVerification:'required',allowCredentials:[{type:'public-key',id:decodeBytes(key),transports:['internal']}],timeout:45000}})
  if(!credential||encodeBytes(credential.rawId)!==key)return false
  const data=await checkClient(credential,challenge,'webauthn.get')
  const record=localStorage.getItem(credentialKey+'-spki')
  // Pre-upgrade screens retained only the credential ID. The browser must
  // still prove user verification against the original platform authenticator.
  if(!record)return localStorage.getItem(credentialKey+'-version')===null
  const {alg,spki}=JSON.parse(record),es=alg===-7
  if(!es&&alg!==-257)return false
  const publicKey=await crypto.subtle.importKey('spki',decodeBytes(spki),es?{name:'ECDSA',namedCurve:'P-256'}:{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
  const res=credential.response
  const signed=new Uint8Array(data.length+32)
  signed.set(data);signed.set(await hashBytes(res.clientDataJSON),data.length)
  return await crypto.subtle.verify(es?{name:'ECDSA',hash:'SHA-256'}:{name:'RSASSA-PKCS1-v1_5'},publicKey,es?signatureBytes(res.signature):res.signature,signed)
 }catch{return false}
}
let verifying=false
async function configureDevice(){
 if(verifying)return
 verifying=true
 try{
  if(localStorage.getItem(credentialKey)){
   if(!await deviceCheck())throw Error()
   for(const k of [credentialKey,credentialKey+'-version',credentialKey+'-spki'])localStorage.removeItem(k)
   sessionStorage.removeItem(privacyState)
  }else{
   if(!await deviceAvailable())throw Error()
   const challenge=randomBytes()
   const c=await navigator.credentials.create({publicKey:{challenge,rp:{name:'PersonalOS'},user:{id:randomBytes(),name:'PersonalOS',displayName:'裝置私隱遮罩'},pubKeyCredParams:[{alg:-7,type:'public-key'},{alg:-257,type:'public-key'}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},timeout:45000}})
   await checkClient(c,challenge,'webauthn.create')
   const alg=c.response.getPublicKeyAlgorithm(),pk=c.response.getPublicKey()
   if(!pk||![-7,-257].includes(alg))throw Error()
   localStorage.setItem(credentialKey+'-spki',JSON.stringify({spki:encodeBytes(pk),alg}))
   localStorage.setItem(credentialKey+'-version','2')
   localStorage.setItem(credentialKey,encodeBytes(c.rawId))
  }
  render()
 }catch{if($('#bioMsg'))$('#bioMsg').textContent='未能完成驗證。請檢查裝置鎖及瀏覽器支援。'}
 finally{verifying=false}
}
function maskedDisplay(){return sub==='display'&&hidden}
function updatePrivacy(){
 if(maskedDisplay()&&localStorage.getItem(credentialKey))sessionStorage.setItem(privacyState,'1')
 else sessionStorage.removeItem(privacyState)
}
async function leaveMask(exit){
 if(verifying||!db||!maskedDisplay())return
 verifying=true
 try{
  if(localStorage.getItem(credentialKey)&&!await deviceCheck()){
   if($('#maskMsg'))$('#maskMsg').textContent='未能確認身份，私人資料仍然隱藏。'
   syncHistory()
   return
  }
  if(!db||!maskedDisplay())return
  hidden=false;updatePrivacy()
  if(exit)return backPage()
  render()
 }finally{verifying=false}
}
