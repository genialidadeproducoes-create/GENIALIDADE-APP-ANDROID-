(async()=>{
 const link=document.getElementById("apkDownloadLink");
 const status=document.getElementById("apkDownloadStatus");
 if(!link||!status)return;
 try{
  const response=await fetch("./downloads/iceh-app-debug.apk",{method:"HEAD",cache:"no-store"});
  const type=(response.headers.get("content-type")||"").toLowerCase();
  if(response.ok && (type.includes("application/vnd.android.package-archive")||type.includes("application/octet-stream"))){
   link.hidden=false;
   status.textContent="APK disponível neste Preview. Confira se o arquivo é a versão esperada antes de instalar.";
  }else{
   link.hidden=true;
   status.textContent="O APK ainda não foi publicado neste Preview. O botão será liberado automaticamente quando o arquivo validado estiver hospedado aqui.";
  }
 }catch(error){
  link.hidden=true;
  status.textContent="Não foi possível confirmar o APK. O download permanece desativado para evitar um link quebrado.";
 }
})();
