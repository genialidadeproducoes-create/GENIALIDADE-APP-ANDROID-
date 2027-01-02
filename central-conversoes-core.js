"use strict";
(function(root,factory){
  if(typeof module==="object"&&module.exports) module.exports=factory();
  else root.CentralConversoesCore=factory();
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){const t=a%b;a=b;b=t;}return a||1n;}
  function rational(n,d){if(d===0n)throw new RangeError("Divisor zero.");if(d<0n){n=-n;d=-d;}const g=gcd(n,d);return {n:n/g,d:d/g};}
  function parseDecimal(value){
    const s=String(value).trim().replace(",",".");
    const m=s.match(/^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);
    if(!m)throw new TypeError("Número decimal inválido.");
    const exp=Number(m[4]||0), frac=m[3]||"";
    if(!Number.isSafeInteger(exp)||Math.abs(exp)>100||frac.length>100)throw new RangeError("Precisão de entrada fora do limite.");
    let n=BigInt((m[1]==="-"?"-":"")+(m[2]+frac)), d=10n**BigInt(frac.length);
    if(exp>0)n*=10n**BigInt(exp); else if(exp<0)d*=10n**BigInt(-exp);
    return rational(n,d);
  }
  function mul(a,b){return rational(a.n*b.n,a.d*b.d);}
  function div(a,b){return rational(a.n*b.d,a.d*b.n);}
  function add(a,b){return rational(a.n*b.d+b.n*a.d,a.d*b.d);}
  function sub(a,b){return rational(a.n*b.d-b.n*a.d,a.d*b.d);}
  function compare(a,b){const v=a.n*b.d-b.n*a.d;return v<0n?-1:v>0n?1:0;}
  function roundDecimal(r,places=9){
    if(!Number.isInteger(places)||places<0||places>18)throw new RangeError("Casas decimais devem ficar entre 0 e 18.");
    const scale=10n**BigInt(places), negative=r.n<0n, abs=negative?-r.n:r.n;
    let q=abs*scale/r.d, rem=abs*scale%r.d;
    if(rem*2n>=r.d)q+=1n;
    const whole=q/scale, frac=(q%scale).toString().padStart(places,"0");
    return (negative&&q!==0n?"-":"")+whole.toString()+(places?"."+frac:"");
  }
  function convertRatios(value,fromNumerator,fromDenominator,toNumerator,toDenominator,places=9){
    const input=parseDecimal(value), fn=parseDecimal(fromNumerator), fd=parseDecimal(fromDenominator), tn=parseDecimal(toNumerator), td=parseDecimal(toDenominator);
    if(fn.n<=0n||fd.n<=0n||tn.n<=0n||td.n<=0n)throw new RangeError("Razões de unidade devem ser positivas.");
    const exact=div(mul(mul(input,fn),td),mul(fd,tn));
    return {value:roundDecimal(exact,places),exactBeforeRounding:exact.n.toString()+"/"+exact.d.toString(),places,rounding:"half-away-from-zero",classification:exact.d===1n?"exact-rational":"rounded-display"};
  }
  function convertFactors(value,fromFactor,toFactor,places=9){
    const input=parseDecimal(value), from=parseDecimal(fromFactor), to=parseDecimal(toFactor);
    if(from.n<=0n||to.n<=0n)throw new RangeError("Fatores de unidade devem ser positivos.");
    const exact=div(mul(input,from),to);
    return {value:roundDecimal(exact,places),exactBeforeRounding:exact.n.toString()+"/"+exact.d.toString(),places,rounding:"half-away-from-zero",classification:exact.d===1n?"exact-rational":"rounded-display"};
  }
  function convertPressure(value,fromFactor,toFactor,sourceReference,targetReference,ambientPa="101325",places=9){
    const input=parseDecimal(value),from=parseDecimal(fromFactor),to=parseDecimal(toFactor);
    if(from.n<=0n||to.n<=0n)throw new RangeError("Fatores de pressão devem ser positivos.");
    const valid=["absolute","gauge","differential"];
    if(!valid.includes(sourceReference)||!valid.includes(targetReference))throw new TypeError("Referência de pressão inválida.");
    const valuePa=mul(input,from);let ambient=null,resultPa;
    if(sourceReference==="differential"||targetReference==="differential"){
      if(sourceReference!=="differential"||targetReference!=="differential")throw new TypeError("Pressão diferencial exige uma referência de base; não pode ser convertida diretamente em absoluta ou manométrica.");
      resultPa=valuePa;
    }else{
      ambient=parseDecimal(ambientPa);
      if(ambient.n<=0n)throw new RangeError("A pressão ambiente de referência deve ser positiva.");
      const absolutePa=sourceReference==="absolute"?valuePa:add(valuePa,ambient);
      if(absolutePa.n<0n)throw new RangeError("Pressão absoluta não pode ser negativa.");
      resultPa=targetReference==="absolute"?absolutePa:sub(absolutePa,ambient);
    }
    const exact=div(resultPa,to);
    return {value:roundDecimal(exact,places),exactBeforeRounding:exact.n.toString()+"/"+exact.d.toString(),places,rounding:"half-away-from-zero",classification:exact.d===1n?"exact-rational":"rounded-display",sourceReference,targetReference,ambientPa:ambient===null?null:roundDecimal(ambient,3)};
  }
  function convertTemperature(value,from,to,places=9){
    const v=parseDecimal(value), zero=rational(0n,1n), mins={C:rational(-27315n,100n),F:rational(-45967n,100n),K:zero};
    if(!Object.prototype.hasOwnProperty.call(mins,from)||!Object.prototype.hasOwnProperty.call(mins,to))throw new TypeError("Escala de temperatura não suportada.");
    if(compare(v,mins[from])<0)throw new RangeError("Temperatura abaixo do zero absoluto.");
    const c=from==="C"?v:from==="F"?mul(sub(v,rational(32n,1n)),rational(5n,9n)):sub(v,rational(27315n,100n));
    const result=to==="C"?c:to==="F"?add(mul(c,rational(9n,5n)),rational(32n,1n)):add(c,rational(27315n,100n));
    return {value:roundDecimal(result,places),exactBeforeRounding:result.n.toString()+"/"+result.d.toString(),places,rounding:"half-away-from-zero",classification:result.d===1n?"exact-rational":"rounded-display"};
  }
  function calendarMonthLength(year,month){
    if(!Number.isInteger(year)||year<1||!Number.isInteger(month)||month<1||month>12)throw new RangeError("Ano ou mês inválido.");
    const leap=year%4===0&&(year%100!==0||year%400===0);
    return [31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1];
  }
  function calendarIntervalDays(startISO,endISO){
    const valid=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number(s.slice(0,4))>=1&&!Number.isNaN(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
    if(!valid(startISO)||!valid(endISO))throw new TypeError("Use datas válidas no formato AAAA-MM-DD.");
    return (Date.parse(endISO+"T00:00:00Z")-Date.parse(startISO+"T00:00:00Z"))/86400000;
  }

  function calculateDCPower(voltage,current,places=9){
    const v=parseDecimal(voltage),i=parseDecimal(current);
    const exact=mul(v,i);
    return {value:roundDecimal(exact,places),exactBeforeRounding:exact.n.toString()+"/"+exact.d.toString(),places,rounding:"half-away-from-zero",classification:exact.d===1n?"exact-rational":"rounded-display",unit:"W",mode:"DC"};
  }
  function calculateACPower(voltageRms,currentRms,powerFactor,places=9){
    const v=parseDecimal(voltageRms),i=parseDecimal(currentRms),pf=parseDecimal(powerFactor);
    if(v.n<0n||i.n<0n)throw new RangeError("Valores RMS não podem ser negativos.");
    if(pf.n<0n||compare(pf,rational(1n,1n))>0)throw new RangeError("Fator de potência deve estar entre 0 e 1.");
    const apparent=mul(v,i),active=mul(apparent,pf);
    return {apparentVA:roundDecimal(apparent,places),apparentExact:apparent.n.toString()+"/"+apparent.d.toString(),activeW:roundDecimal(active,places),activeExact:active.n.toString()+"/"+active.d.toString(),places,rounding:"half-away-from-zero",classification:"exact-rational-from-inputs",mode:"AC",powerFactor:roundDecimal(pf,places),reactivePower:"not-calculated"};
  }
  function calculateFrequencyPeriod(frequency,places=9){
    const f=parseDecimal(frequency);
    if(f.n<=0n)throw new RangeError("Frequência deve ser maior que zero.");
    const period=div(rational(1n,1n),f);
    return {value:roundDecimal(period,places),exactBeforeRounding:period.n.toString()+"/"+period.d.toString(),places,rounding:"half-away-from-zero",classification:period.d===1n?"exact-rational":"rounded-display",unit:"s"};
  }
  const PI_DECIMAL=rational(314159265358979323846264338327950288419716939937510n,10n**50n);
  function pow10(n){return 10n**BigInt(n);}
  function formatPiExpression(coefficient,power){
    const sign=coefficient.n<0n?"-":"",n=coefficient.n<0n?-coefficient.n:coefficient.n;
    const coeff=n===0n?"0":coefficient.d===1n?n.toString():n.toString()+"/"+coefficient.d.toString();
    if(power===0)return sign+coeff;
    if(power===1)return sign+(coeff==="1"?"":coeff+" × ")+"π";
    if(power===-1)return sign+(coeff==="1"?"1":coeff)+" / π";
    throw new RangeError("Expoente de π não suportado.");
  }
  function convertPiUnits(value,fromNumerator,fromDenominator,fromPiPower,toNumerator,toDenominator,toPiPower,places=9){
    const input=parseDecimal(value),fn=parseDecimal(fromNumerator),fd=parseDecimal(fromDenominator),tn=parseDecimal(toNumerator),td=parseDecimal(toDenominator);
    if(fn.n<=0n||fd.n<=0n||tn.n<=0n||td.n<=0n)throw new RangeError("Razões de unidade devem ser positivas.");
    if(![-1,0,1].includes(fromPiPower)||![-1,0,1].includes(toPiPower))throw new RangeError("Expoente de π não suportado.");
    const power=fromPiPower-toPiPower;
    if(![-1,0,1].includes(power))throw new RangeError("Esta conversão exigiria π² ou π⁻² e não está disponível.");
    const coefficient=div(mul(mul(mul(input,fn),td),rational(1n,1n)),mul(fd,tn));
    const piFactor=power===1?PI_DECIMAL:power===-1?div(rational(1n,1n),PI_DECIMAL):rational(1n,1n);
    const approximate=mul(coefficient,piFactor);
    return {value:roundDecimal(approximate,places),symbolicExact:formatPiExpression(coefficient,power),piPower:power,piApproximation:"3.14159265358979323846264338327950288419716939937510 (50 casas decimais)",places,rounding:"half-away-from-zero",classification:power===0?"exact-rational":"decimal-approximation-from-symbolic-pi",exactCoefficient:coefficient.n.toString()+"/"+coefficient.d.toString()};
  }
  const ANGULAR_UNITS=Object.freeze({
    angle:Object.freeze({rad:[1,1,0],deg:[1,180,1],rev:[2,1,1]}),
    angularVelocity:Object.freeze({rad_s:[1,1,0],deg_s:[1,180,1],rpm:[1,30,1],rev_s:[2,1,1]}),
    angularFrequency:Object.freeze({rad_s:[1,1,0],Hz:[2,1,1],kHz:[2000,1,1]}),
    angularAcceleration:Object.freeze({rad_s2:[1,1,0],deg_s2:[1,180,1],rev_s2:[2,1,1]})
  });
  function convertAngularUnit(value,dimension,fromUnit,toUnit,places=9){
    const units=ANGULAR_UNITS[dimension];
    if(!units)throw new TypeError("Grandeza angular não suportada.");
    if(!Object.prototype.hasOwnProperty.call(units,fromUnit)||!Object.prototype.hasOwnProperty.call(units,toUnit))throw new TypeError("Unidade incompatível com a grandeza angular selecionada.");
    const from=units[fromUnit],to=units[toUnit];
    const result=convertPiUnits(value,String(from[0]),String(from[1]),from[2],String(to[0]),String(to[1]),to[2],places);
    return Object.assign({},result,{dimension,fromUnit,toUnit});
  }
  function calculateAngularDisplacement(initialAngularVelocity,angularAcceleration,time,places=9){
    const w0=parseDecimal(initialAngularVelocity),alpha=parseDecimal(angularAcceleration),t=parseDecimal(time),half=rational(1n,2n);
    const result=add(mul(w0,t),mul(half,mul(alpha,mul(t,t))));
    return {value:roundDecimal(result,places),exactBeforeRounding:result.n.toString()+"/"+result.d.toString(),formula:"θ = ω₀t + ½αt²",unit:"rad",places,rounding:"half-away-from-zero",classification:"exact-rational-from-inputs"};
  }
  function calculateRotationalWork(torque,angularDisplacement,places=9){
    const result=mul(parseDecimal(torque),parseDecimal(angularDisplacement));
    return {value:roundDecimal(result,places),exactBeforeRounding:result.n.toString()+"/"+result.d.toString(),formula:"W = τθ",unit:"J",places,rounding:"half-away-from-zero",classification:"exact-rational-from-inputs"};
  }
  function calculateRotationalPower(torque,angularVelocity,places=9){
    const result=mul(parseDecimal(torque),parseDecimal(angularVelocity));
    return {value:roundDecimal(result,places),exactBeforeRounding:result.n.toString()+"/"+result.d.toString(),formula:"P = τω",unit:"W",places,rounding:"half-away-from-zero",classification:"exact-rational-from-inputs"};
  }
  return Object.freeze({parseDecimal,roundDecimal,convertFactors,convertRatios,convertPressure,convertTemperature,calendarMonthLength,calendarIntervalDays,calculateDCPower,calculateACPower,calculateFrequencyPeriod,convertPiUnits,convertAngularUnit,calculateAngularDisplacement,calculateRotationalWork,calculateRotationalPower});
});
