(()=>{
 const button=document.getElementById("apkDownloadButton");
 const status=document.getElementById("apkDownloadStatus");
 if(!button||!status)return;
 const apkUrl="./downloads/iceh-app-debug.apk";
 button.disabled=true;
 button.textContent="Baixar aplicativo Android (APK) — arquivo em preparação";
 fetch(apkUrl,{method:"HEAD",cache:"no-store"}).then(response=>{
  const type=(response.headers.get("content-type")||"").toLowerCase();
  const valid=response.ok&&(type.includes("application/vnd.android.package-archive")||type.includes("application/octet-stream"));
  if(valid){
   button.disabled=false;
   button.textContent="Baixar aplicativo Android (APK)";
   button.addEventListener("click",()=>{window.location.href=apkUrl;});
   status.textContent="APK detectado neste Preview. É uma versão Debug de testes; confira a origem antes de instalar.";
  }else{
   status.textContent="Botão criado. O arquivo APK ainda não foi hospedado; o download será ativado automaticamente quando estiver disponível.";
  }
 }).catch(()=>{
  status.textContent="Botão criado, mas não foi possível confirmar o arquivo. O download permanece desativado para evitar um link quebrado.";
 });
})();
