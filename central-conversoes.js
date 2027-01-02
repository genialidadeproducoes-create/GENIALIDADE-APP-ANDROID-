"use strict";
(() => {
 const $=id=>document.getElementById(id);
 const definitions={
 time:{rational:true,units:[["Microssegundo (µs)","1","1000000"],["Milissegundo (ms)","1","1000"],["Segundo (s)","1","1"],["Minuto (min)","60","1"],["Hora (h)","3600","1"],["Dia de 24 h","86400","1"],["Semana","604800","1"],["Mês médio gregoriano","2629746","1"],["Ano médio gregoriano","31556952","1"]]},
 length:{rational:true,units:[["Milímetro (mm)","1","1000"],["Centímetro (cm)","1","100"],["Metro (m)","1","1"],["Quilômetro (km)","1000","1"],["Polegada (in)","0.0254","1"],["Pé (ft)","0.3048","1"],["Jarda (yd)","0.9144","1"],["Milha terrestre","1609.344","1"],["Milha náutica","1852","1"]]},
 area:{rational:true,units:[["Metro quadrado (m²)","1","1"],["Are (a)","100","1"],["Hectare (ha)","10000","1"],["Acre internacional","4046.8564224","1"],["Alqueire paulista (SP; referência regional)","24200","1"],["Alqueire mineiro (MG; referência regional)","48400","1"],["Quilômetro quadrado (km²)","1000000","1"]]},
 volume:{rational:true,units:[["Mililitro (mL)","0.000001","1"],["Litro (L)","0.001","1"],["Metro cúbico (m³)","1","1"],["Galão americano (US gal)","0.003785411784","1"],["Galão imperial (Imp gal)","0.00454609","1"],["Onça fluida americana (US fl oz)","0.0000295735295625","1"],["Onça fluida imperial (Imp fl oz)","0.0000284130625","1"],["Xícara americana (US cup)","0.0002365882365","1"],["Pinta líquida americana (US liq pt)","0.000473176473","1"],["Quarto líquido americano (US liq qt)","0.000946352946","1"],["Pinta imperial (Imp pt)","0.00056826125","1"],["Quarto imperial (Imp qt)","0.0011365225","1"],["Polegada cúbica (in³)","0.000016387064","1"],["Pé cúbico (ft³)","0.028316846592","1"],["Jarda cúbica (yd³)","0.764554857984","1"]]},
 current:{rational:true,units:[["Ampere (A)","1","1"],["Quiloampere (kA)","1000","1"],["Miliampere (mA)","0.001","1"],["Microampere (µA)","0.000001","1"]]},
 charge:{rational:true,units:[["Coulomb (C)","1","1"],["Quilocoulomb (kC)","1000","1"],["Milicoulomb (mC)","0.001","1"],["Ampere-hora (Ah)","3600","1"],["Miliampere-hora (mAh)","3.6","1"]]},
 voltage:{rational:true,units:[["Volt (V)","1","1"],["Quilovolt (kV)","1000","1"],["Milivolt (mV)","0.001","1"],["Microvolt (µV)","0.000001","1"]]},
 resistance:{rational:true,units:[["Ohm (Ω)","1","1"],["Quilohm (kΩ)","1000","1"],["Megaohm (MΩ)","1000000","1"],["Miliohm (mΩ)","0.001","1"]]},
 conductance:{rational:true,units:[["Siemens (S)","1","1"],["Milisiemens (mS)","0.001","1"],["Microsiemens (µS)","0.000001","1"],["Nanosiemens (nS)","0.000000001","1"]]},
 capacitance:{rational:true,units:[["Farad (F)","1","1"],["Milifarad (mF)","0.001","1"],["Microfarad (µF)","0.000001","1"],["Nanofarad (nF)","0.000000001","1"],["Picofarad (pF)","0.000000000001","1"]]},
 frequency:{rational:true,units:[["Hertz (Hz)","1","1"],["Quilohertz (kHz)","1000","1"],["Megahertz (MHz)","1000000","1"],["Gigahertz (GHz)","1000000000","1"]]},
 magneticFlux:{rational:true,units:[["Weber (Wb)","1","1"],["Milliweber (mWb)","0.001","1"],["Microweber (µWb)","0.000001","1"]]},
 magneticFluxDensity:{rational:true,units:[["Tesla (T)","1","1"],["Militesla (mT)","0.001","1"],["Microtesla (µT)","0.000001","1"]]},
 magneticField:{rational:true,units:[["Ampere por metro (A/m)","1","1"],["Quiloampere por metro (kA/m)","1000","1"]]},
 inductance:{rational:true,units:[["Henry (H)","1","1"],["Milihenry (mH)","0.001","1"],["Microhenry (µH)","0.000001","1"]]},
 apparentPower:{rational:true,units:[["Volt-ampere (VA)","1","1"],["Quilovolt-ampere (kVA)","1000","1"],["Megavolt-ampere (MVA)","1000000","1"]]},
 reactivePower:{rational:true,units:[["Volt-ampere reativo (var)","1","1"],["Quilovar (kvar)","1000","1"],["Megavar (Mvar)","1000000","1"]]},
 pressure:{rational:true,units:[["Pascal (Pa)","1","1"],["Quilopascal (kPa)","1000","1"],["Megapascal (MPa)","1000000","1"],["Bar","100000","1"],["Atmosfera padrão (atm)","101325","1"],["PSI (lbf/in²)","6894.757293168","1"],["Milímetro de mercúrio convencional (mmHg; Hg a 0 °C, g₀)","133.322387415","1"]]},
 mass:{rational:true,units:[["Miligrama (mg)","1","1000000"],["Grama (g)","1","1000"],["Quilograma (kg)","1","1"],["Tonelada métrica (t)","1000","1"],["Onça avoirdupois (oz)","0.028349523125","1"],["Libra avoirdupois (lb)","0.45359237","1"]]},
 speed:{rational:true,units:[["Metro por segundo (m/s)","1","1"],["Quilômetro por hora (km/h)","5","18"],["Milha por hora (mph)","0.44704","1"],["Nó internacional (kn)","463","900"],["Pé por segundo (ft/s)","0.3048","1"]]},
 acceleration:{rational:true,units:[["Metro por segundo ao quadrado (m/s²)","1","1"],["Aceleração padrão da gravidade (g₀)","9.80665","1"],["Pé por segundo ao quadrado (ft/s²)","0.3048","1"]]},
 force:{rational:true,units:[["Newton (N)","1","1"],["Quilonewton (kN)","1000","1"],["Dina (dyn)","1","100000"],["Quilograma-força (kgf)","9.80665","1"],["Libra-força (lbf)","4.4482216152605","1"]]},
 energy:{rational:true,units:[["Joule (J)","1","1"],["Quilojoule (kJ)","1000","1"],["Caloria termoquímica (cal)","4.184","1"],["Caloria IT (calIT)","4.1868","1"],["Watt-hora (Wh)","3600","1"],["Quilowatt-hora (kWh)","3600000","1"],["Elétron-volt (eV)","0.0000000000000000001602176634","1"],["Erg","0.0000001","1"],["BTU internacional (BTU IT)","1055.05585262","1"]]},
 power:{rational:true,units:[["Watt (W)","1","1"],["Quilowatt (kW)","1000","1"],["Megawatt (MW)","1000000","1"],["Cavalo-vapor mecânico (hp)","745.69987158227022","1"],["Cavalo-vapor métrico (cv)","735.49875","1"]]},
 density:{rational:true,units:[["Quilograma por metro cúbico (kg/m³)","1","1"],["Grama por centímetro cúbico (g/cm³)","1000","1"],["Grama por mililitro (g/mL)","1000","1"],["Quilograma por litro (kg/L)","1000","1"],["Libra por pé cúbico (lb/ft³)","16.01846337396","1"]]},
 flow:{rational:true,units:[["Metro cúbico por segundo (m³/s)","1","1"],["Metro cúbico por hora (m³/h)","1","3600"],["Litro por segundo (L/s)","1","1000"],["Litro por minuto (L/min)","1","60000"],["Galão americano por minuto (US gpm)","0.003785411784","60"]]},
 dynamicViscosity:{rational:true,units:[["Pascal-segundo (Pa·s)","1","1"],["Milipascal-segundo (mPa·s)","1","1000"],["Centipoise (cP)","1","1000"],["Poise (P)","0.1","1"]]},
 kinematicViscosity:{rational:true,units:[["Metro quadrado por segundo (m²/s)","1","1"],["Stokes (St)","0.0001","1"],["Centistokes (cSt)","0.000001","1"]]}
 };
 const temperature={toC:(v,u)=>u==="C"?v:u==="F"?(v-32)*5/9:v-273.15,fromC:(v,u)=>u==="C"?v:u==="F"?v*9/5+32:v+273.15};
 const historyKey="genialidade-central-conversoes-history-v1",fmt=n=>new Intl.NumberFormat("pt-BR",{maximumFractionDigits:9}).format(n);
 function fill(kind){["From","To"].forEach((suffix,index)=>{const select=$(kind+suffix);select.replaceChildren();definitions[kind].units.forEach((u,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=u[0];select.appendChild(o)});select.value=index===0?"0":String(Math.min(1,definitions[kind].units.length-1))})}
 Object.keys(definitions).forEach(fill);
 ["Celsius (°C)","Fahrenheit (°F)","Kelvin (K)"].forEach((name,i)=>{["temperatureFrom","temperatureTo"].forEach((id,j)=>{const o=document.createElement("option");o.value=["C","F","K"][i];o.textContent=name;$(id).appendChild(o);$(id).value=j===0?"C":"F"})});
 function getHistory(){try{const v=JSON.parse(localStorage.getItem(historyKey)||"[]");return Array.isArray(v)?v.slice(0,50):[]}catch{return []}}
 function renderHistory(){const list=$("history");list.replaceChildren();getHistory().forEach(item=>{const li=document.createElement("li");li.textContent=item;list.appendChild(li)})}
 function record(value){try{const items=getHistory();items.unshift(new Date().toLocaleString("pt-BR")+" — "+value);localStorage.setItem(historyKey,JSON.stringify(items.slice(0,50)));renderHistory()}catch{$("history").textContent="Não foi possível guardar o histórico neste aparelho."}}
 function convert(kind){
  const d=definitions[kind],prefix=kind,raw=$(prefix+"Value").value,from=d.units[Number($(kind+"From").value)],to=d.units[Number($(kind+"To").value)];
  let converted;try{converted=kind==="pressure"?CentralConversoesCore.convertPressure(raw,String(from[1]),String(to[1]),$("pressureReferenceFrom").value,$("pressureReferenceTo").value,$("pressureAmbient").value,9):d.rational?CentralConversoesCore.convertRatios(raw,String(from[1]),String(from[2]),String(to[1]),String(to[2]),9):CentralConversoesCore.convertFactors(raw,String(from[1]),String(to[1]),9)}catch{$(prefix+"Result").textContent=kind==="pressure"?"Confira o valor, o tipo de pressão e a pressão ambiente de referência.":"Informe um número válido.";$(prefix+"Meta").textContent="";return}
  const shown=converted.value.replace(".",",");
  $(prefix+"Result").textContent=shown+" — "+to[0]+(kind==="pressure"?" ("+({absolute:"absoluta",gauge:"manométrica",differential:"diferencial"}[converted.targetReference])+")":"");
  $(prefix+"Meta").textContent="Origem: "+from[0]+". Destino: "+to[0]+". Aritmética exata em relação aos fatores cadastrados; isso não certifica a exatidão metrológica do fator nem da medição. Exibição arredondada para 9 casas (half-away-from-zero). Fração exata antes do arredondamento: "+converted.exactBeforeRounding+". "+(kind==="time"&&[from[0],to[0]].some(label=>label.includes("médio gregoriano"))?"Média gregoriana convencional; não representa mês ou ano civil específico.":d.rational?"Fatores racionais definidos para as unidades indicadas.":"Fatores definidos para as unidades indicadas.")+(kind==="pressure"?" Referência: "+converted.sourceReference+" → "+converted.targetReference+"; pressão ambiente considerada: "+(converted.ambientPa===null?"não aplicável (diferencial)":converted.ambientPa+" Pa")+".":"");
  record(raw+" "+from[0]+" = "+shown+" "+to[0]+(kind==="pressure"?" ("+converted.sourceReference+" → "+converted.targetReference+")":""));
 }
 $("timeConvert").addEventListener("click",()=>convert("time"));
 document.querySelectorAll("[data-convert]").forEach(b=>b.addEventListener("click",()=>convert(b.dataset.convert)));
 document.querySelectorAll("[data-angular-convert]").forEach(b=>b.addEventListener("click",()=>{
  const kind=b.dataset.angularConvert,raw=$(kind+"Value").value,from=$(kind+"From").value,to=$(kind+"To").value;
  const labels={angle:{rad:"rad",deg:"°",rev:"rev"},angularVelocity:{rad_s:"rad/s",deg_s:"°/s",rpm:"rpm",rev_s:"rev/s"},angularFrequency:{rad_s:"rad/s",Hz:"Hz",kHz:"kHz"},angularAcceleration:{rad_s2:"rad/s²",deg_s2:"°/s²",rev_s2:"rev/s²"}};
  try{const r=CentralConversoesCore.convertAngularUnit(raw,kind,from,to,9);$(kind+"Result").textContent=r.value.replace(".",",")+" "+labels[kind][to];$(kind+"Meta").textContent="Expressão simbólica exata: "+r.symbolicExact+" "+labels[kind][to]+". Valor decimal aproximado com π = "+r.piApproximation+"; arredondado para 9 casas. A aproximação não é uma igualdade exata.";record(raw+" "+labels[kind][from]+" = "+r.symbolicExact+" "+labels[kind][to]+" (≈ "+r.value+")")}
  catch(e){$(kind+"Result").textContent="Confira o valor e as unidades da mesma grandeza.";$(kind+"Meta").textContent=e.message}
 }));
 function showRotation(prefix,r){$(prefix+"Result").textContent=r.value.replace(".",",")+" "+r.unit;$(prefix+"Meta").textContent=r.formula+". Fração exata: "+r.exactBeforeRounding+". Resultado calculado exatamente para as entradas informadas; exibição arredondada para 9 casas.";record(r.formula+" = "+r.value+" "+r.unit)}
 $("rotationDisplacementCalculate").addEventListener("click",()=>{try{showRotation("rotationDisplacement",CentralConversoesCore.calculateAngularDisplacement($("rotationW0").value,$("rotationAlpha").value,$("rotationTime").value,9))}catch(e){$("rotationDisplacementResult").textContent="Confira ω₀, α e o tempo."; $("rotationDisplacementMeta").textContent=e.message}});
 $("rotationWorkCalculate").addEventListener("click",()=>{try{showRotation("rotationWork",CentralConversoesCore.calculateRotationalWork($("rotationTorqueWork").value,$("rotationAngleWork").value,9))}catch(e){$("rotationWorkResult").textContent="Informe torque e deslocamento angular."; $("rotationWorkMeta").textContent=e.message}});
 $("rotationPowerCalculate").addEventListener("click",()=>{try{showRotation("rotationPower",CentralConversoesCore.calculateRotationalPower($("rotationTorquePower").value,$("rotationOmegaPower").value,9))}catch(e){$("rotationPowerResult").textContent="Informe torque e velocidade angular."; $("rotationPowerMeta").textContent=e.message}});

 const tempButton=document.createElement("button");tempButton.textContent="Converter";tempButton.addEventListener("click",()=>{
  const raw=$("temperatureValue").value,from=$("temperatureFrom").value,to=$("temperatureTo").value;
  let converted;try{converted=CentralConversoesCore.convertTemperature(raw,from,to,9)}catch(error){$("temperatureResult").textContent=error.message.includes("abaixo do zero absoluto")?"Temperatura abaixo do zero absoluto.":"Informe um valor e uma escala válidos.";return}
  const shown=converted.value.replace(".",",");$("temperatureResult").textContent=shown+" °"+to;$("temperatureMeta").textContent="Conversão afim por frações racionais exatas; exibição arredondada para 9 casas (half-away-from-zero). Fração exata: "+converted.exactBeforeRounding+". Zero absoluto respeitado.";record(raw+" °"+from+" = "+shown+" °"+to);
 });document.querySelector("#temperatura .form-grid").after(tempButton);

 $("dcPowerCalculate").addEventListener("click",()=>{
  try{const r=CentralConversoesCore.calculateDCPower($("dcVoltage").value,$("dcCurrent").value,9);$("dcPowerResult").textContent=r.value.replace(".",",")+" W";$("dcPowerMeta").textContent="CC: P = V × I. Fração exata: "+r.exactBeforeRounding+". Exibição com 9 casas, arredondamento half-away-from-zero.";record($("dcVoltage").value+" V × "+$("dcCurrent").value+" A = "+r.value+" W (CC)")}
  catch(e){$("dcPowerResult").textContent="Confira tensão e corrente."; $("dcPowerMeta").textContent=e.message}
 });
 $("acPowerCalculate").addEventListener("click",()=>{
  try{const r=CentralConversoesCore.calculateACPower($("acVoltage").value,$("acCurrent").value,$("acPF").value,9);$("acPowerResult").textContent="Potência aparente: "+r.apparentVA.replace(".",",")+" VA · Potência ativa: "+r.activeW.replace(".",",")+" W";$("acPowerMeta").textContent="S = V RMS × I RMS. P = S × FP informado. Valores exatos para as entradas fornecidas; potência reativa não calculada. Em ondas não senoidais, use fator de potência verdadeiro medido ou documentado.";record($("acVoltage").value+" V RMS × "+$("acCurrent").value+" A RMS; FP "+$("acPF").value+" → "+r.activeW+" W; "+r.apparentVA+" VA")}
  catch(e){$("acPowerResult").textContent="Confira tensão RMS, corrente RMS e fator de potência."; $("acPowerMeta").textContent=e.message}
 });
 $("frequencyPeriodCalculate").addEventListener("click",()=>{
  try{const r=CentralConversoesCore.calculateFrequencyPeriod($("frequencyForPeriod").value,9);$("frequencyPeriodResult").textContent=r.value.replace(".",",")+" s";$("frequencyPeriodMeta").textContent="T = 1/f. Fração exata: "+r.exactBeforeRounding+". A frequência deve ser positiva.";record($("frequencyForPeriod").value+" Hz → "+r.value+" s (período)")}
  catch(e){$("frequencyPeriodResult").textContent="Informe uma frequência positiva."; $("frequencyPeriodMeta").textContent=e.message}
 });
 document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".panel").forEach(x=>x.classList.toggle("active",x.id===b.dataset.panel))}));
 $("clearHistory").addEventListener("click",()=>{localStorage.removeItem(historyKey);renderHistory()});renderHistory();
 
 $("calendarCalculate").addEventListener("click",()=>{
  const start=$("calendarStart").value,end=$("calendarEnd").value;
  try{const days=CentralConversoesCore.calendarIntervalDays(start,end);$("calendarResult").textContent=days+" dia(s) decorridos no calendário gregoriano (intervalo [início, fim)).";$("calendarMeta").textContent="Início incluído; data final excluída. Para contar ambas as datas do calendário, some 1 dia quando o intervalo for não negativo.";record(start+" até "+end+" = "+days+" dias (gregoriano, [início,fim))")}
  catch(error){$("calendarResult").textContent="Informe duas datas válidas no formato do calendário."; $("calendarMeta").textContent=error.message}
 });
 $("calendarStart").value="2025-01-01";$("calendarEnd").value="2025-02-01";
})();