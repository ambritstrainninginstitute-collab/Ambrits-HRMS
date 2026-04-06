var eR=Object.defineProperty;var tR=(t,e,n)=>e in t?eR(t,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):t[e]=n;var Nv=(t,e,n)=>tR(t,typeof e!="symbol"?e+"":e,n);function nR(t,e){for(var n=0;n<e.length;n++){const r=e[n];if(typeof r!="string"&&!Array.isArray(r)){for(const i in r)if(i!=="default"&&!(i in t)){const s=Object.getOwnPropertyDescriptor(r,i);s&&Object.defineProperty(t,i,s.get?s:{enumerable:!0,get:()=>r[i]})}}}return Object.freeze(Object.defineProperty(t,Symbol.toStringTag,{value:"Module"}))}(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))r(i);new MutationObserver(i=>{for(const s of i)if(s.type==="childList")for(const o of s.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&r(o)}).observe(document,{childList:!0,subtree:!0});function n(i){const s={};return i.integrity&&(s.integrity=i.integrity),i.referrerPolicy&&(s.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?s.credentials="include":i.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function r(i){if(i.ep)return;i.ep=!0;const s=n(i);fetch(i.href,s)}})();function rR(t){return t&&t.__esModule&&Object.prototype.hasOwnProperty.call(t,"default")?t.default:t}var kT={exports:{}},Fd={},AT={exports:{}},oe={};/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Bl=Symbol.for("react.element"),iR=Symbol.for("react.portal"),sR=Symbol.for("react.fragment"),oR=Symbol.for("react.strict_mode"),aR=Symbol.for("react.profiler"),lR=Symbol.for("react.provider"),uR=Symbol.for("react.context"),cR=Symbol.for("react.forward_ref"),dR=Symbol.for("react.suspense"),hR=Symbol.for("react.memo"),fR=Symbol.for("react.lazy"),Dv=Symbol.iterator;function pR(t){return t===null||typeof t!="object"?null:(t=Dv&&t[Dv]||t["@@iterator"],typeof t=="function"?t:null)}var RT={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},bT=Object.assign,PT={};function Do(t,e,n){this.props=t,this.context=e,this.refs=PT,this.updater=n||RT}Do.prototype.isReactComponent={};Do.prototype.setState=function(t,e){if(typeof t!="object"&&typeof t!="function"&&t!=null)throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,t,e,"setState")};Do.prototype.forceUpdate=function(t){this.updater.enqueueForceUpdate(this,t,"forceUpdate")};function NT(){}NT.prototype=Do.prototype;function Xm(t,e,n){this.props=t,this.context=e,this.refs=PT,this.updater=n||RT}var Jm=Xm.prototype=new NT;Jm.constructor=Xm;bT(Jm,Do.prototype);Jm.isPureReactComponent=!0;var Ov=Array.isArray,DT=Object.prototype.hasOwnProperty,Zm={current:null},OT={key:!0,ref:!0,__self:!0,__source:!0};function MT(t,e,n){var r,i={},s=null,o=null;if(e!=null)for(r in e.ref!==void 0&&(o=e.ref),e.key!==void 0&&(s=""+e.key),e)DT.call(e,r)&&!OT.hasOwnProperty(r)&&(i[r]=e[r]);var a=arguments.length-2;if(a===1)i.children=n;else if(1<a){for(var u=Array(a),c=0;c<a;c++)u[c]=arguments[c+2];i.children=u}if(t&&t.defaultProps)for(r in a=t.defaultProps,a)i[r]===void 0&&(i[r]=a[r]);return{$$typeof:Bl,type:t,key:s,ref:o,props:i,_owner:Zm.current}}function mR(t,e){return{$$typeof:Bl,type:t.type,key:e,ref:t.ref,props:t.props,_owner:t._owner}}function eg(t){return typeof t=="object"&&t!==null&&t.$$typeof===Bl}function gR(t){var e={"=":"=0",":":"=2"};return"$"+t.replace(/[=:]/g,function(n){return e[n]})}var Mv=/\/+/g;function pf(t,e){return typeof t=="object"&&t!==null&&t.key!=null?gR(""+t.key):e.toString(36)}function lc(t,e,n,r,i){var s=typeof t;(s==="undefined"||s==="boolean")&&(t=null);var o=!1;if(t===null)o=!0;else switch(s){case"string":case"number":o=!0;break;case"object":switch(t.$$typeof){case Bl:case iR:o=!0}}if(o)return o=t,i=i(o),t=r===""?"."+pf(o,0):r,Ov(i)?(n="",t!=null&&(n=t.replace(Mv,"$&/")+"/"),lc(i,e,n,"",function(c){return c})):i!=null&&(eg(i)&&(i=mR(i,n+(!i.key||o&&o.key===i.key?"":(""+i.key).replace(Mv,"$&/")+"/")+t)),e.push(i)),1;if(o=0,r=r===""?".":r+":",Ov(t))for(var a=0;a<t.length;a++){s=t[a];var u=r+pf(s,a);o+=lc(s,e,n,u,i)}else if(u=pR(t),typeof u=="function")for(t=u.call(t),a=0;!(s=t.next()).done;)s=s.value,u=r+pf(s,a++),o+=lc(s,e,n,u,i);else if(s==="object")throw e=String(t),Error("Objects are not valid as a React child (found: "+(e==="[object Object]"?"object with keys {"+Object.keys(t).join(", ")+"}":e)+"). If you meant to render a collection of children, use an array instead.");return o}function bu(t,e,n){if(t==null)return t;var r=[],i=0;return lc(t,r,"","",function(s){return e.call(n,s,i++)}),r}function yR(t){if(t._status===-1){var e=t._result;e=e(),e.then(function(n){(t._status===0||t._status===-1)&&(t._status=1,t._result=n)},function(n){(t._status===0||t._status===-1)&&(t._status=2,t._result=n)}),t._status===-1&&(t._status=0,t._result=e)}if(t._status===1)return t._result.default;throw t._result}var jt={current:null},uc={transition:null},_R={ReactCurrentDispatcher:jt,ReactCurrentBatchConfig:uc,ReactCurrentOwner:Zm};function LT(){throw Error("act(...) is not supported in production builds of React.")}oe.Children={map:bu,forEach:function(t,e,n){bu(t,function(){e.apply(this,arguments)},n)},count:function(t){var e=0;return bu(t,function(){e++}),e},toArray:function(t){return bu(t,function(e){return e})||[]},only:function(t){if(!eg(t))throw Error("React.Children.only expected to receive a single React element child.");return t}};oe.Component=Do;oe.Fragment=sR;oe.Profiler=aR;oe.PureComponent=Xm;oe.StrictMode=oR;oe.Suspense=dR;oe.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=_R;oe.act=LT;oe.cloneElement=function(t,e,n){if(t==null)throw Error("React.cloneElement(...): The argument must be a React element, but you passed "+t+".");var r=bT({},t.props),i=t.key,s=t.ref,o=t._owner;if(e!=null){if(e.ref!==void 0&&(s=e.ref,o=Zm.current),e.key!==void 0&&(i=""+e.key),t.type&&t.type.defaultProps)var a=t.type.defaultProps;for(u in e)DT.call(e,u)&&!OT.hasOwnProperty(u)&&(r[u]=e[u]===void 0&&a!==void 0?a[u]:e[u])}var u=arguments.length-2;if(u===1)r.children=n;else if(1<u){a=Array(u);for(var c=0;c<u;c++)a[c]=arguments[c+2];r.children=a}return{$$typeof:Bl,type:t.type,key:i,ref:s,props:r,_owner:o}};oe.createContext=function(t){return t={$$typeof:uR,_currentValue:t,_currentValue2:t,_threadCount:0,Provider:null,Consumer:null,_defaultValue:null,_globalName:null},t.Provider={$$typeof:lR,_context:t},t.Consumer=t};oe.createElement=MT;oe.createFactory=function(t){var e=MT.bind(null,t);return e.type=t,e};oe.createRef=function(){return{current:null}};oe.forwardRef=function(t){return{$$typeof:cR,render:t}};oe.isValidElement=eg;oe.lazy=function(t){return{$$typeof:fR,_payload:{_status:-1,_result:t},_init:yR}};oe.memo=function(t,e){return{$$typeof:hR,type:t,compare:e===void 0?null:e}};oe.startTransition=function(t){var e=uc.transition;uc.transition={};try{t()}finally{uc.transition=e}};oe.unstable_act=LT;oe.useCallback=function(t,e){return jt.current.useCallback(t,e)};oe.useContext=function(t){return jt.current.useContext(t)};oe.useDebugValue=function(){};oe.useDeferredValue=function(t){return jt.current.useDeferredValue(t)};oe.useEffect=function(t,e){return jt.current.useEffect(t,e)};oe.useId=function(){return jt.current.useId()};oe.useImperativeHandle=function(t,e,n){return jt.current.useImperativeHandle(t,e,n)};oe.useInsertionEffect=function(t,e){return jt.current.useInsertionEffect(t,e)};oe.useLayoutEffect=function(t,e){return jt.current.useLayoutEffect(t,e)};oe.useMemo=function(t,e){return jt.current.useMemo(t,e)};oe.useReducer=function(t,e,n){return jt.current.useReducer(t,e,n)};oe.useRef=function(t){return jt.current.useRef(t)};oe.useState=function(t){return jt.current.useState(t)};oe.useSyncExternalStore=function(t,e,n){return jt.current.useSyncExternalStore(t,e,n)};oe.useTransition=function(){return jt.current.useTransition()};oe.version="18.3.1";AT.exports=oe;var N=AT.exports;const jT=rR(N),vR=nR({__proto__:null,default:jT},[N]);/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var wR=N,ER=Symbol.for("react.element"),TR=Symbol.for("react.fragment"),SR=Object.prototype.hasOwnProperty,IR=wR.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,CR={key:!0,ref:!0,__self:!0,__source:!0};function FT(t,e,n){var r,i={},s=null,o=null;n!==void 0&&(s=""+n),e.key!==void 0&&(s=""+e.key),e.ref!==void 0&&(o=e.ref);for(r in e)SR.call(e,r)&&!CR.hasOwnProperty(r)&&(i[r]=e[r]);if(t&&t.defaultProps)for(r in e=t.defaultProps,e)i[r]===void 0&&(i[r]=e[r]);return{$$typeof:ER,type:t,key:s,ref:o,props:i,_owner:IR.current}}Fd.Fragment=TR;Fd.jsx=FT;Fd.jsxs=FT;kT.exports=Fd;var d=kT.exports,VT={exports:{}},ln={},UT={exports:{}},BT={};/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */(function(t){function e($,W){var X=$.length;$.push(W);e:for(;0<X;){var Ce=X-1>>>1,me=$[Ce];if(0<i(me,W))$[Ce]=W,$[X]=me,X=Ce;else break e}}function n($){return $.length===0?null:$[0]}function r($){if($.length===0)return null;var W=$[0],X=$.pop();if(X!==W){$[0]=X;e:for(var Ce=0,me=$.length,Be=me>>>1;Ce<Be;){var rr=2*(Ce+1)-1,ir=$[rr],sr=rr+1,or=$[sr];if(0>i(ir,X))sr<me&&0>i(or,ir)?($[Ce]=or,$[sr]=X,Ce=sr):($[Ce]=ir,$[rr]=X,Ce=rr);else if(sr<me&&0>i(or,X))$[Ce]=or,$[sr]=X,Ce=sr;else break e}}return W}function i($,W){var X=$.sortIndex-W.sortIndex;return X!==0?X:$.id-W.id}if(typeof performance=="object"&&typeof performance.now=="function"){var s=performance;t.unstable_now=function(){return s.now()}}else{var o=Date,a=o.now();t.unstable_now=function(){return o.now()-a}}var u=[],c=[],h=1,p=null,m=3,y=!1,T=!1,A=!1,b=typeof setTimeout=="function"?setTimeout:null,I=typeof clearTimeout=="function"?clearTimeout:null,S=typeof setImmediate<"u"?setImmediate:null;typeof navigator<"u"&&navigator.scheduling!==void 0&&navigator.scheduling.isInputPending!==void 0&&navigator.scheduling.isInputPending.bind(navigator.scheduling);function k($){for(var W=n(c);W!==null;){if(W.callback===null)r(c);else if(W.startTime<=$)r(c),W.sortIndex=W.expirationTime,e(u,W);else break;W=n(c)}}function M($){if(A=!1,k($),!T)if(n(u)!==null)T=!0,Mi(P);else{var W=n(c);W!==null&&Tn(M,W.startTime-$)}}function P($,W){T=!1,A&&(A=!1,I(_),_=-1),y=!0;var X=m;try{for(k(W),p=n(u);p!==null&&(!(p.expirationTime>W)||$&&!x());){var Ce=p.callback;if(typeof Ce=="function"){p.callback=null,m=p.priorityLevel;var me=Ce(p.expirationTime<=W);W=t.unstable_now(),typeof me=="function"?p.callback=me:p===n(u)&&r(u),k(W)}else r(u);p=n(u)}if(p!==null)var Be=!0;else{var rr=n(c);rr!==null&&Tn(M,rr.startTime-W),Be=!1}return Be}finally{p=null,m=X,y=!1}}var L=!1,E=null,_=-1,v=5,C=-1;function x(){return!(t.unstable_now()-C<v)}function D(){if(E!==null){var $=t.unstable_now();C=$;var W=!0;try{W=E(!0,$)}finally{W?R():(L=!1,E=null)}}else L=!1}var R;if(typeof S=="function")R=function(){S(D)};else if(typeof MessageChannel<"u"){var tt=new MessageChannel,Vn=tt.port2;tt.port1.onmessage=D,R=function(){Vn.postMessage(null)}}else R=function(){b(D,0)};function Mi($){E=$,L||(L=!0,R())}function Tn($,W){_=b(function(){$(t.unstable_now())},W)}t.unstable_IdlePriority=5,t.unstable_ImmediatePriority=1,t.unstable_LowPriority=4,t.unstable_NormalPriority=3,t.unstable_Profiling=null,t.unstable_UserBlockingPriority=2,t.unstable_cancelCallback=function($){$.callback=null},t.unstable_continueExecution=function(){T||y||(T=!0,Mi(P))},t.unstable_forceFrameRate=function($){0>$||125<$?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):v=0<$?Math.floor(1e3/$):5},t.unstable_getCurrentPriorityLevel=function(){return m},t.unstable_getFirstCallbackNode=function(){return n(u)},t.unstable_next=function($){switch(m){case 1:case 2:case 3:var W=3;break;default:W=m}var X=m;m=W;try{return $()}finally{m=X}},t.unstable_pauseExecution=function(){},t.unstable_requestPaint=function(){},t.unstable_runWithPriority=function($,W){switch($){case 1:case 2:case 3:case 4:case 5:break;default:$=3}var X=m;m=$;try{return W()}finally{m=X}},t.unstable_scheduleCallback=function($,W,X){var Ce=t.unstable_now();switch(typeof X=="object"&&X!==null?(X=X.delay,X=typeof X=="number"&&0<X?Ce+X:Ce):X=Ce,$){case 1:var me=-1;break;case 2:me=250;break;case 5:me=1073741823;break;case 4:me=1e4;break;default:me=5e3}return me=X+me,$={id:h++,callback:W,priorityLevel:$,startTime:X,expirationTime:me,sortIndex:-1},X>Ce?($.sortIndex=X,e(c,$),n(u)===null&&$===n(c)&&(A?(I(_),_=-1):A=!0,Tn(M,X-Ce))):($.sortIndex=me,e(u,$),T||y||(T=!0,Mi(P))),$},t.unstable_shouldYield=x,t.unstable_wrapCallback=function($){var W=m;return function(){var X=m;m=W;try{return $.apply(this,arguments)}finally{m=X}}}})(BT);UT.exports=BT;var xR=UT.exports;/**
 * @license React
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var kR=N,an=xR;function U(t){for(var e="https://reactjs.org/docs/error-decoder.html?invariant="+t,n=1;n<arguments.length;n++)e+="&args[]="+encodeURIComponent(arguments[n]);return"Minified React error #"+t+"; visit "+e+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}var zT=new Set,tl={};function Es(t,e){mo(t,e),mo(t+"Capture",e)}function mo(t,e){for(tl[t]=e,t=0;t<e.length;t++)zT.add(e[t])}var Ir=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),_p=Object.prototype.hasOwnProperty,AR=/^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/,Lv={},jv={};function RR(t){return _p.call(jv,t)?!0:_p.call(Lv,t)?!1:AR.test(t)?jv[t]=!0:(Lv[t]=!0,!1)}function bR(t,e,n,r){if(n!==null&&n.type===0)return!1;switch(typeof e){case"function":case"symbol":return!0;case"boolean":return r?!1:n!==null?!n.acceptsBooleans:(t=t.toLowerCase().slice(0,5),t!=="data-"&&t!=="aria-");default:return!1}}function PR(t,e,n,r){if(e===null||typeof e>"u"||bR(t,e,n,r))return!0;if(r)return!1;if(n!==null)switch(n.type){case 3:return!e;case 4:return e===!1;case 5:return isNaN(e);case 6:return isNaN(e)||1>e}return!1}function Ft(t,e,n,r,i,s,o){this.acceptsBooleans=e===2||e===3||e===4,this.attributeName=r,this.attributeNamespace=i,this.mustUseProperty=n,this.propertyName=t,this.type=e,this.sanitizeURL=s,this.removeEmptyString=o}var gt={};"children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(t){gt[t]=new Ft(t,0,!1,t,null,!1,!1)});[["acceptCharset","accept-charset"],["className","class"],["htmlFor","for"],["httpEquiv","http-equiv"]].forEach(function(t){var e=t[0];gt[e]=new Ft(e,1,!1,t[1],null,!1,!1)});["contentEditable","draggable","spellCheck","value"].forEach(function(t){gt[t]=new Ft(t,2,!1,t.toLowerCase(),null,!1,!1)});["autoReverse","externalResourcesRequired","focusable","preserveAlpha"].forEach(function(t){gt[t]=new Ft(t,2,!1,t,null,!1,!1)});"allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(t){gt[t]=new Ft(t,3,!1,t.toLowerCase(),null,!1,!1)});["checked","multiple","muted","selected"].forEach(function(t){gt[t]=new Ft(t,3,!0,t,null,!1,!1)});["capture","download"].forEach(function(t){gt[t]=new Ft(t,4,!1,t,null,!1,!1)});["cols","rows","size","span"].forEach(function(t){gt[t]=new Ft(t,6,!1,t,null,!1,!1)});["rowSpan","start"].forEach(function(t){gt[t]=new Ft(t,5,!1,t.toLowerCase(),null,!1,!1)});var tg=/[\-:]([a-z])/g;function ng(t){return t[1].toUpperCase()}"accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(t){var e=t.replace(tg,ng);gt[e]=new Ft(e,1,!1,t,null,!1,!1)});"xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(t){var e=t.replace(tg,ng);gt[e]=new Ft(e,1,!1,t,"http://www.w3.org/1999/xlink",!1,!1)});["xml:base","xml:lang","xml:space"].forEach(function(t){var e=t.replace(tg,ng);gt[e]=new Ft(e,1,!1,t,"http://www.w3.org/XML/1998/namespace",!1,!1)});["tabIndex","crossOrigin"].forEach(function(t){gt[t]=new Ft(t,1,!1,t.toLowerCase(),null,!1,!1)});gt.xlinkHref=new Ft("xlinkHref",1,!1,"xlink:href","http://www.w3.org/1999/xlink",!0,!1);["src","href","action","formAction"].forEach(function(t){gt[t]=new Ft(t,1,!1,t.toLowerCase(),null,!0,!0)});function rg(t,e,n,r){var i=gt.hasOwnProperty(e)?gt[e]:null;(i!==null?i.type!==0:r||!(2<e.length)||e[0]!=="o"&&e[0]!=="O"||e[1]!=="n"&&e[1]!=="N")&&(PR(e,n,i,r)&&(n=null),r||i===null?RR(e)&&(n===null?t.removeAttribute(e):t.setAttribute(e,""+n)):i.mustUseProperty?t[i.propertyName]=n===null?i.type===3?!1:"":n:(e=i.attributeName,r=i.attributeNamespace,n===null?t.removeAttribute(e):(i=i.type,n=i===3||i===4&&n===!0?"":""+n,r?t.setAttributeNS(r,e,n):t.setAttribute(e,n))))}var Mr=kR.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED,Pu=Symbol.for("react.element"),zs=Symbol.for("react.portal"),Ws=Symbol.for("react.fragment"),ig=Symbol.for("react.strict_mode"),vp=Symbol.for("react.profiler"),WT=Symbol.for("react.provider"),$T=Symbol.for("react.context"),sg=Symbol.for("react.forward_ref"),wp=Symbol.for("react.suspense"),Ep=Symbol.for("react.suspense_list"),og=Symbol.for("react.memo"),Hr=Symbol.for("react.lazy"),HT=Symbol.for("react.offscreen"),Fv=Symbol.iterator;function oa(t){return t===null||typeof t!="object"?null:(t=Fv&&t[Fv]||t["@@iterator"],typeof t=="function"?t:null)}var je=Object.assign,mf;function xa(t){if(mf===void 0)try{throw Error()}catch(n){var e=n.stack.trim().match(/\n( *(at )?)/);mf=e&&e[1]||""}return`
`+mf+t}var gf=!1;function yf(t,e){if(!t||gf)return"";gf=!0;var n=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{if(e)if(e=function(){throw Error()},Object.defineProperty(e.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(e,[])}catch(c){var r=c}Reflect.construct(t,[],e)}else{try{e.call()}catch(c){r=c}t.call(e.prototype)}else{try{throw Error()}catch(c){r=c}t()}}catch(c){if(c&&r&&typeof c.stack=="string"){for(var i=c.stack.split(`
`),s=r.stack.split(`
`),o=i.length-1,a=s.length-1;1<=o&&0<=a&&i[o]!==s[a];)a--;for(;1<=o&&0<=a;o--,a--)if(i[o]!==s[a]){if(o!==1||a!==1)do if(o--,a--,0>a||i[o]!==s[a]){var u=`
`+i[o].replace(" at new "," at ");return t.displayName&&u.includes("<anonymous>")&&(u=u.replace("<anonymous>",t.displayName)),u}while(1<=o&&0<=a);break}}}finally{gf=!1,Error.prepareStackTrace=n}return(t=t?t.displayName||t.name:"")?xa(t):""}function NR(t){switch(t.tag){case 5:return xa(t.type);case 16:return xa("Lazy");case 13:return xa("Suspense");case 19:return xa("SuspenseList");case 0:case 2:case 15:return t=yf(t.type,!1),t;case 11:return t=yf(t.type.render,!1),t;case 1:return t=yf(t.type,!0),t;default:return""}}function Tp(t){if(t==null)return null;if(typeof t=="function")return t.displayName||t.name||null;if(typeof t=="string")return t;switch(t){case Ws:return"Fragment";case zs:return"Portal";case vp:return"Profiler";case ig:return"StrictMode";case wp:return"Suspense";case Ep:return"SuspenseList"}if(typeof t=="object")switch(t.$$typeof){case $T:return(t.displayName||"Context")+".Consumer";case WT:return(t._context.displayName||"Context")+".Provider";case sg:var e=t.render;return t=t.displayName,t||(t=e.displayName||e.name||"",t=t!==""?"ForwardRef("+t+")":"ForwardRef"),t;case og:return e=t.displayName||null,e!==null?e:Tp(t.type)||"Memo";case Hr:e=t._payload,t=t._init;try{return Tp(t(e))}catch{}}return null}function DR(t){var e=t.type;switch(t.tag){case 24:return"Cache";case 9:return(e.displayName||"Context")+".Consumer";case 10:return(e._context.displayName||"Context")+".Provider";case 18:return"DehydratedFragment";case 11:return t=e.render,t=t.displayName||t.name||"",e.displayName||(t!==""?"ForwardRef("+t+")":"ForwardRef");case 7:return"Fragment";case 5:return e;case 4:return"Portal";case 3:return"Root";case 6:return"Text";case 16:return Tp(e);case 8:return e===ig?"StrictMode":"Mode";case 22:return"Offscreen";case 12:return"Profiler";case 21:return"Scope";case 13:return"Suspense";case 19:return"SuspenseList";case 25:return"TracingMarker";case 1:case 0:case 17:case 2:case 14:case 15:if(typeof e=="function")return e.displayName||e.name||null;if(typeof e=="string")return e}return null}function vi(t){switch(typeof t){case"boolean":case"number":case"string":case"undefined":return t;case"object":return t;default:return""}}function qT(t){var e=t.type;return(t=t.nodeName)&&t.toLowerCase()==="input"&&(e==="checkbox"||e==="radio")}function OR(t){var e=qT(t)?"checked":"value",n=Object.getOwnPropertyDescriptor(t.constructor.prototype,e),r=""+t[e];if(!t.hasOwnProperty(e)&&typeof n<"u"&&typeof n.get=="function"&&typeof n.set=="function"){var i=n.get,s=n.set;return Object.defineProperty(t,e,{configurable:!0,get:function(){return i.call(this)},set:function(o){r=""+o,s.call(this,o)}}),Object.defineProperty(t,e,{enumerable:n.enumerable}),{getValue:function(){return r},setValue:function(o){r=""+o},stopTracking:function(){t._valueTracker=null,delete t[e]}}}}function Nu(t){t._valueTracker||(t._valueTracker=OR(t))}function GT(t){if(!t)return!1;var e=t._valueTracker;if(!e)return!0;var n=e.getValue(),r="";return t&&(r=qT(t)?t.checked?"true":"false":t.value),t=r,t!==n?(e.setValue(t),!0):!1}function Pc(t){if(t=t||(typeof document<"u"?document:void 0),typeof t>"u")return null;try{return t.activeElement||t.body}catch{return t.body}}function Sp(t,e){var n=e.checked;return je({},e,{defaultChecked:void 0,defaultValue:void 0,value:void 0,checked:n??t._wrapperState.initialChecked})}function Vv(t,e){var n=e.defaultValue==null?"":e.defaultValue,r=e.checked!=null?e.checked:e.defaultChecked;n=vi(e.value!=null?e.value:n),t._wrapperState={initialChecked:r,initialValue:n,controlled:e.type==="checkbox"||e.type==="radio"?e.checked!=null:e.value!=null}}function KT(t,e){e=e.checked,e!=null&&rg(t,"checked",e,!1)}function Ip(t,e){KT(t,e);var n=vi(e.value),r=e.type;if(n!=null)r==="number"?(n===0&&t.value===""||t.value!=n)&&(t.value=""+n):t.value!==""+n&&(t.value=""+n);else if(r==="submit"||r==="reset"){t.removeAttribute("value");return}e.hasOwnProperty("value")?Cp(t,e.type,n):e.hasOwnProperty("defaultValue")&&Cp(t,e.type,vi(e.defaultValue)),e.checked==null&&e.defaultChecked!=null&&(t.defaultChecked=!!e.defaultChecked)}function Uv(t,e,n){if(e.hasOwnProperty("value")||e.hasOwnProperty("defaultValue")){var r=e.type;if(!(r!=="submit"&&r!=="reset"||e.value!==void 0&&e.value!==null))return;e=""+t._wrapperState.initialValue,n||e===t.value||(t.value=e),t.defaultValue=e}n=t.name,n!==""&&(t.name=""),t.defaultChecked=!!t._wrapperState.initialChecked,n!==""&&(t.name=n)}function Cp(t,e,n){(e!=="number"||Pc(t.ownerDocument)!==t)&&(n==null?t.defaultValue=""+t._wrapperState.initialValue:t.defaultValue!==""+n&&(t.defaultValue=""+n))}var ka=Array.isArray;function no(t,e,n,r){if(t=t.options,e){e={};for(var i=0;i<n.length;i++)e["$"+n[i]]=!0;for(n=0;n<t.length;n++)i=e.hasOwnProperty("$"+t[n].value),t[n].selected!==i&&(t[n].selected=i),i&&r&&(t[n].defaultSelected=!0)}else{for(n=""+vi(n),e=null,i=0;i<t.length;i++){if(t[i].value===n){t[i].selected=!0,r&&(t[i].defaultSelected=!0);return}e!==null||t[i].disabled||(e=t[i])}e!==null&&(e.selected=!0)}}function xp(t,e){if(e.dangerouslySetInnerHTML!=null)throw Error(U(91));return je({},e,{value:void 0,defaultValue:void 0,children:""+t._wrapperState.initialValue})}function Bv(t,e){var n=e.value;if(n==null){if(n=e.children,e=e.defaultValue,n!=null){if(e!=null)throw Error(U(92));if(ka(n)){if(1<n.length)throw Error(U(93));n=n[0]}e=n}e==null&&(e=""),n=e}t._wrapperState={initialValue:vi(n)}}function QT(t,e){var n=vi(e.value),r=vi(e.defaultValue);n!=null&&(n=""+n,n!==t.value&&(t.value=n),e.defaultValue==null&&t.defaultValue!==n&&(t.defaultValue=n)),r!=null&&(t.defaultValue=""+r)}function zv(t){var e=t.textContent;e===t._wrapperState.initialValue&&e!==""&&e!==null&&(t.value=e)}function YT(t){switch(t){case"svg":return"http://www.w3.org/2000/svg";case"math":return"http://www.w3.org/1998/Math/MathML";default:return"http://www.w3.org/1999/xhtml"}}function kp(t,e){return t==null||t==="http://www.w3.org/1999/xhtml"?YT(e):t==="http://www.w3.org/2000/svg"&&e==="foreignObject"?"http://www.w3.org/1999/xhtml":t}var Du,XT=function(t){return typeof MSApp<"u"&&MSApp.execUnsafeLocalFunction?function(e,n,r,i){MSApp.execUnsafeLocalFunction(function(){return t(e,n,r,i)})}:t}(function(t,e){if(t.namespaceURI!=="http://www.w3.org/2000/svg"||"innerHTML"in t)t.innerHTML=e;else{for(Du=Du||document.createElement("div"),Du.innerHTML="<svg>"+e.valueOf().toString()+"</svg>",e=Du.firstChild;t.firstChild;)t.removeChild(t.firstChild);for(;e.firstChild;)t.appendChild(e.firstChild)}});function nl(t,e){if(e){var n=t.firstChild;if(n&&n===t.lastChild&&n.nodeType===3){n.nodeValue=e;return}}t.textContent=e}var La={animationIterationCount:!0,aspectRatio:!0,borderImageOutset:!0,borderImageSlice:!0,borderImageWidth:!0,boxFlex:!0,boxFlexGroup:!0,boxOrdinalGroup:!0,columnCount:!0,columns:!0,flex:!0,flexGrow:!0,flexPositive:!0,flexShrink:!0,flexNegative:!0,flexOrder:!0,gridArea:!0,gridRow:!0,gridRowEnd:!0,gridRowSpan:!0,gridRowStart:!0,gridColumn:!0,gridColumnEnd:!0,gridColumnSpan:!0,gridColumnStart:!0,fontWeight:!0,lineClamp:!0,lineHeight:!0,opacity:!0,order:!0,orphans:!0,tabSize:!0,widows:!0,zIndex:!0,zoom:!0,fillOpacity:!0,floodOpacity:!0,stopOpacity:!0,strokeDasharray:!0,strokeDashoffset:!0,strokeMiterlimit:!0,strokeOpacity:!0,strokeWidth:!0},MR=["Webkit","ms","Moz","O"];Object.keys(La).forEach(function(t){MR.forEach(function(e){e=e+t.charAt(0).toUpperCase()+t.substring(1),La[e]=La[t]})});function JT(t,e,n){return e==null||typeof e=="boolean"||e===""?"":n||typeof e!="number"||e===0||La.hasOwnProperty(t)&&La[t]?(""+e).trim():e+"px"}function ZT(t,e){t=t.style;for(var n in e)if(e.hasOwnProperty(n)){var r=n.indexOf("--")===0,i=JT(n,e[n],r);n==="float"&&(n="cssFloat"),r?t.setProperty(n,i):t[n]=i}}var LR=je({menuitem:!0},{area:!0,base:!0,br:!0,col:!0,embed:!0,hr:!0,img:!0,input:!0,keygen:!0,link:!0,meta:!0,param:!0,source:!0,track:!0,wbr:!0});function Ap(t,e){if(e){if(LR[t]&&(e.children!=null||e.dangerouslySetInnerHTML!=null))throw Error(U(137,t));if(e.dangerouslySetInnerHTML!=null){if(e.children!=null)throw Error(U(60));if(typeof e.dangerouslySetInnerHTML!="object"||!("__html"in e.dangerouslySetInnerHTML))throw Error(U(61))}if(e.style!=null&&typeof e.style!="object")throw Error(U(62))}}function Rp(t,e){if(t.indexOf("-")===-1)return typeof e.is=="string";switch(t){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var bp=null;function ag(t){return t=t.target||t.srcElement||window,t.correspondingUseElement&&(t=t.correspondingUseElement),t.nodeType===3?t.parentNode:t}var Pp=null,ro=null,io=null;function Wv(t){if(t=$l(t)){if(typeof Pp!="function")throw Error(U(280));var e=t.stateNode;e&&(e=Wd(e),Pp(t.stateNode,t.type,e))}}function eS(t){ro?io?io.push(t):io=[t]:ro=t}function tS(){if(ro){var t=ro,e=io;if(io=ro=null,Wv(t),e)for(t=0;t<e.length;t++)Wv(e[t])}}function nS(t,e){return t(e)}function rS(){}var _f=!1;function iS(t,e,n){if(_f)return t(e,n);_f=!0;try{return nS(t,e,n)}finally{_f=!1,(ro!==null||io!==null)&&(rS(),tS())}}function rl(t,e){var n=t.stateNode;if(n===null)return null;var r=Wd(n);if(r===null)return null;n=r[e];e:switch(e){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(r=!r.disabled)||(t=t.type,r=!(t==="button"||t==="input"||t==="select"||t==="textarea")),t=!r;break e;default:t=!1}if(t)return null;if(n&&typeof n!="function")throw Error(U(231,e,typeof n));return n}var Np=!1;if(Ir)try{var aa={};Object.defineProperty(aa,"passive",{get:function(){Np=!0}}),window.addEventListener("test",aa,aa),window.removeEventListener("test",aa,aa)}catch{Np=!1}function jR(t,e,n,r,i,s,o,a,u){var c=Array.prototype.slice.call(arguments,3);try{e.apply(n,c)}catch(h){this.onError(h)}}var ja=!1,Nc=null,Dc=!1,Dp=null,FR={onError:function(t){ja=!0,Nc=t}};function VR(t,e,n,r,i,s,o,a,u){ja=!1,Nc=null,jR.apply(FR,arguments)}function UR(t,e,n,r,i,s,o,a,u){if(VR.apply(this,arguments),ja){if(ja){var c=Nc;ja=!1,Nc=null}else throw Error(U(198));Dc||(Dc=!0,Dp=c)}}function Ts(t){var e=t,n=t;if(t.alternate)for(;e.return;)e=e.return;else{t=e;do e=t,e.flags&4098&&(n=e.return),t=e.return;while(t)}return e.tag===3?n:null}function sS(t){if(t.tag===13){var e=t.memoizedState;if(e===null&&(t=t.alternate,t!==null&&(e=t.memoizedState)),e!==null)return e.dehydrated}return null}function $v(t){if(Ts(t)!==t)throw Error(U(188))}function BR(t){var e=t.alternate;if(!e){if(e=Ts(t),e===null)throw Error(U(188));return e!==t?null:t}for(var n=t,r=e;;){var i=n.return;if(i===null)break;var s=i.alternate;if(s===null){if(r=i.return,r!==null){n=r;continue}break}if(i.child===s.child){for(s=i.child;s;){if(s===n)return $v(i),t;if(s===r)return $v(i),e;s=s.sibling}throw Error(U(188))}if(n.return!==r.return)n=i,r=s;else{for(var o=!1,a=i.child;a;){if(a===n){o=!0,n=i,r=s;break}if(a===r){o=!0,r=i,n=s;break}a=a.sibling}if(!o){for(a=s.child;a;){if(a===n){o=!0,n=s,r=i;break}if(a===r){o=!0,r=s,n=i;break}a=a.sibling}if(!o)throw Error(U(189))}}if(n.alternate!==r)throw Error(U(190))}if(n.tag!==3)throw Error(U(188));return n.stateNode.current===n?t:e}function oS(t){return t=BR(t),t!==null?aS(t):null}function aS(t){if(t.tag===5||t.tag===6)return t;for(t=t.child;t!==null;){var e=aS(t);if(e!==null)return e;t=t.sibling}return null}var lS=an.unstable_scheduleCallback,Hv=an.unstable_cancelCallback,zR=an.unstable_shouldYield,WR=an.unstable_requestPaint,We=an.unstable_now,$R=an.unstable_getCurrentPriorityLevel,lg=an.unstable_ImmediatePriority,uS=an.unstable_UserBlockingPriority,Oc=an.unstable_NormalPriority,HR=an.unstable_LowPriority,cS=an.unstable_IdlePriority,Vd=null,$n=null;function qR(t){if($n&&typeof $n.onCommitFiberRoot=="function")try{$n.onCommitFiberRoot(Vd,t,void 0,(t.current.flags&128)===128)}catch{}}var Pn=Math.clz32?Math.clz32:QR,GR=Math.log,KR=Math.LN2;function QR(t){return t>>>=0,t===0?32:31-(GR(t)/KR|0)|0}var Ou=64,Mu=4194304;function Aa(t){switch(t&-t){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return t&4194240;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return t&130023424;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 1073741824;default:return t}}function Mc(t,e){var n=t.pendingLanes;if(n===0)return 0;var r=0,i=t.suspendedLanes,s=t.pingedLanes,o=n&268435455;if(o!==0){var a=o&~i;a!==0?r=Aa(a):(s&=o,s!==0&&(r=Aa(s)))}else o=n&~i,o!==0?r=Aa(o):s!==0&&(r=Aa(s));if(r===0)return 0;if(e!==0&&e!==r&&!(e&i)&&(i=r&-r,s=e&-e,i>=s||i===16&&(s&4194240)!==0))return e;if(r&4&&(r|=n&16),e=t.entangledLanes,e!==0)for(t=t.entanglements,e&=r;0<e;)n=31-Pn(e),i=1<<n,r|=t[n],e&=~i;return r}function YR(t,e){switch(t){case 1:case 2:case 4:return e+250;case 8:case 16:case 32:case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return e+5e3;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return-1;case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function XR(t,e){for(var n=t.suspendedLanes,r=t.pingedLanes,i=t.expirationTimes,s=t.pendingLanes;0<s;){var o=31-Pn(s),a=1<<o,u=i[o];u===-1?(!(a&n)||a&r)&&(i[o]=YR(a,e)):u<=e&&(t.expiredLanes|=a),s&=~a}}function Op(t){return t=t.pendingLanes&-1073741825,t!==0?t:t&1073741824?1073741824:0}function dS(){var t=Ou;return Ou<<=1,!(Ou&4194240)&&(Ou=64),t}function vf(t){for(var e=[],n=0;31>n;n++)e.push(t);return e}function zl(t,e,n){t.pendingLanes|=e,e!==536870912&&(t.suspendedLanes=0,t.pingedLanes=0),t=t.eventTimes,e=31-Pn(e),t[e]=n}function JR(t,e){var n=t.pendingLanes&~e;t.pendingLanes=e,t.suspendedLanes=0,t.pingedLanes=0,t.expiredLanes&=e,t.mutableReadLanes&=e,t.entangledLanes&=e,e=t.entanglements;var r=t.eventTimes;for(t=t.expirationTimes;0<n;){var i=31-Pn(n),s=1<<i;e[i]=0,r[i]=-1,t[i]=-1,n&=~s}}function ug(t,e){var n=t.entangledLanes|=e;for(t=t.entanglements;n;){var r=31-Pn(n),i=1<<r;i&e|t[r]&e&&(t[r]|=e),n&=~i}}var _e=0;function hS(t){return t&=-t,1<t?4<t?t&268435455?16:536870912:4:1}var fS,cg,pS,mS,gS,Mp=!1,Lu=[],ai=null,li=null,ui=null,il=new Map,sl=new Map,Kr=[],ZR="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");function qv(t,e){switch(t){case"focusin":case"focusout":ai=null;break;case"dragenter":case"dragleave":li=null;break;case"mouseover":case"mouseout":ui=null;break;case"pointerover":case"pointerout":il.delete(e.pointerId);break;case"gotpointercapture":case"lostpointercapture":sl.delete(e.pointerId)}}function la(t,e,n,r,i,s){return t===null||t.nativeEvent!==s?(t={blockedOn:e,domEventName:n,eventSystemFlags:r,nativeEvent:s,targetContainers:[i]},e!==null&&(e=$l(e),e!==null&&cg(e)),t):(t.eventSystemFlags|=r,e=t.targetContainers,i!==null&&e.indexOf(i)===-1&&e.push(i),t)}function eb(t,e,n,r,i){switch(e){case"focusin":return ai=la(ai,t,e,n,r,i),!0;case"dragenter":return li=la(li,t,e,n,r,i),!0;case"mouseover":return ui=la(ui,t,e,n,r,i),!0;case"pointerover":var s=i.pointerId;return il.set(s,la(il.get(s)||null,t,e,n,r,i)),!0;case"gotpointercapture":return s=i.pointerId,sl.set(s,la(sl.get(s)||null,t,e,n,r,i)),!0}return!1}function yS(t){var e=qi(t.target);if(e!==null){var n=Ts(e);if(n!==null){if(e=n.tag,e===13){if(e=sS(n),e!==null){t.blockedOn=e,gS(t.priority,function(){pS(n)});return}}else if(e===3&&n.stateNode.current.memoizedState.isDehydrated){t.blockedOn=n.tag===3?n.stateNode.containerInfo:null;return}}}t.blockedOn=null}function cc(t){if(t.blockedOn!==null)return!1;for(var e=t.targetContainers;0<e.length;){var n=Lp(t.domEventName,t.eventSystemFlags,e[0],t.nativeEvent);if(n===null){n=t.nativeEvent;var r=new n.constructor(n.type,n);bp=r,n.target.dispatchEvent(r),bp=null}else return e=$l(n),e!==null&&cg(e),t.blockedOn=n,!1;e.shift()}return!0}function Gv(t,e,n){cc(t)&&n.delete(e)}function tb(){Mp=!1,ai!==null&&cc(ai)&&(ai=null),li!==null&&cc(li)&&(li=null),ui!==null&&cc(ui)&&(ui=null),il.forEach(Gv),sl.forEach(Gv)}function ua(t,e){t.blockedOn===e&&(t.blockedOn=null,Mp||(Mp=!0,an.unstable_scheduleCallback(an.unstable_NormalPriority,tb)))}function ol(t){function e(i){return ua(i,t)}if(0<Lu.length){ua(Lu[0],t);for(var n=1;n<Lu.length;n++){var r=Lu[n];r.blockedOn===t&&(r.blockedOn=null)}}for(ai!==null&&ua(ai,t),li!==null&&ua(li,t),ui!==null&&ua(ui,t),il.forEach(e),sl.forEach(e),n=0;n<Kr.length;n++)r=Kr[n],r.blockedOn===t&&(r.blockedOn=null);for(;0<Kr.length&&(n=Kr[0],n.blockedOn===null);)yS(n),n.blockedOn===null&&Kr.shift()}var so=Mr.ReactCurrentBatchConfig,Lc=!0;function nb(t,e,n,r){var i=_e,s=so.transition;so.transition=null;try{_e=1,dg(t,e,n,r)}finally{_e=i,so.transition=s}}function rb(t,e,n,r){var i=_e,s=so.transition;so.transition=null;try{_e=4,dg(t,e,n,r)}finally{_e=i,so.transition=s}}function dg(t,e,n,r){if(Lc){var i=Lp(t,e,n,r);if(i===null)Rf(t,e,r,jc,n),qv(t,r);else if(eb(i,t,e,n,r))r.stopPropagation();else if(qv(t,r),e&4&&-1<ZR.indexOf(t)){for(;i!==null;){var s=$l(i);if(s!==null&&fS(s),s=Lp(t,e,n,r),s===null&&Rf(t,e,r,jc,n),s===i)break;i=s}i!==null&&r.stopPropagation()}else Rf(t,e,r,null,n)}}var jc=null;function Lp(t,e,n,r){if(jc=null,t=ag(r),t=qi(t),t!==null)if(e=Ts(t),e===null)t=null;else if(n=e.tag,n===13){if(t=sS(e),t!==null)return t;t=null}else if(n===3){if(e.stateNode.current.memoizedState.isDehydrated)return e.tag===3?e.stateNode.containerInfo:null;t=null}else e!==t&&(t=null);return jc=t,null}function _S(t){switch(t){case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"resize":case"seeked":case"submit":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 1;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"scroll":case"toggle":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 4;case"message":switch($R()){case lg:return 1;case uS:return 4;case Oc:case HR:return 16;case cS:return 536870912;default:return 16}default:return 16}}var ti=null,hg=null,dc=null;function vS(){if(dc)return dc;var t,e=hg,n=e.length,r,i="value"in ti?ti.value:ti.textContent,s=i.length;for(t=0;t<n&&e[t]===i[t];t++);var o=n-t;for(r=1;r<=o&&e[n-r]===i[s-r];r++);return dc=i.slice(t,1<r?1-r:void 0)}function hc(t){var e=t.keyCode;return"charCode"in t?(t=t.charCode,t===0&&e===13&&(t=13)):t=e,t===10&&(t=13),32<=t||t===13?t:0}function ju(){return!0}function Kv(){return!1}function un(t){function e(n,r,i,s,o){this._reactName=n,this._targetInst=i,this.type=r,this.nativeEvent=s,this.target=o,this.currentTarget=null;for(var a in t)t.hasOwnProperty(a)&&(n=t[a],this[a]=n?n(s):s[a]);return this.isDefaultPrevented=(s.defaultPrevented!=null?s.defaultPrevented:s.returnValue===!1)?ju:Kv,this.isPropagationStopped=Kv,this}return je(e.prototype,{preventDefault:function(){this.defaultPrevented=!0;var n=this.nativeEvent;n&&(n.preventDefault?n.preventDefault():typeof n.returnValue!="unknown"&&(n.returnValue=!1),this.isDefaultPrevented=ju)},stopPropagation:function(){var n=this.nativeEvent;n&&(n.stopPropagation?n.stopPropagation():typeof n.cancelBubble!="unknown"&&(n.cancelBubble=!0),this.isPropagationStopped=ju)},persist:function(){},isPersistent:ju}),e}var Oo={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(t){return t.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},fg=un(Oo),Wl=je({},Oo,{view:0,detail:0}),ib=un(Wl),wf,Ef,ca,Ud=je({},Wl,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:pg,button:0,buttons:0,relatedTarget:function(t){return t.relatedTarget===void 0?t.fromElement===t.srcElement?t.toElement:t.fromElement:t.relatedTarget},movementX:function(t){return"movementX"in t?t.movementX:(t!==ca&&(ca&&t.type==="mousemove"?(wf=t.screenX-ca.screenX,Ef=t.screenY-ca.screenY):Ef=wf=0,ca=t),wf)},movementY:function(t){return"movementY"in t?t.movementY:Ef}}),Qv=un(Ud),sb=je({},Ud,{dataTransfer:0}),ob=un(sb),ab=je({},Wl,{relatedTarget:0}),Tf=un(ab),lb=je({},Oo,{animationName:0,elapsedTime:0,pseudoElement:0}),ub=un(lb),cb=je({},Oo,{clipboardData:function(t){return"clipboardData"in t?t.clipboardData:window.clipboardData}}),db=un(cb),hb=je({},Oo,{data:0}),Yv=un(hb),fb={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},pb={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},mb={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function gb(t){var e=this.nativeEvent;return e.getModifierState?e.getModifierState(t):(t=mb[t])?!!e[t]:!1}function pg(){return gb}var yb=je({},Wl,{key:function(t){if(t.key){var e=fb[t.key]||t.key;if(e!=="Unidentified")return e}return t.type==="keypress"?(t=hc(t),t===13?"Enter":String.fromCharCode(t)):t.type==="keydown"||t.type==="keyup"?pb[t.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:pg,charCode:function(t){return t.type==="keypress"?hc(t):0},keyCode:function(t){return t.type==="keydown"||t.type==="keyup"?t.keyCode:0},which:function(t){return t.type==="keypress"?hc(t):t.type==="keydown"||t.type==="keyup"?t.keyCode:0}}),_b=un(yb),vb=je({},Ud,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),Xv=un(vb),wb=je({},Wl,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:pg}),Eb=un(wb),Tb=je({},Oo,{propertyName:0,elapsedTime:0,pseudoElement:0}),Sb=un(Tb),Ib=je({},Ud,{deltaX:function(t){return"deltaX"in t?t.deltaX:"wheelDeltaX"in t?-t.wheelDeltaX:0},deltaY:function(t){return"deltaY"in t?t.deltaY:"wheelDeltaY"in t?-t.wheelDeltaY:"wheelDelta"in t?-t.wheelDelta:0},deltaZ:0,deltaMode:0}),Cb=un(Ib),xb=[9,13,27,32],mg=Ir&&"CompositionEvent"in window,Fa=null;Ir&&"documentMode"in document&&(Fa=document.documentMode);var kb=Ir&&"TextEvent"in window&&!Fa,wS=Ir&&(!mg||Fa&&8<Fa&&11>=Fa),Jv=" ",Zv=!1;function ES(t,e){switch(t){case"keyup":return xb.indexOf(e.keyCode)!==-1;case"keydown":return e.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function TS(t){return t=t.detail,typeof t=="object"&&"data"in t?t.data:null}var $s=!1;function Ab(t,e){switch(t){case"compositionend":return TS(e);case"keypress":return e.which!==32?null:(Zv=!0,Jv);case"textInput":return t=e.data,t===Jv&&Zv?null:t;default:return null}}function Rb(t,e){if($s)return t==="compositionend"||!mg&&ES(t,e)?(t=vS(),dc=hg=ti=null,$s=!1,t):null;switch(t){case"paste":return null;case"keypress":if(!(e.ctrlKey||e.altKey||e.metaKey)||e.ctrlKey&&e.altKey){if(e.char&&1<e.char.length)return e.char;if(e.which)return String.fromCharCode(e.which)}return null;case"compositionend":return wS&&e.locale!=="ko"?null:e.data;default:return null}}var bb={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function ew(t){var e=t&&t.nodeName&&t.nodeName.toLowerCase();return e==="input"?!!bb[t.type]:e==="textarea"}function SS(t,e,n,r){eS(r),e=Fc(e,"onChange"),0<e.length&&(n=new fg("onChange","change",null,n,r),t.push({event:n,listeners:e}))}var Va=null,al=null;function Pb(t){OS(t,0)}function Bd(t){var e=Gs(t);if(GT(e))return t}function Nb(t,e){if(t==="change")return e}var IS=!1;if(Ir){var Sf;if(Ir){var If="oninput"in document;if(!If){var tw=document.createElement("div");tw.setAttribute("oninput","return;"),If=typeof tw.oninput=="function"}Sf=If}else Sf=!1;IS=Sf&&(!document.documentMode||9<document.documentMode)}function nw(){Va&&(Va.detachEvent("onpropertychange",CS),al=Va=null)}function CS(t){if(t.propertyName==="value"&&Bd(al)){var e=[];SS(e,al,t,ag(t)),iS(Pb,e)}}function Db(t,e,n){t==="focusin"?(nw(),Va=e,al=n,Va.attachEvent("onpropertychange",CS)):t==="focusout"&&nw()}function Ob(t){if(t==="selectionchange"||t==="keyup"||t==="keydown")return Bd(al)}function Mb(t,e){if(t==="click")return Bd(e)}function Lb(t,e){if(t==="input"||t==="change")return Bd(e)}function jb(t,e){return t===e&&(t!==0||1/t===1/e)||t!==t&&e!==e}var Mn=typeof Object.is=="function"?Object.is:jb;function ll(t,e){if(Mn(t,e))return!0;if(typeof t!="object"||t===null||typeof e!="object"||e===null)return!1;var n=Object.keys(t),r=Object.keys(e);if(n.length!==r.length)return!1;for(r=0;r<n.length;r++){var i=n[r];if(!_p.call(e,i)||!Mn(t[i],e[i]))return!1}return!0}function rw(t){for(;t&&t.firstChild;)t=t.firstChild;return t}function iw(t,e){var n=rw(t);t=0;for(var r;n;){if(n.nodeType===3){if(r=t+n.textContent.length,t<=e&&r>=e)return{node:n,offset:e-t};t=r}e:{for(;n;){if(n.nextSibling){n=n.nextSibling;break e}n=n.parentNode}n=void 0}n=rw(n)}}function xS(t,e){return t&&e?t===e?!0:t&&t.nodeType===3?!1:e&&e.nodeType===3?xS(t,e.parentNode):"contains"in t?t.contains(e):t.compareDocumentPosition?!!(t.compareDocumentPosition(e)&16):!1:!1}function kS(){for(var t=window,e=Pc();e instanceof t.HTMLIFrameElement;){try{var n=typeof e.contentWindow.location.href=="string"}catch{n=!1}if(n)t=e.contentWindow;else break;e=Pc(t.document)}return e}function gg(t){var e=t&&t.nodeName&&t.nodeName.toLowerCase();return e&&(e==="input"&&(t.type==="text"||t.type==="search"||t.type==="tel"||t.type==="url"||t.type==="password")||e==="textarea"||t.contentEditable==="true")}function Fb(t){var e=kS(),n=t.focusedElem,r=t.selectionRange;if(e!==n&&n&&n.ownerDocument&&xS(n.ownerDocument.documentElement,n)){if(r!==null&&gg(n)){if(e=r.start,t=r.end,t===void 0&&(t=e),"selectionStart"in n)n.selectionStart=e,n.selectionEnd=Math.min(t,n.value.length);else if(t=(e=n.ownerDocument||document)&&e.defaultView||window,t.getSelection){t=t.getSelection();var i=n.textContent.length,s=Math.min(r.start,i);r=r.end===void 0?s:Math.min(r.end,i),!t.extend&&s>r&&(i=r,r=s,s=i),i=iw(n,s);var o=iw(n,r);i&&o&&(t.rangeCount!==1||t.anchorNode!==i.node||t.anchorOffset!==i.offset||t.focusNode!==o.node||t.focusOffset!==o.offset)&&(e=e.createRange(),e.setStart(i.node,i.offset),t.removeAllRanges(),s>r?(t.addRange(e),t.extend(o.node,o.offset)):(e.setEnd(o.node,o.offset),t.addRange(e)))}}for(e=[],t=n;t=t.parentNode;)t.nodeType===1&&e.push({element:t,left:t.scrollLeft,top:t.scrollTop});for(typeof n.focus=="function"&&n.focus(),n=0;n<e.length;n++)t=e[n],t.element.scrollLeft=t.left,t.element.scrollTop=t.top}}var Vb=Ir&&"documentMode"in document&&11>=document.documentMode,Hs=null,jp=null,Ua=null,Fp=!1;function sw(t,e,n){var r=n.window===n?n.document:n.nodeType===9?n:n.ownerDocument;Fp||Hs==null||Hs!==Pc(r)||(r=Hs,"selectionStart"in r&&gg(r)?r={start:r.selectionStart,end:r.selectionEnd}:(r=(r.ownerDocument&&r.ownerDocument.defaultView||window).getSelection(),r={anchorNode:r.anchorNode,anchorOffset:r.anchorOffset,focusNode:r.focusNode,focusOffset:r.focusOffset}),Ua&&ll(Ua,r)||(Ua=r,r=Fc(jp,"onSelect"),0<r.length&&(e=new fg("onSelect","select",null,e,n),t.push({event:e,listeners:r}),e.target=Hs)))}function Fu(t,e){var n={};return n[t.toLowerCase()]=e.toLowerCase(),n["Webkit"+t]="webkit"+e,n["Moz"+t]="moz"+e,n}var qs={animationend:Fu("Animation","AnimationEnd"),animationiteration:Fu("Animation","AnimationIteration"),animationstart:Fu("Animation","AnimationStart"),transitionend:Fu("Transition","TransitionEnd")},Cf={},AS={};Ir&&(AS=document.createElement("div").style,"AnimationEvent"in window||(delete qs.animationend.animation,delete qs.animationiteration.animation,delete qs.animationstart.animation),"TransitionEvent"in window||delete qs.transitionend.transition);function zd(t){if(Cf[t])return Cf[t];if(!qs[t])return t;var e=qs[t],n;for(n in e)if(e.hasOwnProperty(n)&&n in AS)return Cf[t]=e[n];return t}var RS=zd("animationend"),bS=zd("animationiteration"),PS=zd("animationstart"),NS=zd("transitionend"),DS=new Map,ow="abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");function Ai(t,e){DS.set(t,e),Es(e,[t])}for(var xf=0;xf<ow.length;xf++){var kf=ow[xf],Ub=kf.toLowerCase(),Bb=kf[0].toUpperCase()+kf.slice(1);Ai(Ub,"on"+Bb)}Ai(RS,"onAnimationEnd");Ai(bS,"onAnimationIteration");Ai(PS,"onAnimationStart");Ai("dblclick","onDoubleClick");Ai("focusin","onFocus");Ai("focusout","onBlur");Ai(NS,"onTransitionEnd");mo("onMouseEnter",["mouseout","mouseover"]);mo("onMouseLeave",["mouseout","mouseover"]);mo("onPointerEnter",["pointerout","pointerover"]);mo("onPointerLeave",["pointerout","pointerover"]);Es("onChange","change click focusin focusout input keydown keyup selectionchange".split(" "));Es("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));Es("onBeforeInput",["compositionend","keypress","textInput","paste"]);Es("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" "));Es("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" "));Es("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var Ra="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),zb=new Set("cancel close invalid load scroll toggle".split(" ").concat(Ra));function aw(t,e,n){var r=t.type||"unknown-event";t.currentTarget=n,UR(r,e,void 0,t),t.currentTarget=null}function OS(t,e){e=(e&4)!==0;for(var n=0;n<t.length;n++){var r=t[n],i=r.event;r=r.listeners;e:{var s=void 0;if(e)for(var o=r.length-1;0<=o;o--){var a=r[o],u=a.instance,c=a.currentTarget;if(a=a.listener,u!==s&&i.isPropagationStopped())break e;aw(i,a,c),s=u}else for(o=0;o<r.length;o++){if(a=r[o],u=a.instance,c=a.currentTarget,a=a.listener,u!==s&&i.isPropagationStopped())break e;aw(i,a,c),s=u}}}if(Dc)throw t=Dp,Dc=!1,Dp=null,t}function Ae(t,e){var n=e[Wp];n===void 0&&(n=e[Wp]=new Set);var r=t+"__bubble";n.has(r)||(MS(e,t,2,!1),n.add(r))}function Af(t,e,n){var r=0;e&&(r|=4),MS(n,t,r,e)}var Vu="_reactListening"+Math.random().toString(36).slice(2);function ul(t){if(!t[Vu]){t[Vu]=!0,zT.forEach(function(n){n!=="selectionchange"&&(zb.has(n)||Af(n,!1,t),Af(n,!0,t))});var e=t.nodeType===9?t:t.ownerDocument;e===null||e[Vu]||(e[Vu]=!0,Af("selectionchange",!1,e))}}function MS(t,e,n,r){switch(_S(e)){case 1:var i=nb;break;case 4:i=rb;break;default:i=dg}n=i.bind(null,e,n,t),i=void 0,!Np||e!=="touchstart"&&e!=="touchmove"&&e!=="wheel"||(i=!0),r?i!==void 0?t.addEventListener(e,n,{capture:!0,passive:i}):t.addEventListener(e,n,!0):i!==void 0?t.addEventListener(e,n,{passive:i}):t.addEventListener(e,n,!1)}function Rf(t,e,n,r,i){var s=r;if(!(e&1)&&!(e&2)&&r!==null)e:for(;;){if(r===null)return;var o=r.tag;if(o===3||o===4){var a=r.stateNode.containerInfo;if(a===i||a.nodeType===8&&a.parentNode===i)break;if(o===4)for(o=r.return;o!==null;){var u=o.tag;if((u===3||u===4)&&(u=o.stateNode.containerInfo,u===i||u.nodeType===8&&u.parentNode===i))return;o=o.return}for(;a!==null;){if(o=qi(a),o===null)return;if(u=o.tag,u===5||u===6){r=s=o;continue e}a=a.parentNode}}r=r.return}iS(function(){var c=s,h=ag(n),p=[];e:{var m=DS.get(t);if(m!==void 0){var y=fg,T=t;switch(t){case"keypress":if(hc(n)===0)break e;case"keydown":case"keyup":y=_b;break;case"focusin":T="focus",y=Tf;break;case"focusout":T="blur",y=Tf;break;case"beforeblur":case"afterblur":y=Tf;break;case"click":if(n.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":y=Qv;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":y=ob;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":y=Eb;break;case RS:case bS:case PS:y=ub;break;case NS:y=Sb;break;case"scroll":y=ib;break;case"wheel":y=Cb;break;case"copy":case"cut":case"paste":y=db;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":y=Xv}var A=(e&4)!==0,b=!A&&t==="scroll",I=A?m!==null?m+"Capture":null:m;A=[];for(var S=c,k;S!==null;){k=S;var M=k.stateNode;if(k.tag===5&&M!==null&&(k=M,I!==null&&(M=rl(S,I),M!=null&&A.push(cl(S,M,k)))),b)break;S=S.return}0<A.length&&(m=new y(m,T,null,n,h),p.push({event:m,listeners:A}))}}if(!(e&7)){e:{if(m=t==="mouseover"||t==="pointerover",y=t==="mouseout"||t==="pointerout",m&&n!==bp&&(T=n.relatedTarget||n.fromElement)&&(qi(T)||T[Cr]))break e;if((y||m)&&(m=h.window===h?h:(m=h.ownerDocument)?m.defaultView||m.parentWindow:window,y?(T=n.relatedTarget||n.toElement,y=c,T=T?qi(T):null,T!==null&&(b=Ts(T),T!==b||T.tag!==5&&T.tag!==6)&&(T=null)):(y=null,T=c),y!==T)){if(A=Qv,M="onMouseLeave",I="onMouseEnter",S="mouse",(t==="pointerout"||t==="pointerover")&&(A=Xv,M="onPointerLeave",I="onPointerEnter",S="pointer"),b=y==null?m:Gs(y),k=T==null?m:Gs(T),m=new A(M,S+"leave",y,n,h),m.target=b,m.relatedTarget=k,M=null,qi(h)===c&&(A=new A(I,S+"enter",T,n,h),A.target=k,A.relatedTarget=b,M=A),b=M,y&&T)t:{for(A=y,I=T,S=0,k=A;k;k=Os(k))S++;for(k=0,M=I;M;M=Os(M))k++;for(;0<S-k;)A=Os(A),S--;for(;0<k-S;)I=Os(I),k--;for(;S--;){if(A===I||I!==null&&A===I.alternate)break t;A=Os(A),I=Os(I)}A=null}else A=null;y!==null&&lw(p,m,y,A,!1),T!==null&&b!==null&&lw(p,b,T,A,!0)}}e:{if(m=c?Gs(c):window,y=m.nodeName&&m.nodeName.toLowerCase(),y==="select"||y==="input"&&m.type==="file")var P=Nb;else if(ew(m))if(IS)P=Lb;else{P=Ob;var L=Db}else(y=m.nodeName)&&y.toLowerCase()==="input"&&(m.type==="checkbox"||m.type==="radio")&&(P=Mb);if(P&&(P=P(t,c))){SS(p,P,n,h);break e}L&&L(t,m,c),t==="focusout"&&(L=m._wrapperState)&&L.controlled&&m.type==="number"&&Cp(m,"number",m.value)}switch(L=c?Gs(c):window,t){case"focusin":(ew(L)||L.contentEditable==="true")&&(Hs=L,jp=c,Ua=null);break;case"focusout":Ua=jp=Hs=null;break;case"mousedown":Fp=!0;break;case"contextmenu":case"mouseup":case"dragend":Fp=!1,sw(p,n,h);break;case"selectionchange":if(Vb)break;case"keydown":case"keyup":sw(p,n,h)}var E;if(mg)e:{switch(t){case"compositionstart":var _="onCompositionStart";break e;case"compositionend":_="onCompositionEnd";break e;case"compositionupdate":_="onCompositionUpdate";break e}_=void 0}else $s?ES(t,n)&&(_="onCompositionEnd"):t==="keydown"&&n.keyCode===229&&(_="onCompositionStart");_&&(wS&&n.locale!=="ko"&&($s||_!=="onCompositionStart"?_==="onCompositionEnd"&&$s&&(E=vS()):(ti=h,hg="value"in ti?ti.value:ti.textContent,$s=!0)),L=Fc(c,_),0<L.length&&(_=new Yv(_,t,null,n,h),p.push({event:_,listeners:L}),E?_.data=E:(E=TS(n),E!==null&&(_.data=E)))),(E=kb?Ab(t,n):Rb(t,n))&&(c=Fc(c,"onBeforeInput"),0<c.length&&(h=new Yv("onBeforeInput","beforeinput",null,n,h),p.push({event:h,listeners:c}),h.data=E))}OS(p,e)})}function cl(t,e,n){return{instance:t,listener:e,currentTarget:n}}function Fc(t,e){for(var n=e+"Capture",r=[];t!==null;){var i=t,s=i.stateNode;i.tag===5&&s!==null&&(i=s,s=rl(t,n),s!=null&&r.unshift(cl(t,s,i)),s=rl(t,e),s!=null&&r.push(cl(t,s,i))),t=t.return}return r}function Os(t){if(t===null)return null;do t=t.return;while(t&&t.tag!==5);return t||null}function lw(t,e,n,r,i){for(var s=e._reactName,o=[];n!==null&&n!==r;){var a=n,u=a.alternate,c=a.stateNode;if(u!==null&&u===r)break;a.tag===5&&c!==null&&(a=c,i?(u=rl(n,s),u!=null&&o.unshift(cl(n,u,a))):i||(u=rl(n,s),u!=null&&o.push(cl(n,u,a)))),n=n.return}o.length!==0&&t.push({event:e,listeners:o})}var Wb=/\r\n?/g,$b=/\u0000|\uFFFD/g;function uw(t){return(typeof t=="string"?t:""+t).replace(Wb,`
`).replace($b,"")}function Uu(t,e,n){if(e=uw(e),uw(t)!==e&&n)throw Error(U(425))}function Vc(){}var Vp=null,Up=null;function Bp(t,e){return t==="textarea"||t==="noscript"||typeof e.children=="string"||typeof e.children=="number"||typeof e.dangerouslySetInnerHTML=="object"&&e.dangerouslySetInnerHTML!==null&&e.dangerouslySetInnerHTML.__html!=null}var zp=typeof setTimeout=="function"?setTimeout:void 0,Hb=typeof clearTimeout=="function"?clearTimeout:void 0,cw=typeof Promise=="function"?Promise:void 0,qb=typeof queueMicrotask=="function"?queueMicrotask:typeof cw<"u"?function(t){return cw.resolve(null).then(t).catch(Gb)}:zp;function Gb(t){setTimeout(function(){throw t})}function bf(t,e){var n=e,r=0;do{var i=n.nextSibling;if(t.removeChild(n),i&&i.nodeType===8)if(n=i.data,n==="/$"){if(r===0){t.removeChild(i),ol(e);return}r--}else n!=="$"&&n!=="$?"&&n!=="$!"||r++;n=i}while(n);ol(e)}function ci(t){for(;t!=null;t=t.nextSibling){var e=t.nodeType;if(e===1||e===3)break;if(e===8){if(e=t.data,e==="$"||e==="$!"||e==="$?")break;if(e==="/$")return null}}return t}function dw(t){t=t.previousSibling;for(var e=0;t;){if(t.nodeType===8){var n=t.data;if(n==="$"||n==="$!"||n==="$?"){if(e===0)return t;e--}else n==="/$"&&e++}t=t.previousSibling}return null}var Mo=Math.random().toString(36).slice(2),zn="__reactFiber$"+Mo,dl="__reactProps$"+Mo,Cr="__reactContainer$"+Mo,Wp="__reactEvents$"+Mo,Kb="__reactListeners$"+Mo,Qb="__reactHandles$"+Mo;function qi(t){var e=t[zn];if(e)return e;for(var n=t.parentNode;n;){if(e=n[Cr]||n[zn]){if(n=e.alternate,e.child!==null||n!==null&&n.child!==null)for(t=dw(t);t!==null;){if(n=t[zn])return n;t=dw(t)}return e}t=n,n=t.parentNode}return null}function $l(t){return t=t[zn]||t[Cr],!t||t.tag!==5&&t.tag!==6&&t.tag!==13&&t.tag!==3?null:t}function Gs(t){if(t.tag===5||t.tag===6)return t.stateNode;throw Error(U(33))}function Wd(t){return t[dl]||null}var $p=[],Ks=-1;function Ri(t){return{current:t}}function Pe(t){0>Ks||(t.current=$p[Ks],$p[Ks]=null,Ks--)}function Ie(t,e){Ks++,$p[Ks]=t.current,t.current=e}var wi={},Pt=Ri(wi),qt=Ri(!1),ss=wi;function go(t,e){var n=t.type.contextTypes;if(!n)return wi;var r=t.stateNode;if(r&&r.__reactInternalMemoizedUnmaskedChildContext===e)return r.__reactInternalMemoizedMaskedChildContext;var i={},s;for(s in n)i[s]=e[s];return r&&(t=t.stateNode,t.__reactInternalMemoizedUnmaskedChildContext=e,t.__reactInternalMemoizedMaskedChildContext=i),i}function Gt(t){return t=t.childContextTypes,t!=null}function Uc(){Pe(qt),Pe(Pt)}function hw(t,e,n){if(Pt.current!==wi)throw Error(U(168));Ie(Pt,e),Ie(qt,n)}function LS(t,e,n){var r=t.stateNode;if(e=e.childContextTypes,typeof r.getChildContext!="function")return n;r=r.getChildContext();for(var i in r)if(!(i in e))throw Error(U(108,DR(t)||"Unknown",i));return je({},n,r)}function Bc(t){return t=(t=t.stateNode)&&t.__reactInternalMemoizedMergedChildContext||wi,ss=Pt.current,Ie(Pt,t),Ie(qt,qt.current),!0}function fw(t,e,n){var r=t.stateNode;if(!r)throw Error(U(169));n?(t=LS(t,e,ss),r.__reactInternalMemoizedMergedChildContext=t,Pe(qt),Pe(Pt),Ie(Pt,t)):Pe(qt),Ie(qt,n)}var hr=null,$d=!1,Pf=!1;function jS(t){hr===null?hr=[t]:hr.push(t)}function Yb(t){$d=!0,jS(t)}function bi(){if(!Pf&&hr!==null){Pf=!0;var t=0,e=_e;try{var n=hr;for(_e=1;t<n.length;t++){var r=n[t];do r=r(!0);while(r!==null)}hr=null,$d=!1}catch(i){throw hr!==null&&(hr=hr.slice(t+1)),lS(lg,bi),i}finally{_e=e,Pf=!1}}return null}var Qs=[],Ys=0,zc=null,Wc=0,hn=[],fn=0,os=null,fr=1,pr="";function Bi(t,e){Qs[Ys++]=Wc,Qs[Ys++]=zc,zc=t,Wc=e}function FS(t,e,n){hn[fn++]=fr,hn[fn++]=pr,hn[fn++]=os,os=t;var r=fr;t=pr;var i=32-Pn(r)-1;r&=~(1<<i),n+=1;var s=32-Pn(e)+i;if(30<s){var o=i-i%5;s=(r&(1<<o)-1).toString(32),r>>=o,i-=o,fr=1<<32-Pn(e)+i|n<<i|r,pr=s+t}else fr=1<<s|n<<i|r,pr=t}function yg(t){t.return!==null&&(Bi(t,1),FS(t,1,0))}function _g(t){for(;t===zc;)zc=Qs[--Ys],Qs[Ys]=null,Wc=Qs[--Ys],Qs[Ys]=null;for(;t===os;)os=hn[--fn],hn[fn]=null,pr=hn[--fn],hn[fn]=null,fr=hn[--fn],hn[fn]=null}var sn=null,nn=null,Ne=!1,kn=null;function VS(t,e){var n=mn(5,null,null,0);n.elementType="DELETED",n.stateNode=e,n.return=t,e=t.deletions,e===null?(t.deletions=[n],t.flags|=16):e.push(n)}function pw(t,e){switch(t.tag){case 5:var n=t.type;return e=e.nodeType!==1||n.toLowerCase()!==e.nodeName.toLowerCase()?null:e,e!==null?(t.stateNode=e,sn=t,nn=ci(e.firstChild),!0):!1;case 6:return e=t.pendingProps===""||e.nodeType!==3?null:e,e!==null?(t.stateNode=e,sn=t,nn=null,!0):!1;case 13:return e=e.nodeType!==8?null:e,e!==null?(n=os!==null?{id:fr,overflow:pr}:null,t.memoizedState={dehydrated:e,treeContext:n,retryLane:1073741824},n=mn(18,null,null,0),n.stateNode=e,n.return=t,t.child=n,sn=t,nn=null,!0):!1;default:return!1}}function Hp(t){return(t.mode&1)!==0&&(t.flags&128)===0}function qp(t){if(Ne){var e=nn;if(e){var n=e;if(!pw(t,e)){if(Hp(t))throw Error(U(418));e=ci(n.nextSibling);var r=sn;e&&pw(t,e)?VS(r,n):(t.flags=t.flags&-4097|2,Ne=!1,sn=t)}}else{if(Hp(t))throw Error(U(418));t.flags=t.flags&-4097|2,Ne=!1,sn=t}}}function mw(t){for(t=t.return;t!==null&&t.tag!==5&&t.tag!==3&&t.tag!==13;)t=t.return;sn=t}function Bu(t){if(t!==sn)return!1;if(!Ne)return mw(t),Ne=!0,!1;var e;if((e=t.tag!==3)&&!(e=t.tag!==5)&&(e=t.type,e=e!=="head"&&e!=="body"&&!Bp(t.type,t.memoizedProps)),e&&(e=nn)){if(Hp(t))throw US(),Error(U(418));for(;e;)VS(t,e),e=ci(e.nextSibling)}if(mw(t),t.tag===13){if(t=t.memoizedState,t=t!==null?t.dehydrated:null,!t)throw Error(U(317));e:{for(t=t.nextSibling,e=0;t;){if(t.nodeType===8){var n=t.data;if(n==="/$"){if(e===0){nn=ci(t.nextSibling);break e}e--}else n!=="$"&&n!=="$!"&&n!=="$?"||e++}t=t.nextSibling}nn=null}}else nn=sn?ci(t.stateNode.nextSibling):null;return!0}function US(){for(var t=nn;t;)t=ci(t.nextSibling)}function yo(){nn=sn=null,Ne=!1}function vg(t){kn===null?kn=[t]:kn.push(t)}var Xb=Mr.ReactCurrentBatchConfig;function da(t,e,n){if(t=n.ref,t!==null&&typeof t!="function"&&typeof t!="object"){if(n._owner){if(n=n._owner,n){if(n.tag!==1)throw Error(U(309));var r=n.stateNode}if(!r)throw Error(U(147,t));var i=r,s=""+t;return e!==null&&e.ref!==null&&typeof e.ref=="function"&&e.ref._stringRef===s?e.ref:(e=function(o){var a=i.refs;o===null?delete a[s]:a[s]=o},e._stringRef=s,e)}if(typeof t!="string")throw Error(U(284));if(!n._owner)throw Error(U(290,t))}return t}function zu(t,e){throw t=Object.prototype.toString.call(e),Error(U(31,t==="[object Object]"?"object with keys {"+Object.keys(e).join(", ")+"}":t))}function gw(t){var e=t._init;return e(t._payload)}function BS(t){function e(I,S){if(t){var k=I.deletions;k===null?(I.deletions=[S],I.flags|=16):k.push(S)}}function n(I,S){if(!t)return null;for(;S!==null;)e(I,S),S=S.sibling;return null}function r(I,S){for(I=new Map;S!==null;)S.key!==null?I.set(S.key,S):I.set(S.index,S),S=S.sibling;return I}function i(I,S){return I=pi(I,S),I.index=0,I.sibling=null,I}function s(I,S,k){return I.index=k,t?(k=I.alternate,k!==null?(k=k.index,k<S?(I.flags|=2,S):k):(I.flags|=2,S)):(I.flags|=1048576,S)}function o(I){return t&&I.alternate===null&&(I.flags|=2),I}function a(I,S,k,M){return S===null||S.tag!==6?(S=Ff(k,I.mode,M),S.return=I,S):(S=i(S,k),S.return=I,S)}function u(I,S,k,M){var P=k.type;return P===Ws?h(I,S,k.props.children,M,k.key):S!==null&&(S.elementType===P||typeof P=="object"&&P!==null&&P.$$typeof===Hr&&gw(P)===S.type)?(M=i(S,k.props),M.ref=da(I,S,k),M.return=I,M):(M=vc(k.type,k.key,k.props,null,I.mode,M),M.ref=da(I,S,k),M.return=I,M)}function c(I,S,k,M){return S===null||S.tag!==4||S.stateNode.containerInfo!==k.containerInfo||S.stateNode.implementation!==k.implementation?(S=Vf(k,I.mode,M),S.return=I,S):(S=i(S,k.children||[]),S.return=I,S)}function h(I,S,k,M,P){return S===null||S.tag!==7?(S=ts(k,I.mode,M,P),S.return=I,S):(S=i(S,k),S.return=I,S)}function p(I,S,k){if(typeof S=="string"&&S!==""||typeof S=="number")return S=Ff(""+S,I.mode,k),S.return=I,S;if(typeof S=="object"&&S!==null){switch(S.$$typeof){case Pu:return k=vc(S.type,S.key,S.props,null,I.mode,k),k.ref=da(I,null,S),k.return=I,k;case zs:return S=Vf(S,I.mode,k),S.return=I,S;case Hr:var M=S._init;return p(I,M(S._payload),k)}if(ka(S)||oa(S))return S=ts(S,I.mode,k,null),S.return=I,S;zu(I,S)}return null}function m(I,S,k,M){var P=S!==null?S.key:null;if(typeof k=="string"&&k!==""||typeof k=="number")return P!==null?null:a(I,S,""+k,M);if(typeof k=="object"&&k!==null){switch(k.$$typeof){case Pu:return k.key===P?u(I,S,k,M):null;case zs:return k.key===P?c(I,S,k,M):null;case Hr:return P=k._init,m(I,S,P(k._payload),M)}if(ka(k)||oa(k))return P!==null?null:h(I,S,k,M,null);zu(I,k)}return null}function y(I,S,k,M,P){if(typeof M=="string"&&M!==""||typeof M=="number")return I=I.get(k)||null,a(S,I,""+M,P);if(typeof M=="object"&&M!==null){switch(M.$$typeof){case Pu:return I=I.get(M.key===null?k:M.key)||null,u(S,I,M,P);case zs:return I=I.get(M.key===null?k:M.key)||null,c(S,I,M,P);case Hr:var L=M._init;return y(I,S,k,L(M._payload),P)}if(ka(M)||oa(M))return I=I.get(k)||null,h(S,I,M,P,null);zu(S,M)}return null}function T(I,S,k,M){for(var P=null,L=null,E=S,_=S=0,v=null;E!==null&&_<k.length;_++){E.index>_?(v=E,E=null):v=E.sibling;var C=m(I,E,k[_],M);if(C===null){E===null&&(E=v);break}t&&E&&C.alternate===null&&e(I,E),S=s(C,S,_),L===null?P=C:L.sibling=C,L=C,E=v}if(_===k.length)return n(I,E),Ne&&Bi(I,_),P;if(E===null){for(;_<k.length;_++)E=p(I,k[_],M),E!==null&&(S=s(E,S,_),L===null?P=E:L.sibling=E,L=E);return Ne&&Bi(I,_),P}for(E=r(I,E);_<k.length;_++)v=y(E,I,_,k[_],M),v!==null&&(t&&v.alternate!==null&&E.delete(v.key===null?_:v.key),S=s(v,S,_),L===null?P=v:L.sibling=v,L=v);return t&&E.forEach(function(x){return e(I,x)}),Ne&&Bi(I,_),P}function A(I,S,k,M){var P=oa(k);if(typeof P!="function")throw Error(U(150));if(k=P.call(k),k==null)throw Error(U(151));for(var L=P=null,E=S,_=S=0,v=null,C=k.next();E!==null&&!C.done;_++,C=k.next()){E.index>_?(v=E,E=null):v=E.sibling;var x=m(I,E,C.value,M);if(x===null){E===null&&(E=v);break}t&&E&&x.alternate===null&&e(I,E),S=s(x,S,_),L===null?P=x:L.sibling=x,L=x,E=v}if(C.done)return n(I,E),Ne&&Bi(I,_),P;if(E===null){for(;!C.done;_++,C=k.next())C=p(I,C.value,M),C!==null&&(S=s(C,S,_),L===null?P=C:L.sibling=C,L=C);return Ne&&Bi(I,_),P}for(E=r(I,E);!C.done;_++,C=k.next())C=y(E,I,_,C.value,M),C!==null&&(t&&C.alternate!==null&&E.delete(C.key===null?_:C.key),S=s(C,S,_),L===null?P=C:L.sibling=C,L=C);return t&&E.forEach(function(D){return e(I,D)}),Ne&&Bi(I,_),P}function b(I,S,k,M){if(typeof k=="object"&&k!==null&&k.type===Ws&&k.key===null&&(k=k.props.children),typeof k=="object"&&k!==null){switch(k.$$typeof){case Pu:e:{for(var P=k.key,L=S;L!==null;){if(L.key===P){if(P=k.type,P===Ws){if(L.tag===7){n(I,L.sibling),S=i(L,k.props.children),S.return=I,I=S;break e}}else if(L.elementType===P||typeof P=="object"&&P!==null&&P.$$typeof===Hr&&gw(P)===L.type){n(I,L.sibling),S=i(L,k.props),S.ref=da(I,L,k),S.return=I,I=S;break e}n(I,L);break}else e(I,L);L=L.sibling}k.type===Ws?(S=ts(k.props.children,I.mode,M,k.key),S.return=I,I=S):(M=vc(k.type,k.key,k.props,null,I.mode,M),M.ref=da(I,S,k),M.return=I,I=M)}return o(I);case zs:e:{for(L=k.key;S!==null;){if(S.key===L)if(S.tag===4&&S.stateNode.containerInfo===k.containerInfo&&S.stateNode.implementation===k.implementation){n(I,S.sibling),S=i(S,k.children||[]),S.return=I,I=S;break e}else{n(I,S);break}else e(I,S);S=S.sibling}S=Vf(k,I.mode,M),S.return=I,I=S}return o(I);case Hr:return L=k._init,b(I,S,L(k._payload),M)}if(ka(k))return T(I,S,k,M);if(oa(k))return A(I,S,k,M);zu(I,k)}return typeof k=="string"&&k!==""||typeof k=="number"?(k=""+k,S!==null&&S.tag===6?(n(I,S.sibling),S=i(S,k),S.return=I,I=S):(n(I,S),S=Ff(k,I.mode,M),S.return=I,I=S),o(I)):n(I,S)}return b}var _o=BS(!0),zS=BS(!1),$c=Ri(null),Hc=null,Xs=null,wg=null;function Eg(){wg=Xs=Hc=null}function Tg(t){var e=$c.current;Pe($c),t._currentValue=e}function Gp(t,e,n){for(;t!==null;){var r=t.alternate;if((t.childLanes&e)!==e?(t.childLanes|=e,r!==null&&(r.childLanes|=e)):r!==null&&(r.childLanes&e)!==e&&(r.childLanes|=e),t===n)break;t=t.return}}function oo(t,e){Hc=t,wg=Xs=null,t=t.dependencies,t!==null&&t.firstContext!==null&&(t.lanes&e&&(Wt=!0),t.firstContext=null)}function _n(t){var e=t._currentValue;if(wg!==t)if(t={context:t,memoizedValue:e,next:null},Xs===null){if(Hc===null)throw Error(U(308));Xs=t,Hc.dependencies={lanes:0,firstContext:t}}else Xs=Xs.next=t;return e}var Gi=null;function Sg(t){Gi===null?Gi=[t]:Gi.push(t)}function WS(t,e,n,r){var i=e.interleaved;return i===null?(n.next=n,Sg(e)):(n.next=i.next,i.next=n),e.interleaved=n,xr(t,r)}function xr(t,e){t.lanes|=e;var n=t.alternate;for(n!==null&&(n.lanes|=e),n=t,t=t.return;t!==null;)t.childLanes|=e,n=t.alternate,n!==null&&(n.childLanes|=e),n=t,t=t.return;return n.tag===3?n.stateNode:null}var qr=!1;function Ig(t){t.updateQueue={baseState:t.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,interleaved:null,lanes:0},effects:null}}function $S(t,e){t=t.updateQueue,e.updateQueue===t&&(e.updateQueue={baseState:t.baseState,firstBaseUpdate:t.firstBaseUpdate,lastBaseUpdate:t.lastBaseUpdate,shared:t.shared,effects:t.effects})}function vr(t,e){return{eventTime:t,lane:e,tag:0,payload:null,callback:null,next:null}}function di(t,e,n){var r=t.updateQueue;if(r===null)return null;if(r=r.shared,ce&2){var i=r.pending;return i===null?e.next=e:(e.next=i.next,i.next=e),r.pending=e,xr(t,n)}return i=r.interleaved,i===null?(e.next=e,Sg(r)):(e.next=i.next,i.next=e),r.interleaved=e,xr(t,n)}function fc(t,e,n){if(e=e.updateQueue,e!==null&&(e=e.shared,(n&4194240)!==0)){var r=e.lanes;r&=t.pendingLanes,n|=r,e.lanes=n,ug(t,n)}}function yw(t,e){var n=t.updateQueue,r=t.alternate;if(r!==null&&(r=r.updateQueue,n===r)){var i=null,s=null;if(n=n.firstBaseUpdate,n!==null){do{var o={eventTime:n.eventTime,lane:n.lane,tag:n.tag,payload:n.payload,callback:n.callback,next:null};s===null?i=s=o:s=s.next=o,n=n.next}while(n!==null);s===null?i=s=e:s=s.next=e}else i=s=e;n={baseState:r.baseState,firstBaseUpdate:i,lastBaseUpdate:s,shared:r.shared,effects:r.effects},t.updateQueue=n;return}t=n.lastBaseUpdate,t===null?n.firstBaseUpdate=e:t.next=e,n.lastBaseUpdate=e}function qc(t,e,n,r){var i=t.updateQueue;qr=!1;var s=i.firstBaseUpdate,o=i.lastBaseUpdate,a=i.shared.pending;if(a!==null){i.shared.pending=null;var u=a,c=u.next;u.next=null,o===null?s=c:o.next=c,o=u;var h=t.alternate;h!==null&&(h=h.updateQueue,a=h.lastBaseUpdate,a!==o&&(a===null?h.firstBaseUpdate=c:a.next=c,h.lastBaseUpdate=u))}if(s!==null){var p=i.baseState;o=0,h=c=u=null,a=s;do{var m=a.lane,y=a.eventTime;if((r&m)===m){h!==null&&(h=h.next={eventTime:y,lane:0,tag:a.tag,payload:a.payload,callback:a.callback,next:null});e:{var T=t,A=a;switch(m=e,y=n,A.tag){case 1:if(T=A.payload,typeof T=="function"){p=T.call(y,p,m);break e}p=T;break e;case 3:T.flags=T.flags&-65537|128;case 0:if(T=A.payload,m=typeof T=="function"?T.call(y,p,m):T,m==null)break e;p=je({},p,m);break e;case 2:qr=!0}}a.callback!==null&&a.lane!==0&&(t.flags|=64,m=i.effects,m===null?i.effects=[a]:m.push(a))}else y={eventTime:y,lane:m,tag:a.tag,payload:a.payload,callback:a.callback,next:null},h===null?(c=h=y,u=p):h=h.next=y,o|=m;if(a=a.next,a===null){if(a=i.shared.pending,a===null)break;m=a,a=m.next,m.next=null,i.lastBaseUpdate=m,i.shared.pending=null}}while(!0);if(h===null&&(u=p),i.baseState=u,i.firstBaseUpdate=c,i.lastBaseUpdate=h,e=i.shared.interleaved,e!==null){i=e;do o|=i.lane,i=i.next;while(i!==e)}else s===null&&(i.shared.lanes=0);ls|=o,t.lanes=o,t.memoizedState=p}}function _w(t,e,n){if(t=e.effects,e.effects=null,t!==null)for(e=0;e<t.length;e++){var r=t[e],i=r.callback;if(i!==null){if(r.callback=null,r=n,typeof i!="function")throw Error(U(191,i));i.call(r)}}}var Hl={},Hn=Ri(Hl),hl=Ri(Hl),fl=Ri(Hl);function Ki(t){if(t===Hl)throw Error(U(174));return t}function Cg(t,e){switch(Ie(fl,e),Ie(hl,t),Ie(Hn,Hl),t=e.nodeType,t){case 9:case 11:e=(e=e.documentElement)?e.namespaceURI:kp(null,"");break;default:t=t===8?e.parentNode:e,e=t.namespaceURI||null,t=t.tagName,e=kp(e,t)}Pe(Hn),Ie(Hn,e)}function vo(){Pe(Hn),Pe(hl),Pe(fl)}function HS(t){Ki(fl.current);var e=Ki(Hn.current),n=kp(e,t.type);e!==n&&(Ie(hl,t),Ie(Hn,n))}function xg(t){hl.current===t&&(Pe(Hn),Pe(hl))}var Oe=Ri(0);function Gc(t){for(var e=t;e!==null;){if(e.tag===13){var n=e.memoizedState;if(n!==null&&(n=n.dehydrated,n===null||n.data==="$?"||n.data==="$!"))return e}else if(e.tag===19&&e.memoizedProps.revealOrder!==void 0){if(e.flags&128)return e}else if(e.child!==null){e.child.return=e,e=e.child;continue}if(e===t)break;for(;e.sibling===null;){if(e.return===null||e.return===t)return null;e=e.return}e.sibling.return=e.return,e=e.sibling}return null}var Nf=[];function kg(){for(var t=0;t<Nf.length;t++)Nf[t]._workInProgressVersionPrimary=null;Nf.length=0}var pc=Mr.ReactCurrentDispatcher,Df=Mr.ReactCurrentBatchConfig,as=0,Le=null,Ye=null,st=null,Kc=!1,Ba=!1,pl=0,Jb=0;function Et(){throw Error(U(321))}function Ag(t,e){if(e===null)return!1;for(var n=0;n<e.length&&n<t.length;n++)if(!Mn(t[n],e[n]))return!1;return!0}function Rg(t,e,n,r,i,s){if(as=s,Le=e,e.memoizedState=null,e.updateQueue=null,e.lanes=0,pc.current=t===null||t.memoizedState===null?nP:rP,t=n(r,i),Ba){s=0;do{if(Ba=!1,pl=0,25<=s)throw Error(U(301));s+=1,st=Ye=null,e.updateQueue=null,pc.current=iP,t=n(r,i)}while(Ba)}if(pc.current=Qc,e=Ye!==null&&Ye.next!==null,as=0,st=Ye=Le=null,Kc=!1,e)throw Error(U(300));return t}function bg(){var t=pl!==0;return pl=0,t}function Bn(){var t={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return st===null?Le.memoizedState=st=t:st=st.next=t,st}function vn(){if(Ye===null){var t=Le.alternate;t=t!==null?t.memoizedState:null}else t=Ye.next;var e=st===null?Le.memoizedState:st.next;if(e!==null)st=e,Ye=t;else{if(t===null)throw Error(U(310));Ye=t,t={memoizedState:Ye.memoizedState,baseState:Ye.baseState,baseQueue:Ye.baseQueue,queue:Ye.queue,next:null},st===null?Le.memoizedState=st=t:st=st.next=t}return st}function ml(t,e){return typeof e=="function"?e(t):e}function Of(t){var e=vn(),n=e.queue;if(n===null)throw Error(U(311));n.lastRenderedReducer=t;var r=Ye,i=r.baseQueue,s=n.pending;if(s!==null){if(i!==null){var o=i.next;i.next=s.next,s.next=o}r.baseQueue=i=s,n.pending=null}if(i!==null){s=i.next,r=r.baseState;var a=o=null,u=null,c=s;do{var h=c.lane;if((as&h)===h)u!==null&&(u=u.next={lane:0,action:c.action,hasEagerState:c.hasEagerState,eagerState:c.eagerState,next:null}),r=c.hasEagerState?c.eagerState:t(r,c.action);else{var p={lane:h,action:c.action,hasEagerState:c.hasEagerState,eagerState:c.eagerState,next:null};u===null?(a=u=p,o=r):u=u.next=p,Le.lanes|=h,ls|=h}c=c.next}while(c!==null&&c!==s);u===null?o=r:u.next=a,Mn(r,e.memoizedState)||(Wt=!0),e.memoizedState=r,e.baseState=o,e.baseQueue=u,n.lastRenderedState=r}if(t=n.interleaved,t!==null){i=t;do s=i.lane,Le.lanes|=s,ls|=s,i=i.next;while(i!==t)}else i===null&&(n.lanes=0);return[e.memoizedState,n.dispatch]}function Mf(t){var e=vn(),n=e.queue;if(n===null)throw Error(U(311));n.lastRenderedReducer=t;var r=n.dispatch,i=n.pending,s=e.memoizedState;if(i!==null){n.pending=null;var o=i=i.next;do s=t(s,o.action),o=o.next;while(o!==i);Mn(s,e.memoizedState)||(Wt=!0),e.memoizedState=s,e.baseQueue===null&&(e.baseState=s),n.lastRenderedState=s}return[s,r]}function qS(){}function GS(t,e){var n=Le,r=vn(),i=e(),s=!Mn(r.memoizedState,i);if(s&&(r.memoizedState=i,Wt=!0),r=r.queue,Pg(YS.bind(null,n,r,t),[t]),r.getSnapshot!==e||s||st!==null&&st.memoizedState.tag&1){if(n.flags|=2048,gl(9,QS.bind(null,n,r,i,e),void 0,null),lt===null)throw Error(U(349));as&30||KS(n,e,i)}return i}function KS(t,e,n){t.flags|=16384,t={getSnapshot:e,value:n},e=Le.updateQueue,e===null?(e={lastEffect:null,stores:null},Le.updateQueue=e,e.stores=[t]):(n=e.stores,n===null?e.stores=[t]:n.push(t))}function QS(t,e,n,r){e.value=n,e.getSnapshot=r,XS(e)&&JS(t)}function YS(t,e,n){return n(function(){XS(e)&&JS(t)})}function XS(t){var e=t.getSnapshot;t=t.value;try{var n=e();return!Mn(t,n)}catch{return!0}}function JS(t){var e=xr(t,1);e!==null&&Nn(e,t,1,-1)}function vw(t){var e=Bn();return typeof t=="function"&&(t=t()),e.memoizedState=e.baseState=t,t={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:ml,lastRenderedState:t},e.queue=t,t=t.dispatch=tP.bind(null,Le,t),[e.memoizedState,t]}function gl(t,e,n,r){return t={tag:t,create:e,destroy:n,deps:r,next:null},e=Le.updateQueue,e===null?(e={lastEffect:null,stores:null},Le.updateQueue=e,e.lastEffect=t.next=t):(n=e.lastEffect,n===null?e.lastEffect=t.next=t:(r=n.next,n.next=t,t.next=r,e.lastEffect=t)),t}function ZS(){return vn().memoizedState}function mc(t,e,n,r){var i=Bn();Le.flags|=t,i.memoizedState=gl(1|e,n,void 0,r===void 0?null:r)}function Hd(t,e,n,r){var i=vn();r=r===void 0?null:r;var s=void 0;if(Ye!==null){var o=Ye.memoizedState;if(s=o.destroy,r!==null&&Ag(r,o.deps)){i.memoizedState=gl(e,n,s,r);return}}Le.flags|=t,i.memoizedState=gl(1|e,n,s,r)}function ww(t,e){return mc(8390656,8,t,e)}function Pg(t,e){return Hd(2048,8,t,e)}function eI(t,e){return Hd(4,2,t,e)}function tI(t,e){return Hd(4,4,t,e)}function nI(t,e){if(typeof e=="function")return t=t(),e(t),function(){e(null)};if(e!=null)return t=t(),e.current=t,function(){e.current=null}}function rI(t,e,n){return n=n!=null?n.concat([t]):null,Hd(4,4,nI.bind(null,e,t),n)}function Ng(){}function iI(t,e){var n=vn();e=e===void 0?null:e;var r=n.memoizedState;return r!==null&&e!==null&&Ag(e,r[1])?r[0]:(n.memoizedState=[t,e],t)}function sI(t,e){var n=vn();e=e===void 0?null:e;var r=n.memoizedState;return r!==null&&e!==null&&Ag(e,r[1])?r[0]:(t=t(),n.memoizedState=[t,e],t)}function oI(t,e,n){return as&21?(Mn(n,e)||(n=dS(),Le.lanes|=n,ls|=n,t.baseState=!0),e):(t.baseState&&(t.baseState=!1,Wt=!0),t.memoizedState=n)}function Zb(t,e){var n=_e;_e=n!==0&&4>n?n:4,t(!0);var r=Df.transition;Df.transition={};try{t(!1),e()}finally{_e=n,Df.transition=r}}function aI(){return vn().memoizedState}function eP(t,e,n){var r=fi(t);if(n={lane:r,action:n,hasEagerState:!1,eagerState:null,next:null},lI(t))uI(e,n);else if(n=WS(t,e,n,r),n!==null){var i=Lt();Nn(n,t,r,i),cI(n,e,r)}}function tP(t,e,n){var r=fi(t),i={lane:r,action:n,hasEagerState:!1,eagerState:null,next:null};if(lI(t))uI(e,i);else{var s=t.alternate;if(t.lanes===0&&(s===null||s.lanes===0)&&(s=e.lastRenderedReducer,s!==null))try{var o=e.lastRenderedState,a=s(o,n);if(i.hasEagerState=!0,i.eagerState=a,Mn(a,o)){var u=e.interleaved;u===null?(i.next=i,Sg(e)):(i.next=u.next,u.next=i),e.interleaved=i;return}}catch{}finally{}n=WS(t,e,i,r),n!==null&&(i=Lt(),Nn(n,t,r,i),cI(n,e,r))}}function lI(t){var e=t.alternate;return t===Le||e!==null&&e===Le}function uI(t,e){Ba=Kc=!0;var n=t.pending;n===null?e.next=e:(e.next=n.next,n.next=e),t.pending=e}function cI(t,e,n){if(n&4194240){var r=e.lanes;r&=t.pendingLanes,n|=r,e.lanes=n,ug(t,n)}}var Qc={readContext:_n,useCallback:Et,useContext:Et,useEffect:Et,useImperativeHandle:Et,useInsertionEffect:Et,useLayoutEffect:Et,useMemo:Et,useReducer:Et,useRef:Et,useState:Et,useDebugValue:Et,useDeferredValue:Et,useTransition:Et,useMutableSource:Et,useSyncExternalStore:Et,useId:Et,unstable_isNewReconciler:!1},nP={readContext:_n,useCallback:function(t,e){return Bn().memoizedState=[t,e===void 0?null:e],t},useContext:_n,useEffect:ww,useImperativeHandle:function(t,e,n){return n=n!=null?n.concat([t]):null,mc(4194308,4,nI.bind(null,e,t),n)},useLayoutEffect:function(t,e){return mc(4194308,4,t,e)},useInsertionEffect:function(t,e){return mc(4,2,t,e)},useMemo:function(t,e){var n=Bn();return e=e===void 0?null:e,t=t(),n.memoizedState=[t,e],t},useReducer:function(t,e,n){var r=Bn();return e=n!==void 0?n(e):e,r.memoizedState=r.baseState=e,t={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:t,lastRenderedState:e},r.queue=t,t=t.dispatch=eP.bind(null,Le,t),[r.memoizedState,t]},useRef:function(t){var e=Bn();return t={current:t},e.memoizedState=t},useState:vw,useDebugValue:Ng,useDeferredValue:function(t){return Bn().memoizedState=t},useTransition:function(){var t=vw(!1),e=t[0];return t=Zb.bind(null,t[1]),Bn().memoizedState=t,[e,t]},useMutableSource:function(){},useSyncExternalStore:function(t,e,n){var r=Le,i=Bn();if(Ne){if(n===void 0)throw Error(U(407));n=n()}else{if(n=e(),lt===null)throw Error(U(349));as&30||KS(r,e,n)}i.memoizedState=n;var s={value:n,getSnapshot:e};return i.queue=s,ww(YS.bind(null,r,s,t),[t]),r.flags|=2048,gl(9,QS.bind(null,r,s,n,e),void 0,null),n},useId:function(){var t=Bn(),e=lt.identifierPrefix;if(Ne){var n=pr,r=fr;n=(r&~(1<<32-Pn(r)-1)).toString(32)+n,e=":"+e+"R"+n,n=pl++,0<n&&(e+="H"+n.toString(32)),e+=":"}else n=Jb++,e=":"+e+"r"+n.toString(32)+":";return t.memoizedState=e},unstable_isNewReconciler:!1},rP={readContext:_n,useCallback:iI,useContext:_n,useEffect:Pg,useImperativeHandle:rI,useInsertionEffect:eI,useLayoutEffect:tI,useMemo:sI,useReducer:Of,useRef:ZS,useState:function(){return Of(ml)},useDebugValue:Ng,useDeferredValue:function(t){var e=vn();return oI(e,Ye.memoizedState,t)},useTransition:function(){var t=Of(ml)[0],e=vn().memoizedState;return[t,e]},useMutableSource:qS,useSyncExternalStore:GS,useId:aI,unstable_isNewReconciler:!1},iP={readContext:_n,useCallback:iI,useContext:_n,useEffect:Pg,useImperativeHandle:rI,useInsertionEffect:eI,useLayoutEffect:tI,useMemo:sI,useReducer:Mf,useRef:ZS,useState:function(){return Mf(ml)},useDebugValue:Ng,useDeferredValue:function(t){var e=vn();return Ye===null?e.memoizedState=t:oI(e,Ye.memoizedState,t)},useTransition:function(){var t=Mf(ml)[0],e=vn().memoizedState;return[t,e]},useMutableSource:qS,useSyncExternalStore:GS,useId:aI,unstable_isNewReconciler:!1};function Cn(t,e){if(t&&t.defaultProps){e=je({},e),t=t.defaultProps;for(var n in t)e[n]===void 0&&(e[n]=t[n]);return e}return e}function Kp(t,e,n,r){e=t.memoizedState,n=n(r,e),n=n==null?e:je({},e,n),t.memoizedState=n,t.lanes===0&&(t.updateQueue.baseState=n)}var qd={isMounted:function(t){return(t=t._reactInternals)?Ts(t)===t:!1},enqueueSetState:function(t,e,n){t=t._reactInternals;var r=Lt(),i=fi(t),s=vr(r,i);s.payload=e,n!=null&&(s.callback=n),e=di(t,s,i),e!==null&&(Nn(e,t,i,r),fc(e,t,i))},enqueueReplaceState:function(t,e,n){t=t._reactInternals;var r=Lt(),i=fi(t),s=vr(r,i);s.tag=1,s.payload=e,n!=null&&(s.callback=n),e=di(t,s,i),e!==null&&(Nn(e,t,i,r),fc(e,t,i))},enqueueForceUpdate:function(t,e){t=t._reactInternals;var n=Lt(),r=fi(t),i=vr(n,r);i.tag=2,e!=null&&(i.callback=e),e=di(t,i,r),e!==null&&(Nn(e,t,r,n),fc(e,t,r))}};function Ew(t,e,n,r,i,s,o){return t=t.stateNode,typeof t.shouldComponentUpdate=="function"?t.shouldComponentUpdate(r,s,o):e.prototype&&e.prototype.isPureReactComponent?!ll(n,r)||!ll(i,s):!0}function dI(t,e,n){var r=!1,i=wi,s=e.contextType;return typeof s=="object"&&s!==null?s=_n(s):(i=Gt(e)?ss:Pt.current,r=e.contextTypes,s=(r=r!=null)?go(t,i):wi),e=new e(n,s),t.memoizedState=e.state!==null&&e.state!==void 0?e.state:null,e.updater=qd,t.stateNode=e,e._reactInternals=t,r&&(t=t.stateNode,t.__reactInternalMemoizedUnmaskedChildContext=i,t.__reactInternalMemoizedMaskedChildContext=s),e}function Tw(t,e,n,r){t=e.state,typeof e.componentWillReceiveProps=="function"&&e.componentWillReceiveProps(n,r),typeof e.UNSAFE_componentWillReceiveProps=="function"&&e.UNSAFE_componentWillReceiveProps(n,r),e.state!==t&&qd.enqueueReplaceState(e,e.state,null)}function Qp(t,e,n,r){var i=t.stateNode;i.props=n,i.state=t.memoizedState,i.refs={},Ig(t);var s=e.contextType;typeof s=="object"&&s!==null?i.context=_n(s):(s=Gt(e)?ss:Pt.current,i.context=go(t,s)),i.state=t.memoizedState,s=e.getDerivedStateFromProps,typeof s=="function"&&(Kp(t,e,s,n),i.state=t.memoizedState),typeof e.getDerivedStateFromProps=="function"||typeof i.getSnapshotBeforeUpdate=="function"||typeof i.UNSAFE_componentWillMount!="function"&&typeof i.componentWillMount!="function"||(e=i.state,typeof i.componentWillMount=="function"&&i.componentWillMount(),typeof i.UNSAFE_componentWillMount=="function"&&i.UNSAFE_componentWillMount(),e!==i.state&&qd.enqueueReplaceState(i,i.state,null),qc(t,n,i,r),i.state=t.memoizedState),typeof i.componentDidMount=="function"&&(t.flags|=4194308)}function wo(t,e){try{var n="",r=e;do n+=NR(r),r=r.return;while(r);var i=n}catch(s){i=`
Error generating stack: `+s.message+`
`+s.stack}return{value:t,source:e,stack:i,digest:null}}function Lf(t,e,n){return{value:t,source:null,stack:n??null,digest:e??null}}function Yp(t,e){try{console.error(e.value)}catch(n){setTimeout(function(){throw n})}}var sP=typeof WeakMap=="function"?WeakMap:Map;function hI(t,e,n){n=vr(-1,n),n.tag=3,n.payload={element:null};var r=e.value;return n.callback=function(){Xc||(Xc=!0,om=r),Yp(t,e)},n}function fI(t,e,n){n=vr(-1,n),n.tag=3;var r=t.type.getDerivedStateFromError;if(typeof r=="function"){var i=e.value;n.payload=function(){return r(i)},n.callback=function(){Yp(t,e)}}var s=t.stateNode;return s!==null&&typeof s.componentDidCatch=="function"&&(n.callback=function(){Yp(t,e),typeof r!="function"&&(hi===null?hi=new Set([this]):hi.add(this));var o=e.stack;this.componentDidCatch(e.value,{componentStack:o!==null?o:""})}),n}function Sw(t,e,n){var r=t.pingCache;if(r===null){r=t.pingCache=new sP;var i=new Set;r.set(e,i)}else i=r.get(e),i===void 0&&(i=new Set,r.set(e,i));i.has(n)||(i.add(n),t=vP.bind(null,t,e,n),e.then(t,t))}function Iw(t){do{var e;if((e=t.tag===13)&&(e=t.memoizedState,e=e!==null?e.dehydrated!==null:!0),e)return t;t=t.return}while(t!==null);return null}function Cw(t,e,n,r,i){return t.mode&1?(t.flags|=65536,t.lanes=i,t):(t===e?t.flags|=65536:(t.flags|=128,n.flags|=131072,n.flags&=-52805,n.tag===1&&(n.alternate===null?n.tag=17:(e=vr(-1,1),e.tag=2,di(n,e,1))),n.lanes|=1),t)}var oP=Mr.ReactCurrentOwner,Wt=!1;function Mt(t,e,n,r){e.child=t===null?zS(e,null,n,r):_o(e,t.child,n,r)}function xw(t,e,n,r,i){n=n.render;var s=e.ref;return oo(e,i),r=Rg(t,e,n,r,s,i),n=bg(),t!==null&&!Wt?(e.updateQueue=t.updateQueue,e.flags&=-2053,t.lanes&=~i,kr(t,e,i)):(Ne&&n&&yg(e),e.flags|=1,Mt(t,e,r,i),e.child)}function kw(t,e,n,r,i){if(t===null){var s=n.type;return typeof s=="function"&&!Ug(s)&&s.defaultProps===void 0&&n.compare===null&&n.defaultProps===void 0?(e.tag=15,e.type=s,pI(t,e,s,r,i)):(t=vc(n.type,null,r,e,e.mode,i),t.ref=e.ref,t.return=e,e.child=t)}if(s=t.child,!(t.lanes&i)){var o=s.memoizedProps;if(n=n.compare,n=n!==null?n:ll,n(o,r)&&t.ref===e.ref)return kr(t,e,i)}return e.flags|=1,t=pi(s,r),t.ref=e.ref,t.return=e,e.child=t}function pI(t,e,n,r,i){if(t!==null){var s=t.memoizedProps;if(ll(s,r)&&t.ref===e.ref)if(Wt=!1,e.pendingProps=r=s,(t.lanes&i)!==0)t.flags&131072&&(Wt=!0);else return e.lanes=t.lanes,kr(t,e,i)}return Xp(t,e,n,r,i)}function mI(t,e,n){var r=e.pendingProps,i=r.children,s=t!==null?t.memoizedState:null;if(r.mode==="hidden")if(!(e.mode&1))e.memoizedState={baseLanes:0,cachePool:null,transitions:null},Ie(Zs,Zt),Zt|=n;else{if(!(n&1073741824))return t=s!==null?s.baseLanes|n:n,e.lanes=e.childLanes=1073741824,e.memoizedState={baseLanes:t,cachePool:null,transitions:null},e.updateQueue=null,Ie(Zs,Zt),Zt|=t,null;e.memoizedState={baseLanes:0,cachePool:null,transitions:null},r=s!==null?s.baseLanes:n,Ie(Zs,Zt),Zt|=r}else s!==null?(r=s.baseLanes|n,e.memoizedState=null):r=n,Ie(Zs,Zt),Zt|=r;return Mt(t,e,i,n),e.child}function gI(t,e){var n=e.ref;(t===null&&n!==null||t!==null&&t.ref!==n)&&(e.flags|=512,e.flags|=2097152)}function Xp(t,e,n,r,i){var s=Gt(n)?ss:Pt.current;return s=go(e,s),oo(e,i),n=Rg(t,e,n,r,s,i),r=bg(),t!==null&&!Wt?(e.updateQueue=t.updateQueue,e.flags&=-2053,t.lanes&=~i,kr(t,e,i)):(Ne&&r&&yg(e),e.flags|=1,Mt(t,e,n,i),e.child)}function Aw(t,e,n,r,i){if(Gt(n)){var s=!0;Bc(e)}else s=!1;if(oo(e,i),e.stateNode===null)gc(t,e),dI(e,n,r),Qp(e,n,r,i),r=!0;else if(t===null){var o=e.stateNode,a=e.memoizedProps;o.props=a;var u=o.context,c=n.contextType;typeof c=="object"&&c!==null?c=_n(c):(c=Gt(n)?ss:Pt.current,c=go(e,c));var h=n.getDerivedStateFromProps,p=typeof h=="function"||typeof o.getSnapshotBeforeUpdate=="function";p||typeof o.UNSAFE_componentWillReceiveProps!="function"&&typeof o.componentWillReceiveProps!="function"||(a!==r||u!==c)&&Tw(e,o,r,c),qr=!1;var m=e.memoizedState;o.state=m,qc(e,r,o,i),u=e.memoizedState,a!==r||m!==u||qt.current||qr?(typeof h=="function"&&(Kp(e,n,h,r),u=e.memoizedState),(a=qr||Ew(e,n,a,r,m,u,c))?(p||typeof o.UNSAFE_componentWillMount!="function"&&typeof o.componentWillMount!="function"||(typeof o.componentWillMount=="function"&&o.componentWillMount(),typeof o.UNSAFE_componentWillMount=="function"&&o.UNSAFE_componentWillMount()),typeof o.componentDidMount=="function"&&(e.flags|=4194308)):(typeof o.componentDidMount=="function"&&(e.flags|=4194308),e.memoizedProps=r,e.memoizedState=u),o.props=r,o.state=u,o.context=c,r=a):(typeof o.componentDidMount=="function"&&(e.flags|=4194308),r=!1)}else{o=e.stateNode,$S(t,e),a=e.memoizedProps,c=e.type===e.elementType?a:Cn(e.type,a),o.props=c,p=e.pendingProps,m=o.context,u=n.contextType,typeof u=="object"&&u!==null?u=_n(u):(u=Gt(n)?ss:Pt.current,u=go(e,u));var y=n.getDerivedStateFromProps;(h=typeof y=="function"||typeof o.getSnapshotBeforeUpdate=="function")||typeof o.UNSAFE_componentWillReceiveProps!="function"&&typeof o.componentWillReceiveProps!="function"||(a!==p||m!==u)&&Tw(e,o,r,u),qr=!1,m=e.memoizedState,o.state=m,qc(e,r,o,i);var T=e.memoizedState;a!==p||m!==T||qt.current||qr?(typeof y=="function"&&(Kp(e,n,y,r),T=e.memoizedState),(c=qr||Ew(e,n,c,r,m,T,u)||!1)?(h||typeof o.UNSAFE_componentWillUpdate!="function"&&typeof o.componentWillUpdate!="function"||(typeof o.componentWillUpdate=="function"&&o.componentWillUpdate(r,T,u),typeof o.UNSAFE_componentWillUpdate=="function"&&o.UNSAFE_componentWillUpdate(r,T,u)),typeof o.componentDidUpdate=="function"&&(e.flags|=4),typeof o.getSnapshotBeforeUpdate=="function"&&(e.flags|=1024)):(typeof o.componentDidUpdate!="function"||a===t.memoizedProps&&m===t.memoizedState||(e.flags|=4),typeof o.getSnapshotBeforeUpdate!="function"||a===t.memoizedProps&&m===t.memoizedState||(e.flags|=1024),e.memoizedProps=r,e.memoizedState=T),o.props=r,o.state=T,o.context=u,r=c):(typeof o.componentDidUpdate!="function"||a===t.memoizedProps&&m===t.memoizedState||(e.flags|=4),typeof o.getSnapshotBeforeUpdate!="function"||a===t.memoizedProps&&m===t.memoizedState||(e.flags|=1024),r=!1)}return Jp(t,e,n,r,s,i)}function Jp(t,e,n,r,i,s){gI(t,e);var o=(e.flags&128)!==0;if(!r&&!o)return i&&fw(e,n,!1),kr(t,e,s);r=e.stateNode,oP.current=e;var a=o&&typeof n.getDerivedStateFromError!="function"?null:r.render();return e.flags|=1,t!==null&&o?(e.child=_o(e,t.child,null,s),e.child=_o(e,null,a,s)):Mt(t,e,a,s),e.memoizedState=r.state,i&&fw(e,n,!0),e.child}function yI(t){var e=t.stateNode;e.pendingContext?hw(t,e.pendingContext,e.pendingContext!==e.context):e.context&&hw(t,e.context,!1),Cg(t,e.containerInfo)}function Rw(t,e,n,r,i){return yo(),vg(i),e.flags|=256,Mt(t,e,n,r),e.child}var Zp={dehydrated:null,treeContext:null,retryLane:0};function em(t){return{baseLanes:t,cachePool:null,transitions:null}}function _I(t,e,n){var r=e.pendingProps,i=Oe.current,s=!1,o=(e.flags&128)!==0,a;if((a=o)||(a=t!==null&&t.memoizedState===null?!1:(i&2)!==0),a?(s=!0,e.flags&=-129):(t===null||t.memoizedState!==null)&&(i|=1),Ie(Oe,i&1),t===null)return qp(e),t=e.memoizedState,t!==null&&(t=t.dehydrated,t!==null)?(e.mode&1?t.data==="$!"?e.lanes=8:e.lanes=1073741824:e.lanes=1,null):(o=r.children,t=r.fallback,s?(r=e.mode,s=e.child,o={mode:"hidden",children:o},!(r&1)&&s!==null?(s.childLanes=0,s.pendingProps=o):s=Qd(o,r,0,null),t=ts(t,r,n,null),s.return=e,t.return=e,s.sibling=t,e.child=s,e.child.memoizedState=em(n),e.memoizedState=Zp,t):Dg(e,o));if(i=t.memoizedState,i!==null&&(a=i.dehydrated,a!==null))return aP(t,e,o,r,a,i,n);if(s){s=r.fallback,o=e.mode,i=t.child,a=i.sibling;var u={mode:"hidden",children:r.children};return!(o&1)&&e.child!==i?(r=e.child,r.childLanes=0,r.pendingProps=u,e.deletions=null):(r=pi(i,u),r.subtreeFlags=i.subtreeFlags&14680064),a!==null?s=pi(a,s):(s=ts(s,o,n,null),s.flags|=2),s.return=e,r.return=e,r.sibling=s,e.child=r,r=s,s=e.child,o=t.child.memoizedState,o=o===null?em(n):{baseLanes:o.baseLanes|n,cachePool:null,transitions:o.transitions},s.memoizedState=o,s.childLanes=t.childLanes&~n,e.memoizedState=Zp,r}return s=t.child,t=s.sibling,r=pi(s,{mode:"visible",children:r.children}),!(e.mode&1)&&(r.lanes=n),r.return=e,r.sibling=null,t!==null&&(n=e.deletions,n===null?(e.deletions=[t],e.flags|=16):n.push(t)),e.child=r,e.memoizedState=null,r}function Dg(t,e){return e=Qd({mode:"visible",children:e},t.mode,0,null),e.return=t,t.child=e}function Wu(t,e,n,r){return r!==null&&vg(r),_o(e,t.child,null,n),t=Dg(e,e.pendingProps.children),t.flags|=2,e.memoizedState=null,t}function aP(t,e,n,r,i,s,o){if(n)return e.flags&256?(e.flags&=-257,r=Lf(Error(U(422))),Wu(t,e,o,r)):e.memoizedState!==null?(e.child=t.child,e.flags|=128,null):(s=r.fallback,i=e.mode,r=Qd({mode:"visible",children:r.children},i,0,null),s=ts(s,i,o,null),s.flags|=2,r.return=e,s.return=e,r.sibling=s,e.child=r,e.mode&1&&_o(e,t.child,null,o),e.child.memoizedState=em(o),e.memoizedState=Zp,s);if(!(e.mode&1))return Wu(t,e,o,null);if(i.data==="$!"){if(r=i.nextSibling&&i.nextSibling.dataset,r)var a=r.dgst;return r=a,s=Error(U(419)),r=Lf(s,r,void 0),Wu(t,e,o,r)}if(a=(o&t.childLanes)!==0,Wt||a){if(r=lt,r!==null){switch(o&-o){case 4:i=2;break;case 16:i=8;break;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:i=32;break;case 536870912:i=268435456;break;default:i=0}i=i&(r.suspendedLanes|o)?0:i,i!==0&&i!==s.retryLane&&(s.retryLane=i,xr(t,i),Nn(r,t,i,-1))}return Vg(),r=Lf(Error(U(421))),Wu(t,e,o,r)}return i.data==="$?"?(e.flags|=128,e.child=t.child,e=wP.bind(null,t),i._reactRetry=e,null):(t=s.treeContext,nn=ci(i.nextSibling),sn=e,Ne=!0,kn=null,t!==null&&(hn[fn++]=fr,hn[fn++]=pr,hn[fn++]=os,fr=t.id,pr=t.overflow,os=e),e=Dg(e,r.children),e.flags|=4096,e)}function bw(t,e,n){t.lanes|=e;var r=t.alternate;r!==null&&(r.lanes|=e),Gp(t.return,e,n)}function jf(t,e,n,r,i){var s=t.memoizedState;s===null?t.memoizedState={isBackwards:e,rendering:null,renderingStartTime:0,last:r,tail:n,tailMode:i}:(s.isBackwards=e,s.rendering=null,s.renderingStartTime=0,s.last=r,s.tail=n,s.tailMode=i)}function vI(t,e,n){var r=e.pendingProps,i=r.revealOrder,s=r.tail;if(Mt(t,e,r.children,n),r=Oe.current,r&2)r=r&1|2,e.flags|=128;else{if(t!==null&&t.flags&128)e:for(t=e.child;t!==null;){if(t.tag===13)t.memoizedState!==null&&bw(t,n,e);else if(t.tag===19)bw(t,n,e);else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===e)break e;for(;t.sibling===null;){if(t.return===null||t.return===e)break e;t=t.return}t.sibling.return=t.return,t=t.sibling}r&=1}if(Ie(Oe,r),!(e.mode&1))e.memoizedState=null;else switch(i){case"forwards":for(n=e.child,i=null;n!==null;)t=n.alternate,t!==null&&Gc(t)===null&&(i=n),n=n.sibling;n=i,n===null?(i=e.child,e.child=null):(i=n.sibling,n.sibling=null),jf(e,!1,i,n,s);break;case"backwards":for(n=null,i=e.child,e.child=null;i!==null;){if(t=i.alternate,t!==null&&Gc(t)===null){e.child=i;break}t=i.sibling,i.sibling=n,n=i,i=t}jf(e,!0,n,null,s);break;case"together":jf(e,!1,null,null,void 0);break;default:e.memoizedState=null}return e.child}function gc(t,e){!(e.mode&1)&&t!==null&&(t.alternate=null,e.alternate=null,e.flags|=2)}function kr(t,e,n){if(t!==null&&(e.dependencies=t.dependencies),ls|=e.lanes,!(n&e.childLanes))return null;if(t!==null&&e.child!==t.child)throw Error(U(153));if(e.child!==null){for(t=e.child,n=pi(t,t.pendingProps),e.child=n,n.return=e;t.sibling!==null;)t=t.sibling,n=n.sibling=pi(t,t.pendingProps),n.return=e;n.sibling=null}return e.child}function lP(t,e,n){switch(e.tag){case 3:yI(e),yo();break;case 5:HS(e);break;case 1:Gt(e.type)&&Bc(e);break;case 4:Cg(e,e.stateNode.containerInfo);break;case 10:var r=e.type._context,i=e.memoizedProps.value;Ie($c,r._currentValue),r._currentValue=i;break;case 13:if(r=e.memoizedState,r!==null)return r.dehydrated!==null?(Ie(Oe,Oe.current&1),e.flags|=128,null):n&e.child.childLanes?_I(t,e,n):(Ie(Oe,Oe.current&1),t=kr(t,e,n),t!==null?t.sibling:null);Ie(Oe,Oe.current&1);break;case 19:if(r=(n&e.childLanes)!==0,t.flags&128){if(r)return vI(t,e,n);e.flags|=128}if(i=e.memoizedState,i!==null&&(i.rendering=null,i.tail=null,i.lastEffect=null),Ie(Oe,Oe.current),r)break;return null;case 22:case 23:return e.lanes=0,mI(t,e,n)}return kr(t,e,n)}var wI,tm,EI,TI;wI=function(t,e){for(var n=e.child;n!==null;){if(n.tag===5||n.tag===6)t.appendChild(n.stateNode);else if(n.tag!==4&&n.child!==null){n.child.return=n,n=n.child;continue}if(n===e)break;for(;n.sibling===null;){if(n.return===null||n.return===e)return;n=n.return}n.sibling.return=n.return,n=n.sibling}};tm=function(){};EI=function(t,e,n,r){var i=t.memoizedProps;if(i!==r){t=e.stateNode,Ki(Hn.current);var s=null;switch(n){case"input":i=Sp(t,i),r=Sp(t,r),s=[];break;case"select":i=je({},i,{value:void 0}),r=je({},r,{value:void 0}),s=[];break;case"textarea":i=xp(t,i),r=xp(t,r),s=[];break;default:typeof i.onClick!="function"&&typeof r.onClick=="function"&&(t.onclick=Vc)}Ap(n,r);var o;n=null;for(c in i)if(!r.hasOwnProperty(c)&&i.hasOwnProperty(c)&&i[c]!=null)if(c==="style"){var a=i[c];for(o in a)a.hasOwnProperty(o)&&(n||(n={}),n[o]="")}else c!=="dangerouslySetInnerHTML"&&c!=="children"&&c!=="suppressContentEditableWarning"&&c!=="suppressHydrationWarning"&&c!=="autoFocus"&&(tl.hasOwnProperty(c)?s||(s=[]):(s=s||[]).push(c,null));for(c in r){var u=r[c];if(a=i!=null?i[c]:void 0,r.hasOwnProperty(c)&&u!==a&&(u!=null||a!=null))if(c==="style")if(a){for(o in a)!a.hasOwnProperty(o)||u&&u.hasOwnProperty(o)||(n||(n={}),n[o]="");for(o in u)u.hasOwnProperty(o)&&a[o]!==u[o]&&(n||(n={}),n[o]=u[o])}else n||(s||(s=[]),s.push(c,n)),n=u;else c==="dangerouslySetInnerHTML"?(u=u?u.__html:void 0,a=a?a.__html:void 0,u!=null&&a!==u&&(s=s||[]).push(c,u)):c==="children"?typeof u!="string"&&typeof u!="number"||(s=s||[]).push(c,""+u):c!=="suppressContentEditableWarning"&&c!=="suppressHydrationWarning"&&(tl.hasOwnProperty(c)?(u!=null&&c==="onScroll"&&Ae("scroll",t),s||a===u||(s=[])):(s=s||[]).push(c,u))}n&&(s=s||[]).push("style",n);var c=s;(e.updateQueue=c)&&(e.flags|=4)}};TI=function(t,e,n,r){n!==r&&(e.flags|=4)};function ha(t,e){if(!Ne)switch(t.tailMode){case"hidden":e=t.tail;for(var n=null;e!==null;)e.alternate!==null&&(n=e),e=e.sibling;n===null?t.tail=null:n.sibling=null;break;case"collapsed":n=t.tail;for(var r=null;n!==null;)n.alternate!==null&&(r=n),n=n.sibling;r===null?e||t.tail===null?t.tail=null:t.tail.sibling=null:r.sibling=null}}function Tt(t){var e=t.alternate!==null&&t.alternate.child===t.child,n=0,r=0;if(e)for(var i=t.child;i!==null;)n|=i.lanes|i.childLanes,r|=i.subtreeFlags&14680064,r|=i.flags&14680064,i.return=t,i=i.sibling;else for(i=t.child;i!==null;)n|=i.lanes|i.childLanes,r|=i.subtreeFlags,r|=i.flags,i.return=t,i=i.sibling;return t.subtreeFlags|=r,t.childLanes=n,e}function uP(t,e,n){var r=e.pendingProps;switch(_g(e),e.tag){case 2:case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return Tt(e),null;case 1:return Gt(e.type)&&Uc(),Tt(e),null;case 3:return r=e.stateNode,vo(),Pe(qt),Pe(Pt),kg(),r.pendingContext&&(r.context=r.pendingContext,r.pendingContext=null),(t===null||t.child===null)&&(Bu(e)?e.flags|=4:t===null||t.memoizedState.isDehydrated&&!(e.flags&256)||(e.flags|=1024,kn!==null&&(um(kn),kn=null))),tm(t,e),Tt(e),null;case 5:xg(e);var i=Ki(fl.current);if(n=e.type,t!==null&&e.stateNode!=null)EI(t,e,n,r,i),t.ref!==e.ref&&(e.flags|=512,e.flags|=2097152);else{if(!r){if(e.stateNode===null)throw Error(U(166));return Tt(e),null}if(t=Ki(Hn.current),Bu(e)){r=e.stateNode,n=e.type;var s=e.memoizedProps;switch(r[zn]=e,r[dl]=s,t=(e.mode&1)!==0,n){case"dialog":Ae("cancel",r),Ae("close",r);break;case"iframe":case"object":case"embed":Ae("load",r);break;case"video":case"audio":for(i=0;i<Ra.length;i++)Ae(Ra[i],r);break;case"source":Ae("error",r);break;case"img":case"image":case"link":Ae("error",r),Ae("load",r);break;case"details":Ae("toggle",r);break;case"input":Vv(r,s),Ae("invalid",r);break;case"select":r._wrapperState={wasMultiple:!!s.multiple},Ae("invalid",r);break;case"textarea":Bv(r,s),Ae("invalid",r)}Ap(n,s),i=null;for(var o in s)if(s.hasOwnProperty(o)){var a=s[o];o==="children"?typeof a=="string"?r.textContent!==a&&(s.suppressHydrationWarning!==!0&&Uu(r.textContent,a,t),i=["children",a]):typeof a=="number"&&r.textContent!==""+a&&(s.suppressHydrationWarning!==!0&&Uu(r.textContent,a,t),i=["children",""+a]):tl.hasOwnProperty(o)&&a!=null&&o==="onScroll"&&Ae("scroll",r)}switch(n){case"input":Nu(r),Uv(r,s,!0);break;case"textarea":Nu(r),zv(r);break;case"select":case"option":break;default:typeof s.onClick=="function"&&(r.onclick=Vc)}r=i,e.updateQueue=r,r!==null&&(e.flags|=4)}else{o=i.nodeType===9?i:i.ownerDocument,t==="http://www.w3.org/1999/xhtml"&&(t=YT(n)),t==="http://www.w3.org/1999/xhtml"?n==="script"?(t=o.createElement("div"),t.innerHTML="<script><\/script>",t=t.removeChild(t.firstChild)):typeof r.is=="string"?t=o.createElement(n,{is:r.is}):(t=o.createElement(n),n==="select"&&(o=t,r.multiple?o.multiple=!0:r.size&&(o.size=r.size))):t=o.createElementNS(t,n),t[zn]=e,t[dl]=r,wI(t,e,!1,!1),e.stateNode=t;e:{switch(o=Rp(n,r),n){case"dialog":Ae("cancel",t),Ae("close",t),i=r;break;case"iframe":case"object":case"embed":Ae("load",t),i=r;break;case"video":case"audio":for(i=0;i<Ra.length;i++)Ae(Ra[i],t);i=r;break;case"source":Ae("error",t),i=r;break;case"img":case"image":case"link":Ae("error",t),Ae("load",t),i=r;break;case"details":Ae("toggle",t),i=r;break;case"input":Vv(t,r),i=Sp(t,r),Ae("invalid",t);break;case"option":i=r;break;case"select":t._wrapperState={wasMultiple:!!r.multiple},i=je({},r,{value:void 0}),Ae("invalid",t);break;case"textarea":Bv(t,r),i=xp(t,r),Ae("invalid",t);break;default:i=r}Ap(n,i),a=i;for(s in a)if(a.hasOwnProperty(s)){var u=a[s];s==="style"?ZT(t,u):s==="dangerouslySetInnerHTML"?(u=u?u.__html:void 0,u!=null&&XT(t,u)):s==="children"?typeof u=="string"?(n!=="textarea"||u!=="")&&nl(t,u):typeof u=="number"&&nl(t,""+u):s!=="suppressContentEditableWarning"&&s!=="suppressHydrationWarning"&&s!=="autoFocus"&&(tl.hasOwnProperty(s)?u!=null&&s==="onScroll"&&Ae("scroll",t):u!=null&&rg(t,s,u,o))}switch(n){case"input":Nu(t),Uv(t,r,!1);break;case"textarea":Nu(t),zv(t);break;case"option":r.value!=null&&t.setAttribute("value",""+vi(r.value));break;case"select":t.multiple=!!r.multiple,s=r.value,s!=null?no(t,!!r.multiple,s,!1):r.defaultValue!=null&&no(t,!!r.multiple,r.defaultValue,!0);break;default:typeof i.onClick=="function"&&(t.onclick=Vc)}switch(n){case"button":case"input":case"select":case"textarea":r=!!r.autoFocus;break e;case"img":r=!0;break e;default:r=!1}}r&&(e.flags|=4)}e.ref!==null&&(e.flags|=512,e.flags|=2097152)}return Tt(e),null;case 6:if(t&&e.stateNode!=null)TI(t,e,t.memoizedProps,r);else{if(typeof r!="string"&&e.stateNode===null)throw Error(U(166));if(n=Ki(fl.current),Ki(Hn.current),Bu(e)){if(r=e.stateNode,n=e.memoizedProps,r[zn]=e,(s=r.nodeValue!==n)&&(t=sn,t!==null))switch(t.tag){case 3:Uu(r.nodeValue,n,(t.mode&1)!==0);break;case 5:t.memoizedProps.suppressHydrationWarning!==!0&&Uu(r.nodeValue,n,(t.mode&1)!==0)}s&&(e.flags|=4)}else r=(n.nodeType===9?n:n.ownerDocument).createTextNode(r),r[zn]=e,e.stateNode=r}return Tt(e),null;case 13:if(Pe(Oe),r=e.memoizedState,t===null||t.memoizedState!==null&&t.memoizedState.dehydrated!==null){if(Ne&&nn!==null&&e.mode&1&&!(e.flags&128))US(),yo(),e.flags|=98560,s=!1;else if(s=Bu(e),r!==null&&r.dehydrated!==null){if(t===null){if(!s)throw Error(U(318));if(s=e.memoizedState,s=s!==null?s.dehydrated:null,!s)throw Error(U(317));s[zn]=e}else yo(),!(e.flags&128)&&(e.memoizedState=null),e.flags|=4;Tt(e),s=!1}else kn!==null&&(um(kn),kn=null),s=!0;if(!s)return e.flags&65536?e:null}return e.flags&128?(e.lanes=n,e):(r=r!==null,r!==(t!==null&&t.memoizedState!==null)&&r&&(e.child.flags|=8192,e.mode&1&&(t===null||Oe.current&1?Ze===0&&(Ze=3):Vg())),e.updateQueue!==null&&(e.flags|=4),Tt(e),null);case 4:return vo(),tm(t,e),t===null&&ul(e.stateNode.containerInfo),Tt(e),null;case 10:return Tg(e.type._context),Tt(e),null;case 17:return Gt(e.type)&&Uc(),Tt(e),null;case 19:if(Pe(Oe),s=e.memoizedState,s===null)return Tt(e),null;if(r=(e.flags&128)!==0,o=s.rendering,o===null)if(r)ha(s,!1);else{if(Ze!==0||t!==null&&t.flags&128)for(t=e.child;t!==null;){if(o=Gc(t),o!==null){for(e.flags|=128,ha(s,!1),r=o.updateQueue,r!==null&&(e.updateQueue=r,e.flags|=4),e.subtreeFlags=0,r=n,n=e.child;n!==null;)s=n,t=r,s.flags&=14680066,o=s.alternate,o===null?(s.childLanes=0,s.lanes=t,s.child=null,s.subtreeFlags=0,s.memoizedProps=null,s.memoizedState=null,s.updateQueue=null,s.dependencies=null,s.stateNode=null):(s.childLanes=o.childLanes,s.lanes=o.lanes,s.child=o.child,s.subtreeFlags=0,s.deletions=null,s.memoizedProps=o.memoizedProps,s.memoizedState=o.memoizedState,s.updateQueue=o.updateQueue,s.type=o.type,t=o.dependencies,s.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext}),n=n.sibling;return Ie(Oe,Oe.current&1|2),e.child}t=t.sibling}s.tail!==null&&We()>Eo&&(e.flags|=128,r=!0,ha(s,!1),e.lanes=4194304)}else{if(!r)if(t=Gc(o),t!==null){if(e.flags|=128,r=!0,n=t.updateQueue,n!==null&&(e.updateQueue=n,e.flags|=4),ha(s,!0),s.tail===null&&s.tailMode==="hidden"&&!o.alternate&&!Ne)return Tt(e),null}else 2*We()-s.renderingStartTime>Eo&&n!==1073741824&&(e.flags|=128,r=!0,ha(s,!1),e.lanes=4194304);s.isBackwards?(o.sibling=e.child,e.child=o):(n=s.last,n!==null?n.sibling=o:e.child=o,s.last=o)}return s.tail!==null?(e=s.tail,s.rendering=e,s.tail=e.sibling,s.renderingStartTime=We(),e.sibling=null,n=Oe.current,Ie(Oe,r?n&1|2:n&1),e):(Tt(e),null);case 22:case 23:return Fg(),r=e.memoizedState!==null,t!==null&&t.memoizedState!==null!==r&&(e.flags|=8192),r&&e.mode&1?Zt&1073741824&&(Tt(e),e.subtreeFlags&6&&(e.flags|=8192)):Tt(e),null;case 24:return null;case 25:return null}throw Error(U(156,e.tag))}function cP(t,e){switch(_g(e),e.tag){case 1:return Gt(e.type)&&Uc(),t=e.flags,t&65536?(e.flags=t&-65537|128,e):null;case 3:return vo(),Pe(qt),Pe(Pt),kg(),t=e.flags,t&65536&&!(t&128)?(e.flags=t&-65537|128,e):null;case 5:return xg(e),null;case 13:if(Pe(Oe),t=e.memoizedState,t!==null&&t.dehydrated!==null){if(e.alternate===null)throw Error(U(340));yo()}return t=e.flags,t&65536?(e.flags=t&-65537|128,e):null;case 19:return Pe(Oe),null;case 4:return vo(),null;case 10:return Tg(e.type._context),null;case 22:case 23:return Fg(),null;case 24:return null;default:return null}}var $u=!1,xt=!1,dP=typeof WeakSet=="function"?WeakSet:Set,q=null;function Js(t,e){var n=t.ref;if(n!==null)if(typeof n=="function")try{n(null)}catch(r){Ue(t,e,r)}else n.current=null}function nm(t,e,n){try{n()}catch(r){Ue(t,e,r)}}var Pw=!1;function hP(t,e){if(Vp=Lc,t=kS(),gg(t)){if("selectionStart"in t)var n={start:t.selectionStart,end:t.selectionEnd};else e:{n=(n=t.ownerDocument)&&n.defaultView||window;var r=n.getSelection&&n.getSelection();if(r&&r.rangeCount!==0){n=r.anchorNode;var i=r.anchorOffset,s=r.focusNode;r=r.focusOffset;try{n.nodeType,s.nodeType}catch{n=null;break e}var o=0,a=-1,u=-1,c=0,h=0,p=t,m=null;t:for(;;){for(var y;p!==n||i!==0&&p.nodeType!==3||(a=o+i),p!==s||r!==0&&p.nodeType!==3||(u=o+r),p.nodeType===3&&(o+=p.nodeValue.length),(y=p.firstChild)!==null;)m=p,p=y;for(;;){if(p===t)break t;if(m===n&&++c===i&&(a=o),m===s&&++h===r&&(u=o),(y=p.nextSibling)!==null)break;p=m,m=p.parentNode}p=y}n=a===-1||u===-1?null:{start:a,end:u}}else n=null}n=n||{start:0,end:0}}else n=null;for(Up={focusedElem:t,selectionRange:n},Lc=!1,q=e;q!==null;)if(e=q,t=e.child,(e.subtreeFlags&1028)!==0&&t!==null)t.return=e,q=t;else for(;q!==null;){e=q;try{var T=e.alternate;if(e.flags&1024)switch(e.tag){case 0:case 11:case 15:break;case 1:if(T!==null){var A=T.memoizedProps,b=T.memoizedState,I=e.stateNode,S=I.getSnapshotBeforeUpdate(e.elementType===e.type?A:Cn(e.type,A),b);I.__reactInternalSnapshotBeforeUpdate=S}break;case 3:var k=e.stateNode.containerInfo;k.nodeType===1?k.textContent="":k.nodeType===9&&k.documentElement&&k.removeChild(k.documentElement);break;case 5:case 6:case 4:case 17:break;default:throw Error(U(163))}}catch(M){Ue(e,e.return,M)}if(t=e.sibling,t!==null){t.return=e.return,q=t;break}q=e.return}return T=Pw,Pw=!1,T}function za(t,e,n){var r=e.updateQueue;if(r=r!==null?r.lastEffect:null,r!==null){var i=r=r.next;do{if((i.tag&t)===t){var s=i.destroy;i.destroy=void 0,s!==void 0&&nm(e,n,s)}i=i.next}while(i!==r)}}function Gd(t,e){if(e=e.updateQueue,e=e!==null?e.lastEffect:null,e!==null){var n=e=e.next;do{if((n.tag&t)===t){var r=n.create;n.destroy=r()}n=n.next}while(n!==e)}}function rm(t){var e=t.ref;if(e!==null){var n=t.stateNode;switch(t.tag){case 5:t=n;break;default:t=n}typeof e=="function"?e(t):e.current=t}}function SI(t){var e=t.alternate;e!==null&&(t.alternate=null,SI(e)),t.child=null,t.deletions=null,t.sibling=null,t.tag===5&&(e=t.stateNode,e!==null&&(delete e[zn],delete e[dl],delete e[Wp],delete e[Kb],delete e[Qb])),t.stateNode=null,t.return=null,t.dependencies=null,t.memoizedProps=null,t.memoizedState=null,t.pendingProps=null,t.stateNode=null,t.updateQueue=null}function II(t){return t.tag===5||t.tag===3||t.tag===4}function Nw(t){e:for(;;){for(;t.sibling===null;){if(t.return===null||II(t.return))return null;t=t.return}for(t.sibling.return=t.return,t=t.sibling;t.tag!==5&&t.tag!==6&&t.tag!==18;){if(t.flags&2||t.child===null||t.tag===4)continue e;t.child.return=t,t=t.child}if(!(t.flags&2))return t.stateNode}}function im(t,e,n){var r=t.tag;if(r===5||r===6)t=t.stateNode,e?n.nodeType===8?n.parentNode.insertBefore(t,e):n.insertBefore(t,e):(n.nodeType===8?(e=n.parentNode,e.insertBefore(t,n)):(e=n,e.appendChild(t)),n=n._reactRootContainer,n!=null||e.onclick!==null||(e.onclick=Vc));else if(r!==4&&(t=t.child,t!==null))for(im(t,e,n),t=t.sibling;t!==null;)im(t,e,n),t=t.sibling}function sm(t,e,n){var r=t.tag;if(r===5||r===6)t=t.stateNode,e?n.insertBefore(t,e):n.appendChild(t);else if(r!==4&&(t=t.child,t!==null))for(sm(t,e,n),t=t.sibling;t!==null;)sm(t,e,n),t=t.sibling}var ct=null,xn=!1;function Br(t,e,n){for(n=n.child;n!==null;)CI(t,e,n),n=n.sibling}function CI(t,e,n){if($n&&typeof $n.onCommitFiberUnmount=="function")try{$n.onCommitFiberUnmount(Vd,n)}catch{}switch(n.tag){case 5:xt||Js(n,e);case 6:var r=ct,i=xn;ct=null,Br(t,e,n),ct=r,xn=i,ct!==null&&(xn?(t=ct,n=n.stateNode,t.nodeType===8?t.parentNode.removeChild(n):t.removeChild(n)):ct.removeChild(n.stateNode));break;case 18:ct!==null&&(xn?(t=ct,n=n.stateNode,t.nodeType===8?bf(t.parentNode,n):t.nodeType===1&&bf(t,n),ol(t)):bf(ct,n.stateNode));break;case 4:r=ct,i=xn,ct=n.stateNode.containerInfo,xn=!0,Br(t,e,n),ct=r,xn=i;break;case 0:case 11:case 14:case 15:if(!xt&&(r=n.updateQueue,r!==null&&(r=r.lastEffect,r!==null))){i=r=r.next;do{var s=i,o=s.destroy;s=s.tag,o!==void 0&&(s&2||s&4)&&nm(n,e,o),i=i.next}while(i!==r)}Br(t,e,n);break;case 1:if(!xt&&(Js(n,e),r=n.stateNode,typeof r.componentWillUnmount=="function"))try{r.props=n.memoizedProps,r.state=n.memoizedState,r.componentWillUnmount()}catch(a){Ue(n,e,a)}Br(t,e,n);break;case 21:Br(t,e,n);break;case 22:n.mode&1?(xt=(r=xt)||n.memoizedState!==null,Br(t,e,n),xt=r):Br(t,e,n);break;default:Br(t,e,n)}}function Dw(t){var e=t.updateQueue;if(e!==null){t.updateQueue=null;var n=t.stateNode;n===null&&(n=t.stateNode=new dP),e.forEach(function(r){var i=EP.bind(null,t,r);n.has(r)||(n.add(r),r.then(i,i))})}}function In(t,e){var n=e.deletions;if(n!==null)for(var r=0;r<n.length;r++){var i=n[r];try{var s=t,o=e,a=o;e:for(;a!==null;){switch(a.tag){case 5:ct=a.stateNode,xn=!1;break e;case 3:ct=a.stateNode.containerInfo,xn=!0;break e;case 4:ct=a.stateNode.containerInfo,xn=!0;break e}a=a.return}if(ct===null)throw Error(U(160));CI(s,o,i),ct=null,xn=!1;var u=i.alternate;u!==null&&(u.return=null),i.return=null}catch(c){Ue(i,e,c)}}if(e.subtreeFlags&12854)for(e=e.child;e!==null;)xI(e,t),e=e.sibling}function xI(t,e){var n=t.alternate,r=t.flags;switch(t.tag){case 0:case 11:case 14:case 15:if(In(e,t),Un(t),r&4){try{za(3,t,t.return),Gd(3,t)}catch(A){Ue(t,t.return,A)}try{za(5,t,t.return)}catch(A){Ue(t,t.return,A)}}break;case 1:In(e,t),Un(t),r&512&&n!==null&&Js(n,n.return);break;case 5:if(In(e,t),Un(t),r&512&&n!==null&&Js(n,n.return),t.flags&32){var i=t.stateNode;try{nl(i,"")}catch(A){Ue(t,t.return,A)}}if(r&4&&(i=t.stateNode,i!=null)){var s=t.memoizedProps,o=n!==null?n.memoizedProps:s,a=t.type,u=t.updateQueue;if(t.updateQueue=null,u!==null)try{a==="input"&&s.type==="radio"&&s.name!=null&&KT(i,s),Rp(a,o);var c=Rp(a,s);for(o=0;o<u.length;o+=2){var h=u[o],p=u[o+1];h==="style"?ZT(i,p):h==="dangerouslySetInnerHTML"?XT(i,p):h==="children"?nl(i,p):rg(i,h,p,c)}switch(a){case"input":Ip(i,s);break;case"textarea":QT(i,s);break;case"select":var m=i._wrapperState.wasMultiple;i._wrapperState.wasMultiple=!!s.multiple;var y=s.value;y!=null?no(i,!!s.multiple,y,!1):m!==!!s.multiple&&(s.defaultValue!=null?no(i,!!s.multiple,s.defaultValue,!0):no(i,!!s.multiple,s.multiple?[]:"",!1))}i[dl]=s}catch(A){Ue(t,t.return,A)}}break;case 6:if(In(e,t),Un(t),r&4){if(t.stateNode===null)throw Error(U(162));i=t.stateNode,s=t.memoizedProps;try{i.nodeValue=s}catch(A){Ue(t,t.return,A)}}break;case 3:if(In(e,t),Un(t),r&4&&n!==null&&n.memoizedState.isDehydrated)try{ol(e.containerInfo)}catch(A){Ue(t,t.return,A)}break;case 4:In(e,t),Un(t);break;case 13:In(e,t),Un(t),i=t.child,i.flags&8192&&(s=i.memoizedState!==null,i.stateNode.isHidden=s,!s||i.alternate!==null&&i.alternate.memoizedState!==null||(Lg=We())),r&4&&Dw(t);break;case 22:if(h=n!==null&&n.memoizedState!==null,t.mode&1?(xt=(c=xt)||h,In(e,t),xt=c):In(e,t),Un(t),r&8192){if(c=t.memoizedState!==null,(t.stateNode.isHidden=c)&&!h&&t.mode&1)for(q=t,h=t.child;h!==null;){for(p=q=h;q!==null;){switch(m=q,y=m.child,m.tag){case 0:case 11:case 14:case 15:za(4,m,m.return);break;case 1:Js(m,m.return);var T=m.stateNode;if(typeof T.componentWillUnmount=="function"){r=m,n=m.return;try{e=r,T.props=e.memoizedProps,T.state=e.memoizedState,T.componentWillUnmount()}catch(A){Ue(r,n,A)}}break;case 5:Js(m,m.return);break;case 22:if(m.memoizedState!==null){Mw(p);continue}}y!==null?(y.return=m,q=y):Mw(p)}h=h.sibling}e:for(h=null,p=t;;){if(p.tag===5){if(h===null){h=p;try{i=p.stateNode,c?(s=i.style,typeof s.setProperty=="function"?s.setProperty("display","none","important"):s.display="none"):(a=p.stateNode,u=p.memoizedProps.style,o=u!=null&&u.hasOwnProperty("display")?u.display:null,a.style.display=JT("display",o))}catch(A){Ue(t,t.return,A)}}}else if(p.tag===6){if(h===null)try{p.stateNode.nodeValue=c?"":p.memoizedProps}catch(A){Ue(t,t.return,A)}}else if((p.tag!==22&&p.tag!==23||p.memoizedState===null||p===t)&&p.child!==null){p.child.return=p,p=p.child;continue}if(p===t)break e;for(;p.sibling===null;){if(p.return===null||p.return===t)break e;h===p&&(h=null),p=p.return}h===p&&(h=null),p.sibling.return=p.return,p=p.sibling}}break;case 19:In(e,t),Un(t),r&4&&Dw(t);break;case 21:break;default:In(e,t),Un(t)}}function Un(t){var e=t.flags;if(e&2){try{e:{for(var n=t.return;n!==null;){if(II(n)){var r=n;break e}n=n.return}throw Error(U(160))}switch(r.tag){case 5:var i=r.stateNode;r.flags&32&&(nl(i,""),r.flags&=-33);var s=Nw(t);sm(t,s,i);break;case 3:case 4:var o=r.stateNode.containerInfo,a=Nw(t);im(t,a,o);break;default:throw Error(U(161))}}catch(u){Ue(t,t.return,u)}t.flags&=-3}e&4096&&(t.flags&=-4097)}function fP(t,e,n){q=t,kI(t)}function kI(t,e,n){for(var r=(t.mode&1)!==0;q!==null;){var i=q,s=i.child;if(i.tag===22&&r){var o=i.memoizedState!==null||$u;if(!o){var a=i.alternate,u=a!==null&&a.memoizedState!==null||xt;a=$u;var c=xt;if($u=o,(xt=u)&&!c)for(q=i;q!==null;)o=q,u=o.child,o.tag===22&&o.memoizedState!==null?Lw(i):u!==null?(u.return=o,q=u):Lw(i);for(;s!==null;)q=s,kI(s),s=s.sibling;q=i,$u=a,xt=c}Ow(t)}else i.subtreeFlags&8772&&s!==null?(s.return=i,q=s):Ow(t)}}function Ow(t){for(;q!==null;){var e=q;if(e.flags&8772){var n=e.alternate;try{if(e.flags&8772)switch(e.tag){case 0:case 11:case 15:xt||Gd(5,e);break;case 1:var r=e.stateNode;if(e.flags&4&&!xt)if(n===null)r.componentDidMount();else{var i=e.elementType===e.type?n.memoizedProps:Cn(e.type,n.memoizedProps);r.componentDidUpdate(i,n.memoizedState,r.__reactInternalSnapshotBeforeUpdate)}var s=e.updateQueue;s!==null&&_w(e,s,r);break;case 3:var o=e.updateQueue;if(o!==null){if(n=null,e.child!==null)switch(e.child.tag){case 5:n=e.child.stateNode;break;case 1:n=e.child.stateNode}_w(e,o,n)}break;case 5:var a=e.stateNode;if(n===null&&e.flags&4){n=a;var u=e.memoizedProps;switch(e.type){case"button":case"input":case"select":case"textarea":u.autoFocus&&n.focus();break;case"img":u.src&&(n.src=u.src)}}break;case 6:break;case 4:break;case 12:break;case 13:if(e.memoizedState===null){var c=e.alternate;if(c!==null){var h=c.memoizedState;if(h!==null){var p=h.dehydrated;p!==null&&ol(p)}}}break;case 19:case 17:case 21:case 22:case 23:case 25:break;default:throw Error(U(163))}xt||e.flags&512&&rm(e)}catch(m){Ue(e,e.return,m)}}if(e===t){q=null;break}if(n=e.sibling,n!==null){n.return=e.return,q=n;break}q=e.return}}function Mw(t){for(;q!==null;){var e=q;if(e===t){q=null;break}var n=e.sibling;if(n!==null){n.return=e.return,q=n;break}q=e.return}}function Lw(t){for(;q!==null;){var e=q;try{switch(e.tag){case 0:case 11:case 15:var n=e.return;try{Gd(4,e)}catch(u){Ue(e,n,u)}break;case 1:var r=e.stateNode;if(typeof r.componentDidMount=="function"){var i=e.return;try{r.componentDidMount()}catch(u){Ue(e,i,u)}}var s=e.return;try{rm(e)}catch(u){Ue(e,s,u)}break;case 5:var o=e.return;try{rm(e)}catch(u){Ue(e,o,u)}}}catch(u){Ue(e,e.return,u)}if(e===t){q=null;break}var a=e.sibling;if(a!==null){a.return=e.return,q=a;break}q=e.return}}var pP=Math.ceil,Yc=Mr.ReactCurrentDispatcher,Og=Mr.ReactCurrentOwner,yn=Mr.ReactCurrentBatchConfig,ce=0,lt=null,qe=null,pt=0,Zt=0,Zs=Ri(0),Ze=0,yl=null,ls=0,Kd=0,Mg=0,Wa=null,Ut=null,Lg=0,Eo=1/0,cr=null,Xc=!1,om=null,hi=null,Hu=!1,ni=null,Jc=0,$a=0,am=null,yc=-1,_c=0;function Lt(){return ce&6?We():yc!==-1?yc:yc=We()}function fi(t){return t.mode&1?ce&2&&pt!==0?pt&-pt:Xb.transition!==null?(_c===0&&(_c=dS()),_c):(t=_e,t!==0||(t=window.event,t=t===void 0?16:_S(t.type)),t):1}function Nn(t,e,n,r){if(50<$a)throw $a=0,am=null,Error(U(185));zl(t,n,r),(!(ce&2)||t!==lt)&&(t===lt&&(!(ce&2)&&(Kd|=n),Ze===4&&Qr(t,pt)),Kt(t,r),n===1&&ce===0&&!(e.mode&1)&&(Eo=We()+500,$d&&bi()))}function Kt(t,e){var n=t.callbackNode;XR(t,e);var r=Mc(t,t===lt?pt:0);if(r===0)n!==null&&Hv(n),t.callbackNode=null,t.callbackPriority=0;else if(e=r&-r,t.callbackPriority!==e){if(n!=null&&Hv(n),e===1)t.tag===0?Yb(jw.bind(null,t)):jS(jw.bind(null,t)),qb(function(){!(ce&6)&&bi()}),n=null;else{switch(hS(r)){case 1:n=lg;break;case 4:n=uS;break;case 16:n=Oc;break;case 536870912:n=cS;break;default:n=Oc}n=MI(n,AI.bind(null,t))}t.callbackPriority=e,t.callbackNode=n}}function AI(t,e){if(yc=-1,_c=0,ce&6)throw Error(U(327));var n=t.callbackNode;if(ao()&&t.callbackNode!==n)return null;var r=Mc(t,t===lt?pt:0);if(r===0)return null;if(r&30||r&t.expiredLanes||e)e=Zc(t,r);else{e=r;var i=ce;ce|=2;var s=bI();(lt!==t||pt!==e)&&(cr=null,Eo=We()+500,es(t,e));do try{yP();break}catch(a){RI(t,a)}while(!0);Eg(),Yc.current=s,ce=i,qe!==null?e=0:(lt=null,pt=0,e=Ze)}if(e!==0){if(e===2&&(i=Op(t),i!==0&&(r=i,e=lm(t,i))),e===1)throw n=yl,es(t,0),Qr(t,r),Kt(t,We()),n;if(e===6)Qr(t,r);else{if(i=t.current.alternate,!(r&30)&&!mP(i)&&(e=Zc(t,r),e===2&&(s=Op(t),s!==0&&(r=s,e=lm(t,s))),e===1))throw n=yl,es(t,0),Qr(t,r),Kt(t,We()),n;switch(t.finishedWork=i,t.finishedLanes=r,e){case 0:case 1:throw Error(U(345));case 2:zi(t,Ut,cr);break;case 3:if(Qr(t,r),(r&130023424)===r&&(e=Lg+500-We(),10<e)){if(Mc(t,0)!==0)break;if(i=t.suspendedLanes,(i&r)!==r){Lt(),t.pingedLanes|=t.suspendedLanes&i;break}t.timeoutHandle=zp(zi.bind(null,t,Ut,cr),e);break}zi(t,Ut,cr);break;case 4:if(Qr(t,r),(r&4194240)===r)break;for(e=t.eventTimes,i=-1;0<r;){var o=31-Pn(r);s=1<<o,o=e[o],o>i&&(i=o),r&=~s}if(r=i,r=We()-r,r=(120>r?120:480>r?480:1080>r?1080:1920>r?1920:3e3>r?3e3:4320>r?4320:1960*pP(r/1960))-r,10<r){t.timeoutHandle=zp(zi.bind(null,t,Ut,cr),r);break}zi(t,Ut,cr);break;case 5:zi(t,Ut,cr);break;default:throw Error(U(329))}}}return Kt(t,We()),t.callbackNode===n?AI.bind(null,t):null}function lm(t,e){var n=Wa;return t.current.memoizedState.isDehydrated&&(es(t,e).flags|=256),t=Zc(t,e),t!==2&&(e=Ut,Ut=n,e!==null&&um(e)),t}function um(t){Ut===null?Ut=t:Ut.push.apply(Ut,t)}function mP(t){for(var e=t;;){if(e.flags&16384){var n=e.updateQueue;if(n!==null&&(n=n.stores,n!==null))for(var r=0;r<n.length;r++){var i=n[r],s=i.getSnapshot;i=i.value;try{if(!Mn(s(),i))return!1}catch{return!1}}}if(n=e.child,e.subtreeFlags&16384&&n!==null)n.return=e,e=n;else{if(e===t)break;for(;e.sibling===null;){if(e.return===null||e.return===t)return!0;e=e.return}e.sibling.return=e.return,e=e.sibling}}return!0}function Qr(t,e){for(e&=~Mg,e&=~Kd,t.suspendedLanes|=e,t.pingedLanes&=~e,t=t.expirationTimes;0<e;){var n=31-Pn(e),r=1<<n;t[n]=-1,e&=~r}}function jw(t){if(ce&6)throw Error(U(327));ao();var e=Mc(t,0);if(!(e&1))return Kt(t,We()),null;var n=Zc(t,e);if(t.tag!==0&&n===2){var r=Op(t);r!==0&&(e=r,n=lm(t,r))}if(n===1)throw n=yl,es(t,0),Qr(t,e),Kt(t,We()),n;if(n===6)throw Error(U(345));return t.finishedWork=t.current.alternate,t.finishedLanes=e,zi(t,Ut,cr),Kt(t,We()),null}function jg(t,e){var n=ce;ce|=1;try{return t(e)}finally{ce=n,ce===0&&(Eo=We()+500,$d&&bi())}}function us(t){ni!==null&&ni.tag===0&&!(ce&6)&&ao();var e=ce;ce|=1;var n=yn.transition,r=_e;try{if(yn.transition=null,_e=1,t)return t()}finally{_e=r,yn.transition=n,ce=e,!(ce&6)&&bi()}}function Fg(){Zt=Zs.current,Pe(Zs)}function es(t,e){t.finishedWork=null,t.finishedLanes=0;var n=t.timeoutHandle;if(n!==-1&&(t.timeoutHandle=-1,Hb(n)),qe!==null)for(n=qe.return;n!==null;){var r=n;switch(_g(r),r.tag){case 1:r=r.type.childContextTypes,r!=null&&Uc();break;case 3:vo(),Pe(qt),Pe(Pt),kg();break;case 5:xg(r);break;case 4:vo();break;case 13:Pe(Oe);break;case 19:Pe(Oe);break;case 10:Tg(r.type._context);break;case 22:case 23:Fg()}n=n.return}if(lt=t,qe=t=pi(t.current,null),pt=Zt=e,Ze=0,yl=null,Mg=Kd=ls=0,Ut=Wa=null,Gi!==null){for(e=0;e<Gi.length;e++)if(n=Gi[e],r=n.interleaved,r!==null){n.interleaved=null;var i=r.next,s=n.pending;if(s!==null){var o=s.next;s.next=i,r.next=o}n.pending=r}Gi=null}return t}function RI(t,e){do{var n=qe;try{if(Eg(),pc.current=Qc,Kc){for(var r=Le.memoizedState;r!==null;){var i=r.queue;i!==null&&(i.pending=null),r=r.next}Kc=!1}if(as=0,st=Ye=Le=null,Ba=!1,pl=0,Og.current=null,n===null||n.return===null){Ze=1,yl=e,qe=null;break}e:{var s=t,o=n.return,a=n,u=e;if(e=pt,a.flags|=32768,u!==null&&typeof u=="object"&&typeof u.then=="function"){var c=u,h=a,p=h.tag;if(!(h.mode&1)&&(p===0||p===11||p===15)){var m=h.alternate;m?(h.updateQueue=m.updateQueue,h.memoizedState=m.memoizedState,h.lanes=m.lanes):(h.updateQueue=null,h.memoizedState=null)}var y=Iw(o);if(y!==null){y.flags&=-257,Cw(y,o,a,s,e),y.mode&1&&Sw(s,c,e),e=y,u=c;var T=e.updateQueue;if(T===null){var A=new Set;A.add(u),e.updateQueue=A}else T.add(u);break e}else{if(!(e&1)){Sw(s,c,e),Vg();break e}u=Error(U(426))}}else if(Ne&&a.mode&1){var b=Iw(o);if(b!==null){!(b.flags&65536)&&(b.flags|=256),Cw(b,o,a,s,e),vg(wo(u,a));break e}}s=u=wo(u,a),Ze!==4&&(Ze=2),Wa===null?Wa=[s]:Wa.push(s),s=o;do{switch(s.tag){case 3:s.flags|=65536,e&=-e,s.lanes|=e;var I=hI(s,u,e);yw(s,I);break e;case 1:a=u;var S=s.type,k=s.stateNode;if(!(s.flags&128)&&(typeof S.getDerivedStateFromError=="function"||k!==null&&typeof k.componentDidCatch=="function"&&(hi===null||!hi.has(k)))){s.flags|=65536,e&=-e,s.lanes|=e;var M=fI(s,a,e);yw(s,M);break e}}s=s.return}while(s!==null)}NI(n)}catch(P){e=P,qe===n&&n!==null&&(qe=n=n.return);continue}break}while(!0)}function bI(){var t=Yc.current;return Yc.current=Qc,t===null?Qc:t}function Vg(){(Ze===0||Ze===3||Ze===2)&&(Ze=4),lt===null||!(ls&268435455)&&!(Kd&268435455)||Qr(lt,pt)}function Zc(t,e){var n=ce;ce|=2;var r=bI();(lt!==t||pt!==e)&&(cr=null,es(t,e));do try{gP();break}catch(i){RI(t,i)}while(!0);if(Eg(),ce=n,Yc.current=r,qe!==null)throw Error(U(261));return lt=null,pt=0,Ze}function gP(){for(;qe!==null;)PI(qe)}function yP(){for(;qe!==null&&!zR();)PI(qe)}function PI(t){var e=OI(t.alternate,t,Zt);t.memoizedProps=t.pendingProps,e===null?NI(t):qe=e,Og.current=null}function NI(t){var e=t;do{var n=e.alternate;if(t=e.return,e.flags&32768){if(n=cP(n,e),n!==null){n.flags&=32767,qe=n;return}if(t!==null)t.flags|=32768,t.subtreeFlags=0,t.deletions=null;else{Ze=6,qe=null;return}}else if(n=uP(n,e,Zt),n!==null){qe=n;return}if(e=e.sibling,e!==null){qe=e;return}qe=e=t}while(e!==null);Ze===0&&(Ze=5)}function zi(t,e,n){var r=_e,i=yn.transition;try{yn.transition=null,_e=1,_P(t,e,n,r)}finally{yn.transition=i,_e=r}return null}function _P(t,e,n,r){do ao();while(ni!==null);if(ce&6)throw Error(U(327));n=t.finishedWork;var i=t.finishedLanes;if(n===null)return null;if(t.finishedWork=null,t.finishedLanes=0,n===t.current)throw Error(U(177));t.callbackNode=null,t.callbackPriority=0;var s=n.lanes|n.childLanes;if(JR(t,s),t===lt&&(qe=lt=null,pt=0),!(n.subtreeFlags&2064)&&!(n.flags&2064)||Hu||(Hu=!0,MI(Oc,function(){return ao(),null})),s=(n.flags&15990)!==0,n.subtreeFlags&15990||s){s=yn.transition,yn.transition=null;var o=_e;_e=1;var a=ce;ce|=4,Og.current=null,hP(t,n),xI(n,t),Fb(Up),Lc=!!Vp,Up=Vp=null,t.current=n,fP(n),WR(),ce=a,_e=o,yn.transition=s}else t.current=n;if(Hu&&(Hu=!1,ni=t,Jc=i),s=t.pendingLanes,s===0&&(hi=null),qR(n.stateNode),Kt(t,We()),e!==null)for(r=t.onRecoverableError,n=0;n<e.length;n++)i=e[n],r(i.value,{componentStack:i.stack,digest:i.digest});if(Xc)throw Xc=!1,t=om,om=null,t;return Jc&1&&t.tag!==0&&ao(),s=t.pendingLanes,s&1?t===am?$a++:($a=0,am=t):$a=0,bi(),null}function ao(){if(ni!==null){var t=hS(Jc),e=yn.transition,n=_e;try{if(yn.transition=null,_e=16>t?16:t,ni===null)var r=!1;else{if(t=ni,ni=null,Jc=0,ce&6)throw Error(U(331));var i=ce;for(ce|=4,q=t.current;q!==null;){var s=q,o=s.child;if(q.flags&16){var a=s.deletions;if(a!==null){for(var u=0;u<a.length;u++){var c=a[u];for(q=c;q!==null;){var h=q;switch(h.tag){case 0:case 11:case 15:za(8,h,s)}var p=h.child;if(p!==null)p.return=h,q=p;else for(;q!==null;){h=q;var m=h.sibling,y=h.return;if(SI(h),h===c){q=null;break}if(m!==null){m.return=y,q=m;break}q=y}}}var T=s.alternate;if(T!==null){var A=T.child;if(A!==null){T.child=null;do{var b=A.sibling;A.sibling=null,A=b}while(A!==null)}}q=s}}if(s.subtreeFlags&2064&&o!==null)o.return=s,q=o;else e:for(;q!==null;){if(s=q,s.flags&2048)switch(s.tag){case 0:case 11:case 15:za(9,s,s.return)}var I=s.sibling;if(I!==null){I.return=s.return,q=I;break e}q=s.return}}var S=t.current;for(q=S;q!==null;){o=q;var k=o.child;if(o.subtreeFlags&2064&&k!==null)k.return=o,q=k;else e:for(o=S;q!==null;){if(a=q,a.flags&2048)try{switch(a.tag){case 0:case 11:case 15:Gd(9,a)}}catch(P){Ue(a,a.return,P)}if(a===o){q=null;break e}var M=a.sibling;if(M!==null){M.return=a.return,q=M;break e}q=a.return}}if(ce=i,bi(),$n&&typeof $n.onPostCommitFiberRoot=="function")try{$n.onPostCommitFiberRoot(Vd,t)}catch{}r=!0}return r}finally{_e=n,yn.transition=e}}return!1}function Fw(t,e,n){e=wo(n,e),e=hI(t,e,1),t=di(t,e,1),e=Lt(),t!==null&&(zl(t,1,e),Kt(t,e))}function Ue(t,e,n){if(t.tag===3)Fw(t,t,n);else for(;e!==null;){if(e.tag===3){Fw(e,t,n);break}else if(e.tag===1){var r=e.stateNode;if(typeof e.type.getDerivedStateFromError=="function"||typeof r.componentDidCatch=="function"&&(hi===null||!hi.has(r))){t=wo(n,t),t=fI(e,t,1),e=di(e,t,1),t=Lt(),e!==null&&(zl(e,1,t),Kt(e,t));break}}e=e.return}}function vP(t,e,n){var r=t.pingCache;r!==null&&r.delete(e),e=Lt(),t.pingedLanes|=t.suspendedLanes&n,lt===t&&(pt&n)===n&&(Ze===4||Ze===3&&(pt&130023424)===pt&&500>We()-Lg?es(t,0):Mg|=n),Kt(t,e)}function DI(t,e){e===0&&(t.mode&1?(e=Mu,Mu<<=1,!(Mu&130023424)&&(Mu=4194304)):e=1);var n=Lt();t=xr(t,e),t!==null&&(zl(t,e,n),Kt(t,n))}function wP(t){var e=t.memoizedState,n=0;e!==null&&(n=e.retryLane),DI(t,n)}function EP(t,e){var n=0;switch(t.tag){case 13:var r=t.stateNode,i=t.memoizedState;i!==null&&(n=i.retryLane);break;case 19:r=t.stateNode;break;default:throw Error(U(314))}r!==null&&r.delete(e),DI(t,n)}var OI;OI=function(t,e,n){if(t!==null)if(t.memoizedProps!==e.pendingProps||qt.current)Wt=!0;else{if(!(t.lanes&n)&&!(e.flags&128))return Wt=!1,lP(t,e,n);Wt=!!(t.flags&131072)}else Wt=!1,Ne&&e.flags&1048576&&FS(e,Wc,e.index);switch(e.lanes=0,e.tag){case 2:var r=e.type;gc(t,e),t=e.pendingProps;var i=go(e,Pt.current);oo(e,n),i=Rg(null,e,r,t,i,n);var s=bg();return e.flags|=1,typeof i=="object"&&i!==null&&typeof i.render=="function"&&i.$$typeof===void 0?(e.tag=1,e.memoizedState=null,e.updateQueue=null,Gt(r)?(s=!0,Bc(e)):s=!1,e.memoizedState=i.state!==null&&i.state!==void 0?i.state:null,Ig(e),i.updater=qd,e.stateNode=i,i._reactInternals=e,Qp(e,r,t,n),e=Jp(null,e,r,!0,s,n)):(e.tag=0,Ne&&s&&yg(e),Mt(null,e,i,n),e=e.child),e;case 16:r=e.elementType;e:{switch(gc(t,e),t=e.pendingProps,i=r._init,r=i(r._payload),e.type=r,i=e.tag=SP(r),t=Cn(r,t),i){case 0:e=Xp(null,e,r,t,n);break e;case 1:e=Aw(null,e,r,t,n);break e;case 11:e=xw(null,e,r,t,n);break e;case 14:e=kw(null,e,r,Cn(r.type,t),n);break e}throw Error(U(306,r,""))}return e;case 0:return r=e.type,i=e.pendingProps,i=e.elementType===r?i:Cn(r,i),Xp(t,e,r,i,n);case 1:return r=e.type,i=e.pendingProps,i=e.elementType===r?i:Cn(r,i),Aw(t,e,r,i,n);case 3:e:{if(yI(e),t===null)throw Error(U(387));r=e.pendingProps,s=e.memoizedState,i=s.element,$S(t,e),qc(e,r,null,n);var o=e.memoizedState;if(r=o.element,s.isDehydrated)if(s={element:r,isDehydrated:!1,cache:o.cache,pendingSuspenseBoundaries:o.pendingSuspenseBoundaries,transitions:o.transitions},e.updateQueue.baseState=s,e.memoizedState=s,e.flags&256){i=wo(Error(U(423)),e),e=Rw(t,e,r,n,i);break e}else if(r!==i){i=wo(Error(U(424)),e),e=Rw(t,e,r,n,i);break e}else for(nn=ci(e.stateNode.containerInfo.firstChild),sn=e,Ne=!0,kn=null,n=zS(e,null,r,n),e.child=n;n;)n.flags=n.flags&-3|4096,n=n.sibling;else{if(yo(),r===i){e=kr(t,e,n);break e}Mt(t,e,r,n)}e=e.child}return e;case 5:return HS(e),t===null&&qp(e),r=e.type,i=e.pendingProps,s=t!==null?t.memoizedProps:null,o=i.children,Bp(r,i)?o=null:s!==null&&Bp(r,s)&&(e.flags|=32),gI(t,e),Mt(t,e,o,n),e.child;case 6:return t===null&&qp(e),null;case 13:return _I(t,e,n);case 4:return Cg(e,e.stateNode.containerInfo),r=e.pendingProps,t===null?e.child=_o(e,null,r,n):Mt(t,e,r,n),e.child;case 11:return r=e.type,i=e.pendingProps,i=e.elementType===r?i:Cn(r,i),xw(t,e,r,i,n);case 7:return Mt(t,e,e.pendingProps,n),e.child;case 8:return Mt(t,e,e.pendingProps.children,n),e.child;case 12:return Mt(t,e,e.pendingProps.children,n),e.child;case 10:e:{if(r=e.type._context,i=e.pendingProps,s=e.memoizedProps,o=i.value,Ie($c,r._currentValue),r._currentValue=o,s!==null)if(Mn(s.value,o)){if(s.children===i.children&&!qt.current){e=kr(t,e,n);break e}}else for(s=e.child,s!==null&&(s.return=e);s!==null;){var a=s.dependencies;if(a!==null){o=s.child;for(var u=a.firstContext;u!==null;){if(u.context===r){if(s.tag===1){u=vr(-1,n&-n),u.tag=2;var c=s.updateQueue;if(c!==null){c=c.shared;var h=c.pending;h===null?u.next=u:(u.next=h.next,h.next=u),c.pending=u}}s.lanes|=n,u=s.alternate,u!==null&&(u.lanes|=n),Gp(s.return,n,e),a.lanes|=n;break}u=u.next}}else if(s.tag===10)o=s.type===e.type?null:s.child;else if(s.tag===18){if(o=s.return,o===null)throw Error(U(341));o.lanes|=n,a=o.alternate,a!==null&&(a.lanes|=n),Gp(o,n,e),o=s.sibling}else o=s.child;if(o!==null)o.return=s;else for(o=s;o!==null;){if(o===e){o=null;break}if(s=o.sibling,s!==null){s.return=o.return,o=s;break}o=o.return}s=o}Mt(t,e,i.children,n),e=e.child}return e;case 9:return i=e.type,r=e.pendingProps.children,oo(e,n),i=_n(i),r=r(i),e.flags|=1,Mt(t,e,r,n),e.child;case 14:return r=e.type,i=Cn(r,e.pendingProps),i=Cn(r.type,i),kw(t,e,r,i,n);case 15:return pI(t,e,e.type,e.pendingProps,n);case 17:return r=e.type,i=e.pendingProps,i=e.elementType===r?i:Cn(r,i),gc(t,e),e.tag=1,Gt(r)?(t=!0,Bc(e)):t=!1,oo(e,n),dI(e,r,i),Qp(e,r,i,n),Jp(null,e,r,!0,t,n);case 19:return vI(t,e,n);case 22:return mI(t,e,n)}throw Error(U(156,e.tag))};function MI(t,e){return lS(t,e)}function TP(t,e,n,r){this.tag=t,this.key=n,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.ref=null,this.pendingProps=e,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=r,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function mn(t,e,n,r){return new TP(t,e,n,r)}function Ug(t){return t=t.prototype,!(!t||!t.isReactComponent)}function SP(t){if(typeof t=="function")return Ug(t)?1:0;if(t!=null){if(t=t.$$typeof,t===sg)return 11;if(t===og)return 14}return 2}function pi(t,e){var n=t.alternate;return n===null?(n=mn(t.tag,e,t.key,t.mode),n.elementType=t.elementType,n.type=t.type,n.stateNode=t.stateNode,n.alternate=t,t.alternate=n):(n.pendingProps=e,n.type=t.type,n.flags=0,n.subtreeFlags=0,n.deletions=null),n.flags=t.flags&14680064,n.childLanes=t.childLanes,n.lanes=t.lanes,n.child=t.child,n.memoizedProps=t.memoizedProps,n.memoizedState=t.memoizedState,n.updateQueue=t.updateQueue,e=t.dependencies,n.dependencies=e===null?null:{lanes:e.lanes,firstContext:e.firstContext},n.sibling=t.sibling,n.index=t.index,n.ref=t.ref,n}function vc(t,e,n,r,i,s){var o=2;if(r=t,typeof t=="function")Ug(t)&&(o=1);else if(typeof t=="string")o=5;else e:switch(t){case Ws:return ts(n.children,i,s,e);case ig:o=8,i|=8;break;case vp:return t=mn(12,n,e,i|2),t.elementType=vp,t.lanes=s,t;case wp:return t=mn(13,n,e,i),t.elementType=wp,t.lanes=s,t;case Ep:return t=mn(19,n,e,i),t.elementType=Ep,t.lanes=s,t;case HT:return Qd(n,i,s,e);default:if(typeof t=="object"&&t!==null)switch(t.$$typeof){case WT:o=10;break e;case $T:o=9;break e;case sg:o=11;break e;case og:o=14;break e;case Hr:o=16,r=null;break e}throw Error(U(130,t==null?t:typeof t,""))}return e=mn(o,n,e,i),e.elementType=t,e.type=r,e.lanes=s,e}function ts(t,e,n,r){return t=mn(7,t,r,e),t.lanes=n,t}function Qd(t,e,n,r){return t=mn(22,t,r,e),t.elementType=HT,t.lanes=n,t.stateNode={isHidden:!1},t}function Ff(t,e,n){return t=mn(6,t,null,e),t.lanes=n,t}function Vf(t,e,n){return e=mn(4,t.children!==null?t.children:[],t.key,e),e.lanes=n,e.stateNode={containerInfo:t.containerInfo,pendingChildren:null,implementation:t.implementation},e}function IP(t,e,n,r,i){this.tag=e,this.containerInfo=t,this.finishedWork=this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.pendingContext=this.context=null,this.callbackPriority=0,this.eventTimes=vf(0),this.expirationTimes=vf(-1),this.entangledLanes=this.finishedLanes=this.mutableReadLanes=this.expiredLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=vf(0),this.identifierPrefix=r,this.onRecoverableError=i,this.mutableSourceEagerHydrationData=null}function Bg(t,e,n,r,i,s,o,a,u){return t=new IP(t,e,n,a,u),e===1?(e=1,s===!0&&(e|=8)):e=0,s=mn(3,null,null,e),t.current=s,s.stateNode=t,s.memoizedState={element:r,isDehydrated:n,cache:null,transitions:null,pendingSuspenseBoundaries:null},Ig(s),t}function CP(t,e,n){var r=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:zs,key:r==null?null:""+r,children:t,containerInfo:e,implementation:n}}function LI(t){if(!t)return wi;t=t._reactInternals;e:{if(Ts(t)!==t||t.tag!==1)throw Error(U(170));var e=t;do{switch(e.tag){case 3:e=e.stateNode.context;break e;case 1:if(Gt(e.type)){e=e.stateNode.__reactInternalMemoizedMergedChildContext;break e}}e=e.return}while(e!==null);throw Error(U(171))}if(t.tag===1){var n=t.type;if(Gt(n))return LS(t,n,e)}return e}function jI(t,e,n,r,i,s,o,a,u){return t=Bg(n,r,!0,t,i,s,o,a,u),t.context=LI(null),n=t.current,r=Lt(),i=fi(n),s=vr(r,i),s.callback=e??null,di(n,s,i),t.current.lanes=i,zl(t,i,r),Kt(t,r),t}function Yd(t,e,n,r){var i=e.current,s=Lt(),o=fi(i);return n=LI(n),e.context===null?e.context=n:e.pendingContext=n,e=vr(s,o),e.payload={element:t},r=r===void 0?null:r,r!==null&&(e.callback=r),t=di(i,e,o),t!==null&&(Nn(t,i,o,s),fc(t,i,o)),o}function ed(t){if(t=t.current,!t.child)return null;switch(t.child.tag){case 5:return t.child.stateNode;default:return t.child.stateNode}}function Vw(t,e){if(t=t.memoizedState,t!==null&&t.dehydrated!==null){var n=t.retryLane;t.retryLane=n!==0&&n<e?n:e}}function zg(t,e){Vw(t,e),(t=t.alternate)&&Vw(t,e)}function xP(){return null}var FI=typeof reportError=="function"?reportError:function(t){console.error(t)};function Wg(t){this._internalRoot=t}Xd.prototype.render=Wg.prototype.render=function(t){var e=this._internalRoot;if(e===null)throw Error(U(409));Yd(t,e,null,null)};Xd.prototype.unmount=Wg.prototype.unmount=function(){var t=this._internalRoot;if(t!==null){this._internalRoot=null;var e=t.containerInfo;us(function(){Yd(null,t,null,null)}),e[Cr]=null}};function Xd(t){this._internalRoot=t}Xd.prototype.unstable_scheduleHydration=function(t){if(t){var e=mS();t={blockedOn:null,target:t,priority:e};for(var n=0;n<Kr.length&&e!==0&&e<Kr[n].priority;n++);Kr.splice(n,0,t),n===0&&yS(t)}};function $g(t){return!(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11)}function Jd(t){return!(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11&&(t.nodeType!==8||t.nodeValue!==" react-mount-point-unstable "))}function Uw(){}function kP(t,e,n,r,i){if(i){if(typeof r=="function"){var s=r;r=function(){var c=ed(o);s.call(c)}}var o=jI(e,r,t,0,null,!1,!1,"",Uw);return t._reactRootContainer=o,t[Cr]=o.current,ul(t.nodeType===8?t.parentNode:t),us(),o}for(;i=t.lastChild;)t.removeChild(i);if(typeof r=="function"){var a=r;r=function(){var c=ed(u);a.call(c)}}var u=Bg(t,0,!1,null,null,!1,!1,"",Uw);return t._reactRootContainer=u,t[Cr]=u.current,ul(t.nodeType===8?t.parentNode:t),us(function(){Yd(e,u,n,r)}),u}function Zd(t,e,n,r,i){var s=n._reactRootContainer;if(s){var o=s;if(typeof i=="function"){var a=i;i=function(){var u=ed(o);a.call(u)}}Yd(e,o,t,i)}else o=kP(n,e,t,i,r);return ed(o)}fS=function(t){switch(t.tag){case 3:var e=t.stateNode;if(e.current.memoizedState.isDehydrated){var n=Aa(e.pendingLanes);n!==0&&(ug(e,n|1),Kt(e,We()),!(ce&6)&&(Eo=We()+500,bi()))}break;case 13:us(function(){var r=xr(t,1);if(r!==null){var i=Lt();Nn(r,t,1,i)}}),zg(t,1)}};cg=function(t){if(t.tag===13){var e=xr(t,134217728);if(e!==null){var n=Lt();Nn(e,t,134217728,n)}zg(t,134217728)}};pS=function(t){if(t.tag===13){var e=fi(t),n=xr(t,e);if(n!==null){var r=Lt();Nn(n,t,e,r)}zg(t,e)}};mS=function(){return _e};gS=function(t,e){var n=_e;try{return _e=t,e()}finally{_e=n}};Pp=function(t,e,n){switch(e){case"input":if(Ip(t,n),e=n.name,n.type==="radio"&&e!=null){for(n=t;n.parentNode;)n=n.parentNode;for(n=n.querySelectorAll("input[name="+JSON.stringify(""+e)+'][type="radio"]'),e=0;e<n.length;e++){var r=n[e];if(r!==t&&r.form===t.form){var i=Wd(r);if(!i)throw Error(U(90));GT(r),Ip(r,i)}}}break;case"textarea":QT(t,n);break;case"select":e=n.value,e!=null&&no(t,!!n.multiple,e,!1)}};nS=jg;rS=us;var AP={usingClientEntryPoint:!1,Events:[$l,Gs,Wd,eS,tS,jg]},fa={findFiberByHostInstance:qi,bundleType:0,version:"18.3.1",rendererPackageName:"react-dom"},RP={bundleType:fa.bundleType,version:fa.version,rendererPackageName:fa.rendererPackageName,rendererConfig:fa.rendererConfig,overrideHookState:null,overrideHookStateDeletePath:null,overrideHookStateRenamePath:null,overrideProps:null,overridePropsDeletePath:null,overridePropsRenamePath:null,setErrorHandler:null,setSuspenseHandler:null,scheduleUpdate:null,currentDispatcherRef:Mr.ReactCurrentDispatcher,findHostInstanceByFiber:function(t){return t=oS(t),t===null?null:t.stateNode},findFiberByHostInstance:fa.findFiberByHostInstance||xP,findHostInstancesForRefresh:null,scheduleRefresh:null,scheduleRoot:null,setRefreshHandler:null,getCurrentFiber:null,reconcilerVersion:"18.3.1-next-f1338f8080-20240426"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"){var qu=__REACT_DEVTOOLS_GLOBAL_HOOK__;if(!qu.isDisabled&&qu.supportsFiber)try{Vd=qu.inject(RP),$n=qu}catch{}}ln.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=AP;ln.createPortal=function(t,e){var n=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!$g(e))throw Error(U(200));return CP(t,e,null,n)};ln.createRoot=function(t,e){if(!$g(t))throw Error(U(299));var n=!1,r="",i=FI;return e!=null&&(e.unstable_strictMode===!0&&(n=!0),e.identifierPrefix!==void 0&&(r=e.identifierPrefix),e.onRecoverableError!==void 0&&(i=e.onRecoverableError)),e=Bg(t,1,!1,null,null,n,!1,r,i),t[Cr]=e.current,ul(t.nodeType===8?t.parentNode:t),new Wg(e)};ln.findDOMNode=function(t){if(t==null)return null;if(t.nodeType===1)return t;var e=t._reactInternals;if(e===void 0)throw typeof t.render=="function"?Error(U(188)):(t=Object.keys(t).join(","),Error(U(268,t)));return t=oS(e),t=t===null?null:t.stateNode,t};ln.flushSync=function(t){return us(t)};ln.hydrate=function(t,e,n){if(!Jd(e))throw Error(U(200));return Zd(null,t,e,!0,n)};ln.hydrateRoot=function(t,e,n){if(!$g(t))throw Error(U(405));var r=n!=null&&n.hydratedSources||null,i=!1,s="",o=FI;if(n!=null&&(n.unstable_strictMode===!0&&(i=!0),n.identifierPrefix!==void 0&&(s=n.identifierPrefix),n.onRecoverableError!==void 0&&(o=n.onRecoverableError)),e=jI(e,null,t,1,n??null,i,!1,s,o),t[Cr]=e.current,ul(t),r)for(t=0;t<r.length;t++)n=r[t],i=n._getVersion,i=i(n._source),e.mutableSourceEagerHydrationData==null?e.mutableSourceEagerHydrationData=[n,i]:e.mutableSourceEagerHydrationData.push(n,i);return new Xd(e)};ln.render=function(t,e,n){if(!Jd(e))throw Error(U(200));return Zd(null,t,e,!1,n)};ln.unmountComponentAtNode=function(t){if(!Jd(t))throw Error(U(40));return t._reactRootContainer?(us(function(){Zd(null,null,t,!1,function(){t._reactRootContainer=null,t[Cr]=null})}),!0):!1};ln.unstable_batchedUpdates=jg;ln.unstable_renderSubtreeIntoContainer=function(t,e,n,r){if(!Jd(n))throw Error(U(200));if(t==null||t._reactInternals===void 0)throw Error(U(38));return Zd(t,e,n,!1,r)};ln.version="18.3.1-next-f1338f8080-20240426";function VI(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(VI)}catch(t){console.error(t)}}VI(),VT.exports=ln;var bP=VT.exports,UI,Bw=bP;UI=Bw.createRoot,Bw.hydrateRoot;/**
 * @remix-run/router v1.23.2
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function _l(){return _l=Object.assign?Object.assign.bind():function(t){for(var e=1;e<arguments.length;e++){var n=arguments[e];for(var r in n)Object.prototype.hasOwnProperty.call(n,r)&&(t[r]=n[r])}return t},_l.apply(this,arguments)}var ri;(function(t){t.Pop="POP",t.Push="PUSH",t.Replace="REPLACE"})(ri||(ri={}));const zw="popstate";function PP(t){t===void 0&&(t={});function e(r,i){let{pathname:s,search:o,hash:a}=r.location;return cm("",{pathname:s,search:o,hash:a},i.state&&i.state.usr||null,i.state&&i.state.key||"default")}function n(r,i){return typeof i=="string"?i:BI(i)}return DP(e,n,null,t)}function Ke(t,e){if(t===!1||t===null||typeof t>"u")throw new Error(e)}function Hg(t,e){if(!t){typeof console<"u"&&console.warn(e);try{throw new Error(e)}catch{}}}function NP(){return Math.random().toString(36).substr(2,8)}function Ww(t,e){return{usr:t.state,key:t.key,idx:e}}function cm(t,e,n,r){return n===void 0&&(n=null),_l({pathname:typeof t=="string"?t:t.pathname,search:"",hash:""},typeof e=="string"?Lo(e):e,{state:n,key:e&&e.key||r||NP()})}function BI(t){let{pathname:e="/",search:n="",hash:r=""}=t;return n&&n!=="?"&&(e+=n.charAt(0)==="?"?n:"?"+n),r&&r!=="#"&&(e+=r.charAt(0)==="#"?r:"#"+r),e}function Lo(t){let e={};if(t){let n=t.indexOf("#");n>=0&&(e.hash=t.substr(n),t=t.substr(0,n));let r=t.indexOf("?");r>=0&&(e.search=t.substr(r),t=t.substr(0,r)),t&&(e.pathname=t)}return e}function DP(t,e,n,r){r===void 0&&(r={});let{window:i=document.defaultView,v5Compat:s=!1}=r,o=i.history,a=ri.Pop,u=null,c=h();c==null&&(c=0,o.replaceState(_l({},o.state,{idx:c}),""));function h(){return(o.state||{idx:null}).idx}function p(){a=ri.Pop;let b=h(),I=b==null?null:b-c;c=b,u&&u({action:a,location:A.location,delta:I})}function m(b,I){a=ri.Push;let S=cm(A.location,b,I);c=h()+1;let k=Ww(S,c),M=A.createHref(S);try{o.pushState(k,"",M)}catch(P){if(P instanceof DOMException&&P.name==="DataCloneError")throw P;i.location.assign(M)}s&&u&&u({action:a,location:A.location,delta:1})}function y(b,I){a=ri.Replace;let S=cm(A.location,b,I);c=h();let k=Ww(S,c),M=A.createHref(S);o.replaceState(k,"",M),s&&u&&u({action:a,location:A.location,delta:0})}function T(b){let I=i.location.origin!=="null"?i.location.origin:i.location.href,S=typeof b=="string"?b:BI(b);return S=S.replace(/ $/,"%20"),Ke(I,"No window.location.(origin|href) available to create URL for href: "+S),new URL(S,I)}let A={get action(){return a},get location(){return t(i,o)},listen(b){if(u)throw new Error("A history only accepts one active listener");return i.addEventListener(zw,p),u=b,()=>{i.removeEventListener(zw,p),u=null}},createHref(b){return e(i,b)},createURL:T,encodeLocation(b){let I=T(b);return{pathname:I.pathname,search:I.search,hash:I.hash}},push:m,replace:y,go(b){return o.go(b)}};return A}var $w;(function(t){t.data="data",t.deferred="deferred",t.redirect="redirect",t.error="error"})($w||($w={}));function OP(t,e,n){return n===void 0&&(n="/"),MP(t,e,n)}function MP(t,e,n,r){let i=typeof e=="string"?Lo(e):e,s=$I(i.pathname||"/",n);if(s==null)return null;let o=zI(t);LP(o);let a=null;for(let u=0;a==null&&u<o.length;++u){let c=KP(s);a=HP(o[u],c)}return a}function zI(t,e,n,r){e===void 0&&(e=[]),n===void 0&&(n=[]),r===void 0&&(r="");let i=(s,o,a)=>{let u={relativePath:a===void 0?s.path||"":a,caseSensitive:s.caseSensitive===!0,childrenIndex:o,route:s};u.relativePath.startsWith("/")&&(Ke(u.relativePath.startsWith(r),'Absolute route path "'+u.relativePath+'" nested under path '+('"'+r+'" is not valid. An absolute child route path ')+"must start with the combined path of all its parent routes."),u.relativePath=u.relativePath.slice(r.length));let c=ns([r,u.relativePath]),h=n.concat(u);s.children&&s.children.length>0&&(Ke(s.index!==!0,"Index routes must not have child routes. Please remove "+('all child routes from route path "'+c+'".')),zI(s.children,e,h,c)),!(s.path==null&&!s.index)&&e.push({path:c,score:WP(c,s.index),routesMeta:h})};return t.forEach((s,o)=>{var a;if(s.path===""||!((a=s.path)!=null&&a.includes("?")))i(s,o);else for(let u of WI(s.path))i(s,o,u)}),e}function WI(t){let e=t.split("/");if(e.length===0)return[];let[n,...r]=e,i=n.endsWith("?"),s=n.replace(/\?$/,"");if(r.length===0)return i?[s,""]:[s];let o=WI(r.join("/")),a=[];return a.push(...o.map(u=>u===""?s:[s,u].join("/"))),i&&a.push(...o),a.map(u=>t.startsWith("/")&&u===""?"/":u)}function LP(t){t.sort((e,n)=>e.score!==n.score?n.score-e.score:$P(e.routesMeta.map(r=>r.childrenIndex),n.routesMeta.map(r=>r.childrenIndex)))}const jP=/^:[\w-]+$/,FP=3,VP=2,UP=1,BP=10,zP=-2,Hw=t=>t==="*";function WP(t,e){let n=t.split("/"),r=n.length;return n.some(Hw)&&(r+=zP),e&&(r+=VP),n.filter(i=>!Hw(i)).reduce((i,s)=>i+(jP.test(s)?FP:s===""?UP:BP),r)}function $P(t,e){return t.length===e.length&&t.slice(0,-1).every((r,i)=>r===e[i])?t[t.length-1]-e[e.length-1]:0}function HP(t,e,n){let{routesMeta:r}=t,i={},s="/",o=[];for(let a=0;a<r.length;++a){let u=r[a],c=a===r.length-1,h=s==="/"?e:e.slice(s.length)||"/",p=qP({path:u.relativePath,caseSensitive:u.caseSensitive,end:c},h),m=u.route;if(!p)return null;Object.assign(i,p.params),o.push({params:i,pathname:ns([s,p.pathname]),pathnameBase:ZP(ns([s,p.pathnameBase])),route:m}),p.pathnameBase!=="/"&&(s=ns([s,p.pathnameBase]))}return o}function qP(t,e){typeof t=="string"&&(t={path:t,caseSensitive:!1,end:!0});let[n,r]=GP(t.path,t.caseSensitive,t.end),i=e.match(n);if(!i)return null;let s=i[0],o=s.replace(/(.)\/+$/,"$1"),a=i.slice(1);return{params:r.reduce((c,h,p)=>{let{paramName:m,isOptional:y}=h;if(m==="*"){let A=a[p]||"";o=s.slice(0,s.length-A.length).replace(/(.)\/+$/,"$1")}const T=a[p];return y&&!T?c[m]=void 0:c[m]=(T||"").replace(/%2F/g,"/"),c},{}),pathname:s,pathnameBase:o,pattern:t}}function GP(t,e,n){e===void 0&&(e=!1),n===void 0&&(n=!0),Hg(t==="*"||!t.endsWith("*")||t.endsWith("/*"),'Route path "'+t+'" will be treated as if it were '+('"'+t.replace(/\*$/,"/*")+'" because the `*` character must ')+"always follow a `/` in the pattern. To get rid of this warning, "+('please change the route path to "'+t.replace(/\*$/,"/*")+'".'));let r=[],i="^"+t.replace(/\/*\*?$/,"").replace(/^\/*/,"/").replace(/[\\.*+^${}|()[\]]/g,"\\$&").replace(/\/:([\w-]+)(\?)?/g,(o,a,u)=>(r.push({paramName:a,isOptional:u!=null}),u?"/?([^\\/]+)?":"/([^\\/]+)"));return t.endsWith("*")?(r.push({paramName:"*"}),i+=t==="*"||t==="/*"?"(.*)$":"(?:\\/(.+)|\\/*)$"):n?i+="\\/*$":t!==""&&t!=="/"&&(i+="(?:(?=\\/|$))"),[new RegExp(i,e?void 0:"i"),r]}function KP(t){try{return t.split("/").map(e=>decodeURIComponent(e).replace(/\//g,"%2F")).join("/")}catch(e){return Hg(!1,'The URL path "'+t+'" could not be decoded because it is is a malformed URL segment. This is probably due to a bad percent '+("encoding ("+e+").")),t}}function $I(t,e){if(e==="/")return t;if(!t.toLowerCase().startsWith(e.toLowerCase()))return null;let n=e.endsWith("/")?e.length-1:e.length,r=t.charAt(n);return r&&r!=="/"?null:t.slice(n)||"/"}const QP=/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,YP=t=>QP.test(t);function XP(t,e){e===void 0&&(e="/");let{pathname:n,search:r="",hash:i=""}=typeof t=="string"?Lo(t):t,s;if(n)if(YP(n))s=n;else{if(n.includes("//")){let o=n;n=n.replace(/\/\/+/g,"/"),Hg(!1,"Pathnames cannot have embedded double slashes - normalizing "+(o+" -> "+n))}n.startsWith("/")?s=qw(n.substring(1),"/"):s=qw(n,e)}else s=e;return{pathname:s,search:eN(r),hash:tN(i)}}function qw(t,e){let n=e.replace(/\/+$/,"").split("/");return t.split("/").forEach(i=>{i===".."?n.length>1&&n.pop():i!=="."&&n.push(i)}),n.length>1?n.join("/"):"/"}function Uf(t,e,n,r){return"Cannot include a '"+t+"' character in a manually specified "+("`to."+e+"` field ["+JSON.stringify(r)+"].  Please separate it out to the ")+("`to."+n+"` field. Alternatively you may provide the full path as ")+'a string in <Link to="..."> and the router will parse it for you.'}function JP(t){return t.filter((e,n)=>n===0||e.route.path&&e.route.path.length>0)}function HI(t,e){let n=JP(t);return e?n.map((r,i)=>i===n.length-1?r.pathname:r.pathnameBase):n.map(r=>r.pathnameBase)}function qI(t,e,n,r){r===void 0&&(r=!1);let i;typeof t=="string"?i=Lo(t):(i=_l({},t),Ke(!i.pathname||!i.pathname.includes("?"),Uf("?","pathname","search",i)),Ke(!i.pathname||!i.pathname.includes("#"),Uf("#","pathname","hash",i)),Ke(!i.search||!i.search.includes("#"),Uf("#","search","hash",i)));let s=t===""||i.pathname==="",o=s?"/":i.pathname,a;if(o==null)a=n;else{let p=e.length-1;if(!r&&o.startsWith("..")){let m=o.split("/");for(;m[0]==="..";)m.shift(),p-=1;i.pathname=m.join("/")}a=p>=0?e[p]:"/"}let u=XP(i,a),c=o&&o!=="/"&&o.endsWith("/"),h=(s||o===".")&&n.endsWith("/");return!u.pathname.endsWith("/")&&(c||h)&&(u.pathname+="/"),u}const ns=t=>t.join("/").replace(/\/\/+/g,"/"),ZP=t=>t.replace(/\/+$/,"").replace(/^\/*/,"/"),eN=t=>!t||t==="?"?"":t.startsWith("?")?t:"?"+t,tN=t=>!t||t==="#"?"":t.startsWith("#")?t:"#"+t;function nN(t){return t!=null&&typeof t.status=="number"&&typeof t.statusText=="string"&&typeof t.internal=="boolean"&&"data"in t}const GI=["post","put","patch","delete"];new Set(GI);const rN=["get",...GI];new Set(rN);/**
 * React Router v6.30.3
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function vl(){return vl=Object.assign?Object.assign.bind():function(t){for(var e=1;e<arguments.length;e++){var n=arguments[e];for(var r in n)Object.prototype.hasOwnProperty.call(n,r)&&(t[r]=n[r])}return t},vl.apply(this,arguments)}const qg=N.createContext(null),iN=N.createContext(null),ql=N.createContext(null),eh=N.createContext(null),Pi=N.createContext({outlet:null,matches:[],isDataRoute:!1}),KI=N.createContext(null);function Gl(){return N.useContext(eh)!=null}function jo(){return Gl()||Ke(!1),N.useContext(eh).location}function QI(t){N.useContext(ql).static||N.useLayoutEffect(t)}function Zn(){let{isDataRoute:t}=N.useContext(Pi);return t?_N():sN()}function sN(){Gl()||Ke(!1);let t=N.useContext(qg),{basename:e,future:n,navigator:r}=N.useContext(ql),{matches:i}=N.useContext(Pi),{pathname:s}=jo(),o=JSON.stringify(HI(i,n.v7_relativeSplatPath)),a=N.useRef(!1);return QI(()=>{a.current=!0}),N.useCallback(function(c,h){if(h===void 0&&(h={}),!a.current)return;if(typeof c=="number"){r.go(c);return}let p=qI(c,JSON.parse(o),s,h.relative==="path");t==null&&e!=="/"&&(p.pathname=p.pathname==="/"?e:ns([e,p.pathname])),(h.replace?r.replace:r.push)(p,h.state,h)},[e,r,o,s,t])}function oN(){let{matches:t}=N.useContext(Pi),e=t[t.length-1];return e?e.params:{}}function aN(t,e){return lN(t,e)}function lN(t,e,n,r){Gl()||Ke(!1);let{navigator:i}=N.useContext(ql),{matches:s}=N.useContext(Pi),o=s[s.length-1],a=o?o.params:{};o&&o.pathname;let u=o?o.pathnameBase:"/";o&&o.route;let c=jo(),h;if(e){var p;let b=typeof e=="string"?Lo(e):e;u==="/"||(p=b.pathname)!=null&&p.startsWith(u)||Ke(!1),h=b}else h=c;let m=h.pathname||"/",y=m;if(u!=="/"){let b=u.replace(/^\//,"").split("/");y="/"+m.replace(/^\//,"").split("/").slice(b.length).join("/")}let T=OP(t,{pathname:y}),A=fN(T&&T.map(b=>Object.assign({},b,{params:Object.assign({},a,b.params),pathname:ns([u,i.encodeLocation?i.encodeLocation(b.pathname).pathname:b.pathname]),pathnameBase:b.pathnameBase==="/"?u:ns([u,i.encodeLocation?i.encodeLocation(b.pathnameBase).pathname:b.pathnameBase])})),s,n,r);return e&&A?N.createElement(eh.Provider,{value:{location:vl({pathname:"/",search:"",hash:"",state:null,key:"default"},h),navigationType:ri.Pop}},A):A}function uN(){let t=yN(),e=nN(t)?t.status+" "+t.statusText:t instanceof Error?t.message:JSON.stringify(t),n=t instanceof Error?t.stack:null,i={padding:"0.5rem",backgroundColor:"rgba(200,200,200, 0.5)"};return N.createElement(N.Fragment,null,N.createElement("h2",null,"Unexpected Application Error!"),N.createElement("h3",{style:{fontStyle:"italic"}},e),n?N.createElement("pre",{style:i},n):null,null)}const cN=N.createElement(uN,null);class dN extends N.Component{constructor(e){super(e),this.state={location:e.location,revalidation:e.revalidation,error:e.error}}static getDerivedStateFromError(e){return{error:e}}static getDerivedStateFromProps(e,n){return n.location!==e.location||n.revalidation!=="idle"&&e.revalidation==="idle"?{error:e.error,location:e.location,revalidation:e.revalidation}:{error:e.error!==void 0?e.error:n.error,location:n.location,revalidation:e.revalidation||n.revalidation}}componentDidCatch(e,n){console.error("React Router caught the following error during render",e,n)}render(){return this.state.error!==void 0?N.createElement(Pi.Provider,{value:this.props.routeContext},N.createElement(KI.Provider,{value:this.state.error,children:this.props.component})):this.props.children}}function hN(t){let{routeContext:e,match:n,children:r}=t,i=N.useContext(qg);return i&&i.static&&i.staticContext&&(n.route.errorElement||n.route.ErrorBoundary)&&(i.staticContext._deepestRenderedBoundaryId=n.route.id),N.createElement(Pi.Provider,{value:e},r)}function fN(t,e,n,r){var i;if(e===void 0&&(e=[]),n===void 0&&(n=null),r===void 0&&(r=null),t==null){var s;if(!n)return null;if(n.errors)t=n.matches;else if((s=r)!=null&&s.v7_partialHydration&&e.length===0&&!n.initialized&&n.matches.length>0)t=n.matches;else return null}let o=t,a=(i=n)==null?void 0:i.errors;if(a!=null){let h=o.findIndex(p=>p.route.id&&(a==null?void 0:a[p.route.id])!==void 0);h>=0||Ke(!1),o=o.slice(0,Math.min(o.length,h+1))}let u=!1,c=-1;if(n&&r&&r.v7_partialHydration)for(let h=0;h<o.length;h++){let p=o[h];if((p.route.HydrateFallback||p.route.hydrateFallbackElement)&&(c=h),p.route.id){let{loaderData:m,errors:y}=n,T=p.route.loader&&m[p.route.id]===void 0&&(!y||y[p.route.id]===void 0);if(p.route.lazy||T){u=!0,c>=0?o=o.slice(0,c+1):o=[o[0]];break}}}return o.reduceRight((h,p,m)=>{let y,T=!1,A=null,b=null;n&&(y=a&&p.route.id?a[p.route.id]:void 0,A=p.route.errorElement||cN,u&&(c<0&&m===0?(vN("route-fallback"),T=!0,b=null):c===m&&(T=!0,b=p.route.hydrateFallbackElement||null)));let I=e.concat(o.slice(0,m+1)),S=()=>{let k;return y?k=A:T?k=b:p.route.Component?k=N.createElement(p.route.Component,null):p.route.element?k=p.route.element:k=h,N.createElement(hN,{match:p,routeContext:{outlet:h,matches:I,isDataRoute:n!=null},children:k})};return n&&(p.route.ErrorBoundary||p.route.errorElement||m===0)?N.createElement(dN,{location:n.location,revalidation:n.revalidation,component:A,error:y,children:S(),routeContext:{outlet:null,matches:I,isDataRoute:!0}}):S()},null)}var YI=function(t){return t.UseBlocker="useBlocker",t.UseRevalidator="useRevalidator",t.UseNavigateStable="useNavigate",t}(YI||{}),XI=function(t){return t.UseBlocker="useBlocker",t.UseLoaderData="useLoaderData",t.UseActionData="useActionData",t.UseRouteError="useRouteError",t.UseNavigation="useNavigation",t.UseRouteLoaderData="useRouteLoaderData",t.UseMatches="useMatches",t.UseRevalidator="useRevalidator",t.UseNavigateStable="useNavigate",t.UseRouteId="useRouteId",t}(XI||{});function pN(t){let e=N.useContext(qg);return e||Ke(!1),e}function mN(t){let e=N.useContext(iN);return e||Ke(!1),e}function gN(t){let e=N.useContext(Pi);return e||Ke(!1),e}function JI(t){let e=gN(),n=e.matches[e.matches.length-1];return n.route.id||Ke(!1),n.route.id}function yN(){var t;let e=N.useContext(KI),n=mN(),r=JI();return e!==void 0?e:(t=n.errors)==null?void 0:t[r]}function _N(){let{router:t}=pN(YI.UseNavigateStable),e=JI(XI.UseNavigateStable),n=N.useRef(!1);return QI(()=>{n.current=!0}),N.useCallback(function(i,s){s===void 0&&(s={}),n.current&&(typeof i=="number"?t.navigate(i):t.navigate(i,vl({fromRouteId:e},s)))},[t,e])}const Gw={};function vN(t,e,n){Gw[t]||(Gw[t]=!0)}function wN(t,e){t==null||t.v7_startTransition,t==null||t.v7_relativeSplatPath}function dm(t){let{to:e,replace:n,state:r,relative:i}=t;Gl()||Ke(!1);let{future:s,static:o}=N.useContext(ql),{matches:a}=N.useContext(Pi),{pathname:u}=jo(),c=Zn(),h=qI(e,HI(a,s.v7_relativeSplatPath),u,i==="path"),p=JSON.stringify(h);return N.useEffect(()=>c(JSON.parse(p),{replace:n,state:r,relative:i}),[c,p,i,n,r]),null}function It(t){Ke(!1)}function EN(t){let{basename:e="/",children:n=null,location:r,navigationType:i=ri.Pop,navigator:s,static:o=!1,future:a}=t;Gl()&&Ke(!1);let u=e.replace(/^\/*/,"/"),c=N.useMemo(()=>({basename:u,navigator:s,static:o,future:vl({v7_relativeSplatPath:!1},a)}),[u,a,s,o]);typeof r=="string"&&(r=Lo(r));let{pathname:h="/",search:p="",hash:m="",state:y=null,key:T="default"}=r,A=N.useMemo(()=>{let b=$I(h,u);return b==null?null:{location:{pathname:b,search:p,hash:m,state:y,key:T},navigationType:i}},[u,h,p,m,y,T,i]);return A==null?null:N.createElement(ql.Provider,{value:c},N.createElement(eh.Provider,{children:n,value:A}))}function Kw(t){let{children:e,location:n}=t;return aN(hm(e),n)}new Promise(()=>{});function hm(t,e){e===void 0&&(e=[]);let n=[];return N.Children.forEach(t,(r,i)=>{if(!N.isValidElement(r))return;let s=[...e,i];if(r.type===N.Fragment){n.push.apply(n,hm(r.props.children,s));return}r.type!==It&&Ke(!1),!r.props.index||!r.props.children||Ke(!1);let o={id:r.props.id||s.join("-"),caseSensitive:r.props.caseSensitive,element:r.props.element,Component:r.props.Component,index:r.props.index,path:r.props.path,loader:r.props.loader,action:r.props.action,errorElement:r.props.errorElement,ErrorBoundary:r.props.ErrorBoundary,hasErrorBoundary:r.props.ErrorBoundary!=null||r.props.errorElement!=null,shouldRevalidate:r.props.shouldRevalidate,handle:r.props.handle,lazy:r.props.lazy};r.props.children&&(o.children=hm(r.props.children,s)),n.push(o)}),n}/**
 * React Router DOM v6.30.3
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */const TN="6";try{window.__reactRouterVersion=TN}catch{}const SN="startTransition",Qw=vR[SN];function IN(t){let{basename:e,children:n,future:r,window:i}=t,s=N.useRef();s.current==null&&(s.current=PP({window:i,v5Compat:!0}));let o=s.current,[a,u]=N.useState({action:o.action,location:o.location}),{v7_startTransition:c}=r||{},h=N.useCallback(p=>{c&&Qw?Qw(()=>u(p)):u(p)},[u,c]);return N.useLayoutEffect(()=>o.listen(h),[o,h]),N.useEffect(()=>wN(r),[r]),N.createElement(EN,{basename:e,children:n,location:a.location,navigationType:a.action,navigator:o,future:r})}var Yw;(function(t){t.UseScrollRestoration="useScrollRestoration",t.UseSubmit="useSubmit",t.UseSubmitFetcher="useSubmitFetcher",t.UseFetcher="useFetcher",t.useViewTransitionState="useViewTransitionState"})(Yw||(Yw={}));var Xw;(function(t){t.UseFetcher="useFetcher",t.UseFetchers="useFetchers",t.UseScrollRestoration="useScrollRestoration"})(Xw||(Xw={}));var Jw={};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ZI={NODE_ADMIN:!1,SDK_VERSION:"${JSCORE_VERSION}"};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const B=function(t,e){if(!t)throw Fo(e)},Fo=function(t){return new Error("Firebase Database ("+ZI.SDK_VERSION+") INTERNAL ASSERT FAILED: "+t)};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const eC=function(t){const e=[];let n=0;for(let r=0;r<t.length;r++){let i=t.charCodeAt(r);i<128?e[n++]=i:i<2048?(e[n++]=i>>6|192,e[n++]=i&63|128):(i&64512)===55296&&r+1<t.length&&(t.charCodeAt(r+1)&64512)===56320?(i=65536+((i&1023)<<10)+(t.charCodeAt(++r)&1023),e[n++]=i>>18|240,e[n++]=i>>12&63|128,e[n++]=i>>6&63|128,e[n++]=i&63|128):(e[n++]=i>>12|224,e[n++]=i>>6&63|128,e[n++]=i&63|128)}return e},CN=function(t){const e=[];let n=0,r=0;for(;n<t.length;){const i=t[n++];if(i<128)e[r++]=String.fromCharCode(i);else if(i>191&&i<224){const s=t[n++];e[r++]=String.fromCharCode((i&31)<<6|s&63)}else if(i>239&&i<365){const s=t[n++],o=t[n++],a=t[n++],u=((i&7)<<18|(s&63)<<12|(o&63)<<6|a&63)-65536;e[r++]=String.fromCharCode(55296+(u>>10)),e[r++]=String.fromCharCode(56320+(u&1023))}else{const s=t[n++],o=t[n++];e[r++]=String.fromCharCode((i&15)<<12|(s&63)<<6|o&63)}}return e.join("")},Gg={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(t,e){if(!Array.isArray(t))throw Error("encodeByteArray takes an array as a parameter");this.init_();const n=e?this.byteToCharMapWebSafe_:this.byteToCharMap_,r=[];for(let i=0;i<t.length;i+=3){const s=t[i],o=i+1<t.length,a=o?t[i+1]:0,u=i+2<t.length,c=u?t[i+2]:0,h=s>>2,p=(s&3)<<4|a>>4;let m=(a&15)<<2|c>>6,y=c&63;u||(y=64,o||(m=64)),r.push(n[h],n[p],n[m],n[y])}return r.join("")},encodeString(t,e){return this.HAS_NATIVE_SUPPORT&&!e?btoa(t):this.encodeByteArray(eC(t),e)},decodeString(t,e){return this.HAS_NATIVE_SUPPORT&&!e?atob(t):CN(this.decodeStringToByteArray(t,e))},decodeStringToByteArray(t,e){this.init_();const n=e?this.charToByteMapWebSafe_:this.charToByteMap_,r=[];for(let i=0;i<t.length;){const s=n[t.charAt(i++)],a=i<t.length?n[t.charAt(i)]:0;++i;const c=i<t.length?n[t.charAt(i)]:64;++i;const p=i<t.length?n[t.charAt(i)]:64;if(++i,s==null||a==null||c==null||p==null)throw new xN;const m=s<<2|a>>4;if(r.push(m),c!==64){const y=a<<4&240|c>>2;if(r.push(y),p!==64){const T=c<<6&192|p;r.push(T)}}}return r},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let t=0;t<this.ENCODED_VALS.length;t++)this.byteToCharMap_[t]=this.ENCODED_VALS.charAt(t),this.charToByteMap_[this.byteToCharMap_[t]]=t,this.byteToCharMapWebSafe_[t]=this.ENCODED_VALS_WEBSAFE.charAt(t),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[t]]=t,t>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(t)]=t,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(t)]=t)}}};class xN extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}}const tC=function(t){const e=eC(t);return Gg.encodeByteArray(e,!0)},td=function(t){return tC(t).replace(/\./g,"")},nd=function(t){try{return Gg.decodeString(t,!0)}catch(e){console.error("base64Decode failed: ",e)}return null};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function kN(t){return nC(void 0,t)}function nC(t,e){if(!(e instanceof Object))return e;switch(e.constructor){case Date:const n=e;return new Date(n.getTime());case Object:t===void 0&&(t={});break;case Array:t=[];break;default:return e}for(const n in e)!e.hasOwnProperty(n)||!AN(n)||(t[n]=nC(t[n],e[n]));return t}function AN(t){return t!=="__proto__"}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function RN(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const bN=()=>RN().__FIREBASE_DEFAULTS__,PN=()=>{if(typeof process>"u"||typeof Jw>"u")return;const t=Jw.__FIREBASE_DEFAULTS__;if(t)return JSON.parse(t)},NN=()=>{if(typeof document>"u")return;let t;try{t=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}const e=t&&nd(t[1]);return e&&JSON.parse(e)},th=()=>{try{return bN()||PN()||NN()}catch(t){console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${t}`);return}},rC=t=>{var e,n;return(n=(e=th())===null||e===void 0?void 0:e.emulatorHosts)===null||n===void 0?void 0:n[t]},iC=t=>{const e=rC(t);if(!e)return;const n=e.lastIndexOf(":");if(n<=0||n+1===e.length)throw new Error(`Invalid host ${e} with no separate hostname and port!`);const r=parseInt(e.substring(n+1),10);return e[0]==="["?[e.substring(1,n-1),r]:[e.substring(0,n),r]},sC=()=>{var t;return(t=th())===null||t===void 0?void 0:t.config},oC=t=>{var e;return(e=th())===null||e===void 0?void 0:e[`_${t}`]};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class nh{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((e,n)=>{this.resolve=e,this.reject=n})}wrapCallback(e){return(n,r)=>{n?this.reject(n):this.resolve(r),typeof e=="function"&&(this.promise.catch(()=>{}),e.length===1?e(n):e(n,r))}}}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function aC(t,e){if(t.uid)throw new Error('The "uid" field is no longer supported by mockUserToken. Please use "sub" instead for Firebase Auth User ID.');const n={alg:"none",type:"JWT"},r=e||"demo-project",i=t.iat||0,s=t.sub||t.user_id;if(!s)throw new Error("mockUserToken must contain 'sub' or 'user_id' field!");const o=Object.assign({iss:`https://securetoken.google.com/${r}`,aud:r,iat:i,exp:i+3600,auth_time:i,sub:s,user_id:s,firebase:{sign_in_provider:"custom",identities:{}}},t);return[td(JSON.stringify(n)),td(JSON.stringify(o)),""].join(".")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Nt(){return typeof navigator<"u"&&typeof navigator.userAgent=="string"?navigator.userAgent:""}function Kg(){return typeof window<"u"&&!!(window.cordova||window.phonegap||window.PhoneGap)&&/ios|iphone|ipod|ipad|android|blackberry|iemobile/i.test(Nt())}function DN(){var t;const e=(t=th())===null||t===void 0?void 0:t.forceEnvironment;if(e==="node")return!0;if(e==="browser")return!1;try{return Object.prototype.toString.call(global.process)==="[object process]"}catch{return!1}}function ON(){return typeof navigator<"u"&&navigator.userAgent==="Cloudflare-Workers"}function MN(){const t=typeof chrome=="object"?chrome.runtime:typeof browser=="object"?browser.runtime:void 0;return typeof t=="object"&&t.id!==void 0}function lC(){return typeof navigator=="object"&&navigator.product==="ReactNative"}function LN(){const t=Nt();return t.indexOf("MSIE ")>=0||t.indexOf("Trident/")>=0}function jN(){return ZI.NODE_ADMIN===!0}function FN(){return!DN()&&!!navigator.userAgent&&navigator.userAgent.includes("Safari")&&!navigator.userAgent.includes("Chrome")}function uC(){try{return typeof indexedDB=="object"}catch{return!1}}function cC(){return new Promise((t,e)=>{try{let n=!0;const r="validate-browser-context-for-indexeddb-analytics-module",i=self.indexedDB.open(r);i.onsuccess=()=>{i.result.close(),n||self.indexedDB.deleteDatabase(r),t(!0)},i.onupgradeneeded=()=>{n=!1},i.onerror=()=>{var s;e(((s=i.error)===null||s===void 0?void 0:s.message)||"")}}catch(n){e(n)}})}function VN(){return!(typeof navigator>"u"||!navigator.cookieEnabled)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const UN="FirebaseError";class er extends Error{constructor(e,n,r){super(n),this.code=e,this.customData=r,this.name=UN,Object.setPrototypeOf(this,er.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,Ss.prototype.create)}}class Ss{constructor(e,n,r){this.service=e,this.serviceName=n,this.errors=r}create(e,...n){const r=n[0]||{},i=`${this.service}/${e}`,s=this.errors[e],o=s?BN(s,r):"Error",a=`${this.serviceName}: ${o} (${i}).`;return new er(i,a,r)}}function BN(t,e){return t.replace(zN,(n,r)=>{const i=e[r];return i!=null?String(i):`<${r}?>`})}const zN=/\{\$([^}]+)}/g;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function wl(t){return JSON.parse(t)}function at(t){return JSON.stringify(t)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const dC=function(t){let e={},n={},r={},i="";try{const s=t.split(".");e=wl(nd(s[0])||""),n=wl(nd(s[1])||""),i=s[2],r=n.d||{},delete n.d}catch{}return{header:e,claims:n,data:r,signature:i}},WN=function(t){const e=dC(t),n=e.claims;return!!n&&typeof n=="object"&&n.hasOwnProperty("iat")},$N=function(t){const e=dC(t).claims;return typeof e=="object"&&e.admin===!0};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function tr(t,e){return Object.prototype.hasOwnProperty.call(t,e)}function To(t,e){if(Object.prototype.hasOwnProperty.call(t,e))return t[e]}function fm(t){for(const e in t)if(Object.prototype.hasOwnProperty.call(t,e))return!1;return!0}function rd(t,e,n){const r={};for(const i in t)Object.prototype.hasOwnProperty.call(t,i)&&(r[i]=e.call(n,t[i],i,t));return r}function id(t,e){if(t===e)return!0;const n=Object.keys(t),r=Object.keys(e);for(const i of n){if(!r.includes(i))return!1;const s=t[i],o=e[i];if(Zw(s)&&Zw(o)){if(!id(s,o))return!1}else if(s!==o)return!1}for(const i of r)if(!n.includes(i))return!1;return!0}function Zw(t){return t!==null&&typeof t=="object"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Vo(t){const e=[];for(const[n,r]of Object.entries(t))Array.isArray(r)?r.forEach(i=>{e.push(encodeURIComponent(n)+"="+encodeURIComponent(i))}):e.push(encodeURIComponent(n)+"="+encodeURIComponent(r));return e.length?"&"+e.join("&"):""}function ba(t){const e={};return t.replace(/^\?/,"").split("&").forEach(r=>{if(r){const[i,s]=r.split("=");e[decodeURIComponent(i)]=decodeURIComponent(s)}}),e}function Pa(t){const e=t.indexOf("?");if(!e)return"";const n=t.indexOf("#",e);return t.substring(e,n>0?n:void 0)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class HN{constructor(){this.chain_=[],this.buf_=[],this.W_=[],this.pad_=[],this.inbuf_=0,this.total_=0,this.blockSize=512/8,this.pad_[0]=128;for(let e=1;e<this.blockSize;++e)this.pad_[e]=0;this.reset()}reset(){this.chain_[0]=1732584193,this.chain_[1]=4023233417,this.chain_[2]=2562383102,this.chain_[3]=271733878,this.chain_[4]=3285377520,this.inbuf_=0,this.total_=0}compress_(e,n){n||(n=0);const r=this.W_;if(typeof e=="string")for(let p=0;p<16;p++)r[p]=e.charCodeAt(n)<<24|e.charCodeAt(n+1)<<16|e.charCodeAt(n+2)<<8|e.charCodeAt(n+3),n+=4;else for(let p=0;p<16;p++)r[p]=e[n]<<24|e[n+1]<<16|e[n+2]<<8|e[n+3],n+=4;for(let p=16;p<80;p++){const m=r[p-3]^r[p-8]^r[p-14]^r[p-16];r[p]=(m<<1|m>>>31)&4294967295}let i=this.chain_[0],s=this.chain_[1],o=this.chain_[2],a=this.chain_[3],u=this.chain_[4],c,h;for(let p=0;p<80;p++){p<40?p<20?(c=a^s&(o^a),h=1518500249):(c=s^o^a,h=1859775393):p<60?(c=s&o|a&(s|o),h=2400959708):(c=s^o^a,h=3395469782);const m=(i<<5|i>>>27)+c+u+h+r[p]&4294967295;u=a,a=o,o=(s<<30|s>>>2)&4294967295,s=i,i=m}this.chain_[0]=this.chain_[0]+i&4294967295,this.chain_[1]=this.chain_[1]+s&4294967295,this.chain_[2]=this.chain_[2]+o&4294967295,this.chain_[3]=this.chain_[3]+a&4294967295,this.chain_[4]=this.chain_[4]+u&4294967295}update(e,n){if(e==null)return;n===void 0&&(n=e.length);const r=n-this.blockSize;let i=0;const s=this.buf_;let o=this.inbuf_;for(;i<n;){if(o===0)for(;i<=r;)this.compress_(e,i),i+=this.blockSize;if(typeof e=="string"){for(;i<n;)if(s[o]=e.charCodeAt(i),++o,++i,o===this.blockSize){this.compress_(s),o=0;break}}else for(;i<n;)if(s[o]=e[i],++o,++i,o===this.blockSize){this.compress_(s),o=0;break}}this.inbuf_=o,this.total_+=n}digest(){const e=[];let n=this.total_*8;this.inbuf_<56?this.update(this.pad_,56-this.inbuf_):this.update(this.pad_,this.blockSize-(this.inbuf_-56));for(let i=this.blockSize-1;i>=56;i--)this.buf_[i]=n&255,n/=256;this.compress_(this.buf_);let r=0;for(let i=0;i<5;i++)for(let s=24;s>=0;s-=8)e[r]=this.chain_[i]>>s&255,++r;return e}}function qN(t,e){const n=new GN(t,e);return n.subscribe.bind(n)}class GN{constructor(e,n){this.observers=[],this.unsubscribes=[],this.observerCount=0,this.task=Promise.resolve(),this.finalized=!1,this.onNoObservers=n,this.task.then(()=>{e(this)}).catch(r=>{this.error(r)})}next(e){this.forEachObserver(n=>{n.next(e)})}error(e){this.forEachObserver(n=>{n.error(e)}),this.close(e)}complete(){this.forEachObserver(e=>{e.complete()}),this.close()}subscribe(e,n,r){let i;if(e===void 0&&n===void 0&&r===void 0)throw new Error("Missing Observer.");KN(e,["next","error","complete"])?i=e:i={next:e,error:n,complete:r},i.next===void 0&&(i.next=Bf),i.error===void 0&&(i.error=Bf),i.complete===void 0&&(i.complete=Bf);const s=this.unsubscribeOne.bind(this,this.observers.length);return this.finalized&&this.task.then(()=>{try{this.finalError?i.error(this.finalError):i.complete()}catch{}}),this.observers.push(i),s}unsubscribeOne(e){this.observers===void 0||this.observers[e]===void 0||(delete this.observers[e],this.observerCount-=1,this.observerCount===0&&this.onNoObservers!==void 0&&this.onNoObservers(this))}forEachObserver(e){if(!this.finalized)for(let n=0;n<this.observers.length;n++)this.sendOne(n,e)}sendOne(e,n){this.task.then(()=>{if(this.observers!==void 0&&this.observers[e]!==void 0)try{n(this.observers[e])}catch(r){typeof console<"u"&&console.error&&console.error(r)}})}close(e){this.finalized||(this.finalized=!0,e!==void 0&&(this.finalError=e),this.task.then(()=>{this.observers=void 0,this.onNoObservers=void 0}))}}function KN(t,e){if(typeof t!="object"||t===null)return!1;for(const n of e)if(n in t&&typeof t[n]=="function")return!0;return!1}function Bf(){}function Qg(t,e){return`${t} failed: ${e} argument `}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const QN=function(t){const e=[];let n=0;for(let r=0;r<t.length;r++){let i=t.charCodeAt(r);if(i>=55296&&i<=56319){const s=i-55296;r++,B(r<t.length,"Surrogate pair missing trail surrogate.");const o=t.charCodeAt(r)-56320;i=65536+(s<<10)+o}i<128?e[n++]=i:i<2048?(e[n++]=i>>6|192,e[n++]=i&63|128):i<65536?(e[n++]=i>>12|224,e[n++]=i>>6&63|128,e[n++]=i&63|128):(e[n++]=i>>18|240,e[n++]=i>>12&63|128,e[n++]=i>>6&63|128,e[n++]=i&63|128)}return e},rh=function(t){let e=0;for(let n=0;n<t.length;n++){const r=t.charCodeAt(n);r<128?e++:r<2048?e+=2:r>=55296&&r<=56319?(e+=4,n++):e+=3}return e};/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function pe(t){return t&&t._delegate?t._delegate:t}class wn{constructor(e,n,r){this.name=e,this.instanceFactory=n,this.type=r,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(e){return this.instantiationMode=e,this}setMultipleInstances(e){return this.multipleInstances=e,this}setServiceProps(e){return this.serviceProps=e,this}setInstanceCreatedCallback(e){return this.onInstanceCreated=e,this}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Wi="[DEFAULT]";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class YN{constructor(e,n){this.name=e,this.container=n,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(e){const n=this.normalizeInstanceIdentifier(e);if(!this.instancesDeferred.has(n)){const r=new nh;if(this.instancesDeferred.set(n,r),this.isInitialized(n)||this.shouldAutoInitialize())try{const i=this.getOrInitializeService({instanceIdentifier:n});i&&r.resolve(i)}catch{}}return this.instancesDeferred.get(n).promise}getImmediate(e){var n;const r=this.normalizeInstanceIdentifier(e==null?void 0:e.identifier),i=(n=e==null?void 0:e.optional)!==null&&n!==void 0?n:!1;if(this.isInitialized(r)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:r})}catch(s){if(i)return null;throw s}else{if(i)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(e){if(e.name!==this.name)throw Error(`Mismatching Component ${e.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=e,!!this.shouldAutoInitialize()){if(JN(e))try{this.getOrInitializeService({instanceIdentifier:Wi})}catch{}for(const[n,r]of this.instancesDeferred.entries()){const i=this.normalizeInstanceIdentifier(n);try{const s=this.getOrInitializeService({instanceIdentifier:i});r.resolve(s)}catch{}}}}clearInstance(e=Wi){this.instancesDeferred.delete(e),this.instancesOptions.delete(e),this.instances.delete(e)}async delete(){const e=Array.from(this.instances.values());await Promise.all([...e.filter(n=>"INTERNAL"in n).map(n=>n.INTERNAL.delete()),...e.filter(n=>"_delete"in n).map(n=>n._delete())])}isComponentSet(){return this.component!=null}isInitialized(e=Wi){return this.instances.has(e)}getOptions(e=Wi){return this.instancesOptions.get(e)||{}}initialize(e={}){const{options:n={}}=e,r=this.normalizeInstanceIdentifier(e.instanceIdentifier);if(this.isInitialized(r))throw Error(`${this.name}(${r}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);const i=this.getOrInitializeService({instanceIdentifier:r,options:n});for(const[s,o]of this.instancesDeferred.entries()){const a=this.normalizeInstanceIdentifier(s);r===a&&o.resolve(i)}return i}onInit(e,n){var r;const i=this.normalizeInstanceIdentifier(n),s=(r=this.onInitCallbacks.get(i))!==null&&r!==void 0?r:new Set;s.add(e),this.onInitCallbacks.set(i,s);const o=this.instances.get(i);return o&&e(o,i),()=>{s.delete(e)}}invokeOnInitCallbacks(e,n){const r=this.onInitCallbacks.get(n);if(r)for(const i of r)try{i(e,n)}catch{}}getOrInitializeService({instanceIdentifier:e,options:n={}}){let r=this.instances.get(e);if(!r&&this.component&&(r=this.component.instanceFactory(this.container,{instanceIdentifier:XN(e),options:n}),this.instances.set(e,r),this.instancesOptions.set(e,n),this.invokeOnInitCallbacks(r,e),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,e,r)}catch{}return r||null}normalizeInstanceIdentifier(e=Wi){return this.component?this.component.multipleInstances?e:Wi:e}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}}function XN(t){return t===Wi?void 0:t}function JN(t){return t.instantiationMode==="EAGER"}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ZN{constructor(e){this.name=e,this.providers=new Map}addComponent(e){const n=this.getProvider(e.name);if(n.isComponentSet())throw new Error(`Component ${e.name} has already been registered with ${this.name}`);n.setComponent(e)}addOrOverwriteComponent(e){this.getProvider(e.name).isComponentSet()&&this.providers.delete(e.name),this.addComponent(e)}getProvider(e){if(this.providers.has(e))return this.providers.get(e);const n=new YN(e,this);return this.providers.set(e,n),n}getProviders(){return Array.from(this.providers.values())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var ae;(function(t){t[t.DEBUG=0]="DEBUG",t[t.VERBOSE=1]="VERBOSE",t[t.INFO=2]="INFO",t[t.WARN=3]="WARN",t[t.ERROR=4]="ERROR",t[t.SILENT=5]="SILENT"})(ae||(ae={}));const eD={debug:ae.DEBUG,verbose:ae.VERBOSE,info:ae.INFO,warn:ae.WARN,error:ae.ERROR,silent:ae.SILENT},tD=ae.INFO,nD={[ae.DEBUG]:"log",[ae.VERBOSE]:"log",[ae.INFO]:"info",[ae.WARN]:"warn",[ae.ERROR]:"error"},rD=(t,e,...n)=>{if(e<t.logLevel)return;const r=new Date().toISOString(),i=nD[e];if(i)console[i](`[${r}]  ${t.name}:`,...n);else throw new Error(`Attempted to log a message with an invalid logType (value: ${e})`)};class ih{constructor(e){this.name=e,this._logLevel=tD,this._logHandler=rD,this._userLogHandler=null}get logLevel(){return this._logLevel}set logLevel(e){if(!(e in ae))throw new TypeError(`Invalid value "${e}" assigned to \`logLevel\``);this._logLevel=e}setLogLevel(e){this._logLevel=typeof e=="string"?eD[e]:e}get logHandler(){return this._logHandler}set logHandler(e){if(typeof e!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=e}get userLogHandler(){return this._userLogHandler}set userLogHandler(e){this._userLogHandler=e}debug(...e){this._userLogHandler&&this._userLogHandler(this,ae.DEBUG,...e),this._logHandler(this,ae.DEBUG,...e)}log(...e){this._userLogHandler&&this._userLogHandler(this,ae.VERBOSE,...e),this._logHandler(this,ae.VERBOSE,...e)}info(...e){this._userLogHandler&&this._userLogHandler(this,ae.INFO,...e),this._logHandler(this,ae.INFO,...e)}warn(...e){this._userLogHandler&&this._userLogHandler(this,ae.WARN,...e),this._logHandler(this,ae.WARN,...e)}error(...e){this._userLogHandler&&this._userLogHandler(this,ae.ERROR,...e),this._logHandler(this,ae.ERROR,...e)}}const iD=(t,e)=>e.some(n=>t instanceof n);let eE,tE;function sD(){return eE||(eE=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function oD(){return tE||(tE=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}const hC=new WeakMap,pm=new WeakMap,fC=new WeakMap,zf=new WeakMap,Yg=new WeakMap;function aD(t){const e=new Promise((n,r)=>{const i=()=>{t.removeEventListener("success",s),t.removeEventListener("error",o)},s=()=>{n(wr(t.result)),i()},o=()=>{r(t.error),i()};t.addEventListener("success",s),t.addEventListener("error",o)});return e.then(n=>{n instanceof IDBCursor&&hC.set(n,t)}).catch(()=>{}),Yg.set(e,t),e}function lD(t){if(pm.has(t))return;const e=new Promise((n,r)=>{const i=()=>{t.removeEventListener("complete",s),t.removeEventListener("error",o),t.removeEventListener("abort",o)},s=()=>{n(),i()},o=()=>{r(t.error||new DOMException("AbortError","AbortError")),i()};t.addEventListener("complete",s),t.addEventListener("error",o),t.addEventListener("abort",o)});pm.set(t,e)}let mm={get(t,e,n){if(t instanceof IDBTransaction){if(e==="done")return pm.get(t);if(e==="objectStoreNames")return t.objectStoreNames||fC.get(t);if(e==="store")return n.objectStoreNames[1]?void 0:n.objectStore(n.objectStoreNames[0])}return wr(t[e])},set(t,e,n){return t[e]=n,!0},has(t,e){return t instanceof IDBTransaction&&(e==="done"||e==="store")?!0:e in t}};function uD(t){mm=t(mm)}function cD(t){return t===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(e,...n){const r=t.call(Wf(this),e,...n);return fC.set(r,e.sort?e.sort():[e]),wr(r)}:oD().includes(t)?function(...e){return t.apply(Wf(this),e),wr(hC.get(this))}:function(...e){return wr(t.apply(Wf(this),e))}}function dD(t){return typeof t=="function"?cD(t):(t instanceof IDBTransaction&&lD(t),iD(t,sD())?new Proxy(t,mm):t)}function wr(t){if(t instanceof IDBRequest)return aD(t);if(zf.has(t))return zf.get(t);const e=dD(t);return e!==t&&(zf.set(t,e),Yg.set(e,t)),e}const Wf=t=>Yg.get(t);function sh(t,e,{blocked:n,upgrade:r,blocking:i,terminated:s}={}){const o=indexedDB.open(t,e),a=wr(o);return r&&o.addEventListener("upgradeneeded",u=>{r(wr(o.result),u.oldVersion,u.newVersion,wr(o.transaction),u)}),n&&o.addEventListener("blocked",u=>n(u.oldVersion,u.newVersion,u)),a.then(u=>{s&&u.addEventListener("close",()=>s()),i&&u.addEventListener("versionchange",c=>i(c.oldVersion,c.newVersion,c))}).catch(()=>{}),a}function $f(t,{blocked:e}={}){const n=indexedDB.deleteDatabase(t);return e&&n.addEventListener("blocked",r=>e(r.oldVersion,r)),wr(n).then(()=>{})}const hD=["get","getKey","getAll","getAllKeys","count"],fD=["put","add","delete","clear"],Hf=new Map;function nE(t,e){if(!(t instanceof IDBDatabase&&!(e in t)&&typeof e=="string"))return;if(Hf.get(e))return Hf.get(e);const n=e.replace(/FromIndex$/,""),r=e!==n,i=fD.includes(n);if(!(n in(r?IDBIndex:IDBObjectStore).prototype)||!(i||hD.includes(n)))return;const s=async function(o,...a){const u=this.transaction(o,i?"readwrite":"readonly");let c=u.store;return r&&(c=c.index(a.shift())),(await Promise.all([c[n](...a),i&&u.done]))[0]};return Hf.set(e,s),s}uD(t=>({...t,get:(e,n,r)=>nE(e,n)||t.get(e,n,r),has:(e,n)=>!!nE(e,n)||t.has(e,n)}));/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class pD{constructor(e){this.container=e}getPlatformInfoString(){return this.container.getProviders().map(n=>{if(mD(n)){const r=n.getImmediate();return`${r.library}/${r.version}`}else return null}).filter(n=>n).join(" ")}}function mD(t){const e=t.getComponent();return(e==null?void 0:e.type)==="VERSION"}const gm="@firebase/app",rE="0.10.13";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ar=new ih("@firebase/app"),gD="@firebase/app-compat",yD="@firebase/analytics-compat",_D="@firebase/analytics",vD="@firebase/app-check-compat",wD="@firebase/app-check",ED="@firebase/auth",TD="@firebase/auth-compat",SD="@firebase/database",ID="@firebase/data-connect",CD="@firebase/database-compat",xD="@firebase/functions",kD="@firebase/functions-compat",AD="@firebase/installations",RD="@firebase/installations-compat",bD="@firebase/messaging",PD="@firebase/messaging-compat",ND="@firebase/performance",DD="@firebase/performance-compat",OD="@firebase/remote-config",MD="@firebase/remote-config-compat",LD="@firebase/storage",jD="@firebase/storage-compat",FD="@firebase/firestore",VD="@firebase/vertexai-preview",UD="@firebase/firestore-compat",BD="firebase",zD="10.14.1";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ym="[DEFAULT]",WD={[gm]:"fire-core",[gD]:"fire-core-compat",[_D]:"fire-analytics",[yD]:"fire-analytics-compat",[wD]:"fire-app-check",[vD]:"fire-app-check-compat",[ED]:"fire-auth",[TD]:"fire-auth-compat",[SD]:"fire-rtdb",[ID]:"fire-data-connect",[CD]:"fire-rtdb-compat",[xD]:"fire-fn",[kD]:"fire-fn-compat",[AD]:"fire-iid",[RD]:"fire-iid-compat",[bD]:"fire-fcm",[PD]:"fire-fcm-compat",[ND]:"fire-perf",[DD]:"fire-perf-compat",[OD]:"fire-rc",[MD]:"fire-rc-compat",[LD]:"fire-gcs",[jD]:"fire-gcs-compat",[FD]:"fire-fst",[UD]:"fire-fst-compat",[VD]:"fire-vertex","fire-js":"fire-js",[BD]:"fire-js-all"};/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const sd=new Map,$D=new Map,_m=new Map;function iE(t,e){try{t.container.addComponent(e)}catch(n){Ar.debug(`Component ${e.name} failed to register with FirebaseApp ${t.name}`,n)}}function Ln(t){const e=t.name;if(_m.has(e))return Ar.debug(`There were multiple attempts to register component ${e}.`),!1;_m.set(e,t);for(const n of sd.values())iE(n,t);for(const n of $D.values())iE(n,t);return!0}function Is(t,e){const n=t.container.getProvider("heartbeat").getImmediate({optional:!0});return n&&n.triggerHeartbeat(),t.container.getProvider(e)}function Wn(t){return t.settings!==void 0}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const HD={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different options or config","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},mi=new Ss("app","Firebase",HD);/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class qD{constructor(e,n,r){this._isDeleted=!1,this._options=Object.assign({},e),this._config=Object.assign({},n),this._name=n.name,this._automaticDataCollectionEnabled=n.automaticDataCollectionEnabled,this._container=r,this.container.addComponent(new wn("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(e){this.checkDestroyed(),this._automaticDataCollectionEnabled=e}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(e){this._isDeleted=e}checkDestroyed(){if(this.isDeleted)throw mi.create("app-deleted",{appName:this._name})}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Cs=zD;function pC(t,e={}){let n=t;typeof e!="object"&&(e={name:e});const r=Object.assign({name:ym,automaticDataCollectionEnabled:!1},e),i=r.name;if(typeof i!="string"||!i)throw mi.create("bad-app-name",{appName:String(i)});if(n||(n=sC()),!n)throw mi.create("no-options");const s=sd.get(i);if(s){if(id(n,s.options)&&id(r,s.config))return s;throw mi.create("duplicate-app",{appName:i})}const o=new ZN(i);for(const u of _m.values())o.addComponent(u);const a=new qD(n,r,o);return sd.set(i,a),a}function oh(t=ym){const e=sd.get(t);if(!e&&t===ym&&sC())return pC();if(!e)throw mi.create("no-app",{appName:t});return e}function Qt(t,e,n){var r;let i=(r=WD[t])!==null&&r!==void 0?r:t;n&&(i+=`-${n}`);const s=i.match(/\s|\//),o=e.match(/\s|\//);if(s||o){const a=[`Unable to register library "${i}" with version "${e}":`];s&&a.push(`library name "${i}" contains illegal characters (whitespace or "/")`),s&&o&&a.push("and"),o&&a.push(`version name "${e}" contains illegal characters (whitespace or "/")`),Ar.warn(a.join(" "));return}Ln(new wn(`${i}-version`,()=>({library:i,version:e}),"VERSION"))}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const GD="firebase-heartbeat-database",KD=1,El="firebase-heartbeat-store";let qf=null;function mC(){return qf||(qf=sh(GD,KD,{upgrade:(t,e)=>{switch(e){case 0:try{t.createObjectStore(El)}catch(n){console.warn(n)}}}}).catch(t=>{throw mi.create("idb-open",{originalErrorMessage:t.message})})),qf}async function QD(t){try{const n=(await mC()).transaction(El),r=await n.objectStore(El).get(gC(t));return await n.done,r}catch(e){if(e instanceof er)Ar.warn(e.message);else{const n=mi.create("idb-get",{originalErrorMessage:e==null?void 0:e.message});Ar.warn(n.message)}}}async function sE(t,e){try{const r=(await mC()).transaction(El,"readwrite");await r.objectStore(El).put(e,gC(t)),await r.done}catch(n){if(n instanceof er)Ar.warn(n.message);else{const r=mi.create("idb-set",{originalErrorMessage:n==null?void 0:n.message});Ar.warn(r.message)}}}function gC(t){return`${t.name}!${t.options.appId}`}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const YD=1024,XD=30*24*60*60*1e3;class JD{constructor(e){this.container=e,this._heartbeatsCache=null;const n=this.container.getProvider("app").getImmediate();this._storage=new eO(n),this._heartbeatsCachePromise=this._storage.read().then(r=>(this._heartbeatsCache=r,r))}async triggerHeartbeat(){var e,n;try{const i=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),s=oE();return((e=this._heartbeatsCache)===null||e===void 0?void 0:e.heartbeats)==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,((n=this._heartbeatsCache)===null||n===void 0?void 0:n.heartbeats)==null)||this._heartbeatsCache.lastSentHeartbeatDate===s||this._heartbeatsCache.heartbeats.some(o=>o.date===s)?void 0:(this._heartbeatsCache.heartbeats.push({date:s,agent:i}),this._heartbeatsCache.heartbeats=this._heartbeatsCache.heartbeats.filter(o=>{const a=new Date(o.date).valueOf();return Date.now()-a<=XD}),this._storage.overwrite(this._heartbeatsCache))}catch(r){Ar.warn(r)}}async getHeartbeatsHeader(){var e;try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,((e=this._heartbeatsCache)===null||e===void 0?void 0:e.heartbeats)==null||this._heartbeatsCache.heartbeats.length===0)return"";const n=oE(),{heartbeatsToSend:r,unsentEntries:i}=ZD(this._heartbeatsCache.heartbeats),s=td(JSON.stringify({version:2,heartbeats:r}));return this._heartbeatsCache.lastSentHeartbeatDate=n,i.length>0?(this._heartbeatsCache.heartbeats=i,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),s}catch(n){return Ar.warn(n),""}}}function oE(){return new Date().toISOString().substring(0,10)}function ZD(t,e=YD){const n=[];let r=t.slice();for(const i of t){const s=n.find(o=>o.agent===i.agent);if(s){if(s.dates.push(i.date),aE(n)>e){s.dates.pop();break}}else if(n.push({agent:i.agent,dates:[i.date]}),aE(n)>e){n.pop();break}r=r.slice(1)}return{heartbeatsToSend:n,unsentEntries:r}}class eO{constructor(e){this.app=e,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return uC()?cC().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){const n=await QD(this.app);return n!=null&&n.heartbeats?n:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(e){var n;if(await this._canUseIndexedDBPromise){const i=await this.read();return sE(this.app,{lastSentHeartbeatDate:(n=e.lastSentHeartbeatDate)!==null&&n!==void 0?n:i.lastSentHeartbeatDate,heartbeats:e.heartbeats})}else return}async add(e){var n;if(await this._canUseIndexedDBPromise){const i=await this.read();return sE(this.app,{lastSentHeartbeatDate:(n=e.lastSentHeartbeatDate)!==null&&n!==void 0?n:i.lastSentHeartbeatDate,heartbeats:[...i.heartbeats,...e.heartbeats]})}else return}}function aE(t){return td(JSON.stringify({version:2,heartbeats:t})).length}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function tO(t){Ln(new wn("platform-logger",e=>new pD(e),"PRIVATE")),Ln(new wn("heartbeat",e=>new JD(e),"PRIVATE")),Qt(gm,rE,t),Qt(gm,rE,"esm2017"),Qt("fire-js","")}tO("");function Xg(t,e){var n={};for(var r in t)Object.prototype.hasOwnProperty.call(t,r)&&e.indexOf(r)<0&&(n[r]=t[r]);if(t!=null&&typeof Object.getOwnPropertySymbols=="function")for(var i=0,r=Object.getOwnPropertySymbols(t);i<r.length;i++)e.indexOf(r[i])<0&&Object.prototype.propertyIsEnumerable.call(t,r[i])&&(n[r[i]]=t[r[i]]);return n}function yC(){return{"dependent-sdk-initialized-before-auth":"Another Firebase SDK was initialized and is trying to use Auth before Auth is initialized. Please be sure to call `initializeAuth` or `getAuth` before starting any other Firebase SDK."}}const nO=yC,_C=new Ss("auth","Firebase",yC());/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const od=new ih("@firebase/auth");function rO(t,...e){od.logLevel<=ae.WARN&&od.warn(`Auth (${Cs}): ${t}`,...e)}function wc(t,...e){od.logLevel<=ae.ERROR&&od.error(`Auth (${Cs}): ${t}`,...e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function jn(t,...e){throw Jg(t,...e)}function qn(t,...e){return Jg(t,...e)}function vC(t,e,n){const r=Object.assign(Object.assign({},nO()),{[e]:n});return new Ss("auth","Firebase",r).create(e,{appName:t.name})}function Er(t){return vC(t,"operation-not-supported-in-this-environment","Operations that alter the current user are not supported in conjunction with FirebaseServerApp")}function Jg(t,...e){if(typeof t!="string"){const n=e[0],r=[...e.slice(1)];return r[0]&&(r[0].appName=t.name),t._errorFactory.create(n,...r)}return _C.create(t,...e)}function Q(t,e,...n){if(!t)throw Jg(e,...n)}function mr(t){const e="INTERNAL ASSERTION FAILED: "+t;throw wc(e),new Error(e)}function Rr(t,e){t||mr(e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vm(){var t;return typeof self<"u"&&((t=self.location)===null||t===void 0?void 0:t.href)||""}function iO(){return lE()==="http:"||lE()==="https:"}function lE(){var t;return typeof self<"u"&&((t=self.location)===null||t===void 0?void 0:t.protocol)||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function sO(){return typeof navigator<"u"&&navigator&&"onLine"in navigator&&typeof navigator.onLine=="boolean"&&(iO()||MN()||"connection"in navigator)?navigator.onLine:!0}function oO(){if(typeof navigator>"u")return null;const t=navigator;return t.languages&&t.languages[0]||t.language||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Kl{constructor(e,n){this.shortDelay=e,this.longDelay=n,Rr(n>e,"Short delay should be less than long delay!"),this.isMobile=Kg()||lC()}get(){return sO()?this.isMobile?this.longDelay:this.shortDelay:Math.min(5e3,this.shortDelay)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Zg(t,e){Rr(t.emulator,"Emulator should always be set here");const{url:n}=t.emulator;return e?`${n}${e.startsWith("/")?e.slice(1):e}`:n}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class wC{static initialize(e,n,r){this.fetchImpl=e,n&&(this.headersImpl=n),r&&(this.responseImpl=r)}static fetch(){if(this.fetchImpl)return this.fetchImpl;if(typeof self<"u"&&"fetch"in self)return self.fetch;if(typeof globalThis<"u"&&globalThis.fetch)return globalThis.fetch;if(typeof fetch<"u")return fetch;mr("Could not find fetch implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static headers(){if(this.headersImpl)return this.headersImpl;if(typeof self<"u"&&"Headers"in self)return self.Headers;if(typeof globalThis<"u"&&globalThis.Headers)return globalThis.Headers;if(typeof Headers<"u")return Headers;mr("Could not find Headers implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static response(){if(this.responseImpl)return this.responseImpl;if(typeof self<"u"&&"Response"in self)return self.Response;if(typeof globalThis<"u"&&globalThis.Response)return globalThis.Response;if(typeof Response<"u")return Response;mr("Could not find Response implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const aO={CREDENTIAL_MISMATCH:"custom-token-mismatch",MISSING_CUSTOM_TOKEN:"internal-error",INVALID_IDENTIFIER:"invalid-email",MISSING_CONTINUE_URI:"internal-error",INVALID_PASSWORD:"wrong-password",MISSING_PASSWORD:"missing-password",INVALID_LOGIN_CREDENTIALS:"invalid-credential",EMAIL_EXISTS:"email-already-in-use",PASSWORD_LOGIN_DISABLED:"operation-not-allowed",INVALID_IDP_RESPONSE:"invalid-credential",INVALID_PENDING_TOKEN:"invalid-credential",FEDERATED_USER_ID_ALREADY_LINKED:"credential-already-in-use",MISSING_REQ_TYPE:"internal-error",EMAIL_NOT_FOUND:"user-not-found",RESET_PASSWORD_EXCEED_LIMIT:"too-many-requests",EXPIRED_OOB_CODE:"expired-action-code",INVALID_OOB_CODE:"invalid-action-code",MISSING_OOB_CODE:"internal-error",CREDENTIAL_TOO_OLD_LOGIN_AGAIN:"requires-recent-login",INVALID_ID_TOKEN:"invalid-user-token",TOKEN_EXPIRED:"user-token-expired",USER_NOT_FOUND:"user-token-expired",TOO_MANY_ATTEMPTS_TRY_LATER:"too-many-requests",PASSWORD_DOES_NOT_MEET_REQUIREMENTS:"password-does-not-meet-requirements",INVALID_CODE:"invalid-verification-code",INVALID_SESSION_INFO:"invalid-verification-id",INVALID_TEMPORARY_PROOF:"invalid-credential",MISSING_SESSION_INFO:"missing-verification-id",SESSION_EXPIRED:"code-expired",MISSING_ANDROID_PACKAGE_NAME:"missing-android-pkg-name",UNAUTHORIZED_DOMAIN:"unauthorized-continue-uri",INVALID_OAUTH_CLIENT_ID:"invalid-oauth-client-id",ADMIN_ONLY_OPERATION:"admin-restricted-operation",INVALID_MFA_PENDING_CREDENTIAL:"invalid-multi-factor-session",MFA_ENROLLMENT_NOT_FOUND:"multi-factor-info-not-found",MISSING_MFA_ENROLLMENT_ID:"missing-multi-factor-info",MISSING_MFA_PENDING_CREDENTIAL:"missing-multi-factor-session",SECOND_FACTOR_EXISTS:"second-factor-already-in-use",SECOND_FACTOR_LIMIT_EXCEEDED:"maximum-second-factor-count-exceeded",BLOCKING_FUNCTION_ERROR_RESPONSE:"internal-error",RECAPTCHA_NOT_ENABLED:"recaptcha-not-enabled",MISSING_RECAPTCHA_TOKEN:"missing-recaptcha-token",INVALID_RECAPTCHA_TOKEN:"invalid-recaptcha-token",INVALID_RECAPTCHA_ACTION:"invalid-recaptcha-action",MISSING_CLIENT_TYPE:"missing-client-type",MISSING_RECAPTCHA_VERSION:"missing-recaptcha-version",INVALID_RECAPTCHA_VERSION:"invalid-recaptcha-version",INVALID_REQ_TYPE:"invalid-req-type"};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const lO=new Kl(3e4,6e4);function Lr(t,e){return t.tenantId&&!e.tenantId?Object.assign(Object.assign({},e),{tenantId:t.tenantId}):e}async function nr(t,e,n,r,i={}){return EC(t,i,async()=>{let s={},o={};r&&(e==="GET"?o=r:s={body:JSON.stringify(r)});const a=Vo(Object.assign({key:t.config.apiKey},o)).slice(1),u=await t._getAdditionalHeaders();u["Content-Type"]="application/json",t.languageCode&&(u["X-Firebase-Locale"]=t.languageCode);const c=Object.assign({method:e,headers:u},s);return ON()||(c.referrerPolicy="no-referrer"),wC.fetch()(TC(t,t.config.apiHost,n,a),c)})}async function EC(t,e,n){t._canInitEmulator=!1;const r=Object.assign(Object.assign({},aO),e);try{const i=new cO(t),s=await Promise.race([n(),i.promise]);i.clearNetworkTimeout();const o=await s.json();if("needConfirmation"in o)throw Gu(t,"account-exists-with-different-credential",o);if(s.ok&&!("errorMessage"in o))return o;{const a=s.ok?o.errorMessage:o.error.message,[u,c]=a.split(" : ");if(u==="FEDERATED_USER_ID_ALREADY_LINKED")throw Gu(t,"credential-already-in-use",o);if(u==="EMAIL_EXISTS")throw Gu(t,"email-already-in-use",o);if(u==="USER_DISABLED")throw Gu(t,"user-disabled",o);const h=r[u]||u.toLowerCase().replace(/[_\s]+/g,"-");if(c)throw vC(t,h,c);jn(t,h)}}catch(i){if(i instanceof er)throw i;jn(t,"network-request-failed",{message:String(i)})}}async function Ql(t,e,n,r,i={}){const s=await nr(t,e,n,r,i);return"mfaPendingCredential"in s&&jn(t,"multi-factor-auth-required",{_serverResponse:s}),s}function TC(t,e,n,r){const i=`${e}${n}?${r}`;return t.config.emulator?Zg(t.config,i):`${t.config.apiScheme}://${i}`}function uO(t){switch(t){case"ENFORCE":return"ENFORCE";case"AUDIT":return"AUDIT";case"OFF":return"OFF";default:return"ENFORCEMENT_STATE_UNSPECIFIED"}}class cO{constructor(e){this.auth=e,this.timer=null,this.promise=new Promise((n,r)=>{this.timer=setTimeout(()=>r(qn(this.auth,"network-request-failed")),lO.get())})}clearNetworkTimeout(){clearTimeout(this.timer)}}function Gu(t,e,n){const r={appName:t.name};n.email&&(r.email=n.email),n.phoneNumber&&(r.phoneNumber=n.phoneNumber);const i=qn(t,e,r);return i.customData._tokenResponse=n,i}function uE(t){return t!==void 0&&t.enterprise!==void 0}class dO{constructor(e){if(this.siteKey="",this.recaptchaEnforcementState=[],e.recaptchaKey===void 0)throw new Error("recaptchaKey undefined");this.siteKey=e.recaptchaKey.split("/")[3],this.recaptchaEnforcementState=e.recaptchaEnforcementState}getProviderEnforcementState(e){if(!this.recaptchaEnforcementState||this.recaptchaEnforcementState.length===0)return null;for(const n of this.recaptchaEnforcementState)if(n.provider&&n.provider===e)return uO(n.enforcementState);return null}isProviderEnabled(e){return this.getProviderEnforcementState(e)==="ENFORCE"||this.getProviderEnforcementState(e)==="AUDIT"}}async function hO(t,e){return nr(t,"GET","/v2/recaptchaConfig",Lr(t,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function fO(t,e){return nr(t,"POST","/v1/accounts:delete",e)}async function SC(t,e){return nr(t,"POST","/v1/accounts:lookup",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ha(t){if(t)try{const e=new Date(Number(t));if(!isNaN(e.getTime()))return e.toUTCString()}catch{}}async function pO(t,e=!1){const n=pe(t),r=await n.getIdToken(e),i=ey(r);Q(i&&i.exp&&i.auth_time&&i.iat,n.auth,"internal-error");const s=typeof i.firebase=="object"?i.firebase:void 0,o=s==null?void 0:s.sign_in_provider;return{claims:i,token:r,authTime:Ha(Gf(i.auth_time)),issuedAtTime:Ha(Gf(i.iat)),expirationTime:Ha(Gf(i.exp)),signInProvider:o||null,signInSecondFactor:(s==null?void 0:s.sign_in_second_factor)||null}}function Gf(t){return Number(t)*1e3}function ey(t){const[e,n,r]=t.split(".");if(e===void 0||n===void 0||r===void 0)return wc("JWT malformed, contained fewer than 3 sections"),null;try{const i=nd(n);return i?JSON.parse(i):(wc("Failed to decode base64 JWT payload"),null)}catch(i){return wc("Caught error parsing JWT payload as JSON",i==null?void 0:i.toString()),null}}function cE(t){const e=ey(t);return Q(e,"internal-error"),Q(typeof e.exp<"u","internal-error"),Q(typeof e.iat<"u","internal-error"),Number(e.exp)-Number(e.iat)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function So(t,e,n=!1){if(n)return e;try{return await e}catch(r){throw r instanceof er&&mO(r)&&t.auth.currentUser===t&&await t.auth.signOut(),r}}function mO({code:t}){return t==="auth/user-disabled"||t==="auth/user-token-expired"}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gO{constructor(e){this.user=e,this.isRunning=!1,this.timerId=null,this.errorBackoff=3e4}_start(){this.isRunning||(this.isRunning=!0,this.schedule())}_stop(){this.isRunning&&(this.isRunning=!1,this.timerId!==null&&clearTimeout(this.timerId))}getInterval(e){var n;if(e){const r=this.errorBackoff;return this.errorBackoff=Math.min(this.errorBackoff*2,96e4),r}else{this.errorBackoff=3e4;const i=((n=this.user.stsTokenManager.expirationTime)!==null&&n!==void 0?n:0)-Date.now()-3e5;return Math.max(0,i)}}schedule(e=!1){if(!this.isRunning)return;const n=this.getInterval(e);this.timerId=setTimeout(async()=>{await this.iteration()},n)}async iteration(){try{await this.user.getIdToken(!0)}catch(e){(e==null?void 0:e.code)==="auth/network-request-failed"&&this.schedule(!0);return}this.schedule()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class wm{constructor(e,n){this.createdAt=e,this.lastLoginAt=n,this._initializeTime()}_initializeTime(){this.lastSignInTime=Ha(this.lastLoginAt),this.creationTime=Ha(this.createdAt)}_copy(e){this.createdAt=e.createdAt,this.lastLoginAt=e.lastLoginAt,this._initializeTime()}toJSON(){return{createdAt:this.createdAt,lastLoginAt:this.lastLoginAt}}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ad(t){var e;const n=t.auth,r=await t.getIdToken(),i=await So(t,SC(n,{idToken:r}));Q(i==null?void 0:i.users.length,n,"internal-error");const s=i.users[0];t._notifyReloadListener(s);const o=!((e=s.providerUserInfo)===null||e===void 0)&&e.length?IC(s.providerUserInfo):[],a=_O(t.providerData,o),u=t.isAnonymous,c=!(t.email&&s.passwordHash)&&!(a!=null&&a.length),h=u?c:!1,p={uid:s.localId,displayName:s.displayName||null,photoURL:s.photoUrl||null,email:s.email||null,emailVerified:s.emailVerified||!1,phoneNumber:s.phoneNumber||null,tenantId:s.tenantId||null,providerData:a,metadata:new wm(s.createdAt,s.lastLoginAt),isAnonymous:h};Object.assign(t,p)}async function yO(t){const e=pe(t);await ad(e),await e.auth._persistUserIfCurrent(e),e.auth._notifyListenersIfCurrent(e)}function _O(t,e){return[...t.filter(r=>!e.some(i=>i.providerId===r.providerId)),...e]}function IC(t){return t.map(e=>{var{providerId:n}=e,r=Xg(e,["providerId"]);return{providerId:n,uid:r.rawId||"",displayName:r.displayName||null,email:r.email||null,phoneNumber:r.phoneNumber||null,photoURL:r.photoUrl||null}})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function vO(t,e){const n=await EC(t,{},async()=>{const r=Vo({grant_type:"refresh_token",refresh_token:e}).slice(1),{tokenApiHost:i,apiKey:s}=t.config,o=TC(t,i,"/v1/token",`key=${s}`),a=await t._getAdditionalHeaders();return a["Content-Type"]="application/x-www-form-urlencoded",wC.fetch()(o,{method:"POST",headers:a,body:r})});return{accessToken:n.access_token,expiresIn:n.expires_in,refreshToken:n.refresh_token}}async function wO(t,e){return nr(t,"POST","/v2/accounts:revokeToken",Lr(t,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class lo{constructor(){this.refreshToken=null,this.accessToken=null,this.expirationTime=null}get isExpired(){return!this.expirationTime||Date.now()>this.expirationTime-3e4}updateFromServerResponse(e){Q(e.idToken,"internal-error"),Q(typeof e.idToken<"u","internal-error"),Q(typeof e.refreshToken<"u","internal-error");const n="expiresIn"in e&&typeof e.expiresIn<"u"?Number(e.expiresIn):cE(e.idToken);this.updateTokensAndExpiration(e.idToken,e.refreshToken,n)}updateFromIdToken(e){Q(e.length!==0,"internal-error");const n=cE(e);this.updateTokensAndExpiration(e,null,n)}async getToken(e,n=!1){return!n&&this.accessToken&&!this.isExpired?this.accessToken:(Q(this.refreshToken,e,"user-token-expired"),this.refreshToken?(await this.refresh(e,this.refreshToken),this.accessToken):null)}clearRefreshToken(){this.refreshToken=null}async refresh(e,n){const{accessToken:r,refreshToken:i,expiresIn:s}=await vO(e,n);this.updateTokensAndExpiration(r,i,Number(s))}updateTokensAndExpiration(e,n,r){this.refreshToken=n||null,this.accessToken=e||null,this.expirationTime=Date.now()+r*1e3}static fromJSON(e,n){const{refreshToken:r,accessToken:i,expirationTime:s}=n,o=new lo;return r&&(Q(typeof r=="string","internal-error",{appName:e}),o.refreshToken=r),i&&(Q(typeof i=="string","internal-error",{appName:e}),o.accessToken=i),s&&(Q(typeof s=="number","internal-error",{appName:e}),o.expirationTime=s),o}toJSON(){return{refreshToken:this.refreshToken,accessToken:this.accessToken,expirationTime:this.expirationTime}}_assign(e){this.accessToken=e.accessToken,this.refreshToken=e.refreshToken,this.expirationTime=e.expirationTime}_clone(){return Object.assign(new lo,this.toJSON())}_performRefresh(){return mr("not implemented")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function zr(t,e){Q(typeof t=="string"||typeof t>"u","internal-error",{appName:e})}class gr{constructor(e){var{uid:n,auth:r,stsTokenManager:i}=e,s=Xg(e,["uid","auth","stsTokenManager"]);this.providerId="firebase",this.proactiveRefresh=new gO(this),this.reloadUserInfo=null,this.reloadListener=null,this.uid=n,this.auth=r,this.stsTokenManager=i,this.accessToken=i.accessToken,this.displayName=s.displayName||null,this.email=s.email||null,this.emailVerified=s.emailVerified||!1,this.phoneNumber=s.phoneNumber||null,this.photoURL=s.photoURL||null,this.isAnonymous=s.isAnonymous||!1,this.tenantId=s.tenantId||null,this.providerData=s.providerData?[...s.providerData]:[],this.metadata=new wm(s.createdAt||void 0,s.lastLoginAt||void 0)}async getIdToken(e){const n=await So(this,this.stsTokenManager.getToken(this.auth,e));return Q(n,this.auth,"internal-error"),this.accessToken!==n&&(this.accessToken=n,await this.auth._persistUserIfCurrent(this),this.auth._notifyListenersIfCurrent(this)),n}getIdTokenResult(e){return pO(this,e)}reload(){return yO(this)}_assign(e){this!==e&&(Q(this.uid===e.uid,this.auth,"internal-error"),this.displayName=e.displayName,this.photoURL=e.photoURL,this.email=e.email,this.emailVerified=e.emailVerified,this.phoneNumber=e.phoneNumber,this.isAnonymous=e.isAnonymous,this.tenantId=e.tenantId,this.providerData=e.providerData.map(n=>Object.assign({},n)),this.metadata._copy(e.metadata),this.stsTokenManager._assign(e.stsTokenManager))}_clone(e){const n=new gr(Object.assign(Object.assign({},this),{auth:e,stsTokenManager:this.stsTokenManager._clone()}));return n.metadata._copy(this.metadata),n}_onReload(e){Q(!this.reloadListener,this.auth,"internal-error"),this.reloadListener=e,this.reloadUserInfo&&(this._notifyReloadListener(this.reloadUserInfo),this.reloadUserInfo=null)}_notifyReloadListener(e){this.reloadListener?this.reloadListener(e):this.reloadUserInfo=e}_startProactiveRefresh(){this.proactiveRefresh._start()}_stopProactiveRefresh(){this.proactiveRefresh._stop()}async _updateTokensIfNecessary(e,n=!1){let r=!1;e.idToken&&e.idToken!==this.stsTokenManager.accessToken&&(this.stsTokenManager.updateFromServerResponse(e),r=!0),n&&await ad(this),await this.auth._persistUserIfCurrent(this),r&&this.auth._notifyListenersIfCurrent(this)}async delete(){if(Wn(this.auth.app))return Promise.reject(Er(this.auth));const e=await this.getIdToken();return await So(this,fO(this.auth,{idToken:e})),this.stsTokenManager.clearRefreshToken(),this.auth.signOut()}toJSON(){return Object.assign(Object.assign({uid:this.uid,email:this.email||void 0,emailVerified:this.emailVerified,displayName:this.displayName||void 0,isAnonymous:this.isAnonymous,photoURL:this.photoURL||void 0,phoneNumber:this.phoneNumber||void 0,tenantId:this.tenantId||void 0,providerData:this.providerData.map(e=>Object.assign({},e)),stsTokenManager:this.stsTokenManager.toJSON(),_redirectEventId:this._redirectEventId},this.metadata.toJSON()),{apiKey:this.auth.config.apiKey,appName:this.auth.name})}get refreshToken(){return this.stsTokenManager.refreshToken||""}static _fromJSON(e,n){var r,i,s,o,a,u,c,h;const p=(r=n.displayName)!==null&&r!==void 0?r:void 0,m=(i=n.email)!==null&&i!==void 0?i:void 0,y=(s=n.phoneNumber)!==null&&s!==void 0?s:void 0,T=(o=n.photoURL)!==null&&o!==void 0?o:void 0,A=(a=n.tenantId)!==null&&a!==void 0?a:void 0,b=(u=n._redirectEventId)!==null&&u!==void 0?u:void 0,I=(c=n.createdAt)!==null&&c!==void 0?c:void 0,S=(h=n.lastLoginAt)!==null&&h!==void 0?h:void 0,{uid:k,emailVerified:M,isAnonymous:P,providerData:L,stsTokenManager:E}=n;Q(k&&E,e,"internal-error");const _=lo.fromJSON(this.name,E);Q(typeof k=="string",e,"internal-error"),zr(p,e.name),zr(m,e.name),Q(typeof M=="boolean",e,"internal-error"),Q(typeof P=="boolean",e,"internal-error"),zr(y,e.name),zr(T,e.name),zr(A,e.name),zr(b,e.name),zr(I,e.name),zr(S,e.name);const v=new gr({uid:k,auth:e,email:m,emailVerified:M,displayName:p,isAnonymous:P,photoURL:T,phoneNumber:y,tenantId:A,stsTokenManager:_,createdAt:I,lastLoginAt:S});return L&&Array.isArray(L)&&(v.providerData=L.map(C=>Object.assign({},C))),b&&(v._redirectEventId=b),v}static async _fromIdTokenResponse(e,n,r=!1){const i=new lo;i.updateFromServerResponse(n);const s=new gr({uid:n.localId,auth:e,stsTokenManager:i,isAnonymous:r});return await ad(s),s}static async _fromGetAccountInfoResponse(e,n,r){const i=n.users[0];Q(i.localId!==void 0,"internal-error");const s=i.providerUserInfo!==void 0?IC(i.providerUserInfo):[],o=!(i.email&&i.passwordHash)&&!(s!=null&&s.length),a=new lo;a.updateFromIdToken(r);const u=new gr({uid:i.localId,auth:e,stsTokenManager:a,isAnonymous:o}),c={uid:i.localId,displayName:i.displayName||null,photoURL:i.photoUrl||null,email:i.email||null,emailVerified:i.emailVerified||!1,phoneNumber:i.phoneNumber||null,tenantId:i.tenantId||null,providerData:s,metadata:new wm(i.createdAt,i.lastLoginAt),isAnonymous:!(i.email&&i.passwordHash)&&!(s!=null&&s.length)};return Object.assign(u,c),u}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const dE=new Map;function yr(t){Rr(t instanceof Function,"Expected a class definition");let e=dE.get(t);return e?(Rr(e instanceof t,"Instance stored in cache mismatched with class"),e):(e=new t,dE.set(t,e),e)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class CC{constructor(){this.type="NONE",this.storage={}}async _isAvailable(){return!0}async _set(e,n){this.storage[e]=n}async _get(e){const n=this.storage[e];return n===void 0?null:n}async _remove(e){delete this.storage[e]}_addListener(e,n){}_removeListener(e,n){}}CC.type="NONE";const hE=CC;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ec(t,e,n){return`firebase:${t}:${e}:${n}`}class uo{constructor(e,n,r){this.persistence=e,this.auth=n,this.userKey=r;const{config:i,name:s}=this.auth;this.fullUserKey=Ec(this.userKey,i.apiKey,s),this.fullPersistenceKey=Ec("persistence",i.apiKey,s),this.boundEventHandler=n._onStorageEvent.bind(n),this.persistence._addListener(this.fullUserKey,this.boundEventHandler)}setCurrentUser(e){return this.persistence._set(this.fullUserKey,e.toJSON())}async getCurrentUser(){const e=await this.persistence._get(this.fullUserKey);return e?gr._fromJSON(this.auth,e):null}removeCurrentUser(){return this.persistence._remove(this.fullUserKey)}savePersistenceForRedirect(){return this.persistence._set(this.fullPersistenceKey,this.persistence.type)}async setPersistence(e){if(this.persistence===e)return;const n=await this.getCurrentUser();if(await this.removeCurrentUser(),this.persistence=e,n)return this.setCurrentUser(n)}delete(){this.persistence._removeListener(this.fullUserKey,this.boundEventHandler)}static async create(e,n,r="authUser"){if(!n.length)return new uo(yr(hE),e,r);const i=(await Promise.all(n.map(async c=>{if(await c._isAvailable())return c}))).filter(c=>c);let s=i[0]||yr(hE);const o=Ec(r,e.config.apiKey,e.name);let a=null;for(const c of n)try{const h=await c._get(o);if(h){const p=gr._fromJSON(e,h);c!==s&&(a=p),s=c;break}}catch{}const u=i.filter(c=>c._shouldAllowMigration);return!s._shouldAllowMigration||!u.length?new uo(s,e,r):(s=u[0],a&&await s._set(o,a.toJSON()),await Promise.all(n.map(async c=>{if(c!==s)try{await c._remove(o)}catch{}})),new uo(s,e,r))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function fE(t){const e=t.toLowerCase();if(e.includes("opera/")||e.includes("opr/")||e.includes("opios/"))return"Opera";if(RC(e))return"IEMobile";if(e.includes("msie")||e.includes("trident/"))return"IE";if(e.includes("edge/"))return"Edge";if(xC(e))return"Firefox";if(e.includes("silk/"))return"Silk";if(PC(e))return"Blackberry";if(NC(e))return"Webos";if(kC(e))return"Safari";if((e.includes("chrome/")||AC(e))&&!e.includes("edge/"))return"Chrome";if(bC(e))return"Android";{const n=/([a-zA-Z\d\.]+)\/[a-zA-Z\d\.]*$/,r=t.match(n);if((r==null?void 0:r.length)===2)return r[1]}return"Other"}function xC(t=Nt()){return/firefox\//i.test(t)}function kC(t=Nt()){const e=t.toLowerCase();return e.includes("safari/")&&!e.includes("chrome/")&&!e.includes("crios/")&&!e.includes("android")}function AC(t=Nt()){return/crios\//i.test(t)}function RC(t=Nt()){return/iemobile/i.test(t)}function bC(t=Nt()){return/android/i.test(t)}function PC(t=Nt()){return/blackberry/i.test(t)}function NC(t=Nt()){return/webos/i.test(t)}function ty(t=Nt()){return/iphone|ipad|ipod/i.test(t)||/macintosh/i.test(t)&&/mobile/i.test(t)}function EO(t=Nt()){var e;return ty(t)&&!!(!((e=window.navigator)===null||e===void 0)&&e.standalone)}function TO(){return LN()&&document.documentMode===10}function DC(t=Nt()){return ty(t)||bC(t)||NC(t)||PC(t)||/windows phone/i.test(t)||RC(t)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function OC(t,e=[]){let n;switch(t){case"Browser":n=fE(Nt());break;case"Worker":n=`${fE(Nt())}-${t}`;break;default:n=t}const r=e.length?e.join(","):"FirebaseCore-web";return`${n}/JsCore/${Cs}/${r}`}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class SO{constructor(e){this.auth=e,this.queue=[]}pushCallback(e,n){const r=s=>new Promise((o,a)=>{try{const u=e(s);o(u)}catch(u){a(u)}});r.onAbort=n,this.queue.push(r);const i=this.queue.length-1;return()=>{this.queue[i]=()=>Promise.resolve()}}async runMiddleware(e){if(this.auth.currentUser===e)return;const n=[];try{for(const r of this.queue)await r(e),r.onAbort&&n.push(r.onAbort)}catch(r){n.reverse();for(const i of n)try{i()}catch{}throw this.auth._errorFactory.create("login-blocked",{originalMessage:r==null?void 0:r.message})}}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function IO(t,e={}){return nr(t,"GET","/v2/passwordPolicy",Lr(t,e))}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const CO=6;class xO{constructor(e){var n,r,i,s;const o=e.customStrengthOptions;this.customStrengthOptions={},this.customStrengthOptions.minPasswordLength=(n=o.minPasswordLength)!==null&&n!==void 0?n:CO,o.maxPasswordLength&&(this.customStrengthOptions.maxPasswordLength=o.maxPasswordLength),o.containsLowercaseCharacter!==void 0&&(this.customStrengthOptions.containsLowercaseLetter=o.containsLowercaseCharacter),o.containsUppercaseCharacter!==void 0&&(this.customStrengthOptions.containsUppercaseLetter=o.containsUppercaseCharacter),o.containsNumericCharacter!==void 0&&(this.customStrengthOptions.containsNumericCharacter=o.containsNumericCharacter),o.containsNonAlphanumericCharacter!==void 0&&(this.customStrengthOptions.containsNonAlphanumericCharacter=o.containsNonAlphanumericCharacter),this.enforcementState=e.enforcementState,this.enforcementState==="ENFORCEMENT_STATE_UNSPECIFIED"&&(this.enforcementState="OFF"),this.allowedNonAlphanumericCharacters=(i=(r=e.allowedNonAlphanumericCharacters)===null||r===void 0?void 0:r.join(""))!==null&&i!==void 0?i:"",this.forceUpgradeOnSignin=(s=e.forceUpgradeOnSignin)!==null&&s!==void 0?s:!1,this.schemaVersion=e.schemaVersion}validatePassword(e){var n,r,i,s,o,a;const u={isValid:!0,passwordPolicy:this};return this.validatePasswordLengthOptions(e,u),this.validatePasswordCharacterOptions(e,u),u.isValid&&(u.isValid=(n=u.meetsMinPasswordLength)!==null&&n!==void 0?n:!0),u.isValid&&(u.isValid=(r=u.meetsMaxPasswordLength)!==null&&r!==void 0?r:!0),u.isValid&&(u.isValid=(i=u.containsLowercaseLetter)!==null&&i!==void 0?i:!0),u.isValid&&(u.isValid=(s=u.containsUppercaseLetter)!==null&&s!==void 0?s:!0),u.isValid&&(u.isValid=(o=u.containsNumericCharacter)!==null&&o!==void 0?o:!0),u.isValid&&(u.isValid=(a=u.containsNonAlphanumericCharacter)!==null&&a!==void 0?a:!0),u}validatePasswordLengthOptions(e,n){const r=this.customStrengthOptions.minPasswordLength,i=this.customStrengthOptions.maxPasswordLength;r&&(n.meetsMinPasswordLength=e.length>=r),i&&(n.meetsMaxPasswordLength=e.length<=i)}validatePasswordCharacterOptions(e,n){this.updatePasswordCharacterOptionsStatuses(n,!1,!1,!1,!1);let r;for(let i=0;i<e.length;i++)r=e.charAt(i),this.updatePasswordCharacterOptionsStatuses(n,r>="a"&&r<="z",r>="A"&&r<="Z",r>="0"&&r<="9",this.allowedNonAlphanumericCharacters.includes(r))}updatePasswordCharacterOptionsStatuses(e,n,r,i,s){this.customStrengthOptions.containsLowercaseLetter&&(e.containsLowercaseLetter||(e.containsLowercaseLetter=n)),this.customStrengthOptions.containsUppercaseLetter&&(e.containsUppercaseLetter||(e.containsUppercaseLetter=r)),this.customStrengthOptions.containsNumericCharacter&&(e.containsNumericCharacter||(e.containsNumericCharacter=i)),this.customStrengthOptions.containsNonAlphanumericCharacter&&(e.containsNonAlphanumericCharacter||(e.containsNonAlphanumericCharacter=s))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class kO{constructor(e,n,r,i){this.app=e,this.heartbeatServiceProvider=n,this.appCheckServiceProvider=r,this.config=i,this.currentUser=null,this.emulatorConfig=null,this.operations=Promise.resolve(),this.authStateSubscription=new pE(this),this.idTokenSubscription=new pE(this),this.beforeStateQueue=new SO(this),this.redirectUser=null,this.isProactiveRefreshEnabled=!1,this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION=1,this._canInitEmulator=!0,this._isInitialized=!1,this._deleted=!1,this._initializationPromise=null,this._popupRedirectResolver=null,this._errorFactory=_C,this._agentRecaptchaConfig=null,this._tenantRecaptchaConfigs={},this._projectPasswordPolicy=null,this._tenantPasswordPolicies={},this.lastNotifiedUid=void 0,this.languageCode=null,this.tenantId=null,this.settings={appVerificationDisabledForTesting:!1},this.frameworks=[],this.name=e.name,this.clientVersion=i.sdkClientVersion}_initializeWithPersistence(e,n){return n&&(this._popupRedirectResolver=yr(n)),this._initializationPromise=this.queue(async()=>{var r,i;if(!this._deleted&&(this.persistenceManager=await uo.create(this,e),!this._deleted)){if(!((r=this._popupRedirectResolver)===null||r===void 0)&&r._shouldInitProactively)try{await this._popupRedirectResolver._initialize(this)}catch{}await this.initializeCurrentUser(n),this.lastNotifiedUid=((i=this.currentUser)===null||i===void 0?void 0:i.uid)||null,!this._deleted&&(this._isInitialized=!0)}}),this._initializationPromise}async _onStorageEvent(){if(this._deleted)return;const e=await this.assertedPersistence.getCurrentUser();if(!(!this.currentUser&&!e)){if(this.currentUser&&e&&this.currentUser.uid===e.uid){this._currentUser._assign(e),await this.currentUser.getIdToken();return}await this._updateCurrentUser(e,!0)}}async initializeCurrentUserFromIdToken(e){try{const n=await SC(this,{idToken:e}),r=await gr._fromGetAccountInfoResponse(this,n,e);await this.directlySetCurrentUser(r)}catch(n){console.warn("FirebaseServerApp could not login user with provided authIdToken: ",n),await this.directlySetCurrentUser(null)}}async initializeCurrentUser(e){var n;if(Wn(this.app)){const o=this.app.settings.authIdToken;return o?new Promise(a=>{setTimeout(()=>this.initializeCurrentUserFromIdToken(o).then(a,a))}):this.directlySetCurrentUser(null)}const r=await this.assertedPersistence.getCurrentUser();let i=r,s=!1;if(e&&this.config.authDomain){await this.getOrInitRedirectPersistenceManager();const o=(n=this.redirectUser)===null||n===void 0?void 0:n._redirectEventId,a=i==null?void 0:i._redirectEventId,u=await this.tryRedirectSignIn(e);(!o||o===a)&&(u!=null&&u.user)&&(i=u.user,s=!0)}if(!i)return this.directlySetCurrentUser(null);if(!i._redirectEventId){if(s)try{await this.beforeStateQueue.runMiddleware(i)}catch(o){i=r,this._popupRedirectResolver._overrideRedirectResult(this,()=>Promise.reject(o))}return i?this.reloadAndSetCurrentUserOrClear(i):this.directlySetCurrentUser(null)}return Q(this._popupRedirectResolver,this,"argument-error"),await this.getOrInitRedirectPersistenceManager(),this.redirectUser&&this.redirectUser._redirectEventId===i._redirectEventId?this.directlySetCurrentUser(i):this.reloadAndSetCurrentUserOrClear(i)}async tryRedirectSignIn(e){let n=null;try{n=await this._popupRedirectResolver._completeRedirectFn(this,e,!0)}catch{await this._setRedirectUser(null)}return n}async reloadAndSetCurrentUserOrClear(e){try{await ad(e)}catch(n){if((n==null?void 0:n.code)!=="auth/network-request-failed")return this.directlySetCurrentUser(null)}return this.directlySetCurrentUser(e)}useDeviceLanguage(){this.languageCode=oO()}async _delete(){this._deleted=!0}async updateCurrentUser(e){if(Wn(this.app))return Promise.reject(Er(this));const n=e?pe(e):null;return n&&Q(n.auth.config.apiKey===this.config.apiKey,this,"invalid-user-token"),this._updateCurrentUser(n&&n._clone(this))}async _updateCurrentUser(e,n=!1){if(!this._deleted)return e&&Q(this.tenantId===e.tenantId,this,"tenant-id-mismatch"),n||await this.beforeStateQueue.runMiddleware(e),this.queue(async()=>{await this.directlySetCurrentUser(e),this.notifyAuthListeners()})}async signOut(){return Wn(this.app)?Promise.reject(Er(this)):(await this.beforeStateQueue.runMiddleware(null),(this.redirectPersistenceManager||this._popupRedirectResolver)&&await this._setRedirectUser(null),this._updateCurrentUser(null,!0))}setPersistence(e){return Wn(this.app)?Promise.reject(Er(this)):this.queue(async()=>{await this.assertedPersistence.setPersistence(yr(e))})}_getRecaptchaConfig(){return this.tenantId==null?this._agentRecaptchaConfig:this._tenantRecaptchaConfigs[this.tenantId]}async validatePassword(e){this._getPasswordPolicyInternal()||await this._updatePasswordPolicy();const n=this._getPasswordPolicyInternal();return n.schemaVersion!==this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION?Promise.reject(this._errorFactory.create("unsupported-password-policy-schema-version",{})):n.validatePassword(e)}_getPasswordPolicyInternal(){return this.tenantId===null?this._projectPasswordPolicy:this._tenantPasswordPolicies[this.tenantId]}async _updatePasswordPolicy(){const e=await IO(this),n=new xO(e);this.tenantId===null?this._projectPasswordPolicy=n:this._tenantPasswordPolicies[this.tenantId]=n}_getPersistence(){return this.assertedPersistence.persistence.type}_updateErrorMap(e){this._errorFactory=new Ss("auth","Firebase",e())}onAuthStateChanged(e,n,r){return this.registerStateListener(this.authStateSubscription,e,n,r)}beforeAuthStateChanged(e,n){return this.beforeStateQueue.pushCallback(e,n)}onIdTokenChanged(e,n,r){return this.registerStateListener(this.idTokenSubscription,e,n,r)}authStateReady(){return new Promise((e,n)=>{if(this.currentUser)e();else{const r=this.onAuthStateChanged(()=>{r(),e()},n)}})}async revokeAccessToken(e){if(this.currentUser){const n=await this.currentUser.getIdToken(),r={providerId:"apple.com",tokenType:"ACCESS_TOKEN",token:e,idToken:n};this.tenantId!=null&&(r.tenantId=this.tenantId),await wO(this,r)}}toJSON(){var e;return{apiKey:this.config.apiKey,authDomain:this.config.authDomain,appName:this.name,currentUser:(e=this._currentUser)===null||e===void 0?void 0:e.toJSON()}}async _setRedirectUser(e,n){const r=await this.getOrInitRedirectPersistenceManager(n);return e===null?r.removeCurrentUser():r.setCurrentUser(e)}async getOrInitRedirectPersistenceManager(e){if(!this.redirectPersistenceManager){const n=e&&yr(e)||this._popupRedirectResolver;Q(n,this,"argument-error"),this.redirectPersistenceManager=await uo.create(this,[yr(n._redirectPersistence)],"redirectUser"),this.redirectUser=await this.redirectPersistenceManager.getCurrentUser()}return this.redirectPersistenceManager}async _redirectUserForId(e){var n,r;return this._isInitialized&&await this.queue(async()=>{}),((n=this._currentUser)===null||n===void 0?void 0:n._redirectEventId)===e?this._currentUser:((r=this.redirectUser)===null||r===void 0?void 0:r._redirectEventId)===e?this.redirectUser:null}async _persistUserIfCurrent(e){if(e===this.currentUser)return this.queue(async()=>this.directlySetCurrentUser(e))}_notifyListenersIfCurrent(e){e===this.currentUser&&this.notifyAuthListeners()}_key(){return`${this.config.authDomain}:${this.config.apiKey}:${this.name}`}_startProactiveRefresh(){this.isProactiveRefreshEnabled=!0,this.currentUser&&this._currentUser._startProactiveRefresh()}_stopProactiveRefresh(){this.isProactiveRefreshEnabled=!1,this.currentUser&&this._currentUser._stopProactiveRefresh()}get _currentUser(){return this.currentUser}notifyAuthListeners(){var e,n;if(!this._isInitialized)return;this.idTokenSubscription.next(this.currentUser);const r=(n=(e=this.currentUser)===null||e===void 0?void 0:e.uid)!==null&&n!==void 0?n:null;this.lastNotifiedUid!==r&&(this.lastNotifiedUid=r,this.authStateSubscription.next(this.currentUser))}registerStateListener(e,n,r,i){if(this._deleted)return()=>{};const s=typeof n=="function"?n:n.next.bind(n);let o=!1;const a=this._isInitialized?Promise.resolve():this._initializationPromise;if(Q(a,this,"internal-error"),a.then(()=>{o||s(this.currentUser)}),typeof n=="function"){const u=e.addObserver(n,r,i);return()=>{o=!0,u()}}else{const u=e.addObserver(n);return()=>{o=!0,u()}}}async directlySetCurrentUser(e){this.currentUser&&this.currentUser!==e&&this._currentUser._stopProactiveRefresh(),e&&this.isProactiveRefreshEnabled&&e._startProactiveRefresh(),this.currentUser=e,e?await this.assertedPersistence.setCurrentUser(e):await this.assertedPersistence.removeCurrentUser()}queue(e){return this.operations=this.operations.then(e,e),this.operations}get assertedPersistence(){return Q(this.persistenceManager,this,"internal-error"),this.persistenceManager}_logFramework(e){!e||this.frameworks.includes(e)||(this.frameworks.push(e),this.frameworks.sort(),this.clientVersion=OC(this.config.clientPlatform,this._getFrameworks()))}_getFrameworks(){return this.frameworks}async _getAdditionalHeaders(){var e;const n={"X-Client-Version":this.clientVersion};this.app.options.appId&&(n["X-Firebase-gmpid"]=this.app.options.appId);const r=await((e=this.heartbeatServiceProvider.getImmediate({optional:!0}))===null||e===void 0?void 0:e.getHeartbeatsHeader());r&&(n["X-Firebase-Client"]=r);const i=await this._getAppCheckToken();return i&&(n["X-Firebase-AppCheck"]=i),n}async _getAppCheckToken(){var e;const n=await((e=this.appCheckServiceProvider.getImmediate({optional:!0}))===null||e===void 0?void 0:e.getToken());return n!=null&&n.error&&rO(`Error while retrieving App Check token: ${n.error}`),n==null?void 0:n.token}}function Ni(t){return pe(t)}class pE{constructor(e){this.auth=e,this.observer=null,this.addObserver=qN(n=>this.observer=n)}get next(){return Q(this.observer,this.auth,"internal-error"),this.observer.next.bind(this.observer)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let ah={async loadJS(){throw new Error("Unable to load external scripts")},recaptchaV2Script:"",recaptchaEnterpriseScript:"",gapiScript:""};function AO(t){ah=t}function MC(t){return ah.loadJS(t)}function RO(){return ah.recaptchaEnterpriseScript}function bO(){return ah.gapiScript}function PO(t){return`__${t}${Math.floor(Math.random()*1e6)}`}const NO="recaptcha-enterprise",DO="NO_RECAPTCHA";class OO{constructor(e){this.type=NO,this.auth=Ni(e)}async verify(e="verify",n=!1){async function r(s){if(!n){if(s.tenantId==null&&s._agentRecaptchaConfig!=null)return s._agentRecaptchaConfig.siteKey;if(s.tenantId!=null&&s._tenantRecaptchaConfigs[s.tenantId]!==void 0)return s._tenantRecaptchaConfigs[s.tenantId].siteKey}return new Promise(async(o,a)=>{hO(s,{clientType:"CLIENT_TYPE_WEB",version:"RECAPTCHA_ENTERPRISE"}).then(u=>{if(u.recaptchaKey===void 0)a(new Error("recaptcha Enterprise site key undefined"));else{const c=new dO(u);return s.tenantId==null?s._agentRecaptchaConfig=c:s._tenantRecaptchaConfigs[s.tenantId]=c,o(c.siteKey)}}).catch(u=>{a(u)})})}function i(s,o,a){const u=window.grecaptcha;uE(u)?u.enterprise.ready(()=>{u.enterprise.execute(s,{action:e}).then(c=>{o(c)}).catch(()=>{o(DO)})}):a(Error("No reCAPTCHA enterprise script loaded."))}return new Promise((s,o)=>{r(this.auth).then(a=>{if(!n&&uE(window.grecaptcha))i(a,s,o);else{if(typeof window>"u"){o(new Error("RecaptchaVerifier is only supported in browser"));return}let u=RO();u.length!==0&&(u+=a),MC(u).then(()=>{i(a,s,o)}).catch(c=>{o(c)})}}).catch(a=>{o(a)})})}}async function mE(t,e,n,r=!1){const i=new OO(t);let s;try{s=await i.verify(n)}catch{s=await i.verify(n,!0)}const o=Object.assign({},e);return r?Object.assign(o,{captchaResp:s}):Object.assign(o,{captchaResponse:s}),Object.assign(o,{clientType:"CLIENT_TYPE_WEB"}),Object.assign(o,{recaptchaVersion:"RECAPTCHA_ENTERPRISE"}),o}async function ld(t,e,n,r){var i;if(!((i=t._getRecaptchaConfig())===null||i===void 0)&&i.isProviderEnabled("EMAIL_PASSWORD_PROVIDER")){const s=await mE(t,e,n,n==="getOobCode");return r(t,s)}else return r(t,e).catch(async s=>{if(s.code==="auth/missing-recaptcha-token"){console.log(`${n} is protected by reCAPTCHA Enterprise for this project. Automatically triggering the reCAPTCHA flow and restarting the flow.`);const o=await mE(t,e,n,n==="getOobCode");return r(t,o)}else return Promise.reject(s)})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function MO(t,e){const n=Is(t,"auth");if(n.isInitialized()){const i=n.getImmediate(),s=n.getOptions();if(id(s,e??{}))return i;jn(i,"already-initialized")}return n.initialize({options:e})}function LO(t,e){const n=(e==null?void 0:e.persistence)||[],r=(Array.isArray(n)?n:[n]).map(yr);e!=null&&e.errorMap&&t._updateErrorMap(e.errorMap),t._initializeWithPersistence(r,e==null?void 0:e.popupRedirectResolver)}function jO(t,e,n){const r=Ni(t);Q(r._canInitEmulator,r,"emulator-config-failed"),Q(/^https?:\/\//.test(e),r,"invalid-emulator-scheme");const i=!1,s=LC(e),{host:o,port:a}=FO(e),u=a===null?"":`:${a}`;r.config.emulator={url:`${s}//${o}${u}/`},r.settings.appVerificationDisabledForTesting=!0,r.emulatorConfig=Object.freeze({host:o,port:a,protocol:s.replace(":",""),options:Object.freeze({disableWarnings:i})}),VO()}function LC(t){const e=t.indexOf(":");return e<0?"":t.substr(0,e+1)}function FO(t){const e=LC(t),n=/(\/\/)?([^?#/]+)/.exec(t.substr(e.length));if(!n)return{host:"",port:null};const r=n[2].split("@").pop()||"",i=/^(\[[^\]]+\])(:|$)/.exec(r);if(i){const s=i[1];return{host:s,port:gE(r.substr(s.length+1))}}else{const[s,o]=r.split(":");return{host:s,port:gE(o)}}}function gE(t){if(!t)return null;const e=Number(t);return isNaN(e)?null:e}function VO(){function t(){const e=document.createElement("p"),n=e.style;e.innerText="Running in emulator mode. Do not use with production credentials.",n.position="fixed",n.width="100%",n.backgroundColor="#ffffff",n.border=".1em solid #000000",n.color="#b50000",n.bottom="0px",n.left="0px",n.margin="0px",n.zIndex="10000",n.textAlign="center",e.classList.add("firebase-emulator-warning"),document.body.appendChild(e)}typeof console<"u"&&typeof console.info=="function"&&console.info("WARNING: You are using the Auth Emulator, which is intended for local testing only.  Do not use with production credentials."),typeof window<"u"&&typeof document<"u"&&(document.readyState==="loading"?window.addEventListener("DOMContentLoaded",t):t())}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ny{constructor(e,n){this.providerId=e,this.signInMethod=n}toJSON(){return mr("not implemented")}_getIdTokenResponse(e){return mr("not implemented")}_linkToIdToken(e,n){return mr("not implemented")}_getReauthenticationResolver(e){return mr("not implemented")}}async function UO(t,e){return nr(t,"POST","/v1/accounts:update",e)}async function BO(t,e){return nr(t,"POST","/v1/accounts:signUp",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function zO(t,e){return Ql(t,"POST","/v1/accounts:signInWithPassword",Lr(t,e))}async function WO(t,e){return nr(t,"POST","/v1/accounts:sendOobCode",Lr(t,e))}async function $O(t,e){return WO(t,e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function HO(t,e){return Ql(t,"POST","/v1/accounts:signInWithEmailLink",Lr(t,e))}async function qO(t,e){return Ql(t,"POST","/v1/accounts:signInWithEmailLink",Lr(t,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Tl extends ny{constructor(e,n,r,i=null){super("password",r),this._email=e,this._password=n,this._tenantId=i}static _fromEmailAndPassword(e,n){return new Tl(e,n,"password")}static _fromEmailAndCode(e,n,r=null){return new Tl(e,n,"emailLink",r)}toJSON(){return{email:this._email,password:this._password,signInMethod:this.signInMethod,tenantId:this._tenantId}}static fromJSON(e){const n=typeof e=="string"?JSON.parse(e):e;if(n!=null&&n.email&&(n!=null&&n.password)){if(n.signInMethod==="password")return this._fromEmailAndPassword(n.email,n.password);if(n.signInMethod==="emailLink")return this._fromEmailAndCode(n.email,n.password,n.tenantId)}return null}async _getIdTokenResponse(e){switch(this.signInMethod){case"password":const n={returnSecureToken:!0,email:this._email,password:this._password,clientType:"CLIENT_TYPE_WEB"};return ld(e,n,"signInWithPassword",zO);case"emailLink":return HO(e,{email:this._email,oobCode:this._password});default:jn(e,"internal-error")}}async _linkToIdToken(e,n){switch(this.signInMethod){case"password":const r={idToken:n,returnSecureToken:!0,email:this._email,password:this._password,clientType:"CLIENT_TYPE_WEB"};return ld(e,r,"signUpPassword",BO);case"emailLink":return qO(e,{idToken:n,email:this._email,oobCode:this._password});default:jn(e,"internal-error")}}_getReauthenticationResolver(e){return this._getIdTokenResponse(e)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function co(t,e){return Ql(t,"POST","/v1/accounts:signInWithIdp",Lr(t,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const GO="http://localhost";class cs extends ny{constructor(){super(...arguments),this.pendingToken=null}static _fromParams(e){const n=new cs(e.providerId,e.signInMethod);return e.idToken||e.accessToken?(e.idToken&&(n.idToken=e.idToken),e.accessToken&&(n.accessToken=e.accessToken),e.nonce&&!e.pendingToken&&(n.nonce=e.nonce),e.pendingToken&&(n.pendingToken=e.pendingToken)):e.oauthToken&&e.oauthTokenSecret?(n.accessToken=e.oauthToken,n.secret=e.oauthTokenSecret):jn("argument-error"),n}toJSON(){return{idToken:this.idToken,accessToken:this.accessToken,secret:this.secret,nonce:this.nonce,pendingToken:this.pendingToken,providerId:this.providerId,signInMethod:this.signInMethod}}static fromJSON(e){const n=typeof e=="string"?JSON.parse(e):e,{providerId:r,signInMethod:i}=n,s=Xg(n,["providerId","signInMethod"]);if(!r||!i)return null;const o=new cs(r,i);return o.idToken=s.idToken||void 0,o.accessToken=s.accessToken||void 0,o.secret=s.secret,o.nonce=s.nonce,o.pendingToken=s.pendingToken||null,o}_getIdTokenResponse(e){const n=this.buildRequest();return co(e,n)}_linkToIdToken(e,n){const r=this.buildRequest();return r.idToken=n,co(e,r)}_getReauthenticationResolver(e){const n=this.buildRequest();return n.autoCreate=!1,co(e,n)}buildRequest(){const e={requestUri:GO,returnSecureToken:!0};if(this.pendingToken)e.pendingToken=this.pendingToken;else{const n={};this.idToken&&(n.id_token=this.idToken),this.accessToken&&(n.access_token=this.accessToken),this.secret&&(n.oauth_token_secret=this.secret),n.providerId=this.providerId,this.nonce&&!this.pendingToken&&(n.nonce=this.nonce),e.postBody=Vo(n)}return e}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function KO(t){switch(t){case"recoverEmail":return"RECOVER_EMAIL";case"resetPassword":return"PASSWORD_RESET";case"signIn":return"EMAIL_SIGNIN";case"verifyEmail":return"VERIFY_EMAIL";case"verifyAndChangeEmail":return"VERIFY_AND_CHANGE_EMAIL";case"revertSecondFactorAddition":return"REVERT_SECOND_FACTOR_ADDITION";default:return null}}function QO(t){const e=ba(Pa(t)).link,n=e?ba(Pa(e)).deep_link_id:null,r=ba(Pa(t)).deep_link_id;return(r?ba(Pa(r)).link:null)||r||n||e||t}class ry{constructor(e){var n,r,i,s,o,a;const u=ba(Pa(e)),c=(n=u.apiKey)!==null&&n!==void 0?n:null,h=(r=u.oobCode)!==null&&r!==void 0?r:null,p=KO((i=u.mode)!==null&&i!==void 0?i:null);Q(c&&h&&p,"argument-error"),this.apiKey=c,this.operation=p,this.code=h,this.continueUrl=(s=u.continueUrl)!==null&&s!==void 0?s:null,this.languageCode=(o=u.languageCode)!==null&&o!==void 0?o:null,this.tenantId=(a=u.tenantId)!==null&&a!==void 0?a:null}static parseLink(e){const n=QO(e);try{return new ry(n)}catch{return null}}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class xs{constructor(){this.providerId=xs.PROVIDER_ID}static credential(e,n){return Tl._fromEmailAndPassword(e,n)}static credentialWithLink(e,n){const r=ry.parseLink(n);return Q(r,"argument-error"),Tl._fromEmailAndCode(e,r.code,r.tenantId)}}xs.PROVIDER_ID="password";xs.EMAIL_PASSWORD_SIGN_IN_METHOD="password";xs.EMAIL_LINK_SIGN_IN_METHOD="emailLink";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class jC{constructor(e){this.providerId=e,this.defaultLanguageCode=null,this.customParameters={}}setDefaultLanguage(e){this.defaultLanguageCode=e}setCustomParameters(e){return this.customParameters=e,this}getCustomParameters(){return this.customParameters}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Yl extends jC{constructor(){super(...arguments),this.scopes=[]}addScope(e){return this.scopes.includes(e)||this.scopes.push(e),this}getScopes(){return[...this.scopes]}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Yr extends Yl{constructor(){super("facebook.com")}static credential(e){return cs._fromParams({providerId:Yr.PROVIDER_ID,signInMethod:Yr.FACEBOOK_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return Yr.credentialFromTaggedObject(e)}static credentialFromError(e){return Yr.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return Yr.credential(e.oauthAccessToken)}catch{return null}}}Yr.FACEBOOK_SIGN_IN_METHOD="facebook.com";Yr.PROVIDER_ID="facebook.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Xr extends Yl{constructor(){super("google.com"),this.addScope("profile")}static credential(e,n){return cs._fromParams({providerId:Xr.PROVIDER_ID,signInMethod:Xr.GOOGLE_SIGN_IN_METHOD,idToken:e,accessToken:n})}static credentialFromResult(e){return Xr.credentialFromTaggedObject(e)}static credentialFromError(e){return Xr.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:n,oauthAccessToken:r}=e;if(!n&&!r)return null;try{return Xr.credential(n,r)}catch{return null}}}Xr.GOOGLE_SIGN_IN_METHOD="google.com";Xr.PROVIDER_ID="google.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Jr extends Yl{constructor(){super("github.com")}static credential(e){return cs._fromParams({providerId:Jr.PROVIDER_ID,signInMethod:Jr.GITHUB_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return Jr.credentialFromTaggedObject(e)}static credentialFromError(e){return Jr.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return Jr.credential(e.oauthAccessToken)}catch{return null}}}Jr.GITHUB_SIGN_IN_METHOD="github.com";Jr.PROVIDER_ID="github.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Zr extends Yl{constructor(){super("twitter.com")}static credential(e,n){return cs._fromParams({providerId:Zr.PROVIDER_ID,signInMethod:Zr.TWITTER_SIGN_IN_METHOD,oauthToken:e,oauthTokenSecret:n})}static credentialFromResult(e){return Zr.credentialFromTaggedObject(e)}static credentialFromError(e){return Zr.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthAccessToken:n,oauthTokenSecret:r}=e;if(!n||!r)return null;try{return Zr.credential(n,r)}catch{return null}}}Zr.TWITTER_SIGN_IN_METHOD="twitter.com";Zr.PROVIDER_ID="twitter.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function YO(t,e){return Ql(t,"POST","/v1/accounts:signUp",Lr(t,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ds{constructor(e){this.user=e.user,this.providerId=e.providerId,this._tokenResponse=e._tokenResponse,this.operationType=e.operationType}static async _fromIdTokenResponse(e,n,r,i=!1){const s=await gr._fromIdTokenResponse(e,r,i),o=yE(r);return new ds({user:s,providerId:o,_tokenResponse:r,operationType:n})}static async _forOperation(e,n,r){await e._updateTokensIfNecessary(r,!0);const i=yE(r);return new ds({user:e,providerId:i,_tokenResponse:r,operationType:n})}}function yE(t){return t.providerId?t.providerId:"phoneNumber"in t?"phone":null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ud extends er{constructor(e,n,r,i){var s;super(n.code,n.message),this.operationType=r,this.user=i,Object.setPrototypeOf(this,ud.prototype),this.customData={appName:e.name,tenantId:(s=e.tenantId)!==null&&s!==void 0?s:void 0,_serverResponse:n.customData._serverResponse,operationType:r}}static _fromErrorAndOperation(e,n,r,i){return new ud(e,n,r,i)}}function FC(t,e,n,r){return(e==="reauthenticate"?n._getReauthenticationResolver(t):n._getIdTokenResponse(t)).catch(s=>{throw s.code==="auth/multi-factor-auth-required"?ud._fromErrorAndOperation(t,s,e,r):s})}async function XO(t,e,n=!1){const r=await So(t,e._linkToIdToken(t.auth,await t.getIdToken()),n);return ds._forOperation(t,"link",r)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function VC(t,e,n=!1){const{auth:r}=t;if(Wn(r.app))return Promise.reject(Er(r));const i="reauthenticate";try{const s=await So(t,FC(r,i,e,t),n);Q(s.idToken,r,"internal-error");const o=ey(s.idToken);Q(o,r,"internal-error");const{sub:a}=o;return Q(t.uid===a,r,"user-mismatch"),ds._forOperation(t,i,s)}catch(s){throw(s==null?void 0:s.code)==="auth/user-not-found"&&jn(r,"user-mismatch"),s}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function UC(t,e,n=!1){if(Wn(t.app))return Promise.reject(Er(t));const r="signIn",i=await FC(t,r,e),s=await ds._fromIdTokenResponse(t,r,i);return n||await t._updateCurrentUser(s.user),s}async function JO(t,e){return UC(Ni(t),e)}async function ZO(t,e){return VC(pe(t),e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function BC(t){const e=Ni(t);e._getPasswordPolicyInternal()&&await e._updatePasswordPolicy()}async function eM(t,e,n){const r=Ni(t);await ld(r,{requestType:"PASSWORD_RESET",email:e,clientType:"CLIENT_TYPE_WEB"},"getOobCode",$O)}async function tM(t,e,n){if(Wn(t.app))return Promise.reject(Er(t));const r=Ni(t),o=await ld(r,{returnSecureToken:!0,email:e,password:n,clientType:"CLIENT_TYPE_WEB"},"signUpPassword",YO).catch(u=>{throw u.code==="auth/password-does-not-meet-requirements"&&BC(t),u}),a=await ds._fromIdTokenResponse(r,"signIn",o);return await r._updateCurrentUser(a.user),a}function nM(t,e,n){return Wn(t.app)?Promise.reject(Er(t)):JO(pe(t),xs.credential(e,n)).catch(async r=>{throw r.code==="auth/password-does-not-meet-requirements"&&BC(t),r})}function rM(t,e){return iM(pe(t),null,e)}async function iM(t,e,n){const{auth:r}=t,s={idToken:await t.getIdToken(),returnSecureToken:!0};n&&(s.password=n);const o=await So(t,UO(r,s));await t._updateTokensIfNecessary(o,!0)}function sM(t,e,n,r){return pe(t).onIdTokenChanged(e,n,r)}function oM(t,e,n){return pe(t).beforeAuthStateChanged(e,n)}function aM(t,e,n,r){return pe(t).onAuthStateChanged(e,n,r)}function lM(t){return pe(t).signOut()}const cd="__sak";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class zC{constructor(e,n){this.storageRetriever=e,this.type=n}_isAvailable(){try{return this.storage?(this.storage.setItem(cd,"1"),this.storage.removeItem(cd),Promise.resolve(!0)):Promise.resolve(!1)}catch{return Promise.resolve(!1)}}_set(e,n){return this.storage.setItem(e,JSON.stringify(n)),Promise.resolve()}_get(e){const n=this.storage.getItem(e);return Promise.resolve(n?JSON.parse(n):null)}_remove(e){return this.storage.removeItem(e),Promise.resolve()}get storage(){return this.storageRetriever()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const uM=1e3,cM=10;class WC extends zC{constructor(){super(()=>window.localStorage,"LOCAL"),this.boundEventHandler=(e,n)=>this.onStorageEvent(e,n),this.listeners={},this.localCache={},this.pollTimer=null,this.fallbackToPolling=DC(),this._shouldAllowMigration=!0}forAllChangedKeys(e){for(const n of Object.keys(this.listeners)){const r=this.storage.getItem(n),i=this.localCache[n];r!==i&&e(n,i,r)}}onStorageEvent(e,n=!1){if(!e.key){this.forAllChangedKeys((o,a,u)=>{this.notifyListeners(o,u)});return}const r=e.key;n?this.detachListener():this.stopPolling();const i=()=>{const o=this.storage.getItem(r);!n&&this.localCache[r]===o||this.notifyListeners(r,o)},s=this.storage.getItem(r);TO()&&s!==e.newValue&&e.newValue!==e.oldValue?setTimeout(i,cM):i()}notifyListeners(e,n){this.localCache[e]=n;const r=this.listeners[e];if(r)for(const i of Array.from(r))i(n&&JSON.parse(n))}startPolling(){this.stopPolling(),this.pollTimer=setInterval(()=>{this.forAllChangedKeys((e,n,r)=>{this.onStorageEvent(new StorageEvent("storage",{key:e,oldValue:n,newValue:r}),!0)})},uM)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}attachListener(){window.addEventListener("storage",this.boundEventHandler)}detachListener(){window.removeEventListener("storage",this.boundEventHandler)}_addListener(e,n){Object.keys(this.listeners).length===0&&(this.fallbackToPolling?this.startPolling():this.attachListener()),this.listeners[e]||(this.listeners[e]=new Set,this.localCache[e]=this.storage.getItem(e)),this.listeners[e].add(n)}_removeListener(e,n){this.listeners[e]&&(this.listeners[e].delete(n),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&(this.detachListener(),this.stopPolling())}async _set(e,n){await super._set(e,n),this.localCache[e]=JSON.stringify(n)}async _get(e){const n=await super._get(e);return this.localCache[e]=JSON.stringify(n),n}async _remove(e){await super._remove(e),delete this.localCache[e]}}WC.type="LOCAL";const dM=WC;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class $C extends zC{constructor(){super(()=>window.sessionStorage,"SESSION")}_addListener(e,n){}_removeListener(e,n){}}$C.type="SESSION";const HC=$C;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function hM(t){return Promise.all(t.map(async e=>{try{return{fulfilled:!0,value:await e}}catch(n){return{fulfilled:!1,reason:n}}}))}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class lh{constructor(e){this.eventTarget=e,this.handlersMap={},this.boundEventHandler=this.handleEvent.bind(this)}static _getInstance(e){const n=this.receivers.find(i=>i.isListeningto(e));if(n)return n;const r=new lh(e);return this.receivers.push(r),r}isListeningto(e){return this.eventTarget===e}async handleEvent(e){const n=e,{eventId:r,eventType:i,data:s}=n.data,o=this.handlersMap[i];if(!(o!=null&&o.size))return;n.ports[0].postMessage({status:"ack",eventId:r,eventType:i});const a=Array.from(o).map(async c=>c(n.origin,s)),u=await hM(a);n.ports[0].postMessage({status:"done",eventId:r,eventType:i,response:u})}_subscribe(e,n){Object.keys(this.handlersMap).length===0&&this.eventTarget.addEventListener("message",this.boundEventHandler),this.handlersMap[e]||(this.handlersMap[e]=new Set),this.handlersMap[e].add(n)}_unsubscribe(e,n){this.handlersMap[e]&&n&&this.handlersMap[e].delete(n),(!n||this.handlersMap[e].size===0)&&delete this.handlersMap[e],Object.keys(this.handlersMap).length===0&&this.eventTarget.removeEventListener("message",this.boundEventHandler)}}lh.receivers=[];/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function iy(t="",e=10){let n="";for(let r=0;r<e;r++)n+=Math.floor(Math.random()*10);return t+n}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class fM{constructor(e){this.target=e,this.handlers=new Set}removeMessageHandler(e){e.messageChannel&&(e.messageChannel.port1.removeEventListener("message",e.onMessage),e.messageChannel.port1.close()),this.handlers.delete(e)}async _send(e,n,r=50){const i=typeof MessageChannel<"u"?new MessageChannel:null;if(!i)throw new Error("connection_unavailable");let s,o;return new Promise((a,u)=>{const c=iy("",20);i.port1.start();const h=setTimeout(()=>{u(new Error("unsupported_event"))},r);o={messageChannel:i,onMessage(p){const m=p;if(m.data.eventId===c)switch(m.data.status){case"ack":clearTimeout(h),s=setTimeout(()=>{u(new Error("timeout"))},3e3);break;case"done":clearTimeout(s),a(m.data.response);break;default:clearTimeout(h),clearTimeout(s),u(new Error("invalid_response"));break}}},this.handlers.add(o),i.port1.addEventListener("message",o.onMessage),this.target.postMessage({eventType:e,eventId:c,data:n},[i.port2])}).finally(()=>{o&&this.removeMessageHandler(o)})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Gn(){return window}function pM(t){Gn().location.href=t}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function qC(){return typeof Gn().WorkerGlobalScope<"u"&&typeof Gn().importScripts=="function"}async function mM(){if(!(navigator!=null&&navigator.serviceWorker))return null;try{return(await navigator.serviceWorker.ready).active}catch{return null}}function gM(){var t;return((t=navigator==null?void 0:navigator.serviceWorker)===null||t===void 0?void 0:t.controller)||null}function yM(){return qC()?self:null}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const GC="firebaseLocalStorageDb",_M=1,dd="firebaseLocalStorage",KC="fbase_key";class Xl{constructor(e){this.request=e}toPromise(){return new Promise((e,n)=>{this.request.addEventListener("success",()=>{e(this.request.result)}),this.request.addEventListener("error",()=>{n(this.request.error)})})}}function uh(t,e){return t.transaction([dd],e?"readwrite":"readonly").objectStore(dd)}function vM(){const t=indexedDB.deleteDatabase(GC);return new Xl(t).toPromise()}function Em(){const t=indexedDB.open(GC,_M);return new Promise((e,n)=>{t.addEventListener("error",()=>{n(t.error)}),t.addEventListener("upgradeneeded",()=>{const r=t.result;try{r.createObjectStore(dd,{keyPath:KC})}catch(i){n(i)}}),t.addEventListener("success",async()=>{const r=t.result;r.objectStoreNames.contains(dd)?e(r):(r.close(),await vM(),e(await Em()))})})}async function _E(t,e,n){const r=uh(t,!0).put({[KC]:e,value:n});return new Xl(r).toPromise()}async function wM(t,e){const n=uh(t,!1).get(e),r=await new Xl(n).toPromise();return r===void 0?null:r.value}function vE(t,e){const n=uh(t,!0).delete(e);return new Xl(n).toPromise()}const EM=800,TM=3;class QC{constructor(){this.type="LOCAL",this._shouldAllowMigration=!0,this.listeners={},this.localCache={},this.pollTimer=null,this.pendingWrites=0,this.receiver=null,this.sender=null,this.serviceWorkerReceiverAvailable=!1,this.activeServiceWorker=null,this._workerInitializationPromise=this.initializeServiceWorkerMessaging().then(()=>{},()=>{})}async _openDb(){return this.db?this.db:(this.db=await Em(),this.db)}async _withRetries(e){let n=0;for(;;)try{const r=await this._openDb();return await e(r)}catch(r){if(n++>TM)throw r;this.db&&(this.db.close(),this.db=void 0)}}async initializeServiceWorkerMessaging(){return qC()?this.initializeReceiver():this.initializeSender()}async initializeReceiver(){this.receiver=lh._getInstance(yM()),this.receiver._subscribe("keyChanged",async(e,n)=>({keyProcessed:(await this._poll()).includes(n.key)})),this.receiver._subscribe("ping",async(e,n)=>["keyChanged"])}async initializeSender(){var e,n;if(this.activeServiceWorker=await mM(),!this.activeServiceWorker)return;this.sender=new fM(this.activeServiceWorker);const r=await this.sender._send("ping",{},800);r&&!((e=r[0])===null||e===void 0)&&e.fulfilled&&!((n=r[0])===null||n===void 0)&&n.value.includes("keyChanged")&&(this.serviceWorkerReceiverAvailable=!0)}async notifyServiceWorker(e){if(!(!this.sender||!this.activeServiceWorker||gM()!==this.activeServiceWorker))try{await this.sender._send("keyChanged",{key:e},this.serviceWorkerReceiverAvailable?800:50)}catch{}}async _isAvailable(){try{if(!indexedDB)return!1;const e=await Em();return await _E(e,cd,"1"),await vE(e,cd),!0}catch{}return!1}async _withPendingWrite(e){this.pendingWrites++;try{await e()}finally{this.pendingWrites--}}async _set(e,n){return this._withPendingWrite(async()=>(await this._withRetries(r=>_E(r,e,n)),this.localCache[e]=n,this.notifyServiceWorker(e)))}async _get(e){const n=await this._withRetries(r=>wM(r,e));return this.localCache[e]=n,n}async _remove(e){return this._withPendingWrite(async()=>(await this._withRetries(n=>vE(n,e)),delete this.localCache[e],this.notifyServiceWorker(e)))}async _poll(){const e=await this._withRetries(i=>{const s=uh(i,!1).getAll();return new Xl(s).toPromise()});if(!e)return[];if(this.pendingWrites!==0)return[];const n=[],r=new Set;if(e.length!==0)for(const{fbase_key:i,value:s}of e)r.add(i),JSON.stringify(this.localCache[i])!==JSON.stringify(s)&&(this.notifyListeners(i,s),n.push(i));for(const i of Object.keys(this.localCache))this.localCache[i]&&!r.has(i)&&(this.notifyListeners(i,null),n.push(i));return n}notifyListeners(e,n){this.localCache[e]=n;const r=this.listeners[e];if(r)for(const i of Array.from(r))i(n)}startPolling(){this.stopPolling(),this.pollTimer=setInterval(async()=>this._poll(),EM)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}_addListener(e,n){Object.keys(this.listeners).length===0&&this.startPolling(),this.listeners[e]||(this.listeners[e]=new Set,this._get(e)),this.listeners[e].add(n)}_removeListener(e,n){this.listeners[e]&&(this.listeners[e].delete(n),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&this.stopPolling()}}QC.type="LOCAL";const SM=QC;new Kl(3e4,6e4);/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function IM(t,e){return e?yr(e):(Q(t._popupRedirectResolver,t,"argument-error"),t._popupRedirectResolver)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class sy extends ny{constructor(e){super("custom","custom"),this.params=e}_getIdTokenResponse(e){return co(e,this._buildIdpRequest())}_linkToIdToken(e,n){return co(e,this._buildIdpRequest(n))}_getReauthenticationResolver(e){return co(e,this._buildIdpRequest())}_buildIdpRequest(e){const n={requestUri:this.params.requestUri,sessionId:this.params.sessionId,postBody:this.params.postBody,tenantId:this.params.tenantId,pendingToken:this.params.pendingToken,returnSecureToken:!0,returnIdpCredential:!0};return e&&(n.idToken=e),n}}function CM(t){return UC(t.auth,new sy(t),t.bypassAuthState)}function xM(t){const{auth:e,user:n}=t;return Q(n,e,"internal-error"),VC(n,new sy(t),t.bypassAuthState)}async function kM(t){const{auth:e,user:n}=t;return Q(n,e,"internal-error"),XO(n,new sy(t),t.bypassAuthState)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class YC{constructor(e,n,r,i,s=!1){this.auth=e,this.resolver=r,this.user=i,this.bypassAuthState=s,this.pendingPromise=null,this.eventManager=null,this.filter=Array.isArray(n)?n:[n]}execute(){return new Promise(async(e,n)=>{this.pendingPromise={resolve:e,reject:n};try{this.eventManager=await this.resolver._initialize(this.auth),await this.onExecution(),this.eventManager.registerConsumer(this)}catch(r){this.reject(r)}})}async onAuthEvent(e){const{urlResponse:n,sessionId:r,postBody:i,tenantId:s,error:o,type:a}=e;if(o){this.reject(o);return}const u={auth:this.auth,requestUri:n,sessionId:r,tenantId:s||void 0,postBody:i||void 0,user:this.user,bypassAuthState:this.bypassAuthState};try{this.resolve(await this.getIdpTask(a)(u))}catch(c){this.reject(c)}}onError(e){this.reject(e)}getIdpTask(e){switch(e){case"signInViaPopup":case"signInViaRedirect":return CM;case"linkViaPopup":case"linkViaRedirect":return kM;case"reauthViaPopup":case"reauthViaRedirect":return xM;default:jn(this.auth,"internal-error")}}resolve(e){Rr(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.resolve(e),this.unregisterAndCleanUp()}reject(e){Rr(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.reject(e),this.unregisterAndCleanUp()}unregisterAndCleanUp(){this.eventManager&&this.eventManager.unregisterConsumer(this),this.pendingPromise=null,this.cleanUp()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const AM=new Kl(2e3,1e4);class eo extends YC{constructor(e,n,r,i,s){super(e,n,i,s),this.provider=r,this.authWindow=null,this.pollId=null,eo.currentPopupAction&&eo.currentPopupAction.cancel(),eo.currentPopupAction=this}async executeNotNull(){const e=await this.execute();return Q(e,this.auth,"internal-error"),e}async onExecution(){Rr(this.filter.length===1,"Popup operations only handle one event");const e=iy();this.authWindow=await this.resolver._openPopup(this.auth,this.provider,this.filter[0],e),this.authWindow.associatedEvent=e,this.resolver._originValidation(this.auth).catch(n=>{this.reject(n)}),this.resolver._isIframeWebStorageSupported(this.auth,n=>{n||this.reject(qn(this.auth,"web-storage-unsupported"))}),this.pollUserCancellation()}get eventId(){var e;return((e=this.authWindow)===null||e===void 0?void 0:e.associatedEvent)||null}cancel(){this.reject(qn(this.auth,"cancelled-popup-request"))}cleanUp(){this.authWindow&&this.authWindow.close(),this.pollId&&window.clearTimeout(this.pollId),this.authWindow=null,this.pollId=null,eo.currentPopupAction=null}pollUserCancellation(){const e=()=>{var n,r;if(!((r=(n=this.authWindow)===null||n===void 0?void 0:n.window)===null||r===void 0)&&r.closed){this.pollId=window.setTimeout(()=>{this.pollId=null,this.reject(qn(this.auth,"popup-closed-by-user"))},8e3);return}this.pollId=window.setTimeout(e,AM.get())};e()}}eo.currentPopupAction=null;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const RM="pendingRedirect",Tc=new Map;class bM extends YC{constructor(e,n,r=!1){super(e,["signInViaRedirect","linkViaRedirect","reauthViaRedirect","unknown"],n,void 0,r),this.eventId=null}async execute(){let e=Tc.get(this.auth._key());if(!e){try{const r=await PM(this.resolver,this.auth)?await super.execute():null;e=()=>Promise.resolve(r)}catch(n){e=()=>Promise.reject(n)}Tc.set(this.auth._key(),e)}return this.bypassAuthState||Tc.set(this.auth._key(),()=>Promise.resolve(null)),e()}async onAuthEvent(e){if(e.type==="signInViaRedirect")return super.onAuthEvent(e);if(e.type==="unknown"){this.resolve(null);return}if(e.eventId){const n=await this.auth._redirectUserForId(e.eventId);if(n)return this.user=n,super.onAuthEvent(e);this.resolve(null)}}async onExecution(){}cleanUp(){}}async function PM(t,e){const n=OM(e),r=DM(t);if(!await r._isAvailable())return!1;const i=await r._get(n)==="true";return await r._remove(n),i}function NM(t,e){Tc.set(t._key(),e)}function DM(t){return yr(t._redirectPersistence)}function OM(t){return Ec(RM,t.config.apiKey,t.name)}async function MM(t,e,n=!1){if(Wn(t.app))return Promise.reject(Er(t));const r=Ni(t),i=IM(r,e),o=await new bM(r,i,n).execute();return o&&!n&&(delete o.user._redirectEventId,await r._persistUserIfCurrent(o.user),await r._setRedirectUser(null,e)),o}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const LM=10*60*1e3;class jM{constructor(e){this.auth=e,this.cachedEventUids=new Set,this.consumers=new Set,this.queuedRedirectEvent=null,this.hasHandledPotentialRedirect=!1,this.lastProcessedEventTime=Date.now()}registerConsumer(e){this.consumers.add(e),this.queuedRedirectEvent&&this.isEventForConsumer(this.queuedRedirectEvent,e)&&(this.sendToConsumer(this.queuedRedirectEvent,e),this.saveEventToCache(this.queuedRedirectEvent),this.queuedRedirectEvent=null)}unregisterConsumer(e){this.consumers.delete(e)}onEvent(e){if(this.hasEventBeenHandled(e))return!1;let n=!1;return this.consumers.forEach(r=>{this.isEventForConsumer(e,r)&&(n=!0,this.sendToConsumer(e,r),this.saveEventToCache(e))}),this.hasHandledPotentialRedirect||!FM(e)||(this.hasHandledPotentialRedirect=!0,n||(this.queuedRedirectEvent=e,n=!0)),n}sendToConsumer(e,n){var r;if(e.error&&!XC(e)){const i=((r=e.error.code)===null||r===void 0?void 0:r.split("auth/")[1])||"internal-error";n.onError(qn(this.auth,i))}else n.onAuthEvent(e)}isEventForConsumer(e,n){const r=n.eventId===null||!!e.eventId&&e.eventId===n.eventId;return n.filter.includes(e.type)&&r}hasEventBeenHandled(e){return Date.now()-this.lastProcessedEventTime>=LM&&this.cachedEventUids.clear(),this.cachedEventUids.has(wE(e))}saveEventToCache(e){this.cachedEventUids.add(wE(e)),this.lastProcessedEventTime=Date.now()}}function wE(t){return[t.type,t.eventId,t.sessionId,t.tenantId].filter(e=>e).join("-")}function XC({type:t,error:e}){return t==="unknown"&&(e==null?void 0:e.code)==="auth/no-auth-event"}function FM(t){switch(t.type){case"signInViaRedirect":case"linkViaRedirect":case"reauthViaRedirect":return!0;case"unknown":return XC(t);default:return!1}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function VM(t,e={}){return nr(t,"GET","/v1/projects",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const UM=/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,BM=/^https?/;async function zM(t){if(t.config.emulator)return;const{authorizedDomains:e}=await VM(t);for(const n of e)try{if(WM(n))return}catch{}jn(t,"unauthorized-domain")}function WM(t){const e=vm(),{protocol:n,hostname:r}=new URL(e);if(t.startsWith("chrome-extension://")){const o=new URL(t);return o.hostname===""&&r===""?n==="chrome-extension:"&&t.replace("chrome-extension://","")===e.replace("chrome-extension://",""):n==="chrome-extension:"&&o.hostname===r}if(!BM.test(n))return!1;if(UM.test(t))return r===t;const i=t.replace(/\./g,"\\.");return new RegExp("^(.+\\."+i+"|"+i+")$","i").test(r)}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const $M=new Kl(3e4,6e4);function EE(){const t=Gn().___jsl;if(t!=null&&t.H){for(const e of Object.keys(t.H))if(t.H[e].r=t.H[e].r||[],t.H[e].L=t.H[e].L||[],t.H[e].r=[...t.H[e].L],t.CP)for(let n=0;n<t.CP.length;n++)t.CP[n]=null}}function HM(t){return new Promise((e,n)=>{var r,i,s;function o(){EE(),gapi.load("gapi.iframes",{callback:()=>{e(gapi.iframes.getContext())},ontimeout:()=>{EE(),n(qn(t,"network-request-failed"))},timeout:$M.get()})}if(!((i=(r=Gn().gapi)===null||r===void 0?void 0:r.iframes)===null||i===void 0)&&i.Iframe)e(gapi.iframes.getContext());else if(!((s=Gn().gapi)===null||s===void 0)&&s.load)o();else{const a=PO("iframefcb");return Gn()[a]=()=>{gapi.load?o():n(qn(t,"network-request-failed"))},MC(`${bO()}?onload=${a}`).catch(u=>n(u))}}).catch(e=>{throw Sc=null,e})}let Sc=null;function qM(t){return Sc=Sc||HM(t),Sc}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const GM=new Kl(5e3,15e3),KM="__/auth/iframe",QM="emulator/auth/iframe",YM={style:{position:"absolute",top:"-100px",width:"1px",height:"1px"},"aria-hidden":"true",tabindex:"-1"},XM=new Map([["identitytoolkit.googleapis.com","p"],["staging-identitytoolkit.sandbox.googleapis.com","s"],["test-identitytoolkit.sandbox.googleapis.com","t"]]);function JM(t){const e=t.config;Q(e.authDomain,t,"auth-domain-config-required");const n=e.emulator?Zg(e,QM):`https://${t.config.authDomain}/${KM}`,r={apiKey:e.apiKey,appName:t.name,v:Cs},i=XM.get(t.config.apiHost);i&&(r.eid=i);const s=t._getFrameworks();return s.length&&(r.fw=s.join(",")),`${n}?${Vo(r).slice(1)}`}async function ZM(t){const e=await qM(t),n=Gn().gapi;return Q(n,t,"internal-error"),e.open({where:document.body,url:JM(t),messageHandlersFilter:n.iframes.CROSS_ORIGIN_IFRAMES_FILTER,attributes:YM,dontclear:!0},r=>new Promise(async(i,s)=>{await r.restyle({setHideOnLeave:!1});const o=qn(t,"network-request-failed"),a=Gn().setTimeout(()=>{s(o)},GM.get());function u(){Gn().clearTimeout(a),i(r)}r.ping(u).then(u,()=>{s(o)})}))}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const e2={location:"yes",resizable:"yes",statusbar:"yes",toolbar:"no"},t2=500,n2=600,r2="_blank",i2="http://localhost";class TE{constructor(e){this.window=e,this.associatedEvent=null}close(){if(this.window)try{this.window.close()}catch{}}}function s2(t,e,n,r=t2,i=n2){const s=Math.max((window.screen.availHeight-i)/2,0).toString(),o=Math.max((window.screen.availWidth-r)/2,0).toString();let a="";const u=Object.assign(Object.assign({},e2),{width:r.toString(),height:i.toString(),top:s,left:o}),c=Nt().toLowerCase();n&&(a=AC(c)?r2:n),xC(c)&&(e=e||i2,u.scrollbars="yes");const h=Object.entries(u).reduce((m,[y,T])=>`${m}${y}=${T},`,"");if(EO(c)&&a!=="_self")return o2(e||"",a),new TE(null);const p=window.open(e||"",a,h);Q(p,t,"popup-blocked");try{p.focus()}catch{}return new TE(p)}function o2(t,e){const n=document.createElement("a");n.href=t,n.target=e;const r=document.createEvent("MouseEvent");r.initMouseEvent("click",!0,!0,window,1,0,0,0,0,!1,!1,!1,!1,1,null),n.dispatchEvent(r)}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const a2="__/auth/handler",l2="emulator/auth/handler",u2=encodeURIComponent("fac");async function SE(t,e,n,r,i,s){Q(t.config.authDomain,t,"auth-domain-config-required"),Q(t.config.apiKey,t,"invalid-api-key");const o={apiKey:t.config.apiKey,appName:t.name,authType:n,redirectUrl:r,v:Cs,eventId:i};if(e instanceof jC){e.setDefaultLanguage(t.languageCode),o.providerId=e.providerId||"",fm(e.getCustomParameters())||(o.customParameters=JSON.stringify(e.getCustomParameters()));for(const[h,p]of Object.entries({}))o[h]=p}if(e instanceof Yl){const h=e.getScopes().filter(p=>p!=="");h.length>0&&(o.scopes=h.join(","))}t.tenantId&&(o.tid=t.tenantId);const a=o;for(const h of Object.keys(a))a[h]===void 0&&delete a[h];const u=await t._getAppCheckToken(),c=u?`#${u2}=${encodeURIComponent(u)}`:"";return`${c2(t)}?${Vo(a).slice(1)}${c}`}function c2({config:t}){return t.emulator?Zg(t,l2):`https://${t.authDomain}/${a2}`}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Kf="webStorageSupport";class d2{constructor(){this.eventManagers={},this.iframes={},this.originValidationPromises={},this._redirectPersistence=HC,this._completeRedirectFn=MM,this._overrideRedirectResult=NM}async _openPopup(e,n,r,i){var s;Rr((s=this.eventManagers[e._key()])===null||s===void 0?void 0:s.manager,"_initialize() not called before _openPopup()");const o=await SE(e,n,r,vm(),i);return s2(e,o,iy())}async _openRedirect(e,n,r,i){await this._originValidation(e);const s=await SE(e,n,r,vm(),i);return pM(s),new Promise(()=>{})}_initialize(e){const n=e._key();if(this.eventManagers[n]){const{manager:i,promise:s}=this.eventManagers[n];return i?Promise.resolve(i):(Rr(s,"If manager is not set, promise should be"),s)}const r=this.initAndGetManager(e);return this.eventManagers[n]={promise:r},r.catch(()=>{delete this.eventManagers[n]}),r}async initAndGetManager(e){const n=await ZM(e),r=new jM(e);return n.register("authEvent",i=>(Q(i==null?void 0:i.authEvent,e,"invalid-auth-event"),{status:r.onEvent(i.authEvent)?"ACK":"ERROR"}),gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER),this.eventManagers[e._key()]={manager:r},this.iframes[e._key()]=n,r}_isIframeWebStorageSupported(e,n){this.iframes[e._key()].send(Kf,{type:Kf},i=>{var s;const o=(s=i==null?void 0:i[0])===null||s===void 0?void 0:s[Kf];o!==void 0&&n(!!o),jn(e,"internal-error")},gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER)}_originValidation(e){const n=e._key();return this.originValidationPromises[n]||(this.originValidationPromises[n]=zM(e)),this.originValidationPromises[n]}get _shouldInitProactively(){return DC()||kC()||ty()}}const h2=d2;var IE="@firebase/auth",CE="1.7.9";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class f2{constructor(e){this.auth=e,this.internalListeners=new Map}getUid(){var e;return this.assertAuthConfigured(),((e=this.auth.currentUser)===null||e===void 0?void 0:e.uid)||null}async getToken(e){return this.assertAuthConfigured(),await this.auth._initializationPromise,this.auth.currentUser?{accessToken:await this.auth.currentUser.getIdToken(e)}:null}addAuthTokenListener(e){if(this.assertAuthConfigured(),this.internalListeners.has(e))return;const n=this.auth.onIdTokenChanged(r=>{e((r==null?void 0:r.stsTokenManager.accessToken)||null)});this.internalListeners.set(e,n),this.updateProactiveRefresh()}removeAuthTokenListener(e){this.assertAuthConfigured();const n=this.internalListeners.get(e);n&&(this.internalListeners.delete(e),n(),this.updateProactiveRefresh())}assertAuthConfigured(){Q(this.auth._initializationPromise,"dependent-sdk-initialized-before-auth")}updateProactiveRefresh(){this.internalListeners.size>0?this.auth._startProactiveRefresh():this.auth._stopProactiveRefresh()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function p2(t){switch(t){case"Node":return"node";case"ReactNative":return"rn";case"Worker":return"webworker";case"Cordova":return"cordova";case"WebExtension":return"web-extension";default:return}}function m2(t){Ln(new wn("auth",(e,{options:n})=>{const r=e.getProvider("app").getImmediate(),i=e.getProvider("heartbeat"),s=e.getProvider("app-check-internal"),{apiKey:o,authDomain:a}=r.options;Q(o&&!o.includes(":"),"invalid-api-key",{appName:r.name});const u={apiKey:o,authDomain:a,clientPlatform:t,apiHost:"identitytoolkit.googleapis.com",tokenApiHost:"securetoken.googleapis.com",apiScheme:"https",sdkClientVersion:OC(t)},c=new kO(r,i,s,u);return LO(c,n),c},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((e,n,r)=>{e.getProvider("auth-internal").initialize()})),Ln(new wn("auth-internal",e=>{const n=Ni(e.getProvider("auth").getImmediate());return(r=>new f2(r))(n)},"PRIVATE").setInstantiationMode("EXPLICIT")),Qt(IE,CE,p2(t)),Qt(IE,CE,"esm2017")}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const g2=5*60,y2=oC("authIdTokenMaxAge")||g2;let xE=null;const _2=t=>async e=>{const n=e&&await e.getIdTokenResult(),r=n&&(new Date().getTime()-Date.parse(n.issuedAtTime))/1e3;if(r&&r>y2)return;const i=n==null?void 0:n.token;xE!==i&&(xE=i,await fetch(t,{method:i?"POST":"DELETE",headers:i?{Authorization:`Bearer ${i}`}:{}}))};function v2(t=oh()){const e=Is(t,"auth");if(e.isInitialized())return e.getImmediate();const n=MO(t,{popupRedirectResolver:h2,persistence:[SM,dM,HC]}),r=oC("authTokenSyncURL");if(r&&typeof isSecureContext=="boolean"&&isSecureContext){const s=new URL(r,location.origin);if(location.origin===s.origin){const o=_2(s.toString());oM(n,o,()=>o(n.currentUser)),sM(n,a=>o(a))}}const i=rC("auth");return i&&jO(n,`http://${i}`),n}function w2(){var t,e;return(e=(t=document.getElementsByTagName("head"))===null||t===void 0?void 0:t[0])!==null&&e!==void 0?e:document}AO({loadJS(t){return new Promise((e,n)=>{const r=document.createElement("script");r.setAttribute("src",t),r.onload=e,r.onerror=i=>{const s=qn("internal-error");s.customData=i,n(s)},r.type="text/javascript",r.charset="UTF-8",w2().appendChild(r)})},gapiScript:"https://apis.google.com/js/api.js",recaptchaV2Script:"https://www.google.com/recaptcha/api.js",recaptchaEnterpriseScript:"https://www.google.com/recaptcha/enterprise.js?render="});m2("Browser");var kE=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var rs,JC;(function(){var t;/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/function e(E,_){function v(){}v.prototype=_.prototype,E.D=_.prototype,E.prototype=new v,E.prototype.constructor=E,E.C=function(C,x,D){for(var R=Array(arguments.length-2),tt=2;tt<arguments.length;tt++)R[tt-2]=arguments[tt];return _.prototype[x].apply(C,R)}}function n(){this.blockSize=-1}function r(){this.blockSize=-1,this.blockSize=64,this.g=Array(4),this.B=Array(this.blockSize),this.o=this.h=0,this.s()}e(r,n),r.prototype.s=function(){this.g[0]=1732584193,this.g[1]=4023233417,this.g[2]=2562383102,this.g[3]=271733878,this.o=this.h=0};function i(E,_,v){v||(v=0);var C=Array(16);if(typeof _=="string")for(var x=0;16>x;++x)C[x]=_.charCodeAt(v++)|_.charCodeAt(v++)<<8|_.charCodeAt(v++)<<16|_.charCodeAt(v++)<<24;else for(x=0;16>x;++x)C[x]=_[v++]|_[v++]<<8|_[v++]<<16|_[v++]<<24;_=E.g[0],v=E.g[1],x=E.g[2];var D=E.g[3],R=_+(D^v&(x^D))+C[0]+3614090360&4294967295;_=v+(R<<7&4294967295|R>>>25),R=D+(x^_&(v^x))+C[1]+3905402710&4294967295,D=_+(R<<12&4294967295|R>>>20),R=x+(v^D&(_^v))+C[2]+606105819&4294967295,x=D+(R<<17&4294967295|R>>>15),R=v+(_^x&(D^_))+C[3]+3250441966&4294967295,v=x+(R<<22&4294967295|R>>>10),R=_+(D^v&(x^D))+C[4]+4118548399&4294967295,_=v+(R<<7&4294967295|R>>>25),R=D+(x^_&(v^x))+C[5]+1200080426&4294967295,D=_+(R<<12&4294967295|R>>>20),R=x+(v^D&(_^v))+C[6]+2821735955&4294967295,x=D+(R<<17&4294967295|R>>>15),R=v+(_^x&(D^_))+C[7]+4249261313&4294967295,v=x+(R<<22&4294967295|R>>>10),R=_+(D^v&(x^D))+C[8]+1770035416&4294967295,_=v+(R<<7&4294967295|R>>>25),R=D+(x^_&(v^x))+C[9]+2336552879&4294967295,D=_+(R<<12&4294967295|R>>>20),R=x+(v^D&(_^v))+C[10]+4294925233&4294967295,x=D+(R<<17&4294967295|R>>>15),R=v+(_^x&(D^_))+C[11]+2304563134&4294967295,v=x+(R<<22&4294967295|R>>>10),R=_+(D^v&(x^D))+C[12]+1804603682&4294967295,_=v+(R<<7&4294967295|R>>>25),R=D+(x^_&(v^x))+C[13]+4254626195&4294967295,D=_+(R<<12&4294967295|R>>>20),R=x+(v^D&(_^v))+C[14]+2792965006&4294967295,x=D+(R<<17&4294967295|R>>>15),R=v+(_^x&(D^_))+C[15]+1236535329&4294967295,v=x+(R<<22&4294967295|R>>>10),R=_+(x^D&(v^x))+C[1]+4129170786&4294967295,_=v+(R<<5&4294967295|R>>>27),R=D+(v^x&(_^v))+C[6]+3225465664&4294967295,D=_+(R<<9&4294967295|R>>>23),R=x+(_^v&(D^_))+C[11]+643717713&4294967295,x=D+(R<<14&4294967295|R>>>18),R=v+(D^_&(x^D))+C[0]+3921069994&4294967295,v=x+(R<<20&4294967295|R>>>12),R=_+(x^D&(v^x))+C[5]+3593408605&4294967295,_=v+(R<<5&4294967295|R>>>27),R=D+(v^x&(_^v))+C[10]+38016083&4294967295,D=_+(R<<9&4294967295|R>>>23),R=x+(_^v&(D^_))+C[15]+3634488961&4294967295,x=D+(R<<14&4294967295|R>>>18),R=v+(D^_&(x^D))+C[4]+3889429448&4294967295,v=x+(R<<20&4294967295|R>>>12),R=_+(x^D&(v^x))+C[9]+568446438&4294967295,_=v+(R<<5&4294967295|R>>>27),R=D+(v^x&(_^v))+C[14]+3275163606&4294967295,D=_+(R<<9&4294967295|R>>>23),R=x+(_^v&(D^_))+C[3]+4107603335&4294967295,x=D+(R<<14&4294967295|R>>>18),R=v+(D^_&(x^D))+C[8]+1163531501&4294967295,v=x+(R<<20&4294967295|R>>>12),R=_+(x^D&(v^x))+C[13]+2850285829&4294967295,_=v+(R<<5&4294967295|R>>>27),R=D+(v^x&(_^v))+C[2]+4243563512&4294967295,D=_+(R<<9&4294967295|R>>>23),R=x+(_^v&(D^_))+C[7]+1735328473&4294967295,x=D+(R<<14&4294967295|R>>>18),R=v+(D^_&(x^D))+C[12]+2368359562&4294967295,v=x+(R<<20&4294967295|R>>>12),R=_+(v^x^D)+C[5]+4294588738&4294967295,_=v+(R<<4&4294967295|R>>>28),R=D+(_^v^x)+C[8]+2272392833&4294967295,D=_+(R<<11&4294967295|R>>>21),R=x+(D^_^v)+C[11]+1839030562&4294967295,x=D+(R<<16&4294967295|R>>>16),R=v+(x^D^_)+C[14]+4259657740&4294967295,v=x+(R<<23&4294967295|R>>>9),R=_+(v^x^D)+C[1]+2763975236&4294967295,_=v+(R<<4&4294967295|R>>>28),R=D+(_^v^x)+C[4]+1272893353&4294967295,D=_+(R<<11&4294967295|R>>>21),R=x+(D^_^v)+C[7]+4139469664&4294967295,x=D+(R<<16&4294967295|R>>>16),R=v+(x^D^_)+C[10]+3200236656&4294967295,v=x+(R<<23&4294967295|R>>>9),R=_+(v^x^D)+C[13]+681279174&4294967295,_=v+(R<<4&4294967295|R>>>28),R=D+(_^v^x)+C[0]+3936430074&4294967295,D=_+(R<<11&4294967295|R>>>21),R=x+(D^_^v)+C[3]+3572445317&4294967295,x=D+(R<<16&4294967295|R>>>16),R=v+(x^D^_)+C[6]+76029189&4294967295,v=x+(R<<23&4294967295|R>>>9),R=_+(v^x^D)+C[9]+3654602809&4294967295,_=v+(R<<4&4294967295|R>>>28),R=D+(_^v^x)+C[12]+3873151461&4294967295,D=_+(R<<11&4294967295|R>>>21),R=x+(D^_^v)+C[15]+530742520&4294967295,x=D+(R<<16&4294967295|R>>>16),R=v+(x^D^_)+C[2]+3299628645&4294967295,v=x+(R<<23&4294967295|R>>>9),R=_+(x^(v|~D))+C[0]+4096336452&4294967295,_=v+(R<<6&4294967295|R>>>26),R=D+(v^(_|~x))+C[7]+1126891415&4294967295,D=_+(R<<10&4294967295|R>>>22),R=x+(_^(D|~v))+C[14]+2878612391&4294967295,x=D+(R<<15&4294967295|R>>>17),R=v+(D^(x|~_))+C[5]+4237533241&4294967295,v=x+(R<<21&4294967295|R>>>11),R=_+(x^(v|~D))+C[12]+1700485571&4294967295,_=v+(R<<6&4294967295|R>>>26),R=D+(v^(_|~x))+C[3]+2399980690&4294967295,D=_+(R<<10&4294967295|R>>>22),R=x+(_^(D|~v))+C[10]+4293915773&4294967295,x=D+(R<<15&4294967295|R>>>17),R=v+(D^(x|~_))+C[1]+2240044497&4294967295,v=x+(R<<21&4294967295|R>>>11),R=_+(x^(v|~D))+C[8]+1873313359&4294967295,_=v+(R<<6&4294967295|R>>>26),R=D+(v^(_|~x))+C[15]+4264355552&4294967295,D=_+(R<<10&4294967295|R>>>22),R=x+(_^(D|~v))+C[6]+2734768916&4294967295,x=D+(R<<15&4294967295|R>>>17),R=v+(D^(x|~_))+C[13]+1309151649&4294967295,v=x+(R<<21&4294967295|R>>>11),R=_+(x^(v|~D))+C[4]+4149444226&4294967295,_=v+(R<<6&4294967295|R>>>26),R=D+(v^(_|~x))+C[11]+3174756917&4294967295,D=_+(R<<10&4294967295|R>>>22),R=x+(_^(D|~v))+C[2]+718787259&4294967295,x=D+(R<<15&4294967295|R>>>17),R=v+(D^(x|~_))+C[9]+3951481745&4294967295,E.g[0]=E.g[0]+_&4294967295,E.g[1]=E.g[1]+(x+(R<<21&4294967295|R>>>11))&4294967295,E.g[2]=E.g[2]+x&4294967295,E.g[3]=E.g[3]+D&4294967295}r.prototype.u=function(E,_){_===void 0&&(_=E.length);for(var v=_-this.blockSize,C=this.B,x=this.h,D=0;D<_;){if(x==0)for(;D<=v;)i(this,E,D),D+=this.blockSize;if(typeof E=="string"){for(;D<_;)if(C[x++]=E.charCodeAt(D++),x==this.blockSize){i(this,C),x=0;break}}else for(;D<_;)if(C[x++]=E[D++],x==this.blockSize){i(this,C),x=0;break}}this.h=x,this.o+=_},r.prototype.v=function(){var E=Array((56>this.h?this.blockSize:2*this.blockSize)-this.h);E[0]=128;for(var _=1;_<E.length-8;++_)E[_]=0;var v=8*this.o;for(_=E.length-8;_<E.length;++_)E[_]=v&255,v/=256;for(this.u(E),E=Array(16),_=v=0;4>_;++_)for(var C=0;32>C;C+=8)E[v++]=this.g[_]>>>C&255;return E};function s(E,_){var v=a;return Object.prototype.hasOwnProperty.call(v,E)?v[E]:v[E]=_(E)}function o(E,_){this.h=_;for(var v=[],C=!0,x=E.length-1;0<=x;x--){var D=E[x]|0;C&&D==_||(v[x]=D,C=!1)}this.g=v}var a={};function u(E){return-128<=E&&128>E?s(E,function(_){return new o([_|0],0>_?-1:0)}):new o([E|0],0>E?-1:0)}function c(E){if(isNaN(E)||!isFinite(E))return p;if(0>E)return b(c(-E));for(var _=[],v=1,C=0;E>=v;C++)_[C]=E/v|0,v*=4294967296;return new o(_,0)}function h(E,_){if(E.length==0)throw Error("number format error: empty string");if(_=_||10,2>_||36<_)throw Error("radix out of range: "+_);if(E.charAt(0)=="-")return b(h(E.substring(1),_));if(0<=E.indexOf("-"))throw Error('number format error: interior "-" character');for(var v=c(Math.pow(_,8)),C=p,x=0;x<E.length;x+=8){var D=Math.min(8,E.length-x),R=parseInt(E.substring(x,x+D),_);8>D?(D=c(Math.pow(_,D)),C=C.j(D).add(c(R))):(C=C.j(v),C=C.add(c(R)))}return C}var p=u(0),m=u(1),y=u(16777216);t=o.prototype,t.m=function(){if(A(this))return-b(this).m();for(var E=0,_=1,v=0;v<this.g.length;v++){var C=this.i(v);E+=(0<=C?C:4294967296+C)*_,_*=4294967296}return E},t.toString=function(E){if(E=E||10,2>E||36<E)throw Error("radix out of range: "+E);if(T(this))return"0";if(A(this))return"-"+b(this).toString(E);for(var _=c(Math.pow(E,6)),v=this,C="";;){var x=M(v,_).g;v=I(v,x.j(_));var D=((0<v.g.length?v.g[0]:v.h)>>>0).toString(E);if(v=x,T(v))return D+C;for(;6>D.length;)D="0"+D;C=D+C}},t.i=function(E){return 0>E?0:E<this.g.length?this.g[E]:this.h};function T(E){if(E.h!=0)return!1;for(var _=0;_<E.g.length;_++)if(E.g[_]!=0)return!1;return!0}function A(E){return E.h==-1}t.l=function(E){return E=I(this,E),A(E)?-1:T(E)?0:1};function b(E){for(var _=E.g.length,v=[],C=0;C<_;C++)v[C]=~E.g[C];return new o(v,~E.h).add(m)}t.abs=function(){return A(this)?b(this):this},t.add=function(E){for(var _=Math.max(this.g.length,E.g.length),v=[],C=0,x=0;x<=_;x++){var D=C+(this.i(x)&65535)+(E.i(x)&65535),R=(D>>>16)+(this.i(x)>>>16)+(E.i(x)>>>16);C=R>>>16,D&=65535,R&=65535,v[x]=R<<16|D}return new o(v,v[v.length-1]&-2147483648?-1:0)};function I(E,_){return E.add(b(_))}t.j=function(E){if(T(this)||T(E))return p;if(A(this))return A(E)?b(this).j(b(E)):b(b(this).j(E));if(A(E))return b(this.j(b(E)));if(0>this.l(y)&&0>E.l(y))return c(this.m()*E.m());for(var _=this.g.length+E.g.length,v=[],C=0;C<2*_;C++)v[C]=0;for(C=0;C<this.g.length;C++)for(var x=0;x<E.g.length;x++){var D=this.i(C)>>>16,R=this.i(C)&65535,tt=E.i(x)>>>16,Vn=E.i(x)&65535;v[2*C+2*x]+=R*Vn,S(v,2*C+2*x),v[2*C+2*x+1]+=D*Vn,S(v,2*C+2*x+1),v[2*C+2*x+1]+=R*tt,S(v,2*C+2*x+1),v[2*C+2*x+2]+=D*tt,S(v,2*C+2*x+2)}for(C=0;C<_;C++)v[C]=v[2*C+1]<<16|v[2*C];for(C=_;C<2*_;C++)v[C]=0;return new o(v,0)};function S(E,_){for(;(E[_]&65535)!=E[_];)E[_+1]+=E[_]>>>16,E[_]&=65535,_++}function k(E,_){this.g=E,this.h=_}function M(E,_){if(T(_))throw Error("division by zero");if(T(E))return new k(p,p);if(A(E))return _=M(b(E),_),new k(b(_.g),b(_.h));if(A(_))return _=M(E,b(_)),new k(b(_.g),_.h);if(30<E.g.length){if(A(E)||A(_))throw Error("slowDivide_ only works with positive integers.");for(var v=m,C=_;0>=C.l(E);)v=P(v),C=P(C);var x=L(v,1),D=L(C,1);for(C=L(C,2),v=L(v,2);!T(C);){var R=D.add(C);0>=R.l(E)&&(x=x.add(v),D=R),C=L(C,1),v=L(v,1)}return _=I(E,x.j(_)),new k(x,_)}for(x=p;0<=E.l(_);){for(v=Math.max(1,Math.floor(E.m()/_.m())),C=Math.ceil(Math.log(v)/Math.LN2),C=48>=C?1:Math.pow(2,C-48),D=c(v),R=D.j(_);A(R)||0<R.l(E);)v-=C,D=c(v),R=D.j(_);T(D)&&(D=m),x=x.add(D),E=I(E,R)}return new k(x,E)}t.A=function(E){return M(this,E).h},t.and=function(E){for(var _=Math.max(this.g.length,E.g.length),v=[],C=0;C<_;C++)v[C]=this.i(C)&E.i(C);return new o(v,this.h&E.h)},t.or=function(E){for(var _=Math.max(this.g.length,E.g.length),v=[],C=0;C<_;C++)v[C]=this.i(C)|E.i(C);return new o(v,this.h|E.h)},t.xor=function(E){for(var _=Math.max(this.g.length,E.g.length),v=[],C=0;C<_;C++)v[C]=this.i(C)^E.i(C);return new o(v,this.h^E.h)};function P(E){for(var _=E.g.length+1,v=[],C=0;C<_;C++)v[C]=E.i(C)<<1|E.i(C-1)>>>31;return new o(v,E.h)}function L(E,_){var v=_>>5;_%=32;for(var C=E.g.length-v,x=[],D=0;D<C;D++)x[D]=0<_?E.i(D+v)>>>_|E.i(D+v+1)<<32-_:E.i(D+v);return new o(x,E.h)}r.prototype.digest=r.prototype.v,r.prototype.reset=r.prototype.s,r.prototype.update=r.prototype.u,JC=r,o.prototype.add=o.prototype.add,o.prototype.multiply=o.prototype.j,o.prototype.modulo=o.prototype.A,o.prototype.compare=o.prototype.l,o.prototype.toNumber=o.prototype.m,o.prototype.toString=o.prototype.toString,o.prototype.getBits=o.prototype.i,o.fromNumber=c,o.fromString=h,rs=o}).apply(typeof kE<"u"?kE:typeof self<"u"?self:typeof window<"u"?window:{});var Ku=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var ZC,Na,ex,Ic,Tm,tx,nx,rx;(function(){var t,e=typeof Object.defineProperties=="function"?Object.defineProperty:function(l,f,g){return l==Array.prototype||l==Object.prototype||(l[f]=g.value),l};function n(l){l=[typeof globalThis=="object"&&globalThis,l,typeof window=="object"&&window,typeof self=="object"&&self,typeof Ku=="object"&&Ku];for(var f=0;f<l.length;++f){var g=l[f];if(g&&g.Math==Math)return g}throw Error("Cannot find global object")}var r=n(this);function i(l,f){if(f)e:{var g=r;l=l.split(".");for(var w=0;w<l.length-1;w++){var O=l[w];if(!(O in g))break e;g=g[O]}l=l[l.length-1],w=g[l],f=f(w),f!=w&&f!=null&&e(g,l,{configurable:!0,writable:!0,value:f})}}function s(l,f){l instanceof String&&(l+="");var g=0,w=!1,O={next:function(){if(!w&&g<l.length){var j=g++;return{value:f(j,l[j]),done:!1}}return w=!0,{done:!0,value:void 0}}};return O[Symbol.iterator]=function(){return O},O}i("Array.prototype.values",function(l){return l||function(){return s(this,function(f,g){return g})}});/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/var o=o||{},a=this||self;function u(l){var f=typeof l;return f=f!="object"?f:l?Array.isArray(l)?"array":f:"null",f=="array"||f=="object"&&typeof l.length=="number"}function c(l){var f=typeof l;return f=="object"&&l!=null||f=="function"}function h(l,f,g){return l.call.apply(l.bind,arguments)}function p(l,f,g){if(!l)throw Error();if(2<arguments.length){var w=Array.prototype.slice.call(arguments,2);return function(){var O=Array.prototype.slice.call(arguments);return Array.prototype.unshift.apply(O,w),l.apply(f,O)}}return function(){return l.apply(f,arguments)}}function m(l,f,g){return m=Function.prototype.bind&&Function.prototype.bind.toString().indexOf("native code")!=-1?h:p,m.apply(null,arguments)}function y(l,f){var g=Array.prototype.slice.call(arguments,1);return function(){var w=g.slice();return w.push.apply(w,arguments),l.apply(this,w)}}function T(l,f){function g(){}g.prototype=f.prototype,l.aa=f.prototype,l.prototype=new g,l.prototype.constructor=l,l.Qb=function(w,O,j){for(var z=Array(arguments.length-2),Ee=2;Ee<arguments.length;Ee++)z[Ee-2]=arguments[Ee];return f.prototype[O].apply(w,z)}}function A(l){const f=l.length;if(0<f){const g=Array(f);for(let w=0;w<f;w++)g[w]=l[w];return g}return[]}function b(l,f){for(let g=1;g<arguments.length;g++){const w=arguments[g];if(u(w)){const O=l.length||0,j=w.length||0;l.length=O+j;for(let z=0;z<j;z++)l[O+z]=w[z]}else l.push(w)}}class I{constructor(f,g){this.i=f,this.j=g,this.h=0,this.g=null}get(){let f;return 0<this.h?(this.h--,f=this.g,this.g=f.next,f.next=null):f=this.i(),f}}function S(l){return/^[\s\xa0]*$/.test(l)}function k(){var l=a.navigator;return l&&(l=l.userAgent)?l:""}function M(l){return M[" "](l),l}M[" "]=function(){};var P=k().indexOf("Gecko")!=-1&&!(k().toLowerCase().indexOf("webkit")!=-1&&k().indexOf("Edge")==-1)&&!(k().indexOf("Trident")!=-1||k().indexOf("MSIE")!=-1)&&k().indexOf("Edge")==-1;function L(l,f,g){for(const w in l)f.call(g,l[w],w,l)}function E(l,f){for(const g in l)f.call(void 0,l[g],g,l)}function _(l){const f={};for(const g in l)f[g]=l[g];return f}const v="constructor hasOwnProperty isPrototypeOf propertyIsEnumerable toLocaleString toString valueOf".split(" ");function C(l,f){let g,w;for(let O=1;O<arguments.length;O++){w=arguments[O];for(g in w)l[g]=w[g];for(let j=0;j<v.length;j++)g=v[j],Object.prototype.hasOwnProperty.call(w,g)&&(l[g]=w[g])}}function x(l){var f=1;l=l.split(":");const g=[];for(;0<f&&l.length;)g.push(l.shift()),f--;return l.length&&g.push(l.join(":")),g}function D(l){a.setTimeout(()=>{throw l},0)}function R(){var l=W;let f=null;return l.g&&(f=l.g,l.g=l.g.next,l.g||(l.h=null),f.next=null),f}class tt{constructor(){this.h=this.g=null}add(f,g){const w=Vn.get();w.set(f,g),this.h?this.h.next=w:this.g=w,this.h=w}}var Vn=new I(()=>new Mi,l=>l.reset());class Mi{constructor(){this.next=this.g=this.h=null}set(f,g){this.h=f,this.g=g,this.next=null}reset(){this.next=this.g=this.h=null}}let Tn,$=!1,W=new tt,X=()=>{const l=a.Promise.resolve(void 0);Tn=()=>{l.then(Ce)}};var Ce=()=>{for(var l;l=R();){try{l.h.call(l.g)}catch(g){D(g)}var f=Vn;f.j(l),100>f.h&&(f.h++,l.next=f.g,f.g=l)}$=!1};function me(){this.s=this.s,this.C=this.C}me.prototype.s=!1,me.prototype.ma=function(){this.s||(this.s=!0,this.N())},me.prototype.N=function(){if(this.C)for(;this.C.length;)this.C.shift()()};function Be(l,f){this.type=l,this.g=this.target=f,this.defaultPrevented=!1}Be.prototype.h=function(){this.defaultPrevented=!0};var rr=function(){if(!a.addEventListener||!Object.defineProperty)return!1;var l=!1,f=Object.defineProperty({},"passive",{get:function(){l=!0}});try{const g=()=>{};a.addEventListener("test",g,f),a.removeEventListener("test",g,f)}catch{}return l}();function ir(l,f){if(Be.call(this,l?l.type:""),this.relatedTarget=this.g=this.target=null,this.button=this.screenY=this.screenX=this.clientY=this.clientX=0,this.key="",this.metaKey=this.shiftKey=this.altKey=this.ctrlKey=!1,this.state=null,this.pointerId=0,this.pointerType="",this.i=null,l){var g=this.type=l.type,w=l.changedTouches&&l.changedTouches.length?l.changedTouches[0]:null;if(this.target=l.target||l.srcElement,this.g=f,f=l.relatedTarget){if(P){e:{try{M(f.nodeName);var O=!0;break e}catch{}O=!1}O||(f=null)}}else g=="mouseover"?f=l.fromElement:g=="mouseout"&&(f=l.toElement);this.relatedTarget=f,w?(this.clientX=w.clientX!==void 0?w.clientX:w.pageX,this.clientY=w.clientY!==void 0?w.clientY:w.pageY,this.screenX=w.screenX||0,this.screenY=w.screenY||0):(this.clientX=l.clientX!==void 0?l.clientX:l.pageX,this.clientY=l.clientY!==void 0?l.clientY:l.pageY,this.screenX=l.screenX||0,this.screenY=l.screenY||0),this.button=l.button,this.key=l.key||"",this.ctrlKey=l.ctrlKey,this.altKey=l.altKey,this.shiftKey=l.shiftKey,this.metaKey=l.metaKey,this.pointerId=l.pointerId||0,this.pointerType=typeof l.pointerType=="string"?l.pointerType:sr[l.pointerType]||"",this.state=l.state,this.i=l,l.defaultPrevented&&ir.aa.h.call(this)}}T(ir,Be);var sr={2:"touch",3:"pen",4:"mouse"};ir.prototype.h=function(){ir.aa.h.call(this);var l=this.i;l.preventDefault?l.preventDefault():l.returnValue=!1};var or="closure_listenable_"+(1e6*Math.random()|0),SA=0;function IA(l,f,g,w,O){this.listener=l,this.proxy=null,this.src=f,this.type=g,this.capture=!!w,this.ha=O,this.key=++SA,this.da=this.fa=!1}function hu(l){l.da=!0,l.listener=null,l.proxy=null,l.src=null,l.ha=null}function fu(l){this.src=l,this.g={},this.h=0}fu.prototype.add=function(l,f,g,w,O){var j=l.toString();l=this.g[j],l||(l=this.g[j]=[],this.h++);var z=Hh(l,f,w,O);return-1<z?(f=l[z],g||(f.fa=!1)):(f=new IA(f,this.src,j,!!w,O),f.fa=g,l.push(f)),f};function $h(l,f){var g=f.type;if(g in l.g){var w=l.g[g],O=Array.prototype.indexOf.call(w,f,void 0),j;(j=0<=O)&&Array.prototype.splice.call(w,O,1),j&&(hu(f),l.g[g].length==0&&(delete l.g[g],l.h--))}}function Hh(l,f,g,w){for(var O=0;O<l.length;++O){var j=l[O];if(!j.da&&j.listener==f&&j.capture==!!g&&j.ha==w)return O}return-1}var qh="closure_lm_"+(1e6*Math.random()|0),Gh={};function D_(l,f,g,w,O){if(Array.isArray(f)){for(var j=0;j<f.length;j++)D_(l,f[j],g,w,O);return null}return g=L_(g),l&&l[or]?l.K(f,g,c(w)?!!w.capture:!1,O):CA(l,f,g,!1,w,O)}function CA(l,f,g,w,O,j){if(!f)throw Error("Invalid event type");var z=c(O)?!!O.capture:!!O,Ee=Qh(l);if(Ee||(l[qh]=Ee=new fu(l)),g=Ee.add(f,g,w,z,j),g.proxy)return g;if(w=xA(),g.proxy=w,w.src=l,w.listener=g,l.addEventListener)rr||(O=z),O===void 0&&(O=!1),l.addEventListener(f.toString(),w,O);else if(l.attachEvent)l.attachEvent(M_(f.toString()),w);else if(l.addListener&&l.removeListener)l.addListener(w);else throw Error("addEventListener and attachEvent are unavailable.");return g}function xA(){function l(g){return f.call(l.src,l.listener,g)}const f=kA;return l}function O_(l,f,g,w,O){if(Array.isArray(f))for(var j=0;j<f.length;j++)O_(l,f[j],g,w,O);else w=c(w)?!!w.capture:!!w,g=L_(g),l&&l[or]?(l=l.i,f=String(f).toString(),f in l.g&&(j=l.g[f],g=Hh(j,g,w,O),-1<g&&(hu(j[g]),Array.prototype.splice.call(j,g,1),j.length==0&&(delete l.g[f],l.h--)))):l&&(l=Qh(l))&&(f=l.g[f.toString()],l=-1,f&&(l=Hh(f,g,w,O)),(g=-1<l?f[l]:null)&&Kh(g))}function Kh(l){if(typeof l!="number"&&l&&!l.da){var f=l.src;if(f&&f[or])$h(f.i,l);else{var g=l.type,w=l.proxy;f.removeEventListener?f.removeEventListener(g,w,l.capture):f.detachEvent?f.detachEvent(M_(g),w):f.addListener&&f.removeListener&&f.removeListener(w),(g=Qh(f))?($h(g,l),g.h==0&&(g.src=null,f[qh]=null)):hu(l)}}}function M_(l){return l in Gh?Gh[l]:Gh[l]="on"+l}function kA(l,f){if(l.da)l=!0;else{f=new ir(f,this);var g=l.listener,w=l.ha||l.src;l.fa&&Kh(l),l=g.call(w,f)}return l}function Qh(l){return l=l[qh],l instanceof fu?l:null}var Yh="__closure_events_fn_"+(1e9*Math.random()>>>0);function L_(l){return typeof l=="function"?l:(l[Yh]||(l[Yh]=function(f){return l.handleEvent(f)}),l[Yh])}function _t(){me.call(this),this.i=new fu(this),this.M=this,this.F=null}T(_t,me),_t.prototype[or]=!0,_t.prototype.removeEventListener=function(l,f,g,w){O_(this,l,f,g,w)};function Dt(l,f){var g,w=l.F;if(w)for(g=[];w;w=w.F)g.push(w);if(l=l.M,w=f.type||f,typeof f=="string")f=new Be(f,l);else if(f instanceof Be)f.target=f.target||l;else{var O=f;f=new Be(w,l),C(f,O)}if(O=!0,g)for(var j=g.length-1;0<=j;j--){var z=f.g=g[j];O=pu(z,w,!0,f)&&O}if(z=f.g=l,O=pu(z,w,!0,f)&&O,O=pu(z,w,!1,f)&&O,g)for(j=0;j<g.length;j++)z=f.g=g[j],O=pu(z,w,!1,f)&&O}_t.prototype.N=function(){if(_t.aa.N.call(this),this.i){var l=this.i,f;for(f in l.g){for(var g=l.g[f],w=0;w<g.length;w++)hu(g[w]);delete l.g[f],l.h--}}this.F=null},_t.prototype.K=function(l,f,g,w){return this.i.add(String(l),f,!1,g,w)},_t.prototype.L=function(l,f,g,w){return this.i.add(String(l),f,!0,g,w)};function pu(l,f,g,w){if(f=l.i.g[String(f)],!f)return!0;f=f.concat();for(var O=!0,j=0;j<f.length;++j){var z=f[j];if(z&&!z.da&&z.capture==g){var Ee=z.listener,ut=z.ha||z.src;z.fa&&$h(l.i,z),O=Ee.call(ut,w)!==!1&&O}}return O&&!w.defaultPrevented}function j_(l,f,g){if(typeof l=="function")g&&(l=m(l,g));else if(l&&typeof l.handleEvent=="function")l=m(l.handleEvent,l);else throw Error("Invalid listener argument");return 2147483647<Number(f)?-1:a.setTimeout(l,f||0)}function F_(l){l.g=j_(()=>{l.g=null,l.i&&(l.i=!1,F_(l))},l.l);const f=l.h;l.h=null,l.m.apply(null,f)}class AA extends me{constructor(f,g){super(),this.m=f,this.l=g,this.h=null,this.i=!1,this.g=null}j(f){this.h=arguments,this.g?this.i=!0:F_(this)}N(){super.N(),this.g&&(a.clearTimeout(this.g),this.g=null,this.i=!1,this.h=null)}}function Go(l){me.call(this),this.h=l,this.g={}}T(Go,me);var V_=[];function U_(l){L(l.g,function(f,g){this.g.hasOwnProperty(g)&&Kh(f)},l),l.g={}}Go.prototype.N=function(){Go.aa.N.call(this),U_(this)},Go.prototype.handleEvent=function(){throw Error("EventHandler.handleEvent not implemented")};var Xh=a.JSON.stringify,RA=a.JSON.parse,bA=class{stringify(l){return a.JSON.stringify(l,void 0)}parse(l){return a.JSON.parse(l,void 0)}};function Jh(){}Jh.prototype.h=null;function B_(l){return l.h||(l.h=l.i())}function z_(){}var Ko={OPEN:"a",kb:"b",Ja:"c",wb:"d"};function Zh(){Be.call(this,"d")}T(Zh,Be);function ef(){Be.call(this,"c")}T(ef,Be);var Li={},W_=null;function mu(){return W_=W_||new _t}Li.La="serverreachability";function $_(l){Be.call(this,Li.La,l)}T($_,Be);function Qo(l){const f=mu();Dt(f,new $_(f))}Li.STAT_EVENT="statevent";function H_(l,f){Be.call(this,Li.STAT_EVENT,l),this.stat=f}T(H_,Be);function Ot(l){const f=mu();Dt(f,new H_(f,l))}Li.Ma="timingevent";function q_(l,f){Be.call(this,Li.Ma,l),this.size=f}T(q_,Be);function Yo(l,f){if(typeof l!="function")throw Error("Fn must not be null and must be a function");return a.setTimeout(function(){l()},f)}function Xo(){this.g=!0}Xo.prototype.xa=function(){this.g=!1};function PA(l,f,g,w,O,j){l.info(function(){if(l.g)if(j)for(var z="",Ee=j.split("&"),ut=0;ut<Ee.length;ut++){var de=Ee[ut].split("=");if(1<de.length){var vt=de[0];de=de[1];var wt=vt.split("_");z=2<=wt.length&&wt[1]=="type"?z+(vt+"="+de+"&"):z+(vt+"=redacted&")}}else z=null;else z=j;return"XMLHTTP REQ ("+w+") [attempt "+O+"]: "+f+`
`+g+`
`+z})}function NA(l,f,g,w,O,j,z){l.info(function(){return"XMLHTTP RESP ("+w+") [ attempt "+O+"]: "+f+`
`+g+`
`+j+" "+z})}function bs(l,f,g,w){l.info(function(){return"XMLHTTP TEXT ("+f+"): "+OA(l,g)+(w?" "+w:"")})}function DA(l,f){l.info(function(){return"TIMEOUT: "+f})}Xo.prototype.info=function(){};function OA(l,f){if(!l.g)return f;if(!f)return null;try{var g=JSON.parse(f);if(g){for(l=0;l<g.length;l++)if(Array.isArray(g[l])){var w=g[l];if(!(2>w.length)){var O=w[1];if(Array.isArray(O)&&!(1>O.length)){var j=O[0];if(j!="noop"&&j!="stop"&&j!="close")for(var z=1;z<O.length;z++)O[z]=""}}}}return Xh(g)}catch{return f}}var gu={NO_ERROR:0,gb:1,tb:2,sb:3,nb:4,rb:5,ub:6,Ia:7,TIMEOUT:8,xb:9},G_={lb:"complete",Hb:"success",Ja:"error",Ia:"abort",zb:"ready",Ab:"readystatechange",TIMEOUT:"timeout",vb:"incrementaldata",yb:"progress",ob:"downloadprogress",Pb:"uploadprogress"},tf;function yu(){}T(yu,Jh),yu.prototype.g=function(){return new XMLHttpRequest},yu.prototype.i=function(){return{}},tf=new yu;function Fr(l,f,g,w){this.j=l,this.i=f,this.l=g,this.R=w||1,this.U=new Go(this),this.I=45e3,this.H=null,this.o=!1,this.m=this.A=this.v=this.L=this.F=this.S=this.B=null,this.D=[],this.g=null,this.C=0,this.s=this.u=null,this.X=-1,this.J=!1,this.O=0,this.M=null,this.W=this.K=this.T=this.P=!1,this.h=new K_}function K_(){this.i=null,this.g="",this.h=!1}var Q_={},nf={};function rf(l,f,g){l.L=1,l.v=Eu(ar(f)),l.m=g,l.P=!0,Y_(l,null)}function Y_(l,f){l.F=Date.now(),_u(l),l.A=ar(l.v);var g=l.A,w=l.R;Array.isArray(w)||(w=[String(w)]),cv(g.i,"t",w),l.C=0,g=l.j.J,l.h=new K_,l.g=Av(l.j,g?f:null,!l.m),0<l.O&&(l.M=new AA(m(l.Y,l,l.g),l.O)),f=l.U,g=l.g,w=l.ca;var O="readystatechange";Array.isArray(O)||(O&&(V_[0]=O.toString()),O=V_);for(var j=0;j<O.length;j++){var z=D_(g,O[j],w||f.handleEvent,!1,f.h||f);if(!z)break;f.g[z.key]=z}f=l.H?_(l.H):{},l.m?(l.u||(l.u="POST"),f["Content-Type"]="application/x-www-form-urlencoded",l.g.ea(l.A,l.u,l.m,f)):(l.u="GET",l.g.ea(l.A,l.u,null,f)),Qo(),PA(l.i,l.u,l.A,l.l,l.R,l.m)}Fr.prototype.ca=function(l){l=l.target;const f=this.M;f&&lr(l)==3?f.j():this.Y(l)},Fr.prototype.Y=function(l){try{if(l==this.g)e:{const wt=lr(this.g);var f=this.g.Ba();const Ds=this.g.Z();if(!(3>wt)&&(wt!=3||this.g&&(this.h.h||this.g.oa()||yv(this.g)))){this.J||wt!=4||f==7||(f==8||0>=Ds?Qo(3):Qo(2)),sf(this);var g=this.g.Z();this.X=g;t:if(X_(this)){var w=yv(this.g);l="";var O=w.length,j=lr(this.g)==4;if(!this.h.i){if(typeof TextDecoder>"u"){ji(this),Jo(this);var z="";break t}this.h.i=new a.TextDecoder}for(f=0;f<O;f++)this.h.h=!0,l+=this.h.i.decode(w[f],{stream:!(j&&f==O-1)});w.length=0,this.h.g+=l,this.C=0,z=this.h.g}else z=this.g.oa();if(this.o=g==200,NA(this.i,this.u,this.A,this.l,this.R,wt,g),this.o){if(this.T&&!this.K){t:{if(this.g){var Ee,ut=this.g;if((Ee=ut.g?ut.g.getResponseHeader("X-HTTP-Initial-Response"):null)&&!S(Ee)){var de=Ee;break t}}de=null}if(g=de)bs(this.i,this.l,g,"Initial handshake response via X-HTTP-Initial-Response"),this.K=!0,of(this,g);else{this.o=!1,this.s=3,Ot(12),ji(this),Jo(this);break e}}if(this.P){g=!0;let Sn;for(;!this.J&&this.C<z.length;)if(Sn=MA(this,z),Sn==nf){wt==4&&(this.s=4,Ot(14),g=!1),bs(this.i,this.l,null,"[Incomplete Response]");break}else if(Sn==Q_){this.s=4,Ot(15),bs(this.i,this.l,z,"[Invalid Chunk]"),g=!1;break}else bs(this.i,this.l,Sn,null),of(this,Sn);if(X_(this)&&this.C!=0&&(this.h.g=this.h.g.slice(this.C),this.C=0),wt!=4||z.length!=0||this.h.h||(this.s=1,Ot(16),g=!1),this.o=this.o&&g,!g)bs(this.i,this.l,z,"[Invalid Chunked Response]"),ji(this),Jo(this);else if(0<z.length&&!this.W){this.W=!0;var vt=this.j;vt.g==this&&vt.ba&&!vt.M&&(vt.j.info("Great, no buffering proxy detected. Bytes received: "+z.length),hf(vt),vt.M=!0,Ot(11))}}else bs(this.i,this.l,z,null),of(this,z);wt==4&&ji(this),this.o&&!this.J&&(wt==4?Iv(this.j,this):(this.o=!1,_u(this)))}else JA(this.g),g==400&&0<z.indexOf("Unknown SID")?(this.s=3,Ot(12)):(this.s=0,Ot(13)),ji(this),Jo(this)}}}catch{}finally{}};function X_(l){return l.g?l.u=="GET"&&l.L!=2&&l.j.Ca:!1}function MA(l,f){var g=l.C,w=f.indexOf(`
`,g);return w==-1?nf:(g=Number(f.substring(g,w)),isNaN(g)?Q_:(w+=1,w+g>f.length?nf:(f=f.slice(w,w+g),l.C=w+g,f)))}Fr.prototype.cancel=function(){this.J=!0,ji(this)};function _u(l){l.S=Date.now()+l.I,J_(l,l.I)}function J_(l,f){if(l.B!=null)throw Error("WatchDog timer not null");l.B=Yo(m(l.ba,l),f)}function sf(l){l.B&&(a.clearTimeout(l.B),l.B=null)}Fr.prototype.ba=function(){this.B=null;const l=Date.now();0<=l-this.S?(DA(this.i,this.A),this.L!=2&&(Qo(),Ot(17)),ji(this),this.s=2,Jo(this)):J_(this,this.S-l)};function Jo(l){l.j.G==0||l.J||Iv(l.j,l)}function ji(l){sf(l);var f=l.M;f&&typeof f.ma=="function"&&f.ma(),l.M=null,U_(l.U),l.g&&(f=l.g,l.g=null,f.abort(),f.ma())}function of(l,f){try{var g=l.j;if(g.G!=0&&(g.g==l||af(g.h,l))){if(!l.K&&af(g.h,l)&&g.G==3){try{var w=g.Da.g.parse(f)}catch{w=null}if(Array.isArray(w)&&w.length==3){var O=w;if(O[0]==0){e:if(!g.u){if(g.g)if(g.g.F+3e3<l.F)ku(g),Cu(g);else break e;df(g),Ot(18)}}else g.za=O[1],0<g.za-g.T&&37500>O[2]&&g.F&&g.v==0&&!g.C&&(g.C=Yo(m(g.Za,g),6e3));if(1>=tv(g.h)&&g.ca){try{g.ca()}catch{}g.ca=void 0}}else Vi(g,11)}else if((l.K||g.g==l)&&ku(g),!S(f))for(O=g.Da.g.parse(f),f=0;f<O.length;f++){let de=O[f];if(g.T=de[0],de=de[1],g.G==2)if(de[0]=="c"){g.K=de[1],g.ia=de[2];const vt=de[3];vt!=null&&(g.la=vt,g.j.info("VER="+g.la));const wt=de[4];wt!=null&&(g.Aa=wt,g.j.info("SVER="+g.Aa));const Ds=de[5];Ds!=null&&typeof Ds=="number"&&0<Ds&&(w=1.5*Ds,g.L=w,g.j.info("backChannelRequestTimeoutMs_="+w)),w=g;const Sn=l.g;if(Sn){const Ru=Sn.g?Sn.g.getResponseHeader("X-Client-Wire-Protocol"):null;if(Ru){var j=w.h;j.g||Ru.indexOf("spdy")==-1&&Ru.indexOf("quic")==-1&&Ru.indexOf("h2")==-1||(j.j=j.l,j.g=new Set,j.h&&(lf(j,j.h),j.h=null))}if(w.D){const ff=Sn.g?Sn.g.getResponseHeader("X-HTTP-Session-Id"):null;ff&&(w.ya=ff,xe(w.I,w.D,ff))}}g.G=3,g.l&&g.l.ua(),g.ba&&(g.R=Date.now()-l.F,g.j.info("Handshake RTT: "+g.R+"ms")),w=g;var z=l;if(w.qa=kv(w,w.J?w.ia:null,w.W),z.K){nv(w.h,z);var Ee=z,ut=w.L;ut&&(Ee.I=ut),Ee.B&&(sf(Ee),_u(Ee)),w.g=z}else Tv(w);0<g.i.length&&xu(g)}else de[0]!="stop"&&de[0]!="close"||Vi(g,7);else g.G==3&&(de[0]=="stop"||de[0]=="close"?de[0]=="stop"?Vi(g,7):cf(g):de[0]!="noop"&&g.l&&g.l.ta(de),g.v=0)}}Qo(4)}catch{}}var LA=class{constructor(l,f){this.g=l,this.map=f}};function Z_(l){this.l=l||10,a.PerformanceNavigationTiming?(l=a.performance.getEntriesByType("navigation"),l=0<l.length&&(l[0].nextHopProtocol=="hq"||l[0].nextHopProtocol=="h2")):l=!!(a.chrome&&a.chrome.loadTimes&&a.chrome.loadTimes()&&a.chrome.loadTimes().wasFetchedViaSpdy),this.j=l?this.l:1,this.g=null,1<this.j&&(this.g=new Set),this.h=null,this.i=[]}function ev(l){return l.h?!0:l.g?l.g.size>=l.j:!1}function tv(l){return l.h?1:l.g?l.g.size:0}function af(l,f){return l.h?l.h==f:l.g?l.g.has(f):!1}function lf(l,f){l.g?l.g.add(f):l.h=f}function nv(l,f){l.h&&l.h==f?l.h=null:l.g&&l.g.has(f)&&l.g.delete(f)}Z_.prototype.cancel=function(){if(this.i=rv(this),this.h)this.h.cancel(),this.h=null;else if(this.g&&this.g.size!==0){for(const l of this.g.values())l.cancel();this.g.clear()}};function rv(l){if(l.h!=null)return l.i.concat(l.h.D);if(l.g!=null&&l.g.size!==0){let f=l.i;for(const g of l.g.values())f=f.concat(g.D);return f}return A(l.i)}function jA(l){if(l.V&&typeof l.V=="function")return l.V();if(typeof Map<"u"&&l instanceof Map||typeof Set<"u"&&l instanceof Set)return Array.from(l.values());if(typeof l=="string")return l.split("");if(u(l)){for(var f=[],g=l.length,w=0;w<g;w++)f.push(l[w]);return f}f=[],g=0;for(w in l)f[g++]=l[w];return f}function FA(l){if(l.na&&typeof l.na=="function")return l.na();if(!l.V||typeof l.V!="function"){if(typeof Map<"u"&&l instanceof Map)return Array.from(l.keys());if(!(typeof Set<"u"&&l instanceof Set)){if(u(l)||typeof l=="string"){var f=[];l=l.length;for(var g=0;g<l;g++)f.push(g);return f}f=[],g=0;for(const w in l)f[g++]=w;return f}}}function iv(l,f){if(l.forEach&&typeof l.forEach=="function")l.forEach(f,void 0);else if(u(l)||typeof l=="string")Array.prototype.forEach.call(l,f,void 0);else for(var g=FA(l),w=jA(l),O=w.length,j=0;j<O;j++)f.call(void 0,w[j],g&&g[j],l)}var sv=RegExp("^(?:([^:/?#.]+):)?(?://(?:([^\\\\/?#]*)@)?([^\\\\/?#]*?)(?::([0-9]+))?(?=[\\\\/?#]|$))?([^?#]+)?(?:\\?([^#]*))?(?:#([\\s\\S]*))?$");function VA(l,f){if(l){l=l.split("&");for(var g=0;g<l.length;g++){var w=l[g].indexOf("="),O=null;if(0<=w){var j=l[g].substring(0,w);O=l[g].substring(w+1)}else j=l[g];f(j,O?decodeURIComponent(O.replace(/\+/g," ")):"")}}}function Fi(l){if(this.g=this.o=this.j="",this.s=null,this.m=this.l="",this.h=!1,l instanceof Fi){this.h=l.h,vu(this,l.j),this.o=l.o,this.g=l.g,wu(this,l.s),this.l=l.l;var f=l.i,g=new ta;g.i=f.i,f.g&&(g.g=new Map(f.g),g.h=f.h),ov(this,g),this.m=l.m}else l&&(f=String(l).match(sv))?(this.h=!1,vu(this,f[1]||"",!0),this.o=Zo(f[2]||""),this.g=Zo(f[3]||"",!0),wu(this,f[4]),this.l=Zo(f[5]||"",!0),ov(this,f[6]||"",!0),this.m=Zo(f[7]||"")):(this.h=!1,this.i=new ta(null,this.h))}Fi.prototype.toString=function(){var l=[],f=this.j;f&&l.push(ea(f,av,!0),":");var g=this.g;return(g||f=="file")&&(l.push("//"),(f=this.o)&&l.push(ea(f,av,!0),"@"),l.push(encodeURIComponent(String(g)).replace(/%25([0-9a-fA-F]{2})/g,"%$1")),g=this.s,g!=null&&l.push(":",String(g))),(g=this.l)&&(this.g&&g.charAt(0)!="/"&&l.push("/"),l.push(ea(g,g.charAt(0)=="/"?zA:BA,!0))),(g=this.i.toString())&&l.push("?",g),(g=this.m)&&l.push("#",ea(g,$A)),l.join("")};function ar(l){return new Fi(l)}function vu(l,f,g){l.j=g?Zo(f,!0):f,l.j&&(l.j=l.j.replace(/:$/,""))}function wu(l,f){if(f){if(f=Number(f),isNaN(f)||0>f)throw Error("Bad port number "+f);l.s=f}else l.s=null}function ov(l,f,g){f instanceof ta?(l.i=f,HA(l.i,l.h)):(g||(f=ea(f,WA)),l.i=new ta(f,l.h))}function xe(l,f,g){l.i.set(f,g)}function Eu(l){return xe(l,"zx",Math.floor(2147483648*Math.random()).toString(36)+Math.abs(Math.floor(2147483648*Math.random())^Date.now()).toString(36)),l}function Zo(l,f){return l?f?decodeURI(l.replace(/%25/g,"%2525")):decodeURIComponent(l):""}function ea(l,f,g){return typeof l=="string"?(l=encodeURI(l).replace(f,UA),g&&(l=l.replace(/%25([0-9a-fA-F]{2})/g,"%$1")),l):null}function UA(l){return l=l.charCodeAt(0),"%"+(l>>4&15).toString(16)+(l&15).toString(16)}var av=/[#\/\?@]/g,BA=/[#\?:]/g,zA=/[#\?]/g,WA=/[#\?@]/g,$A=/#/g;function ta(l,f){this.h=this.g=null,this.i=l||null,this.j=!!f}function Vr(l){l.g||(l.g=new Map,l.h=0,l.i&&VA(l.i,function(f,g){l.add(decodeURIComponent(f.replace(/\+/g," ")),g)}))}t=ta.prototype,t.add=function(l,f){Vr(this),this.i=null,l=Ps(this,l);var g=this.g.get(l);return g||this.g.set(l,g=[]),g.push(f),this.h+=1,this};function lv(l,f){Vr(l),f=Ps(l,f),l.g.has(f)&&(l.i=null,l.h-=l.g.get(f).length,l.g.delete(f))}function uv(l,f){return Vr(l),f=Ps(l,f),l.g.has(f)}t.forEach=function(l,f){Vr(this),this.g.forEach(function(g,w){g.forEach(function(O){l.call(f,O,w,this)},this)},this)},t.na=function(){Vr(this);const l=Array.from(this.g.values()),f=Array.from(this.g.keys()),g=[];for(let w=0;w<f.length;w++){const O=l[w];for(let j=0;j<O.length;j++)g.push(f[w])}return g},t.V=function(l){Vr(this);let f=[];if(typeof l=="string")uv(this,l)&&(f=f.concat(this.g.get(Ps(this,l))));else{l=Array.from(this.g.values());for(let g=0;g<l.length;g++)f=f.concat(l[g])}return f},t.set=function(l,f){return Vr(this),this.i=null,l=Ps(this,l),uv(this,l)&&(this.h-=this.g.get(l).length),this.g.set(l,[f]),this.h+=1,this},t.get=function(l,f){return l?(l=this.V(l),0<l.length?String(l[0]):f):f};function cv(l,f,g){lv(l,f),0<g.length&&(l.i=null,l.g.set(Ps(l,f),A(g)),l.h+=g.length)}t.toString=function(){if(this.i)return this.i;if(!this.g)return"";const l=[],f=Array.from(this.g.keys());for(var g=0;g<f.length;g++){var w=f[g];const j=encodeURIComponent(String(w)),z=this.V(w);for(w=0;w<z.length;w++){var O=j;z[w]!==""&&(O+="="+encodeURIComponent(String(z[w]))),l.push(O)}}return this.i=l.join("&")};function Ps(l,f){return f=String(f),l.j&&(f=f.toLowerCase()),f}function HA(l,f){f&&!l.j&&(Vr(l),l.i=null,l.g.forEach(function(g,w){var O=w.toLowerCase();w!=O&&(lv(this,w),cv(this,O,g))},l)),l.j=f}function qA(l,f){const g=new Xo;if(a.Image){const w=new Image;w.onload=y(Ur,g,"TestLoadImage: loaded",!0,f,w),w.onerror=y(Ur,g,"TestLoadImage: error",!1,f,w),w.onabort=y(Ur,g,"TestLoadImage: abort",!1,f,w),w.ontimeout=y(Ur,g,"TestLoadImage: timeout",!1,f,w),a.setTimeout(function(){w.ontimeout&&w.ontimeout()},1e4),w.src=l}else f(!1)}function GA(l,f){const g=new Xo,w=new AbortController,O=setTimeout(()=>{w.abort(),Ur(g,"TestPingServer: timeout",!1,f)},1e4);fetch(l,{signal:w.signal}).then(j=>{clearTimeout(O),j.ok?Ur(g,"TestPingServer: ok",!0,f):Ur(g,"TestPingServer: server error",!1,f)}).catch(()=>{clearTimeout(O),Ur(g,"TestPingServer: error",!1,f)})}function Ur(l,f,g,w,O){try{O&&(O.onload=null,O.onerror=null,O.onabort=null,O.ontimeout=null),w(g)}catch{}}function KA(){this.g=new bA}function QA(l,f,g){const w=g||"";try{iv(l,function(O,j){let z=O;c(O)&&(z=Xh(O)),f.push(w+j+"="+encodeURIComponent(z))})}catch(O){throw f.push(w+"type="+encodeURIComponent("_badmap")),O}}function Tu(l){this.l=l.Ub||null,this.j=l.eb||!1}T(Tu,Jh),Tu.prototype.g=function(){return new Su(this.l,this.j)},Tu.prototype.i=function(l){return function(){return l}}({});function Su(l,f){_t.call(this),this.D=l,this.o=f,this.m=void 0,this.status=this.readyState=0,this.responseType=this.responseText=this.response=this.statusText="",this.onreadystatechange=null,this.u=new Headers,this.h=null,this.B="GET",this.A="",this.g=!1,this.v=this.j=this.l=null}T(Su,_t),t=Su.prototype,t.open=function(l,f){if(this.readyState!=0)throw this.abort(),Error("Error reopening a connection");this.B=l,this.A=f,this.readyState=1,ra(this)},t.send=function(l){if(this.readyState!=1)throw this.abort(),Error("need to call open() first. ");this.g=!0;const f={headers:this.u,method:this.B,credentials:this.m,cache:void 0};l&&(f.body=l),(this.D||a).fetch(new Request(this.A,f)).then(this.Sa.bind(this),this.ga.bind(this))},t.abort=function(){this.response=this.responseText="",this.u=new Headers,this.status=0,this.j&&this.j.cancel("Request was aborted.").catch(()=>{}),1<=this.readyState&&this.g&&this.readyState!=4&&(this.g=!1,na(this)),this.readyState=0},t.Sa=function(l){if(this.g&&(this.l=l,this.h||(this.status=this.l.status,this.statusText=this.l.statusText,this.h=l.headers,this.readyState=2,ra(this)),this.g&&(this.readyState=3,ra(this),this.g)))if(this.responseType==="arraybuffer")l.arrayBuffer().then(this.Qa.bind(this),this.ga.bind(this));else if(typeof a.ReadableStream<"u"&&"body"in l){if(this.j=l.body.getReader(),this.o){if(this.responseType)throw Error('responseType must be empty for "streamBinaryChunks" mode responses.');this.response=[]}else this.response=this.responseText="",this.v=new TextDecoder;dv(this)}else l.text().then(this.Ra.bind(this),this.ga.bind(this))};function dv(l){l.j.read().then(l.Pa.bind(l)).catch(l.ga.bind(l))}t.Pa=function(l){if(this.g){if(this.o&&l.value)this.response.push(l.value);else if(!this.o){var f=l.value?l.value:new Uint8Array(0);(f=this.v.decode(f,{stream:!l.done}))&&(this.response=this.responseText+=f)}l.done?na(this):ra(this),this.readyState==3&&dv(this)}},t.Ra=function(l){this.g&&(this.response=this.responseText=l,na(this))},t.Qa=function(l){this.g&&(this.response=l,na(this))},t.ga=function(){this.g&&na(this)};function na(l){l.readyState=4,l.l=null,l.j=null,l.v=null,ra(l)}t.setRequestHeader=function(l,f){this.u.append(l,f)},t.getResponseHeader=function(l){return this.h&&this.h.get(l.toLowerCase())||""},t.getAllResponseHeaders=function(){if(!this.h)return"";const l=[],f=this.h.entries();for(var g=f.next();!g.done;)g=g.value,l.push(g[0]+": "+g[1]),g=f.next();return l.join(`\r
`)};function ra(l){l.onreadystatechange&&l.onreadystatechange.call(l)}Object.defineProperty(Su.prototype,"withCredentials",{get:function(){return this.m==="include"},set:function(l){this.m=l?"include":"same-origin"}});function hv(l){let f="";return L(l,function(g,w){f+=w,f+=":",f+=g,f+=`\r
`}),f}function uf(l,f,g){e:{for(w in g){var w=!1;break e}w=!0}w||(g=hv(g),typeof l=="string"?g!=null&&encodeURIComponent(String(g)):xe(l,f,g))}function Fe(l){_t.call(this),this.headers=new Map,this.o=l||null,this.h=!1,this.v=this.g=null,this.D="",this.m=0,this.l="",this.j=this.B=this.u=this.A=!1,this.I=null,this.H="",this.J=!1}T(Fe,_t);var YA=/^https?$/i,XA=["POST","PUT"];t=Fe.prototype,t.Ha=function(l){this.J=l},t.ea=function(l,f,g,w){if(this.g)throw Error("[goog.net.XhrIo] Object is active with another request="+this.D+"; newUri="+l);f=f?f.toUpperCase():"GET",this.D=l,this.l="",this.m=0,this.A=!1,this.h=!0,this.g=this.o?this.o.g():tf.g(),this.v=this.o?B_(this.o):B_(tf),this.g.onreadystatechange=m(this.Ea,this);try{this.B=!0,this.g.open(f,String(l),!0),this.B=!1}catch(j){fv(this,j);return}if(l=g||"",g=new Map(this.headers),w)if(Object.getPrototypeOf(w)===Object.prototype)for(var O in w)g.set(O,w[O]);else if(typeof w.keys=="function"&&typeof w.get=="function")for(const j of w.keys())g.set(j,w.get(j));else throw Error("Unknown input type for opt_headers: "+String(w));w=Array.from(g.keys()).find(j=>j.toLowerCase()=="content-type"),O=a.FormData&&l instanceof a.FormData,!(0<=Array.prototype.indexOf.call(XA,f,void 0))||w||O||g.set("Content-Type","application/x-www-form-urlencoded;charset=utf-8");for(const[j,z]of g)this.g.setRequestHeader(j,z);this.H&&(this.g.responseType=this.H),"withCredentials"in this.g&&this.g.withCredentials!==this.J&&(this.g.withCredentials=this.J);try{gv(this),this.u=!0,this.g.send(l),this.u=!1}catch(j){fv(this,j)}};function fv(l,f){l.h=!1,l.g&&(l.j=!0,l.g.abort(),l.j=!1),l.l=f,l.m=5,pv(l),Iu(l)}function pv(l){l.A||(l.A=!0,Dt(l,"complete"),Dt(l,"error"))}t.abort=function(l){this.g&&this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1,this.m=l||7,Dt(this,"complete"),Dt(this,"abort"),Iu(this))},t.N=function(){this.g&&(this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1),Iu(this,!0)),Fe.aa.N.call(this)},t.Ea=function(){this.s||(this.B||this.u||this.j?mv(this):this.bb())},t.bb=function(){mv(this)};function mv(l){if(l.h&&typeof o<"u"&&(!l.v[1]||lr(l)!=4||l.Z()!=2)){if(l.u&&lr(l)==4)j_(l.Ea,0,l);else if(Dt(l,"readystatechange"),lr(l)==4){l.h=!1;try{const z=l.Z();e:switch(z){case 200:case 201:case 202:case 204:case 206:case 304:case 1223:var f=!0;break e;default:f=!1}var g;if(!(g=f)){var w;if(w=z===0){var O=String(l.D).match(sv)[1]||null;!O&&a.self&&a.self.location&&(O=a.self.location.protocol.slice(0,-1)),w=!YA.test(O?O.toLowerCase():"")}g=w}if(g)Dt(l,"complete"),Dt(l,"success");else{l.m=6;try{var j=2<lr(l)?l.g.statusText:""}catch{j=""}l.l=j+" ["+l.Z()+"]",pv(l)}}finally{Iu(l)}}}}function Iu(l,f){if(l.g){gv(l);const g=l.g,w=l.v[0]?()=>{}:null;l.g=null,l.v=null,f||Dt(l,"ready");try{g.onreadystatechange=w}catch{}}}function gv(l){l.I&&(a.clearTimeout(l.I),l.I=null)}t.isActive=function(){return!!this.g};function lr(l){return l.g?l.g.readyState:0}t.Z=function(){try{return 2<lr(this)?this.g.status:-1}catch{return-1}},t.oa=function(){try{return this.g?this.g.responseText:""}catch{return""}},t.Oa=function(l){if(this.g){var f=this.g.responseText;return l&&f.indexOf(l)==0&&(f=f.substring(l.length)),RA(f)}};function yv(l){try{if(!l.g)return null;if("response"in l.g)return l.g.response;switch(l.H){case"":case"text":return l.g.responseText;case"arraybuffer":if("mozResponseArrayBuffer"in l.g)return l.g.mozResponseArrayBuffer}return null}catch{return null}}function JA(l){const f={};l=(l.g&&2<=lr(l)&&l.g.getAllResponseHeaders()||"").split(`\r
`);for(let w=0;w<l.length;w++){if(S(l[w]))continue;var g=x(l[w]);const O=g[0];if(g=g[1],typeof g!="string")continue;g=g.trim();const j=f[O]||[];f[O]=j,j.push(g)}E(f,function(w){return w.join(", ")})}t.Ba=function(){return this.m},t.Ka=function(){return typeof this.l=="string"?this.l:String(this.l)};function ia(l,f,g){return g&&g.internalChannelParams&&g.internalChannelParams[l]||f}function _v(l){this.Aa=0,this.i=[],this.j=new Xo,this.ia=this.qa=this.I=this.W=this.g=this.ya=this.D=this.H=this.m=this.S=this.o=null,this.Ya=this.U=0,this.Va=ia("failFast",!1,l),this.F=this.C=this.u=this.s=this.l=null,this.X=!0,this.za=this.T=-1,this.Y=this.v=this.B=0,this.Ta=ia("baseRetryDelayMs",5e3,l),this.cb=ia("retryDelaySeedMs",1e4,l),this.Wa=ia("forwardChannelMaxRetries",2,l),this.wa=ia("forwardChannelRequestTimeoutMs",2e4,l),this.pa=l&&l.xmlHttpFactory||void 0,this.Xa=l&&l.Tb||void 0,this.Ca=l&&l.useFetchStreams||!1,this.L=void 0,this.J=l&&l.supportsCrossDomainXhr||!1,this.K="",this.h=new Z_(l&&l.concurrentRequestLimit),this.Da=new KA,this.P=l&&l.fastHandshake||!1,this.O=l&&l.encodeInitMessageHeaders||!1,this.P&&this.O&&(this.O=!1),this.Ua=l&&l.Rb||!1,l&&l.xa&&this.j.xa(),l&&l.forceLongPolling&&(this.X=!1),this.ba=!this.P&&this.X&&l&&l.detectBufferingProxy||!1,this.ja=void 0,l&&l.longPollingTimeout&&0<l.longPollingTimeout&&(this.ja=l.longPollingTimeout),this.ca=void 0,this.R=0,this.M=!1,this.ka=this.A=null}t=_v.prototype,t.la=8,t.G=1,t.connect=function(l,f,g,w){Ot(0),this.W=l,this.H=f||{},g&&w!==void 0&&(this.H.OSID=g,this.H.OAID=w),this.F=this.X,this.I=kv(this,null,this.W),xu(this)};function cf(l){if(vv(l),l.G==3){var f=l.U++,g=ar(l.I);if(xe(g,"SID",l.K),xe(g,"RID",f),xe(g,"TYPE","terminate"),sa(l,g),f=new Fr(l,l.j,f),f.L=2,f.v=Eu(ar(g)),g=!1,a.navigator&&a.navigator.sendBeacon)try{g=a.navigator.sendBeacon(f.v.toString(),"")}catch{}!g&&a.Image&&(new Image().src=f.v,g=!0),g||(f.g=Av(f.j,null),f.g.ea(f.v)),f.F=Date.now(),_u(f)}xv(l)}function Cu(l){l.g&&(hf(l),l.g.cancel(),l.g=null)}function vv(l){Cu(l),l.u&&(a.clearTimeout(l.u),l.u=null),ku(l),l.h.cancel(),l.s&&(typeof l.s=="number"&&a.clearTimeout(l.s),l.s=null)}function xu(l){if(!ev(l.h)&&!l.s){l.s=!0;var f=l.Ga;Tn||X(),$||(Tn(),$=!0),W.add(f,l),l.B=0}}function ZA(l,f){return tv(l.h)>=l.h.j-(l.s?1:0)?!1:l.s?(l.i=f.D.concat(l.i),!0):l.G==1||l.G==2||l.B>=(l.Va?0:l.Wa)?!1:(l.s=Yo(m(l.Ga,l,f),Cv(l,l.B)),l.B++,!0)}t.Ga=function(l){if(this.s)if(this.s=null,this.G==1){if(!l){this.U=Math.floor(1e5*Math.random()),l=this.U++;const O=new Fr(this,this.j,l);let j=this.o;if(this.S&&(j?(j=_(j),C(j,this.S)):j=this.S),this.m!==null||this.O||(O.H=j,j=null),this.P)e:{for(var f=0,g=0;g<this.i.length;g++){t:{var w=this.i[g];if("__data__"in w.map&&(w=w.map.__data__,typeof w=="string")){w=w.length;break t}w=void 0}if(w===void 0)break;if(f+=w,4096<f){f=g;break e}if(f===4096||g===this.i.length-1){f=g+1;break e}}f=1e3}else f=1e3;f=Ev(this,O,f),g=ar(this.I),xe(g,"RID",l),xe(g,"CVER",22),this.D&&xe(g,"X-HTTP-Session-Id",this.D),sa(this,g),j&&(this.O?f="headers="+encodeURIComponent(String(hv(j)))+"&"+f:this.m&&uf(g,this.m,j)),lf(this.h,O),this.Ua&&xe(g,"TYPE","init"),this.P?(xe(g,"$req",f),xe(g,"SID","null"),O.T=!0,rf(O,g,null)):rf(O,g,f),this.G=2}}else this.G==3&&(l?wv(this,l):this.i.length==0||ev(this.h)||wv(this))};function wv(l,f){var g;f?g=f.l:g=l.U++;const w=ar(l.I);xe(w,"SID",l.K),xe(w,"RID",g),xe(w,"AID",l.T),sa(l,w),l.m&&l.o&&uf(w,l.m,l.o),g=new Fr(l,l.j,g,l.B+1),l.m===null&&(g.H=l.o),f&&(l.i=f.D.concat(l.i)),f=Ev(l,g,1e3),g.I=Math.round(.5*l.wa)+Math.round(.5*l.wa*Math.random()),lf(l.h,g),rf(g,w,f)}function sa(l,f){l.H&&L(l.H,function(g,w){xe(f,w,g)}),l.l&&iv({},function(g,w){xe(f,w,g)})}function Ev(l,f,g){g=Math.min(l.i.length,g);var w=l.l?m(l.l.Na,l.l,l):null;e:{var O=l.i;let j=-1;for(;;){const z=["count="+g];j==-1?0<g?(j=O[0].g,z.push("ofs="+j)):j=0:z.push("ofs="+j);let Ee=!0;for(let ut=0;ut<g;ut++){let de=O[ut].g;const vt=O[ut].map;if(de-=j,0>de)j=Math.max(0,O[ut].g-100),Ee=!1;else try{QA(vt,z,"req"+de+"_")}catch{w&&w(vt)}}if(Ee){w=z.join("&");break e}}}return l=l.i.splice(0,g),f.D=l,w}function Tv(l){if(!l.g&&!l.u){l.Y=1;var f=l.Fa;Tn||X(),$||(Tn(),$=!0),W.add(f,l),l.v=0}}function df(l){return l.g||l.u||3<=l.v?!1:(l.Y++,l.u=Yo(m(l.Fa,l),Cv(l,l.v)),l.v++,!0)}t.Fa=function(){if(this.u=null,Sv(this),this.ba&&!(this.M||this.g==null||0>=this.R)){var l=2*this.R;this.j.info("BP detection timer enabled: "+l),this.A=Yo(m(this.ab,this),l)}},t.ab=function(){this.A&&(this.A=null,this.j.info("BP detection timeout reached."),this.j.info("Buffering proxy detected and switch to long-polling!"),this.F=!1,this.M=!0,Ot(10),Cu(this),Sv(this))};function hf(l){l.A!=null&&(a.clearTimeout(l.A),l.A=null)}function Sv(l){l.g=new Fr(l,l.j,"rpc",l.Y),l.m===null&&(l.g.H=l.o),l.g.O=0;var f=ar(l.qa);xe(f,"RID","rpc"),xe(f,"SID",l.K),xe(f,"AID",l.T),xe(f,"CI",l.F?"0":"1"),!l.F&&l.ja&&xe(f,"TO",l.ja),xe(f,"TYPE","xmlhttp"),sa(l,f),l.m&&l.o&&uf(f,l.m,l.o),l.L&&(l.g.I=l.L);var g=l.g;l=l.ia,g.L=1,g.v=Eu(ar(f)),g.m=null,g.P=!0,Y_(g,l)}t.Za=function(){this.C!=null&&(this.C=null,Cu(this),df(this),Ot(19))};function ku(l){l.C!=null&&(a.clearTimeout(l.C),l.C=null)}function Iv(l,f){var g=null;if(l.g==f){ku(l),hf(l),l.g=null;var w=2}else if(af(l.h,f))g=f.D,nv(l.h,f),w=1;else return;if(l.G!=0){if(f.o)if(w==1){g=f.m?f.m.length:0,f=Date.now()-f.F;var O=l.B;w=mu(),Dt(w,new q_(w,g)),xu(l)}else Tv(l);else if(O=f.s,O==3||O==0&&0<f.X||!(w==1&&ZA(l,f)||w==2&&df(l)))switch(g&&0<g.length&&(f=l.h,f.i=f.i.concat(g)),O){case 1:Vi(l,5);break;case 4:Vi(l,10);break;case 3:Vi(l,6);break;default:Vi(l,2)}}}function Cv(l,f){let g=l.Ta+Math.floor(Math.random()*l.cb);return l.isActive()||(g*=2),g*f}function Vi(l,f){if(l.j.info("Error code "+f),f==2){var g=m(l.fb,l),w=l.Xa;const O=!w;w=new Fi(w||"//www.google.com/images/cleardot.gif"),a.location&&a.location.protocol=="http"||vu(w,"https"),Eu(w),O?qA(w.toString(),g):GA(w.toString(),g)}else Ot(2);l.G=0,l.l&&l.l.sa(f),xv(l),vv(l)}t.fb=function(l){l?(this.j.info("Successfully pinged google.com"),Ot(2)):(this.j.info("Failed to ping google.com"),Ot(1))};function xv(l){if(l.G=0,l.ka=[],l.l){const f=rv(l.h);(f.length!=0||l.i.length!=0)&&(b(l.ka,f),b(l.ka,l.i),l.h.i.length=0,A(l.i),l.i.length=0),l.l.ra()}}function kv(l,f,g){var w=g instanceof Fi?ar(g):new Fi(g);if(w.g!="")f&&(w.g=f+"."+w.g),wu(w,w.s);else{var O=a.location;w=O.protocol,f=f?f+"."+O.hostname:O.hostname,O=+O.port;var j=new Fi(null);w&&vu(j,w),f&&(j.g=f),O&&wu(j,O),g&&(j.l=g),w=j}return g=l.D,f=l.ya,g&&f&&xe(w,g,f),xe(w,"VER",l.la),sa(l,w),w}function Av(l,f,g){if(f&&!l.J)throw Error("Can't create secondary domain capable XhrIo object.");return f=l.Ca&&!l.pa?new Fe(new Tu({eb:g})):new Fe(l.pa),f.Ha(l.J),f}t.isActive=function(){return!!this.l&&this.l.isActive(this)};function Rv(){}t=Rv.prototype,t.ua=function(){},t.ta=function(){},t.sa=function(){},t.ra=function(){},t.isActive=function(){return!0},t.Na=function(){};function Au(){}Au.prototype.g=function(l,f){return new Jt(l,f)};function Jt(l,f){_t.call(this),this.g=new _v(f),this.l=l,this.h=f&&f.messageUrlParams||null,l=f&&f.messageHeaders||null,f&&f.clientProtocolHeaderRequired&&(l?l["X-Client-Protocol"]="webchannel":l={"X-Client-Protocol":"webchannel"}),this.g.o=l,l=f&&f.initMessageHeaders||null,f&&f.messageContentType&&(l?l["X-WebChannel-Content-Type"]=f.messageContentType:l={"X-WebChannel-Content-Type":f.messageContentType}),f&&f.va&&(l?l["X-WebChannel-Client-Profile"]=f.va:l={"X-WebChannel-Client-Profile":f.va}),this.g.S=l,(l=f&&f.Sb)&&!S(l)&&(this.g.m=l),this.v=f&&f.supportsCrossDomainXhr||!1,this.u=f&&f.sendRawJson||!1,(f=f&&f.httpSessionIdParam)&&!S(f)&&(this.g.D=f,l=this.h,l!==null&&f in l&&(l=this.h,f in l&&delete l[f])),this.j=new Ns(this)}T(Jt,_t),Jt.prototype.m=function(){this.g.l=this.j,this.v&&(this.g.J=!0),this.g.connect(this.l,this.h||void 0)},Jt.prototype.close=function(){cf(this.g)},Jt.prototype.o=function(l){var f=this.g;if(typeof l=="string"){var g={};g.__data__=l,l=g}else this.u&&(g={},g.__data__=Xh(l),l=g);f.i.push(new LA(f.Ya++,l)),f.G==3&&xu(f)},Jt.prototype.N=function(){this.g.l=null,delete this.j,cf(this.g),delete this.g,Jt.aa.N.call(this)};function bv(l){Zh.call(this),l.__headers__&&(this.headers=l.__headers__,this.statusCode=l.__status__,delete l.__headers__,delete l.__status__);var f=l.__sm__;if(f){e:{for(const g in f){l=g;break e}l=void 0}(this.i=l)&&(l=this.i,f=f!==null&&l in f?f[l]:void 0),this.data=f}else this.data=l}T(bv,Zh);function Pv(){ef.call(this),this.status=1}T(Pv,ef);function Ns(l){this.g=l}T(Ns,Rv),Ns.prototype.ua=function(){Dt(this.g,"a")},Ns.prototype.ta=function(l){Dt(this.g,new bv(l))},Ns.prototype.sa=function(l){Dt(this.g,new Pv)},Ns.prototype.ra=function(){Dt(this.g,"b")},Au.prototype.createWebChannel=Au.prototype.g,Jt.prototype.send=Jt.prototype.o,Jt.prototype.open=Jt.prototype.m,Jt.prototype.close=Jt.prototype.close,rx=function(){return new Au},nx=function(){return mu()},tx=Li,Tm={mb:0,pb:1,qb:2,Jb:3,Ob:4,Lb:5,Mb:6,Kb:7,Ib:8,Nb:9,PROXY:10,NOPROXY:11,Gb:12,Cb:13,Db:14,Bb:15,Eb:16,Fb:17,ib:18,hb:19,jb:20},gu.NO_ERROR=0,gu.TIMEOUT=8,gu.HTTP_ERROR=6,Ic=gu,G_.COMPLETE="complete",ex=G_,z_.EventType=Ko,Ko.OPEN="a",Ko.CLOSE="b",Ko.ERROR="c",Ko.MESSAGE="d",_t.prototype.listen=_t.prototype.K,Na=z_,Fe.prototype.listenOnce=Fe.prototype.L,Fe.prototype.getLastError=Fe.prototype.Ka,Fe.prototype.getLastErrorCode=Fe.prototype.Ba,Fe.prototype.getStatus=Fe.prototype.Z,Fe.prototype.getResponseJson=Fe.prototype.Oa,Fe.prototype.getResponseText=Fe.prototype.oa,Fe.prototype.send=Fe.prototype.ea,Fe.prototype.setWithCredentials=Fe.prototype.Ha,ZC=Fe}).apply(typeof Ku<"u"?Ku:typeof self<"u"?self:typeof window<"u"?window:{});const AE="@firebase/firestore";/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ct{constructor(e){this.uid=e}isAuthenticated(){return this.uid!=null}toKey(){return this.isAuthenticated()?"uid:"+this.uid:"anonymous-user"}isEqual(e){return e.uid===this.uid}}Ct.UNAUTHENTICATED=new Ct(null),Ct.GOOGLE_CREDENTIALS=new Ct("google-credentials-uid"),Ct.FIRST_PARTY=new Ct("first-party-uid"),Ct.MOCK_USER=new Ct("mock-user");/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Uo="10.14.0";/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const hs=new ih("@firebase/firestore");function pa(){return hs.logLevel}function G(t,...e){if(hs.logLevel<=ae.DEBUG){const n=e.map(oy);hs.debug(`Firestore (${Uo}): ${t}`,...n)}}function br(t,...e){if(hs.logLevel<=ae.ERROR){const n=e.map(oy);hs.error(`Firestore (${Uo}): ${t}`,...n)}}function Io(t,...e){if(hs.logLevel<=ae.WARN){const n=e.map(oy);hs.warn(`Firestore (${Uo}): ${t}`,...n)}}function oy(t){if(typeof t=="string")return t;try{/**
* @license
* Copyright 2020 Google LLC
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*/return function(n){return JSON.stringify(n)}(t)}catch{return t}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function J(t="Unexpected state"){const e=`FIRESTORE (${Uo}) INTERNAL ASSERTION FAILED: `+t;throw br(e),new Error(e)}function ve(t,e){t||J()}function te(t,e){return t}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const F={OK:"ok",CANCELLED:"cancelled",UNKNOWN:"unknown",INVALID_ARGUMENT:"invalid-argument",DEADLINE_EXCEEDED:"deadline-exceeded",NOT_FOUND:"not-found",ALREADY_EXISTS:"already-exists",PERMISSION_DENIED:"permission-denied",UNAUTHENTICATED:"unauthenticated",RESOURCE_EXHAUSTED:"resource-exhausted",FAILED_PRECONDITION:"failed-precondition",ABORTED:"aborted",OUT_OF_RANGE:"out-of-range",UNIMPLEMENTED:"unimplemented",INTERNAL:"internal",UNAVAILABLE:"unavailable",DATA_LOSS:"data-loss"};class H extends er{constructor(e,n){super(e,n),this.code=e,this.message=n,this.toString=()=>`${this.name}: [code=${this.code}]: ${this.message}`}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Tr{constructor(){this.promise=new Promise((e,n)=>{this.resolve=e,this.reject=n})}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ix{constructor(e,n){this.user=n,this.type="OAuth",this.headers=new Map,this.headers.set("Authorization",`Bearer ${e}`)}}class E2{getToken(){return Promise.resolve(null)}invalidateToken(){}start(e,n){e.enqueueRetryable(()=>n(Ct.UNAUTHENTICATED))}shutdown(){}}class T2{constructor(e){this.token=e,this.changeListener=null}getToken(){return Promise.resolve(this.token)}invalidateToken(){}start(e,n){this.changeListener=n,e.enqueueRetryable(()=>n(this.token.user))}shutdown(){this.changeListener=null}}class S2{constructor(e){this.t=e,this.currentUser=Ct.UNAUTHENTICATED,this.i=0,this.forceRefresh=!1,this.auth=null}start(e,n){ve(this.o===void 0);let r=this.i;const i=u=>this.i!==r?(r=this.i,n(u)):Promise.resolve();let s=new Tr;this.o=()=>{this.i++,this.currentUser=this.u(),s.resolve(),s=new Tr,e.enqueueRetryable(()=>i(this.currentUser))};const o=()=>{const u=s;e.enqueueRetryable(async()=>{await u.promise,await i(this.currentUser)})},a=u=>{G("FirebaseAuthCredentialsProvider","Auth detected"),this.auth=u,this.o&&(this.auth.addAuthTokenListener(this.o),o())};this.t.onInit(u=>a(u)),setTimeout(()=>{if(!this.auth){const u=this.t.getImmediate({optional:!0});u?a(u):(G("FirebaseAuthCredentialsProvider","Auth not yet detected"),s.resolve(),s=new Tr)}},0),o()}getToken(){const e=this.i,n=this.forceRefresh;return this.forceRefresh=!1,this.auth?this.auth.getToken(n).then(r=>this.i!==e?(G("FirebaseAuthCredentialsProvider","getToken aborted due to token change."),this.getToken()):r?(ve(typeof r.accessToken=="string"),new ix(r.accessToken,this.currentUser)):null):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.auth&&this.o&&this.auth.removeAuthTokenListener(this.o),this.o=void 0}u(){const e=this.auth&&this.auth.getUid();return ve(e===null||typeof e=="string"),new Ct(e)}}class I2{constructor(e,n,r){this.l=e,this.h=n,this.P=r,this.type="FirstParty",this.user=Ct.FIRST_PARTY,this.I=new Map}T(){return this.P?this.P():null}get headers(){this.I.set("X-Goog-AuthUser",this.l);const e=this.T();return e&&this.I.set("Authorization",e),this.h&&this.I.set("X-Goog-Iam-Authorization-Token",this.h),this.I}}class C2{constructor(e,n,r){this.l=e,this.h=n,this.P=r}getToken(){return Promise.resolve(new I2(this.l,this.h,this.P))}start(e,n){e.enqueueRetryable(()=>n(Ct.FIRST_PARTY))}shutdown(){}invalidateToken(){}}class x2{constructor(e){this.value=e,this.type="AppCheck",this.headers=new Map,e&&e.length>0&&this.headers.set("x-firebase-appcheck",this.value)}}class k2{constructor(e){this.A=e,this.forceRefresh=!1,this.appCheck=null,this.R=null}start(e,n){ve(this.o===void 0);const r=s=>{s.error!=null&&G("FirebaseAppCheckTokenProvider",`Error getting App Check token; using placeholder token instead. Error: ${s.error.message}`);const o=s.token!==this.R;return this.R=s.token,G("FirebaseAppCheckTokenProvider",`Received ${o?"new":"existing"} token.`),o?n(s.token):Promise.resolve()};this.o=s=>{e.enqueueRetryable(()=>r(s))};const i=s=>{G("FirebaseAppCheckTokenProvider","AppCheck detected"),this.appCheck=s,this.o&&this.appCheck.addTokenListener(this.o)};this.A.onInit(s=>i(s)),setTimeout(()=>{if(!this.appCheck){const s=this.A.getImmediate({optional:!0});s?i(s):G("FirebaseAppCheckTokenProvider","AppCheck not yet detected")}},0)}getToken(){const e=this.forceRefresh;return this.forceRefresh=!1,this.appCheck?this.appCheck.getToken(e).then(n=>n?(ve(typeof n.token=="string"),this.R=n.token,new x2(n.token)):null):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.appCheck&&this.o&&this.appCheck.removeTokenListener(this.o),this.o=void 0}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function A2(t){const e=typeof self<"u"&&(self.crypto||self.msCrypto),n=new Uint8Array(t);if(e&&typeof e.getRandomValues=="function")e.getRandomValues(n);else for(let r=0;r<t;r++)n[r]=Math.floor(256*Math.random());return n}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class sx{static newId(){const e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",n=Math.floor(256/e.length)*e.length;let r="";for(;r.length<20;){const i=A2(40);for(let s=0;s<i.length;++s)r.length<20&&i[s]<n&&(r+=e.charAt(i[s]%e.length))}return r}}function he(t,e){return t<e?-1:t>e?1:0}function Co(t,e,n){return t.length===e.length&&t.every((r,i)=>n(r,e[i]))}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class et{constructor(e,n){if(this.seconds=e,this.nanoseconds=n,n<0)throw new H(F.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+n);if(n>=1e9)throw new H(F.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+n);if(e<-62135596800)throw new H(F.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e);if(e>=253402300800)throw new H(F.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e)}static now(){return et.fromMillis(Date.now())}static fromDate(e){return et.fromMillis(e.getTime())}static fromMillis(e){const n=Math.floor(e/1e3),r=Math.floor(1e6*(e-1e3*n));return new et(n,r)}toDate(){return new Date(this.toMillis())}toMillis(){return 1e3*this.seconds+this.nanoseconds/1e6}_compareTo(e){return this.seconds===e.seconds?he(this.nanoseconds,e.nanoseconds):he(this.seconds,e.seconds)}isEqual(e){return e.seconds===this.seconds&&e.nanoseconds===this.nanoseconds}toString(){return"Timestamp(seconds="+this.seconds+", nanoseconds="+this.nanoseconds+")"}toJSON(){return{seconds:this.seconds,nanoseconds:this.nanoseconds}}valueOf(){const e=this.seconds- -62135596800;return String(e).padStart(12,"0")+"."+String(this.nanoseconds).padStart(9,"0")}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ee{constructor(e){this.timestamp=e}static fromTimestamp(e){return new ee(e)}static min(){return new ee(new et(0,0))}static max(){return new ee(new et(253402300799,999999999))}compareTo(e){return this.timestamp._compareTo(e.timestamp)}isEqual(e){return this.timestamp.isEqual(e.timestamp)}toMicroseconds(){return 1e6*this.timestamp.seconds+this.timestamp.nanoseconds/1e3}toString(){return"SnapshotVersion("+this.timestamp.toString()+")"}toTimestamp(){return this.timestamp}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Sl{constructor(e,n,r){n===void 0?n=0:n>e.length&&J(),r===void 0?r=e.length-n:r>e.length-n&&J(),this.segments=e,this.offset=n,this.len=r}get length(){return this.len}isEqual(e){return Sl.comparator(this,e)===0}child(e){const n=this.segments.slice(this.offset,this.limit());return e instanceof Sl?e.forEach(r=>{n.push(r)}):n.push(e),this.construct(n)}limit(){return this.offset+this.length}popFirst(e){return e=e===void 0?1:e,this.construct(this.segments,this.offset+e,this.length-e)}popLast(){return this.construct(this.segments,this.offset,this.length-1)}firstSegment(){return this.segments[this.offset]}lastSegment(){return this.get(this.length-1)}get(e){return this.segments[this.offset+e]}isEmpty(){return this.length===0}isPrefixOf(e){if(e.length<this.length)return!1;for(let n=0;n<this.length;n++)if(this.get(n)!==e.get(n))return!1;return!0}isImmediateParentOf(e){if(this.length+1!==e.length)return!1;for(let n=0;n<this.length;n++)if(this.get(n)!==e.get(n))return!1;return!0}forEach(e){for(let n=this.offset,r=this.limit();n<r;n++)e(this.segments[n])}toArray(){return this.segments.slice(this.offset,this.limit())}static comparator(e,n){const r=Math.min(e.length,n.length);for(let i=0;i<r;i++){const s=e.get(i),o=n.get(i);if(s<o)return-1;if(s>o)return 1}return e.length<n.length?-1:e.length>n.length?1:0}}class be extends Sl{construct(e,n,r){return new be(e,n,r)}canonicalString(){return this.toArray().join("/")}toString(){return this.canonicalString()}toUriEncodedString(){return this.toArray().map(encodeURIComponent).join("/")}static fromString(...e){const n=[];for(const r of e){if(r.indexOf("//")>=0)throw new H(F.INVALID_ARGUMENT,`Invalid segment (${r}). Paths must not contain // in them.`);n.push(...r.split("/").filter(i=>i.length>0))}return new be(n)}static emptyPath(){return new be([])}}const R2=/^[_a-zA-Z][_a-zA-Z0-9]*$/;class ht extends Sl{construct(e,n,r){return new ht(e,n,r)}static isValidIdentifier(e){return R2.test(e)}canonicalString(){return this.toArray().map(e=>(e=e.replace(/\\/g,"\\\\").replace(/`/g,"\\`"),ht.isValidIdentifier(e)||(e="`"+e+"`"),e)).join(".")}toString(){return this.canonicalString()}isKeyField(){return this.length===1&&this.get(0)==="__name__"}static keyField(){return new ht(["__name__"])}static fromServerFormat(e){const n=[];let r="",i=0;const s=()=>{if(r.length===0)throw new H(F.INVALID_ARGUMENT,`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`);n.push(r),r=""};let o=!1;for(;i<e.length;){const a=e[i];if(a==="\\"){if(i+1===e.length)throw new H(F.INVALID_ARGUMENT,"Path has trailing escape character: "+e);const u=e[i+1];if(u!=="\\"&&u!=="."&&u!=="`")throw new H(F.INVALID_ARGUMENT,"Path has invalid escape sequence: "+e);r+=u,i+=2}else a==="`"?(o=!o,i++):a!=="."||o?(r+=a,i++):(s(),i++)}if(s(),o)throw new H(F.INVALID_ARGUMENT,"Unterminated ` in path: "+e);return new ht(n)}static emptyPath(){return new ht([])}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class K{constructor(e){this.path=e}static fromPath(e){return new K(be.fromString(e))}static fromName(e){return new K(be.fromString(e).popFirst(5))}static empty(){return new K(be.emptyPath())}get collectionGroup(){return this.path.popLast().lastSegment()}hasCollectionId(e){return this.path.length>=2&&this.path.get(this.path.length-2)===e}getCollectionGroup(){return this.path.get(this.path.length-2)}getCollectionPath(){return this.path.popLast()}isEqual(e){return e!==null&&be.comparator(this.path,e.path)===0}toString(){return this.path.toString()}static comparator(e,n){return be.comparator(e.path,n.path)}static isDocumentKey(e){return e.length%2==0}static fromSegments(e){return new K(new be(e.slice()))}}function b2(t,e){const n=t.toTimestamp().seconds,r=t.toTimestamp().nanoseconds+1,i=ee.fromTimestamp(r===1e9?new et(n+1,0):new et(n,r));return new Ei(i,K.empty(),e)}function P2(t){return new Ei(t.readTime,t.key,-1)}class Ei{constructor(e,n,r){this.readTime=e,this.documentKey=n,this.largestBatchId=r}static min(){return new Ei(ee.min(),K.empty(),-1)}static max(){return new Ei(ee.max(),K.empty(),-1)}}function N2(t,e){let n=t.readTime.compareTo(e.readTime);return n!==0?n:(n=K.comparator(t.documentKey,e.documentKey),n!==0?n:he(t.largestBatchId,e.largestBatchId))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const D2="The current tab is not in the required state to perform this operation. It might be necessary to refresh the browser tab.";class O2{constructor(){this.onCommittedListeners=[]}addOnCommittedListener(e){this.onCommittedListeners.push(e)}raiseOnCommittedEvent(){this.onCommittedListeners.forEach(e=>e())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Jl(t){if(t.code!==F.FAILED_PRECONDITION||t.message!==D2)throw t;G("LocalStore","Unexpectedly lost primary lease")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class V{constructor(e){this.nextCallback=null,this.catchCallback=null,this.result=void 0,this.error=void 0,this.isDone=!1,this.callbackAttached=!1,e(n=>{this.isDone=!0,this.result=n,this.nextCallback&&this.nextCallback(n)},n=>{this.isDone=!0,this.error=n,this.catchCallback&&this.catchCallback(n)})}catch(e){return this.next(void 0,e)}next(e,n){return this.callbackAttached&&J(),this.callbackAttached=!0,this.isDone?this.error?this.wrapFailure(n,this.error):this.wrapSuccess(e,this.result):new V((r,i)=>{this.nextCallback=s=>{this.wrapSuccess(e,s).next(r,i)},this.catchCallback=s=>{this.wrapFailure(n,s).next(r,i)}})}toPromise(){return new Promise((e,n)=>{this.next(e,n)})}wrapUserFunction(e){try{const n=e();return n instanceof V?n:V.resolve(n)}catch(n){return V.reject(n)}}wrapSuccess(e,n){return e?this.wrapUserFunction(()=>e(n)):V.resolve(n)}wrapFailure(e,n){return e?this.wrapUserFunction(()=>e(n)):V.reject(n)}static resolve(e){return new V((n,r)=>{n(e)})}static reject(e){return new V((n,r)=>{r(e)})}static waitFor(e){return new V((n,r)=>{let i=0,s=0,o=!1;e.forEach(a=>{++i,a.next(()=>{++s,o&&s===i&&n()},u=>r(u))}),o=!0,s===i&&n()})}static or(e){let n=V.resolve(!1);for(const r of e)n=n.next(i=>i?V.resolve(i):r());return n}static forEach(e,n){const r=[];return e.forEach((i,s)=>{r.push(n.call(this,i,s))}),this.waitFor(r)}static mapArray(e,n){return new V((r,i)=>{const s=e.length,o=new Array(s);let a=0;for(let u=0;u<s;u++){const c=u;n(e[c]).next(h=>{o[c]=h,++a,a===s&&r(o)},h=>i(h))}})}static doWhile(e,n){return new V((r,i)=>{const s=()=>{e()===!0?n().next(()=>{s()},i):r()};s()})}}function M2(t){const e=t.match(/Android ([\d.]+)/i),n=e?e[1].split(".").slice(0,2).join("."):"-1";return Number(n)}function Zl(t){return t.name==="IndexedDbTransactionError"}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ay{constructor(e,n){this.previousValue=e,n&&(n.sequenceNumberHandler=r=>this.ie(r),this.se=r=>n.writeSequenceNumber(r))}ie(e){return this.previousValue=Math.max(e,this.previousValue),this.previousValue}next(){const e=++this.previousValue;return this.se&&this.se(e),e}}ay.oe=-1;function ch(t){return t==null}function hd(t){return t===0&&1/t==-1/0}function L2(t){return typeof t=="number"&&Number.isInteger(t)&&!hd(t)&&t<=Number.MAX_SAFE_INTEGER&&t>=Number.MIN_SAFE_INTEGER}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function RE(t){let e=0;for(const n in t)Object.prototype.hasOwnProperty.call(t,n)&&e++;return e}function ks(t,e){for(const n in t)Object.prototype.hasOwnProperty.call(t,n)&&e(n,t[n])}function ox(t){for(const e in t)if(Object.prototype.hasOwnProperty.call(t,e))return!1;return!0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Qe=class Sm{constructor(e,n){this.comparator=e,this.root=n||gi.EMPTY}insert(e,n){return new Sm(this.comparator,this.root.insert(e,n,this.comparator).copy(null,null,gi.BLACK,null,null))}remove(e){return new Sm(this.comparator,this.root.remove(e,this.comparator).copy(null,null,gi.BLACK,null,null))}get(e){let n=this.root;for(;!n.isEmpty();){const r=this.comparator(e,n.key);if(r===0)return n.value;r<0?n=n.left:r>0&&(n=n.right)}return null}indexOf(e){let n=0,r=this.root;for(;!r.isEmpty();){const i=this.comparator(e,r.key);if(i===0)return n+r.left.size;i<0?r=r.left:(n+=r.left.size+1,r=r.right)}return-1}isEmpty(){return this.root.isEmpty()}get size(){return this.root.size}minKey(){return this.root.minKey()}maxKey(){return this.root.maxKey()}inorderTraversal(e){return this.root.inorderTraversal(e)}forEach(e){this.inorderTraversal((n,r)=>(e(n,r),!1))}toString(){const e=[];return this.inorderTraversal((n,r)=>(e.push(`${n}:${r}`),!1)),`{${e.join(", ")}}`}reverseTraversal(e){return this.root.reverseTraversal(e)}getIterator(){return new Qu(this.root,null,this.comparator,!1)}getIteratorFrom(e){return new Qu(this.root,e,this.comparator,!1)}getReverseIterator(){return new Qu(this.root,null,this.comparator,!0)}getReverseIteratorFrom(e){return new Qu(this.root,e,this.comparator,!0)}},Qu=class{constructor(e,n,r,i){this.isReverse=i,this.nodeStack=[];let s=1;for(;!e.isEmpty();)if(s=n?r(e.key,n):1,n&&i&&(s*=-1),s<0)e=this.isReverse?e.left:e.right;else{if(s===0){this.nodeStack.push(e);break}this.nodeStack.push(e),e=this.isReverse?e.right:e.left}}getNext(){let e=this.nodeStack.pop();const n={key:e.key,value:e.value};if(this.isReverse)for(e=e.left;!e.isEmpty();)this.nodeStack.push(e),e=e.right;else for(e=e.right;!e.isEmpty();)this.nodeStack.push(e),e=e.left;return n}hasNext(){return this.nodeStack.length>0}peek(){if(this.nodeStack.length===0)return null;const e=this.nodeStack[this.nodeStack.length-1];return{key:e.key,value:e.value}}},gi=class ur{constructor(e,n,r,i,s){this.key=e,this.value=n,this.color=r??ur.RED,this.left=i??ur.EMPTY,this.right=s??ur.EMPTY,this.size=this.left.size+1+this.right.size}copy(e,n,r,i,s){return new ur(e??this.key,n??this.value,r??this.color,i??this.left,s??this.right)}isEmpty(){return!1}inorderTraversal(e){return this.left.inorderTraversal(e)||e(this.key,this.value)||this.right.inorderTraversal(e)}reverseTraversal(e){return this.right.reverseTraversal(e)||e(this.key,this.value)||this.left.reverseTraversal(e)}min(){return this.left.isEmpty()?this:this.left.min()}minKey(){return this.min().key}maxKey(){return this.right.isEmpty()?this.key:this.right.maxKey()}insert(e,n,r){let i=this;const s=r(e,i.key);return i=s<0?i.copy(null,null,null,i.left.insert(e,n,r),null):s===0?i.copy(null,n,null,null,null):i.copy(null,null,null,null,i.right.insert(e,n,r)),i.fixUp()}removeMin(){if(this.left.isEmpty())return ur.EMPTY;let e=this;return e.left.isRed()||e.left.left.isRed()||(e=e.moveRedLeft()),e=e.copy(null,null,null,e.left.removeMin(),null),e.fixUp()}remove(e,n){let r,i=this;if(n(e,i.key)<0)i.left.isEmpty()||i.left.isRed()||i.left.left.isRed()||(i=i.moveRedLeft()),i=i.copy(null,null,null,i.left.remove(e,n),null);else{if(i.left.isRed()&&(i=i.rotateRight()),i.right.isEmpty()||i.right.isRed()||i.right.left.isRed()||(i=i.moveRedRight()),n(e,i.key)===0){if(i.right.isEmpty())return ur.EMPTY;r=i.right.min(),i=i.copy(r.key,r.value,null,null,i.right.removeMin())}i=i.copy(null,null,null,null,i.right.remove(e,n))}return i.fixUp()}isRed(){return this.color}fixUp(){let e=this;return e.right.isRed()&&!e.left.isRed()&&(e=e.rotateLeft()),e.left.isRed()&&e.left.left.isRed()&&(e=e.rotateRight()),e.left.isRed()&&e.right.isRed()&&(e=e.colorFlip()),e}moveRedLeft(){let e=this.colorFlip();return e.right.left.isRed()&&(e=e.copy(null,null,null,null,e.right.rotateRight()),e=e.rotateLeft(),e=e.colorFlip()),e}moveRedRight(){let e=this.colorFlip();return e.left.left.isRed()&&(e=e.rotateRight(),e=e.colorFlip()),e}rotateLeft(){const e=this.copy(null,null,ur.RED,null,this.right.left);return this.right.copy(null,null,this.color,e,null)}rotateRight(){const e=this.copy(null,null,ur.RED,this.left.right,null);return this.left.copy(null,null,this.color,null,e)}colorFlip(){const e=this.left.copy(null,null,!this.left.color,null,null),n=this.right.copy(null,null,!this.right.color,null,null);return this.copy(null,null,!this.color,e,n)}checkMaxDepth(){const e=this.check();return Math.pow(2,e)<=this.size+1}check(){if(this.isRed()&&this.left.isRed()||this.right.isRed())throw J();const e=this.left.check();if(e!==this.right.check())throw J();return e+(this.isRed()?0:1)}};gi.EMPTY=null,gi.RED=!0,gi.BLACK=!1;gi.EMPTY=new class{constructor(){this.size=0}get key(){throw J()}get value(){throw J()}get color(){throw J()}get left(){throw J()}get right(){throw J()}copy(e,n,r,i,s){return this}insert(e,n,r){return new gi(e,n)}remove(e,n){return this}isEmpty(){return!0}inorderTraversal(e){return!1}reverseTraversal(e){return!1}minKey(){return null}maxKey(){return null}isRed(){return!1}checkMaxDepth(){return!0}check(){return 0}};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class mt{constructor(e){this.comparator=e,this.data=new Qe(this.comparator)}has(e){return this.data.get(e)!==null}first(){return this.data.minKey()}last(){return this.data.maxKey()}get size(){return this.data.size}indexOf(e){return this.data.indexOf(e)}forEach(e){this.data.inorderTraversal((n,r)=>(e(n),!1))}forEachInRange(e,n){const r=this.data.getIteratorFrom(e[0]);for(;r.hasNext();){const i=r.getNext();if(this.comparator(i.key,e[1])>=0)return;n(i.key)}}forEachWhile(e,n){let r;for(r=n!==void 0?this.data.getIteratorFrom(n):this.data.getIterator();r.hasNext();)if(!e(r.getNext().key))return}firstAfterOrEqual(e){const n=this.data.getIteratorFrom(e);return n.hasNext()?n.getNext().key:null}getIterator(){return new bE(this.data.getIterator())}getIteratorFrom(e){return new bE(this.data.getIteratorFrom(e))}add(e){return this.copy(this.data.remove(e).insert(e,!0))}delete(e){return this.has(e)?this.copy(this.data.remove(e)):this}isEmpty(){return this.data.isEmpty()}unionWith(e){let n=this;return n.size<e.size&&(n=e,e=this),e.forEach(r=>{n=n.add(r)}),n}isEqual(e){if(!(e instanceof mt)||this.size!==e.size)return!1;const n=this.data.getIterator(),r=e.data.getIterator();for(;n.hasNext();){const i=n.getNext().key,s=r.getNext().key;if(this.comparator(i,s)!==0)return!1}return!0}toArray(){const e=[];return this.forEach(n=>{e.push(n)}),e}toString(){const e=[];return this.forEach(n=>e.push(n)),"SortedSet("+e.toString()+")"}copy(e){const n=new mt(this.comparator);return n.data=e,n}}class bE{constructor(e){this.iter=e}getNext(){return this.iter.getNext().key}hasNext(){return this.iter.hasNext()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class rn{constructor(e){this.fields=e,e.sort(ht.comparator)}static empty(){return new rn([])}unionWith(e){let n=new mt(ht.comparator);for(const r of this.fields)n=n.add(r);for(const r of e)n=n.add(r);return new rn(n.toArray())}covers(e){for(const n of this.fields)if(n.isPrefixOf(e))return!0;return!1}isEqual(e){return Co(this.fields,e.fields,(n,r)=>n.isEqual(r))}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ax extends Error{constructor(){super(...arguments),this.name="Base64DecodeError"}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class yt{constructor(e){this.binaryString=e}static fromBase64String(e){const n=function(i){try{return atob(i)}catch(s){throw typeof DOMException<"u"&&s instanceof DOMException?new ax("Invalid base64 string: "+s):s}}(e);return new yt(n)}static fromUint8Array(e){const n=function(i){let s="";for(let o=0;o<i.length;++o)s+=String.fromCharCode(i[o]);return s}(e);return new yt(n)}[Symbol.iterator](){let e=0;return{next:()=>e<this.binaryString.length?{value:this.binaryString.charCodeAt(e++),done:!1}:{value:void 0,done:!0}}}toBase64(){return function(n){return btoa(n)}(this.binaryString)}toUint8Array(){return function(n){const r=new Uint8Array(n.length);for(let i=0;i<n.length;i++)r[i]=n.charCodeAt(i);return r}(this.binaryString)}approximateByteSize(){return 2*this.binaryString.length}compareTo(e){return he(this.binaryString,e.binaryString)}isEqual(e){return this.binaryString===e.binaryString}}yt.EMPTY_BYTE_STRING=new yt("");const j2=new RegExp(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.(\d+))?Z$/);function Ti(t){if(ve(!!t),typeof t=="string"){let e=0;const n=j2.exec(t);if(ve(!!n),n[1]){let i=n[1];i=(i+"000000000").substr(0,9),e=Number(i)}const r=new Date(t);return{seconds:Math.floor(r.getTime()/1e3),nanos:e}}return{seconds:ze(t.seconds),nanos:ze(t.nanos)}}function ze(t){return typeof t=="number"?t:typeof t=="string"?Number(t):0}function fs(t){return typeof t=="string"?yt.fromBase64String(t):yt.fromUint8Array(t)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ly(t){var e,n;return((n=(((e=t==null?void 0:t.mapValue)===null||e===void 0?void 0:e.fields)||{}).__type__)===null||n===void 0?void 0:n.stringValue)==="server_timestamp"}function uy(t){const e=t.mapValue.fields.__previous_value__;return ly(e)?uy(e):e}function Il(t){const e=Ti(t.mapValue.fields.__local_write_time__.timestampValue);return new et(e.seconds,e.nanos)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class F2{constructor(e,n,r,i,s,o,a,u,c){this.databaseId=e,this.appId=n,this.persistenceKey=r,this.host=i,this.ssl=s,this.forceLongPolling=o,this.autoDetectLongPolling=a,this.longPollingOptions=u,this.useFetchStreams=c}}class Cl{constructor(e,n){this.projectId=e,this.database=n||"(default)"}static empty(){return new Cl("","")}get isDefaultDatabase(){return this.database==="(default)"}isEqual(e){return e instanceof Cl&&e.projectId===this.projectId&&e.database===this.database}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Yu={mapValue:{}};function ps(t){return"nullValue"in t?0:"booleanValue"in t?1:"integerValue"in t||"doubleValue"in t?2:"timestampValue"in t?3:"stringValue"in t?5:"bytesValue"in t?6:"referenceValue"in t?7:"geoPointValue"in t?8:"arrayValue"in t?9:"mapValue"in t?ly(t)?4:U2(t)?9007199254740991:V2(t)?10:11:J()}function Jn(t,e){if(t===e)return!0;const n=ps(t);if(n!==ps(e))return!1;switch(n){case 0:case 9007199254740991:return!0;case 1:return t.booleanValue===e.booleanValue;case 4:return Il(t).isEqual(Il(e));case 3:return function(i,s){if(typeof i.timestampValue=="string"&&typeof s.timestampValue=="string"&&i.timestampValue.length===s.timestampValue.length)return i.timestampValue===s.timestampValue;const o=Ti(i.timestampValue),a=Ti(s.timestampValue);return o.seconds===a.seconds&&o.nanos===a.nanos}(t,e);case 5:return t.stringValue===e.stringValue;case 6:return function(i,s){return fs(i.bytesValue).isEqual(fs(s.bytesValue))}(t,e);case 7:return t.referenceValue===e.referenceValue;case 8:return function(i,s){return ze(i.geoPointValue.latitude)===ze(s.geoPointValue.latitude)&&ze(i.geoPointValue.longitude)===ze(s.geoPointValue.longitude)}(t,e);case 2:return function(i,s){if("integerValue"in i&&"integerValue"in s)return ze(i.integerValue)===ze(s.integerValue);if("doubleValue"in i&&"doubleValue"in s){const o=ze(i.doubleValue),a=ze(s.doubleValue);return o===a?hd(o)===hd(a):isNaN(o)&&isNaN(a)}return!1}(t,e);case 9:return Co(t.arrayValue.values||[],e.arrayValue.values||[],Jn);case 10:case 11:return function(i,s){const o=i.mapValue.fields||{},a=s.mapValue.fields||{};if(RE(o)!==RE(a))return!1;for(const u in o)if(o.hasOwnProperty(u)&&(a[u]===void 0||!Jn(o[u],a[u])))return!1;return!0}(t,e);default:return J()}}function xl(t,e){return(t.values||[]).find(n=>Jn(n,e))!==void 0}function xo(t,e){if(t===e)return 0;const n=ps(t),r=ps(e);if(n!==r)return he(n,r);switch(n){case 0:case 9007199254740991:return 0;case 1:return he(t.booleanValue,e.booleanValue);case 2:return function(s,o){const a=ze(s.integerValue||s.doubleValue),u=ze(o.integerValue||o.doubleValue);return a<u?-1:a>u?1:a===u?0:isNaN(a)?isNaN(u)?0:-1:1}(t,e);case 3:return PE(t.timestampValue,e.timestampValue);case 4:return PE(Il(t),Il(e));case 5:return he(t.stringValue,e.stringValue);case 6:return function(s,o){const a=fs(s),u=fs(o);return a.compareTo(u)}(t.bytesValue,e.bytesValue);case 7:return function(s,o){const a=s.split("/"),u=o.split("/");for(let c=0;c<a.length&&c<u.length;c++){const h=he(a[c],u[c]);if(h!==0)return h}return he(a.length,u.length)}(t.referenceValue,e.referenceValue);case 8:return function(s,o){const a=he(ze(s.latitude),ze(o.latitude));return a!==0?a:he(ze(s.longitude),ze(o.longitude))}(t.geoPointValue,e.geoPointValue);case 9:return NE(t.arrayValue,e.arrayValue);case 10:return function(s,o){var a,u,c,h;const p=s.fields||{},m=o.fields||{},y=(a=p.value)===null||a===void 0?void 0:a.arrayValue,T=(u=m.value)===null||u===void 0?void 0:u.arrayValue,A=he(((c=y==null?void 0:y.values)===null||c===void 0?void 0:c.length)||0,((h=T==null?void 0:T.values)===null||h===void 0?void 0:h.length)||0);return A!==0?A:NE(y,T)}(t.mapValue,e.mapValue);case 11:return function(s,o){if(s===Yu.mapValue&&o===Yu.mapValue)return 0;if(s===Yu.mapValue)return 1;if(o===Yu.mapValue)return-1;const a=s.fields||{},u=Object.keys(a),c=o.fields||{},h=Object.keys(c);u.sort(),h.sort();for(let p=0;p<u.length&&p<h.length;++p){const m=he(u[p],h[p]);if(m!==0)return m;const y=xo(a[u[p]],c[h[p]]);if(y!==0)return y}return he(u.length,h.length)}(t.mapValue,e.mapValue);default:throw J()}}function PE(t,e){if(typeof t=="string"&&typeof e=="string"&&t.length===e.length)return he(t,e);const n=Ti(t),r=Ti(e),i=he(n.seconds,r.seconds);return i!==0?i:he(n.nanos,r.nanos)}function NE(t,e){const n=t.values||[],r=e.values||[];for(let i=0;i<n.length&&i<r.length;++i){const s=xo(n[i],r[i]);if(s)return s}return he(n.length,r.length)}function ko(t){return Im(t)}function Im(t){return"nullValue"in t?"null":"booleanValue"in t?""+t.booleanValue:"integerValue"in t?""+t.integerValue:"doubleValue"in t?""+t.doubleValue:"timestampValue"in t?function(n){const r=Ti(n);return`time(${r.seconds},${r.nanos})`}(t.timestampValue):"stringValue"in t?t.stringValue:"bytesValue"in t?function(n){return fs(n).toBase64()}(t.bytesValue):"referenceValue"in t?function(n){return K.fromName(n).toString()}(t.referenceValue):"geoPointValue"in t?function(n){return`geo(${n.latitude},${n.longitude})`}(t.geoPointValue):"arrayValue"in t?function(n){let r="[",i=!0;for(const s of n.values||[])i?i=!1:r+=",",r+=Im(s);return r+"]"}(t.arrayValue):"mapValue"in t?function(n){const r=Object.keys(n.fields||{}).sort();let i="{",s=!0;for(const o of r)s?s=!1:i+=",",i+=`${o}:${Im(n.fields[o])}`;return i+"}"}(t.mapValue):J()}function DE(t,e){return{referenceValue:`projects/${t.projectId}/databases/${t.database}/documents/${e.path.canonicalString()}`}}function Cm(t){return!!t&&"integerValue"in t}function cy(t){return!!t&&"arrayValue"in t}function OE(t){return!!t&&"nullValue"in t}function ME(t){return!!t&&"doubleValue"in t&&isNaN(Number(t.doubleValue))}function Cc(t){return!!t&&"mapValue"in t}function V2(t){var e,n;return((n=(((e=t==null?void 0:t.mapValue)===null||e===void 0?void 0:e.fields)||{}).__type__)===null||n===void 0?void 0:n.stringValue)==="__vector__"}function qa(t){if(t.geoPointValue)return{geoPointValue:Object.assign({},t.geoPointValue)};if(t.timestampValue&&typeof t.timestampValue=="object")return{timestampValue:Object.assign({},t.timestampValue)};if(t.mapValue){const e={mapValue:{fields:{}}};return ks(t.mapValue.fields,(n,r)=>e.mapValue.fields[n]=qa(r)),e}if(t.arrayValue){const e={arrayValue:{values:[]}};for(let n=0;n<(t.arrayValue.values||[]).length;++n)e.arrayValue.values[n]=qa(t.arrayValue.values[n]);return e}return Object.assign({},t)}function U2(t){return(((t.mapValue||{}).fields||{}).__type__||{}).stringValue==="__max__"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Bt{constructor(e){this.value=e}static empty(){return new Bt({mapValue:{}})}field(e){if(e.isEmpty())return this.value;{let n=this.value;for(let r=0;r<e.length-1;++r)if(n=(n.mapValue.fields||{})[e.get(r)],!Cc(n))return null;return n=(n.mapValue.fields||{})[e.lastSegment()],n||null}}set(e,n){this.getFieldsMap(e.popLast())[e.lastSegment()]=qa(n)}setAll(e){let n=ht.emptyPath(),r={},i=[];e.forEach((o,a)=>{if(!n.isImmediateParentOf(a)){const u=this.getFieldsMap(n);this.applyChanges(u,r,i),r={},i=[],n=a.popLast()}o?r[a.lastSegment()]=qa(o):i.push(a.lastSegment())});const s=this.getFieldsMap(n);this.applyChanges(s,r,i)}delete(e){const n=this.field(e.popLast());Cc(n)&&n.mapValue.fields&&delete n.mapValue.fields[e.lastSegment()]}isEqual(e){return Jn(this.value,e.value)}getFieldsMap(e){let n=this.value;n.mapValue.fields||(n.mapValue={fields:{}});for(let r=0;r<e.length;++r){let i=n.mapValue.fields[e.get(r)];Cc(i)&&i.mapValue.fields||(i={mapValue:{fields:{}}},n.mapValue.fields[e.get(r)]=i),n=i}return n.mapValue.fields}applyChanges(e,n,r){ks(n,(i,s)=>e[i]=s);for(const i of r)delete e[i]}clone(){return new Bt(qa(this.value))}}function lx(t){const e=[];return ks(t.fields,(n,r)=>{const i=new ht([n]);if(Cc(r)){const s=lx(r.mapValue).fields;if(s.length===0)e.push(i);else for(const o of s)e.push(i.child(o))}else e.push(i)}),new rn(e)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class kt{constructor(e,n,r,i,s,o,a){this.key=e,this.documentType=n,this.version=r,this.readTime=i,this.createTime=s,this.data=o,this.documentState=a}static newInvalidDocument(e){return new kt(e,0,ee.min(),ee.min(),ee.min(),Bt.empty(),0)}static newFoundDocument(e,n,r,i){return new kt(e,1,n,ee.min(),r,i,0)}static newNoDocument(e,n){return new kt(e,2,n,ee.min(),ee.min(),Bt.empty(),0)}static newUnknownDocument(e,n){return new kt(e,3,n,ee.min(),ee.min(),Bt.empty(),2)}convertToFoundDocument(e,n){return!this.createTime.isEqual(ee.min())||this.documentType!==2&&this.documentType!==0||(this.createTime=e),this.version=e,this.documentType=1,this.data=n,this.documentState=0,this}convertToNoDocument(e){return this.version=e,this.documentType=2,this.data=Bt.empty(),this.documentState=0,this}convertToUnknownDocument(e){return this.version=e,this.documentType=3,this.data=Bt.empty(),this.documentState=2,this}setHasCommittedMutations(){return this.documentState=2,this}setHasLocalMutations(){return this.documentState=1,this.version=ee.min(),this}setReadTime(e){return this.readTime=e,this}get hasLocalMutations(){return this.documentState===1}get hasCommittedMutations(){return this.documentState===2}get hasPendingWrites(){return this.hasLocalMutations||this.hasCommittedMutations}isValidDocument(){return this.documentType!==0}isFoundDocument(){return this.documentType===1}isNoDocument(){return this.documentType===2}isUnknownDocument(){return this.documentType===3}isEqual(e){return e instanceof kt&&this.key.isEqual(e.key)&&this.version.isEqual(e.version)&&this.documentType===e.documentType&&this.documentState===e.documentState&&this.data.isEqual(e.data)}mutableCopy(){return new kt(this.key,this.documentType,this.version,this.readTime,this.createTime,this.data.clone(),this.documentState)}toString(){return`Document(${this.key}, ${this.version}, ${JSON.stringify(this.data.value)}, {createTime: ${this.createTime}}), {documentType: ${this.documentType}}), {documentState: ${this.documentState}})`}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class fd{constructor(e,n){this.position=e,this.inclusive=n}}function LE(t,e,n){let r=0;for(let i=0;i<t.position.length;i++){const s=e[i],o=t.position[i];if(s.field.isKeyField()?r=K.comparator(K.fromName(o.referenceValue),n.key):r=xo(o,n.data.field(s.field)),s.dir==="desc"&&(r*=-1),r!==0)break}return r}function jE(t,e){if(t===null)return e===null;if(e===null||t.inclusive!==e.inclusive||t.position.length!==e.position.length)return!1;for(let n=0;n<t.position.length;n++)if(!Jn(t.position[n],e.position[n]))return!1;return!0}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class kl{constructor(e,n="asc"){this.field=e,this.dir=n}}function B2(t,e){return t.dir===e.dir&&t.field.isEqual(e.field)}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ux{}class Ge extends ux{constructor(e,n,r){super(),this.field=e,this.op=n,this.value=r}static create(e,n,r){return e.isKeyField()?n==="in"||n==="not-in"?this.createKeyFieldInFilter(e,n,r):new W2(e,n,r):n==="array-contains"?new q2(e,r):n==="in"?new G2(e,r):n==="not-in"?new K2(e,r):n==="array-contains-any"?new Q2(e,r):new Ge(e,n,r)}static createKeyFieldInFilter(e,n,r){return n==="in"?new $2(e,r):new H2(e,r)}matches(e){const n=e.data.field(this.field);return this.op==="!="?n!==null&&this.matchesComparison(xo(n,this.value)):n!==null&&ps(this.value)===ps(n)&&this.matchesComparison(xo(n,this.value))}matchesComparison(e){switch(this.op){case"<":return e<0;case"<=":return e<=0;case"==":return e===0;case"!=":return e!==0;case">":return e>0;case">=":return e>=0;default:return J()}}isInequality(){return["<","<=",">",">=","!=","not-in"].indexOf(this.op)>=0}getFlattenedFilters(){return[this]}getFilters(){return[this]}}class Fn extends ux{constructor(e,n){super(),this.filters=e,this.op=n,this.ae=null}static create(e,n){return new Fn(e,n)}matches(e){return cx(this)?this.filters.find(n=>!n.matches(e))===void 0:this.filters.find(n=>n.matches(e))!==void 0}getFlattenedFilters(){return this.ae!==null||(this.ae=this.filters.reduce((e,n)=>e.concat(n.getFlattenedFilters()),[])),this.ae}getFilters(){return Object.assign([],this.filters)}}function cx(t){return t.op==="and"}function dx(t){return z2(t)&&cx(t)}function z2(t){for(const e of t.filters)if(e instanceof Fn)return!1;return!0}function xm(t){if(t instanceof Ge)return t.field.canonicalString()+t.op.toString()+ko(t.value);if(dx(t))return t.filters.map(e=>xm(e)).join(",");{const e=t.filters.map(n=>xm(n)).join(",");return`${t.op}(${e})`}}function hx(t,e){return t instanceof Ge?function(r,i){return i instanceof Ge&&r.op===i.op&&r.field.isEqual(i.field)&&Jn(r.value,i.value)}(t,e):t instanceof Fn?function(r,i){return i instanceof Fn&&r.op===i.op&&r.filters.length===i.filters.length?r.filters.reduce((s,o,a)=>s&&hx(o,i.filters[a]),!0):!1}(t,e):void J()}function fx(t){return t instanceof Ge?function(n){return`${n.field.canonicalString()} ${n.op} ${ko(n.value)}`}(t):t instanceof Fn?function(n){return n.op.toString()+" {"+n.getFilters().map(fx).join(" ,")+"}"}(t):"Filter"}class W2 extends Ge{constructor(e,n,r){super(e,n,r),this.key=K.fromName(r.referenceValue)}matches(e){const n=K.comparator(e.key,this.key);return this.matchesComparison(n)}}class $2 extends Ge{constructor(e,n){super(e,"in",n),this.keys=px("in",n)}matches(e){return this.keys.some(n=>n.isEqual(e.key))}}class H2 extends Ge{constructor(e,n){super(e,"not-in",n),this.keys=px("not-in",n)}matches(e){return!this.keys.some(n=>n.isEqual(e.key))}}function px(t,e){var n;return(((n=e.arrayValue)===null||n===void 0?void 0:n.values)||[]).map(r=>K.fromName(r.referenceValue))}class q2 extends Ge{constructor(e,n){super(e,"array-contains",n)}matches(e){const n=e.data.field(this.field);return cy(n)&&xl(n.arrayValue,this.value)}}class G2 extends Ge{constructor(e,n){super(e,"in",n)}matches(e){const n=e.data.field(this.field);return n!==null&&xl(this.value.arrayValue,n)}}class K2 extends Ge{constructor(e,n){super(e,"not-in",n)}matches(e){if(xl(this.value.arrayValue,{nullValue:"NULL_VALUE"}))return!1;const n=e.data.field(this.field);return n!==null&&!xl(this.value.arrayValue,n)}}class Q2 extends Ge{constructor(e,n){super(e,"array-contains-any",n)}matches(e){const n=e.data.field(this.field);return!(!cy(n)||!n.arrayValue.values)&&n.arrayValue.values.some(r=>xl(this.value.arrayValue,r))}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Y2{constructor(e,n=null,r=[],i=[],s=null,o=null,a=null){this.path=e,this.collectionGroup=n,this.orderBy=r,this.filters=i,this.limit=s,this.startAt=o,this.endAt=a,this.ue=null}}function FE(t,e=null,n=[],r=[],i=null,s=null,o=null){return new Y2(t,e,n,r,i,s,o)}function dy(t){const e=te(t);if(e.ue===null){let n=e.path.canonicalString();e.collectionGroup!==null&&(n+="|cg:"+e.collectionGroup),n+="|f:",n+=e.filters.map(r=>xm(r)).join(","),n+="|ob:",n+=e.orderBy.map(r=>function(s){return s.field.canonicalString()+s.dir}(r)).join(","),ch(e.limit)||(n+="|l:",n+=e.limit),e.startAt&&(n+="|lb:",n+=e.startAt.inclusive?"b:":"a:",n+=e.startAt.position.map(r=>ko(r)).join(",")),e.endAt&&(n+="|ub:",n+=e.endAt.inclusive?"a:":"b:",n+=e.endAt.position.map(r=>ko(r)).join(",")),e.ue=n}return e.ue}function hy(t,e){if(t.limit!==e.limit||t.orderBy.length!==e.orderBy.length)return!1;for(let n=0;n<t.orderBy.length;n++)if(!B2(t.orderBy[n],e.orderBy[n]))return!1;if(t.filters.length!==e.filters.length)return!1;for(let n=0;n<t.filters.length;n++)if(!hx(t.filters[n],e.filters[n]))return!1;return t.collectionGroup===e.collectionGroup&&!!t.path.isEqual(e.path)&&!!jE(t.startAt,e.startAt)&&jE(t.endAt,e.endAt)}function km(t){return K.isDocumentKey(t.path)&&t.collectionGroup===null&&t.filters.length===0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Bo{constructor(e,n=null,r=[],i=[],s=null,o="F",a=null,u=null){this.path=e,this.collectionGroup=n,this.explicitOrderBy=r,this.filters=i,this.limit=s,this.limitType=o,this.startAt=a,this.endAt=u,this.ce=null,this.le=null,this.he=null,this.startAt,this.endAt}}function X2(t,e,n,r,i,s,o,a){return new Bo(t,e,n,r,i,s,o,a)}function dh(t){return new Bo(t)}function VE(t){return t.filters.length===0&&t.limit===null&&t.startAt==null&&t.endAt==null&&(t.explicitOrderBy.length===0||t.explicitOrderBy.length===1&&t.explicitOrderBy[0].field.isKeyField())}function mx(t){return t.collectionGroup!==null}function Ga(t){const e=te(t);if(e.ce===null){e.ce=[];const n=new Set;for(const s of e.explicitOrderBy)e.ce.push(s),n.add(s.field.canonicalString());const r=e.explicitOrderBy.length>0?e.explicitOrderBy[e.explicitOrderBy.length-1].dir:"asc";(function(o){let a=new mt(ht.comparator);return o.filters.forEach(u=>{u.getFlattenedFilters().forEach(c=>{c.isInequality()&&(a=a.add(c.field))})}),a})(e).forEach(s=>{n.has(s.canonicalString())||s.isKeyField()||e.ce.push(new kl(s,r))}),n.has(ht.keyField().canonicalString())||e.ce.push(new kl(ht.keyField(),r))}return e.ce}function Kn(t){const e=te(t);return e.le||(e.le=J2(e,Ga(t))),e.le}function J2(t,e){if(t.limitType==="F")return FE(t.path,t.collectionGroup,e,t.filters,t.limit,t.startAt,t.endAt);{e=e.map(i=>{const s=i.dir==="desc"?"asc":"desc";return new kl(i.field,s)});const n=t.endAt?new fd(t.endAt.position,t.endAt.inclusive):null,r=t.startAt?new fd(t.startAt.position,t.startAt.inclusive):null;return FE(t.path,t.collectionGroup,e,t.filters,t.limit,n,r)}}function Am(t,e){const n=t.filters.concat([e]);return new Bo(t.path,t.collectionGroup,t.explicitOrderBy.slice(),n,t.limit,t.limitType,t.startAt,t.endAt)}function pd(t,e,n){return new Bo(t.path,t.collectionGroup,t.explicitOrderBy.slice(),t.filters.slice(),e,n,t.startAt,t.endAt)}function hh(t,e){return hy(Kn(t),Kn(e))&&t.limitType===e.limitType}function gx(t){return`${dy(Kn(t))}|lt:${t.limitType}`}function Vs(t){return`Query(target=${function(n){let r=n.path.canonicalString();return n.collectionGroup!==null&&(r+=" collectionGroup="+n.collectionGroup),n.filters.length>0&&(r+=`, filters: [${n.filters.map(i=>fx(i)).join(", ")}]`),ch(n.limit)||(r+=", limit: "+n.limit),n.orderBy.length>0&&(r+=`, orderBy: [${n.orderBy.map(i=>function(o){return`${o.field.canonicalString()} (${o.dir})`}(i)).join(", ")}]`),n.startAt&&(r+=", startAt: ",r+=n.startAt.inclusive?"b:":"a:",r+=n.startAt.position.map(i=>ko(i)).join(",")),n.endAt&&(r+=", endAt: ",r+=n.endAt.inclusive?"a:":"b:",r+=n.endAt.position.map(i=>ko(i)).join(",")),`Target(${r})`}(Kn(t))}; limitType=${t.limitType})`}function fh(t,e){return e.isFoundDocument()&&function(r,i){const s=i.key.path;return r.collectionGroup!==null?i.key.hasCollectionId(r.collectionGroup)&&r.path.isPrefixOf(s):K.isDocumentKey(r.path)?r.path.isEqual(s):r.path.isImmediateParentOf(s)}(t,e)&&function(r,i){for(const s of Ga(r))if(!s.field.isKeyField()&&i.data.field(s.field)===null)return!1;return!0}(t,e)&&function(r,i){for(const s of r.filters)if(!s.matches(i))return!1;return!0}(t,e)&&function(r,i){return!(r.startAt&&!function(o,a,u){const c=LE(o,a,u);return o.inclusive?c<=0:c<0}(r.startAt,Ga(r),i)||r.endAt&&!function(o,a,u){const c=LE(o,a,u);return o.inclusive?c>=0:c>0}(r.endAt,Ga(r),i))}(t,e)}function Z2(t){return t.collectionGroup||(t.path.length%2==1?t.path.lastSegment():t.path.get(t.path.length-2))}function yx(t){return(e,n)=>{let r=!1;for(const i of Ga(t)){const s=eL(i,e,n);if(s!==0)return s;r=r||i.field.isKeyField()}return 0}}function eL(t,e,n){const r=t.field.isKeyField()?K.comparator(e.key,n.key):function(s,o,a){const u=o.data.field(s),c=a.data.field(s);return u!==null&&c!==null?xo(u,c):J()}(t.field,e,n);switch(t.dir){case"asc":return r;case"desc":return-1*r;default:return J()}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class zo{constructor(e,n){this.mapKeyFn=e,this.equalsFn=n,this.inner={},this.innerSize=0}get(e){const n=this.mapKeyFn(e),r=this.inner[n];if(r!==void 0){for(const[i,s]of r)if(this.equalsFn(i,e))return s}}has(e){return this.get(e)!==void 0}set(e,n){const r=this.mapKeyFn(e),i=this.inner[r];if(i===void 0)return this.inner[r]=[[e,n]],void this.innerSize++;for(let s=0;s<i.length;s++)if(this.equalsFn(i[s][0],e))return void(i[s]=[e,n]);i.push([e,n]),this.innerSize++}delete(e){const n=this.mapKeyFn(e),r=this.inner[n];if(r===void 0)return!1;for(let i=0;i<r.length;i++)if(this.equalsFn(r[i][0],e))return r.length===1?delete this.inner[n]:r.splice(i,1),this.innerSize--,!0;return!1}forEach(e){ks(this.inner,(n,r)=>{for(const[i,s]of r)e(i,s)})}isEmpty(){return ox(this.inner)}size(){return this.innerSize}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const tL=new Qe(K.comparator);function Pr(){return tL}const _x=new Qe(K.comparator);function Da(...t){let e=_x;for(const n of t)e=e.insert(n.key,n);return e}function vx(t){let e=_x;return t.forEach((n,r)=>e=e.insert(n,r.overlayedDocument)),e}function Qi(){return Ka()}function wx(){return Ka()}function Ka(){return new zo(t=>t.toString(),(t,e)=>t.isEqual(e))}const nL=new Qe(K.comparator),rL=new mt(K.comparator);function le(...t){let e=rL;for(const n of t)e=e.add(n);return e}const iL=new mt(he);function sL(){return iL}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function fy(t,e){if(t.useProto3Json){if(isNaN(e))return{doubleValue:"NaN"};if(e===1/0)return{doubleValue:"Infinity"};if(e===-1/0)return{doubleValue:"-Infinity"}}return{doubleValue:hd(e)?"-0":e}}function Ex(t){return{integerValue:""+t}}function oL(t,e){return L2(e)?Ex(e):fy(t,e)}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ph{constructor(){this._=void 0}}function aL(t,e,n){return t instanceof Al?function(i,s){const o={fields:{__type__:{stringValue:"server_timestamp"},__local_write_time__:{timestampValue:{seconds:i.seconds,nanos:i.nanoseconds}}}};return s&&ly(s)&&(s=uy(s)),s&&(o.fields.__previous_value__=s),{mapValue:o}}(n,e):t instanceof Rl?Sx(t,e):t instanceof bl?Ix(t,e):function(i,s){const o=Tx(i,s),a=UE(o)+UE(i.Pe);return Cm(o)&&Cm(i.Pe)?Ex(a):fy(i.serializer,a)}(t,e)}function lL(t,e,n){return t instanceof Rl?Sx(t,e):t instanceof bl?Ix(t,e):n}function Tx(t,e){return t instanceof md?function(r){return Cm(r)||function(s){return!!s&&"doubleValue"in s}(r)}(e)?e:{integerValue:0}:null}class Al extends ph{}class Rl extends ph{constructor(e){super(),this.elements=e}}function Sx(t,e){const n=Cx(e);for(const r of t.elements)n.some(i=>Jn(i,r))||n.push(r);return{arrayValue:{values:n}}}class bl extends ph{constructor(e){super(),this.elements=e}}function Ix(t,e){let n=Cx(e);for(const r of t.elements)n=n.filter(i=>!Jn(i,r));return{arrayValue:{values:n}}}class md extends ph{constructor(e,n){super(),this.serializer=e,this.Pe=n}}function UE(t){return ze(t.integerValue||t.doubleValue)}function Cx(t){return cy(t)&&t.arrayValue.values?t.arrayValue.values.slice():[]}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class uL{constructor(e,n){this.field=e,this.transform=n}}function cL(t,e){return t.field.isEqual(e.field)&&function(r,i){return r instanceof Rl&&i instanceof Rl||r instanceof bl&&i instanceof bl?Co(r.elements,i.elements,Jn):r instanceof md&&i instanceof md?Jn(r.Pe,i.Pe):r instanceof Al&&i instanceof Al}(t.transform,e.transform)}class dL{constructor(e,n){this.version=e,this.transformResults=n}}class Dn{constructor(e,n){this.updateTime=e,this.exists=n}static none(){return new Dn}static exists(e){return new Dn(void 0,e)}static updateTime(e){return new Dn(e)}get isNone(){return this.updateTime===void 0&&this.exists===void 0}isEqual(e){return this.exists===e.exists&&(this.updateTime?!!e.updateTime&&this.updateTime.isEqual(e.updateTime):!e.updateTime)}}function xc(t,e){return t.updateTime!==void 0?e.isFoundDocument()&&e.version.isEqual(t.updateTime):t.exists===void 0||t.exists===e.isFoundDocument()}class mh{}function xx(t,e){if(!t.hasLocalMutations||e&&e.fields.length===0)return null;if(e===null)return t.isNoDocument()?new Ax(t.key,Dn.none()):new eu(t.key,t.data,Dn.none());{const n=t.data,r=Bt.empty();let i=new mt(ht.comparator);for(let s of e.fields)if(!i.has(s)){let o=n.field(s);o===null&&s.length>1&&(s=s.popLast(),o=n.field(s)),o===null?r.delete(s):r.set(s,o),i=i.add(s)}return new Di(t.key,r,new rn(i.toArray()),Dn.none())}}function hL(t,e,n){t instanceof eu?function(i,s,o){const a=i.value.clone(),u=zE(i.fieldTransforms,s,o.transformResults);a.setAll(u),s.convertToFoundDocument(o.version,a).setHasCommittedMutations()}(t,e,n):t instanceof Di?function(i,s,o){if(!xc(i.precondition,s))return void s.convertToUnknownDocument(o.version);const a=zE(i.fieldTransforms,s,o.transformResults),u=s.data;u.setAll(kx(i)),u.setAll(a),s.convertToFoundDocument(o.version,u).setHasCommittedMutations()}(t,e,n):function(i,s,o){s.convertToNoDocument(o.version).setHasCommittedMutations()}(0,e,n)}function Qa(t,e,n,r){return t instanceof eu?function(s,o,a,u){if(!xc(s.precondition,o))return a;const c=s.value.clone(),h=WE(s.fieldTransforms,u,o);return c.setAll(h),o.convertToFoundDocument(o.version,c).setHasLocalMutations(),null}(t,e,n,r):t instanceof Di?function(s,o,a,u){if(!xc(s.precondition,o))return a;const c=WE(s.fieldTransforms,u,o),h=o.data;return h.setAll(kx(s)),h.setAll(c),o.convertToFoundDocument(o.version,h).setHasLocalMutations(),a===null?null:a.unionWith(s.fieldMask.fields).unionWith(s.fieldTransforms.map(p=>p.field))}(t,e,n,r):function(s,o,a){return xc(s.precondition,o)?(o.convertToNoDocument(o.version).setHasLocalMutations(),null):a}(t,e,n)}function fL(t,e){let n=null;for(const r of t.fieldTransforms){const i=e.data.field(r.field),s=Tx(r.transform,i||null);s!=null&&(n===null&&(n=Bt.empty()),n.set(r.field,s))}return n||null}function BE(t,e){return t.type===e.type&&!!t.key.isEqual(e.key)&&!!t.precondition.isEqual(e.precondition)&&!!function(r,i){return r===void 0&&i===void 0||!(!r||!i)&&Co(r,i,(s,o)=>cL(s,o))}(t.fieldTransforms,e.fieldTransforms)&&(t.type===0?t.value.isEqual(e.value):t.type!==1||t.data.isEqual(e.data)&&t.fieldMask.isEqual(e.fieldMask))}class eu extends mh{constructor(e,n,r,i=[]){super(),this.key=e,this.value=n,this.precondition=r,this.fieldTransforms=i,this.type=0}getFieldMask(){return null}}class Di extends mh{constructor(e,n,r,i,s=[]){super(),this.key=e,this.data=n,this.fieldMask=r,this.precondition=i,this.fieldTransforms=s,this.type=1}getFieldMask(){return this.fieldMask}}function kx(t){const e=new Map;return t.fieldMask.fields.forEach(n=>{if(!n.isEmpty()){const r=t.data.field(n);e.set(n,r)}}),e}function zE(t,e,n){const r=new Map;ve(t.length===n.length);for(let i=0;i<n.length;i++){const s=t[i],o=s.transform,a=e.data.field(s.field);r.set(s.field,lL(o,a,n[i]))}return r}function WE(t,e,n){const r=new Map;for(const i of t){const s=i.transform,o=n.data.field(i.field);r.set(i.field,aL(s,o,e))}return r}class Ax extends mh{constructor(e,n){super(),this.key=e,this.precondition=n,this.type=2,this.fieldTransforms=[]}getFieldMask(){return null}}class pL extends mh{constructor(e,n){super(),this.key=e,this.precondition=n,this.type=3,this.fieldTransforms=[]}getFieldMask(){return null}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class mL{constructor(e,n,r,i){this.batchId=e,this.localWriteTime=n,this.baseMutations=r,this.mutations=i}applyToRemoteDocument(e,n){const r=n.mutationResults;for(let i=0;i<this.mutations.length;i++){const s=this.mutations[i];s.key.isEqual(e.key)&&hL(s,e,r[i])}}applyToLocalView(e,n){for(const r of this.baseMutations)r.key.isEqual(e.key)&&(n=Qa(r,e,n,this.localWriteTime));for(const r of this.mutations)r.key.isEqual(e.key)&&(n=Qa(r,e,n,this.localWriteTime));return n}applyToLocalDocumentSet(e,n){const r=wx();return this.mutations.forEach(i=>{const s=e.get(i.key),o=s.overlayedDocument;let a=this.applyToLocalView(o,s.mutatedFields);a=n.has(i.key)?null:a;const u=xx(o,a);u!==null&&r.set(i.key,u),o.isValidDocument()||o.convertToNoDocument(ee.min())}),r}keys(){return this.mutations.reduce((e,n)=>e.add(n.key),le())}isEqual(e){return this.batchId===e.batchId&&Co(this.mutations,e.mutations,(n,r)=>BE(n,r))&&Co(this.baseMutations,e.baseMutations,(n,r)=>BE(n,r))}}class py{constructor(e,n,r,i){this.batch=e,this.commitVersion=n,this.mutationResults=r,this.docVersions=i}static from(e,n,r){ve(e.mutations.length===r.length);let i=function(){return nL}();const s=e.mutations;for(let o=0;o<s.length;o++)i=i.insert(s[o].key,r[o].version);return new py(e,n,r,i)}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gL{constructor(e,n){this.largestBatchId=e,this.mutation=n}getKey(){return this.mutation.key}isEqual(e){return e!==null&&this.mutation===e.mutation}toString(){return`Overlay{
      largestBatchId: ${this.largestBatchId},
      mutation: ${this.mutation.toString()}
    }`}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class yL{constructor(e,n){this.count=e,this.unchangedNames=n}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var $e,ue;function _L(t){switch(t){default:return J();case F.CANCELLED:case F.UNKNOWN:case F.DEADLINE_EXCEEDED:case F.RESOURCE_EXHAUSTED:case F.INTERNAL:case F.UNAVAILABLE:case F.UNAUTHENTICATED:return!1;case F.INVALID_ARGUMENT:case F.NOT_FOUND:case F.ALREADY_EXISTS:case F.PERMISSION_DENIED:case F.FAILED_PRECONDITION:case F.ABORTED:case F.OUT_OF_RANGE:case F.UNIMPLEMENTED:case F.DATA_LOSS:return!0}}function Rx(t){if(t===void 0)return br("GRPC error has no .code"),F.UNKNOWN;switch(t){case $e.OK:return F.OK;case $e.CANCELLED:return F.CANCELLED;case $e.UNKNOWN:return F.UNKNOWN;case $e.DEADLINE_EXCEEDED:return F.DEADLINE_EXCEEDED;case $e.RESOURCE_EXHAUSTED:return F.RESOURCE_EXHAUSTED;case $e.INTERNAL:return F.INTERNAL;case $e.UNAVAILABLE:return F.UNAVAILABLE;case $e.UNAUTHENTICATED:return F.UNAUTHENTICATED;case $e.INVALID_ARGUMENT:return F.INVALID_ARGUMENT;case $e.NOT_FOUND:return F.NOT_FOUND;case $e.ALREADY_EXISTS:return F.ALREADY_EXISTS;case $e.PERMISSION_DENIED:return F.PERMISSION_DENIED;case $e.FAILED_PRECONDITION:return F.FAILED_PRECONDITION;case $e.ABORTED:return F.ABORTED;case $e.OUT_OF_RANGE:return F.OUT_OF_RANGE;case $e.UNIMPLEMENTED:return F.UNIMPLEMENTED;case $e.DATA_LOSS:return F.DATA_LOSS;default:return J()}}(ue=$e||($e={}))[ue.OK=0]="OK",ue[ue.CANCELLED=1]="CANCELLED",ue[ue.UNKNOWN=2]="UNKNOWN",ue[ue.INVALID_ARGUMENT=3]="INVALID_ARGUMENT",ue[ue.DEADLINE_EXCEEDED=4]="DEADLINE_EXCEEDED",ue[ue.NOT_FOUND=5]="NOT_FOUND",ue[ue.ALREADY_EXISTS=6]="ALREADY_EXISTS",ue[ue.PERMISSION_DENIED=7]="PERMISSION_DENIED",ue[ue.UNAUTHENTICATED=16]="UNAUTHENTICATED",ue[ue.RESOURCE_EXHAUSTED=8]="RESOURCE_EXHAUSTED",ue[ue.FAILED_PRECONDITION=9]="FAILED_PRECONDITION",ue[ue.ABORTED=10]="ABORTED",ue[ue.OUT_OF_RANGE=11]="OUT_OF_RANGE",ue[ue.UNIMPLEMENTED=12]="UNIMPLEMENTED",ue[ue.INTERNAL=13]="INTERNAL",ue[ue.UNAVAILABLE=14]="UNAVAILABLE",ue[ue.DATA_LOSS=15]="DATA_LOSS";/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vL(){return new TextEncoder}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const wL=new rs([4294967295,4294967295],0);function $E(t){const e=vL().encode(t),n=new JC;return n.update(e),new Uint8Array(n.digest())}function HE(t){const e=new DataView(t.buffer),n=e.getUint32(0,!0),r=e.getUint32(4,!0),i=e.getUint32(8,!0),s=e.getUint32(12,!0);return[new rs([n,r],0),new rs([i,s],0)]}class my{constructor(e,n,r){if(this.bitmap=e,this.padding=n,this.hashCount=r,n<0||n>=8)throw new Oa(`Invalid padding: ${n}`);if(r<0)throw new Oa(`Invalid hash count: ${r}`);if(e.length>0&&this.hashCount===0)throw new Oa(`Invalid hash count: ${r}`);if(e.length===0&&n!==0)throw new Oa(`Invalid padding when bitmap length is 0: ${n}`);this.Ie=8*e.length-n,this.Te=rs.fromNumber(this.Ie)}Ee(e,n,r){let i=e.add(n.multiply(rs.fromNumber(r)));return i.compare(wL)===1&&(i=new rs([i.getBits(0),i.getBits(1)],0)),i.modulo(this.Te).toNumber()}de(e){return(this.bitmap[Math.floor(e/8)]&1<<e%8)!=0}mightContain(e){if(this.Ie===0)return!1;const n=$E(e),[r,i]=HE(n);for(let s=0;s<this.hashCount;s++){const o=this.Ee(r,i,s);if(!this.de(o))return!1}return!0}static create(e,n,r){const i=e%8==0?0:8-e%8,s=new Uint8Array(Math.ceil(e/8)),o=new my(s,i,n);return r.forEach(a=>o.insert(a)),o}insert(e){if(this.Ie===0)return;const n=$E(e),[r,i]=HE(n);for(let s=0;s<this.hashCount;s++){const o=this.Ee(r,i,s);this.Ae(o)}}Ae(e){const n=Math.floor(e/8),r=e%8;this.bitmap[n]|=1<<r}}class Oa extends Error{constructor(){super(...arguments),this.name="BloomFilterError"}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gh{constructor(e,n,r,i,s){this.snapshotVersion=e,this.targetChanges=n,this.targetMismatches=r,this.documentUpdates=i,this.resolvedLimboDocuments=s}static createSynthesizedRemoteEventForCurrentChange(e,n,r){const i=new Map;return i.set(e,tu.createSynthesizedTargetChangeForCurrentChange(e,n,r)),new gh(ee.min(),i,new Qe(he),Pr(),le())}}class tu{constructor(e,n,r,i,s){this.resumeToken=e,this.current=n,this.addedDocuments=r,this.modifiedDocuments=i,this.removedDocuments=s}static createSynthesizedTargetChangeForCurrentChange(e,n,r){return new tu(r,n,le(),le(),le())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class kc{constructor(e,n,r,i){this.Re=e,this.removedTargetIds=n,this.key=r,this.Ve=i}}class bx{constructor(e,n){this.targetId=e,this.me=n}}class Px{constructor(e,n,r=yt.EMPTY_BYTE_STRING,i=null){this.state=e,this.targetIds=n,this.resumeToken=r,this.cause=i}}class qE{constructor(){this.fe=0,this.ge=KE(),this.pe=yt.EMPTY_BYTE_STRING,this.ye=!1,this.we=!0}get current(){return this.ye}get resumeToken(){return this.pe}get Se(){return this.fe!==0}get be(){return this.we}De(e){e.approximateByteSize()>0&&(this.we=!0,this.pe=e)}ve(){let e=le(),n=le(),r=le();return this.ge.forEach((i,s)=>{switch(s){case 0:e=e.add(i);break;case 2:n=n.add(i);break;case 1:r=r.add(i);break;default:J()}}),new tu(this.pe,this.ye,e,n,r)}Ce(){this.we=!1,this.ge=KE()}Fe(e,n){this.we=!0,this.ge=this.ge.insert(e,n)}Me(e){this.we=!0,this.ge=this.ge.remove(e)}xe(){this.fe+=1}Oe(){this.fe-=1,ve(this.fe>=0)}Ne(){this.we=!0,this.ye=!0}}class EL{constructor(e){this.Le=e,this.Be=new Map,this.ke=Pr(),this.qe=GE(),this.Qe=new Qe(he)}Ke(e){for(const n of e.Re)e.Ve&&e.Ve.isFoundDocument()?this.$e(n,e.Ve):this.Ue(n,e.key,e.Ve);for(const n of e.removedTargetIds)this.Ue(n,e.key,e.Ve)}We(e){this.forEachTarget(e,n=>{const r=this.Ge(n);switch(e.state){case 0:this.ze(n)&&r.De(e.resumeToken);break;case 1:r.Oe(),r.Se||r.Ce(),r.De(e.resumeToken);break;case 2:r.Oe(),r.Se||this.removeTarget(n);break;case 3:this.ze(n)&&(r.Ne(),r.De(e.resumeToken));break;case 4:this.ze(n)&&(this.je(n),r.De(e.resumeToken));break;default:J()}})}forEachTarget(e,n){e.targetIds.length>0?e.targetIds.forEach(n):this.Be.forEach((r,i)=>{this.ze(i)&&n(i)})}He(e){const n=e.targetId,r=e.me.count,i=this.Je(n);if(i){const s=i.target;if(km(s))if(r===0){const o=new K(s.path);this.Ue(n,o,kt.newNoDocument(o,ee.min()))}else ve(r===1);else{const o=this.Ye(n);if(o!==r){const a=this.Ze(e),u=a?this.Xe(a,e,o):1;if(u!==0){this.je(n);const c=u===2?"TargetPurposeExistenceFilterMismatchBloom":"TargetPurposeExistenceFilterMismatch";this.Qe=this.Qe.insert(n,c)}}}}}Ze(e){const n=e.me.unchangedNames;if(!n||!n.bits)return null;const{bits:{bitmap:r="",padding:i=0},hashCount:s=0}=n;let o,a;try{o=fs(r).toUint8Array()}catch(u){if(u instanceof ax)return Io("Decoding the base64 bloom filter in existence filter failed ("+u.message+"); ignoring the bloom filter and falling back to full re-query."),null;throw u}try{a=new my(o,i,s)}catch(u){return Io(u instanceof Oa?"BloomFilter error: ":"Applying bloom filter failed: ",u),null}return a.Ie===0?null:a}Xe(e,n,r){return n.me.count===r-this.nt(e,n.targetId)?0:2}nt(e,n){const r=this.Le.getRemoteKeysForTarget(n);let i=0;return r.forEach(s=>{const o=this.Le.tt(),a=`projects/${o.projectId}/databases/${o.database}/documents/${s.path.canonicalString()}`;e.mightContain(a)||(this.Ue(n,s,null),i++)}),i}rt(e){const n=new Map;this.Be.forEach((s,o)=>{const a=this.Je(o);if(a){if(s.current&&km(a.target)){const u=new K(a.target.path);this.ke.get(u)!==null||this.it(o,u)||this.Ue(o,u,kt.newNoDocument(u,e))}s.be&&(n.set(o,s.ve()),s.Ce())}});let r=le();this.qe.forEach((s,o)=>{let a=!0;o.forEachWhile(u=>{const c=this.Je(u);return!c||c.purpose==="TargetPurposeLimboResolution"||(a=!1,!1)}),a&&(r=r.add(s))}),this.ke.forEach((s,o)=>o.setReadTime(e));const i=new gh(e,n,this.Qe,this.ke,r);return this.ke=Pr(),this.qe=GE(),this.Qe=new Qe(he),i}$e(e,n){if(!this.ze(e))return;const r=this.it(e,n.key)?2:0;this.Ge(e).Fe(n.key,r),this.ke=this.ke.insert(n.key,n),this.qe=this.qe.insert(n.key,this.st(n.key).add(e))}Ue(e,n,r){if(!this.ze(e))return;const i=this.Ge(e);this.it(e,n)?i.Fe(n,1):i.Me(n),this.qe=this.qe.insert(n,this.st(n).delete(e)),r&&(this.ke=this.ke.insert(n,r))}removeTarget(e){this.Be.delete(e)}Ye(e){const n=this.Ge(e).ve();return this.Le.getRemoteKeysForTarget(e).size+n.addedDocuments.size-n.removedDocuments.size}xe(e){this.Ge(e).xe()}Ge(e){let n=this.Be.get(e);return n||(n=new qE,this.Be.set(e,n)),n}st(e){let n=this.qe.get(e);return n||(n=new mt(he),this.qe=this.qe.insert(e,n)),n}ze(e){const n=this.Je(e)!==null;return n||G("WatchChangeAggregator","Detected inactive target",e),n}Je(e){const n=this.Be.get(e);return n&&n.Se?null:this.Le.ot(e)}je(e){this.Be.set(e,new qE),this.Le.getRemoteKeysForTarget(e).forEach(n=>{this.Ue(e,n,null)})}it(e,n){return this.Le.getRemoteKeysForTarget(e).has(n)}}function GE(){return new Qe(K.comparator)}function KE(){return new Qe(K.comparator)}const TL={asc:"ASCENDING",desc:"DESCENDING"},SL={"<":"LESS_THAN","<=":"LESS_THAN_OR_EQUAL",">":"GREATER_THAN",">=":"GREATER_THAN_OR_EQUAL","==":"EQUAL","!=":"NOT_EQUAL","array-contains":"ARRAY_CONTAINS",in:"IN","not-in":"NOT_IN","array-contains-any":"ARRAY_CONTAINS_ANY"},IL={and:"AND",or:"OR"};class CL{constructor(e,n){this.databaseId=e,this.useProto3Json=n}}function Rm(t,e){return t.useProto3Json||ch(e)?e:{value:e}}function gd(t,e){return t.useProto3Json?`${new Date(1e3*e.seconds).toISOString().replace(/\.\d*/,"").replace("Z","")}.${("000000000"+e.nanoseconds).slice(-9)}Z`:{seconds:""+e.seconds,nanos:e.nanoseconds}}function Nx(t,e){return t.useProto3Json?e.toBase64():e.toUint8Array()}function xL(t,e){return gd(t,e.toTimestamp())}function Qn(t){return ve(!!t),ee.fromTimestamp(function(n){const r=Ti(n);return new et(r.seconds,r.nanos)}(t))}function gy(t,e){return bm(t,e).canonicalString()}function bm(t,e){const n=function(i){return new be(["projects",i.projectId,"databases",i.database])}(t).child("documents");return e===void 0?n:n.child(e)}function Dx(t){const e=be.fromString(t);return ve(Fx(e)),e}function Pm(t,e){return gy(t.databaseId,e.path)}function Qf(t,e){const n=Dx(e);if(n.get(1)!==t.databaseId.projectId)throw new H(F.INVALID_ARGUMENT,"Tried to deserialize key from different project: "+n.get(1)+" vs "+t.databaseId.projectId);if(n.get(3)!==t.databaseId.database)throw new H(F.INVALID_ARGUMENT,"Tried to deserialize key from different database: "+n.get(3)+" vs "+t.databaseId.database);return new K(Mx(n))}function Ox(t,e){return gy(t.databaseId,e)}function kL(t){const e=Dx(t);return e.length===4?be.emptyPath():Mx(e)}function Nm(t){return new be(["projects",t.databaseId.projectId,"databases",t.databaseId.database]).canonicalString()}function Mx(t){return ve(t.length>4&&t.get(4)==="documents"),t.popFirst(5)}function QE(t,e,n){return{name:Pm(t,e),fields:n.value.mapValue.fields}}function AL(t,e){let n;if("targetChange"in e){e.targetChange;const r=function(c){return c==="NO_CHANGE"?0:c==="ADD"?1:c==="REMOVE"?2:c==="CURRENT"?3:c==="RESET"?4:J()}(e.targetChange.targetChangeType||"NO_CHANGE"),i=e.targetChange.targetIds||[],s=function(c,h){return c.useProto3Json?(ve(h===void 0||typeof h=="string"),yt.fromBase64String(h||"")):(ve(h===void 0||h instanceof Buffer||h instanceof Uint8Array),yt.fromUint8Array(h||new Uint8Array))}(t,e.targetChange.resumeToken),o=e.targetChange.cause,a=o&&function(c){const h=c.code===void 0?F.UNKNOWN:Rx(c.code);return new H(h,c.message||"")}(o);n=new Px(r,i,s,a||null)}else if("documentChange"in e){e.documentChange;const r=e.documentChange;r.document,r.document.name,r.document.updateTime;const i=Qf(t,r.document.name),s=Qn(r.document.updateTime),o=r.document.createTime?Qn(r.document.createTime):ee.min(),a=new Bt({mapValue:{fields:r.document.fields}}),u=kt.newFoundDocument(i,s,o,a),c=r.targetIds||[],h=r.removedTargetIds||[];n=new kc(c,h,u.key,u)}else if("documentDelete"in e){e.documentDelete;const r=e.documentDelete;r.document;const i=Qf(t,r.document),s=r.readTime?Qn(r.readTime):ee.min(),o=kt.newNoDocument(i,s),a=r.removedTargetIds||[];n=new kc([],a,o.key,o)}else if("documentRemove"in e){e.documentRemove;const r=e.documentRemove;r.document;const i=Qf(t,r.document),s=r.removedTargetIds||[];n=new kc([],s,i,null)}else{if(!("filter"in e))return J();{e.filter;const r=e.filter;r.targetId;const{count:i=0,unchangedNames:s}=r,o=new yL(i,s),a=r.targetId;n=new bx(a,o)}}return n}function RL(t,e){let n;if(e instanceof eu)n={update:QE(t,e.key,e.value)};else if(e instanceof Ax)n={delete:Pm(t,e.key)};else if(e instanceof Di)n={update:QE(t,e.key,e.data),updateMask:FL(e.fieldMask)};else{if(!(e instanceof pL))return J();n={verify:Pm(t,e.key)}}return e.fieldTransforms.length>0&&(n.updateTransforms=e.fieldTransforms.map(r=>function(s,o){const a=o.transform;if(a instanceof Al)return{fieldPath:o.field.canonicalString(),setToServerValue:"REQUEST_TIME"};if(a instanceof Rl)return{fieldPath:o.field.canonicalString(),appendMissingElements:{values:a.elements}};if(a instanceof bl)return{fieldPath:o.field.canonicalString(),removeAllFromArray:{values:a.elements}};if(a instanceof md)return{fieldPath:o.field.canonicalString(),increment:a.Pe};throw J()}(0,r))),e.precondition.isNone||(n.currentDocument=function(i,s){return s.updateTime!==void 0?{updateTime:xL(i,s.updateTime)}:s.exists!==void 0?{exists:s.exists}:J()}(t,e.precondition)),n}function bL(t,e){return t&&t.length>0?(ve(e!==void 0),t.map(n=>function(i,s){let o=i.updateTime?Qn(i.updateTime):Qn(s);return o.isEqual(ee.min())&&(o=Qn(s)),new dL(o,i.transformResults||[])}(n,e))):[]}function PL(t,e){return{documents:[Ox(t,e.path)]}}function NL(t,e){const n={structuredQuery:{}},r=e.path;let i;e.collectionGroup!==null?(i=r,n.structuredQuery.from=[{collectionId:e.collectionGroup,allDescendants:!0}]):(i=r.popLast(),n.structuredQuery.from=[{collectionId:r.lastSegment()}]),n.parent=Ox(t,i);const s=function(c){if(c.length!==0)return jx(Fn.create(c,"and"))}(e.filters);s&&(n.structuredQuery.where=s);const o=function(c){if(c.length!==0)return c.map(h=>function(m){return{field:Us(m.field),direction:ML(m.dir)}}(h))}(e.orderBy);o&&(n.structuredQuery.orderBy=o);const a=Rm(t,e.limit);return a!==null&&(n.structuredQuery.limit=a),e.startAt&&(n.structuredQuery.startAt=function(c){return{before:c.inclusive,values:c.position}}(e.startAt)),e.endAt&&(n.structuredQuery.endAt=function(c){return{before:!c.inclusive,values:c.position}}(e.endAt)),{_t:n,parent:i}}function DL(t){let e=kL(t.parent);const n=t.structuredQuery,r=n.from?n.from.length:0;let i=null;if(r>0){ve(r===1);const h=n.from[0];h.allDescendants?i=h.collectionId:e=e.child(h.collectionId)}let s=[];n.where&&(s=function(p){const m=Lx(p);return m instanceof Fn&&dx(m)?m.getFilters():[m]}(n.where));let o=[];n.orderBy&&(o=function(p){return p.map(m=>function(T){return new kl(Bs(T.field),function(b){switch(b){case"ASCENDING":return"asc";case"DESCENDING":return"desc";default:return}}(T.direction))}(m))}(n.orderBy));let a=null;n.limit&&(a=function(p){let m;return m=typeof p=="object"?p.value:p,ch(m)?null:m}(n.limit));let u=null;n.startAt&&(u=function(p){const m=!!p.before,y=p.values||[];return new fd(y,m)}(n.startAt));let c=null;return n.endAt&&(c=function(p){const m=!p.before,y=p.values||[];return new fd(y,m)}(n.endAt)),X2(e,i,o,s,a,"F",u,c)}function OL(t,e){const n=function(i){switch(i){case"TargetPurposeListen":return null;case"TargetPurposeExistenceFilterMismatch":return"existence-filter-mismatch";case"TargetPurposeExistenceFilterMismatchBloom":return"existence-filter-mismatch-bloom";case"TargetPurposeLimboResolution":return"limbo-document";default:return J()}}(e.purpose);return n==null?null:{"goog-listen-tags":n}}function Lx(t){return t.unaryFilter!==void 0?function(n){switch(n.unaryFilter.op){case"IS_NAN":const r=Bs(n.unaryFilter.field);return Ge.create(r,"==",{doubleValue:NaN});case"IS_NULL":const i=Bs(n.unaryFilter.field);return Ge.create(i,"==",{nullValue:"NULL_VALUE"});case"IS_NOT_NAN":const s=Bs(n.unaryFilter.field);return Ge.create(s,"!=",{doubleValue:NaN});case"IS_NOT_NULL":const o=Bs(n.unaryFilter.field);return Ge.create(o,"!=",{nullValue:"NULL_VALUE"});default:return J()}}(t):t.fieldFilter!==void 0?function(n){return Ge.create(Bs(n.fieldFilter.field),function(i){switch(i){case"EQUAL":return"==";case"NOT_EQUAL":return"!=";case"GREATER_THAN":return">";case"GREATER_THAN_OR_EQUAL":return">=";case"LESS_THAN":return"<";case"LESS_THAN_OR_EQUAL":return"<=";case"ARRAY_CONTAINS":return"array-contains";case"IN":return"in";case"NOT_IN":return"not-in";case"ARRAY_CONTAINS_ANY":return"array-contains-any";default:return J()}}(n.fieldFilter.op),n.fieldFilter.value)}(t):t.compositeFilter!==void 0?function(n){return Fn.create(n.compositeFilter.filters.map(r=>Lx(r)),function(i){switch(i){case"AND":return"and";case"OR":return"or";default:return J()}}(n.compositeFilter.op))}(t):J()}function ML(t){return TL[t]}function LL(t){return SL[t]}function jL(t){return IL[t]}function Us(t){return{fieldPath:t.canonicalString()}}function Bs(t){return ht.fromServerFormat(t.fieldPath)}function jx(t){return t instanceof Ge?function(n){if(n.op==="=="){if(ME(n.value))return{unaryFilter:{field:Us(n.field),op:"IS_NAN"}};if(OE(n.value))return{unaryFilter:{field:Us(n.field),op:"IS_NULL"}}}else if(n.op==="!="){if(ME(n.value))return{unaryFilter:{field:Us(n.field),op:"IS_NOT_NAN"}};if(OE(n.value))return{unaryFilter:{field:Us(n.field),op:"IS_NOT_NULL"}}}return{fieldFilter:{field:Us(n.field),op:LL(n.op),value:n.value}}}(t):t instanceof Fn?function(n){const r=n.getFilters().map(i=>jx(i));return r.length===1?r[0]:{compositeFilter:{op:jL(n.op),filters:r}}}(t):J()}function FL(t){const e=[];return t.fields.forEach(n=>e.push(n.canonicalString())),{fieldPaths:e}}function Fx(t){return t.length>=4&&t.get(0)==="projects"&&t.get(2)==="databases"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ii{constructor(e,n,r,i,s=ee.min(),o=ee.min(),a=yt.EMPTY_BYTE_STRING,u=null){this.target=e,this.targetId=n,this.purpose=r,this.sequenceNumber=i,this.snapshotVersion=s,this.lastLimboFreeSnapshotVersion=o,this.resumeToken=a,this.expectedCount=u}withSequenceNumber(e){return new ii(this.target,this.targetId,this.purpose,e,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,this.expectedCount)}withResumeToken(e,n){return new ii(this.target,this.targetId,this.purpose,this.sequenceNumber,n,this.lastLimboFreeSnapshotVersion,e,null)}withExpectedCount(e){return new ii(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,e)}withLastLimboFreeSnapshotVersion(e){return new ii(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,e,this.resumeToken,this.expectedCount)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class VL{constructor(e){this.ct=e}}function UL(t){const e=DL({parent:t.parent,structuredQuery:t.structuredQuery});return t.limitType==="LAST"?pd(e,e.limit,"L"):e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class BL{constructor(){this.un=new zL}addToCollectionParentIndex(e,n){return this.un.add(n),V.resolve()}getCollectionParents(e,n){return V.resolve(this.un.getEntries(n))}addFieldIndex(e,n){return V.resolve()}deleteFieldIndex(e,n){return V.resolve()}deleteAllFieldIndexes(e){return V.resolve()}createTargetIndexes(e,n){return V.resolve()}getDocumentsMatchingTarget(e,n){return V.resolve(null)}getIndexType(e,n){return V.resolve(0)}getFieldIndexes(e,n){return V.resolve([])}getNextCollectionGroupToUpdate(e){return V.resolve(null)}getMinOffset(e,n){return V.resolve(Ei.min())}getMinOffsetFromCollectionGroup(e,n){return V.resolve(Ei.min())}updateCollectionGroup(e,n,r){return V.resolve()}updateIndexEntries(e,n){return V.resolve()}}class zL{constructor(){this.index={}}add(e){const n=e.lastSegment(),r=e.popLast(),i=this.index[n]||new mt(be.comparator),s=!i.has(r);return this.index[n]=i.add(r),s}has(e){const n=e.lastSegment(),r=e.popLast(),i=this.index[n];return i&&i.has(r)}getEntries(e){return(this.index[e]||new mt(be.comparator)).toArray()}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ao{constructor(e){this.Ln=e}next(){return this.Ln+=2,this.Ln}static Bn(){return new Ao(0)}static kn(){return new Ao(-1)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class WL{constructor(){this.changes=new zo(e=>e.toString(),(e,n)=>e.isEqual(n)),this.changesApplied=!1}addEntry(e){this.assertNotApplied(),this.changes.set(e.key,e)}removeEntry(e,n){this.assertNotApplied(),this.changes.set(e,kt.newInvalidDocument(e).setReadTime(n))}getEntry(e,n){this.assertNotApplied();const r=this.changes.get(n);return r!==void 0?V.resolve(r):this.getFromCache(e,n)}getEntries(e,n){return this.getAllFromCache(e,n)}apply(e){return this.assertNotApplied(),this.changesApplied=!0,this.applyChanges(e)}assertNotApplied(){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class $L{constructor(e,n){this.overlayedDocument=e,this.mutatedFields=n}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class HL{constructor(e,n,r,i){this.remoteDocumentCache=e,this.mutationQueue=n,this.documentOverlayCache=r,this.indexManager=i}getDocument(e,n){let r=null;return this.documentOverlayCache.getOverlay(e,n).next(i=>(r=i,this.remoteDocumentCache.getEntry(e,n))).next(i=>(r!==null&&Qa(r.mutation,i,rn.empty(),et.now()),i))}getDocuments(e,n){return this.remoteDocumentCache.getEntries(e,n).next(r=>this.getLocalViewOfDocuments(e,r,le()).next(()=>r))}getLocalViewOfDocuments(e,n,r=le()){const i=Qi();return this.populateOverlays(e,i,n).next(()=>this.computeViews(e,n,i,r).next(s=>{let o=Da();return s.forEach((a,u)=>{o=o.insert(a,u.overlayedDocument)}),o}))}getOverlayedDocuments(e,n){const r=Qi();return this.populateOverlays(e,r,n).next(()=>this.computeViews(e,n,r,le()))}populateOverlays(e,n,r){const i=[];return r.forEach(s=>{n.has(s)||i.push(s)}),this.documentOverlayCache.getOverlays(e,i).next(s=>{s.forEach((o,a)=>{n.set(o,a)})})}computeViews(e,n,r,i){let s=Pr();const o=Ka(),a=function(){return Ka()}();return n.forEach((u,c)=>{const h=r.get(c.key);i.has(c.key)&&(h===void 0||h.mutation instanceof Di)?s=s.insert(c.key,c):h!==void 0?(o.set(c.key,h.mutation.getFieldMask()),Qa(h.mutation,c,h.mutation.getFieldMask(),et.now())):o.set(c.key,rn.empty())}),this.recalculateAndSaveOverlays(e,s).next(u=>(u.forEach((c,h)=>o.set(c,h)),n.forEach((c,h)=>{var p;return a.set(c,new $L(h,(p=o.get(c))!==null&&p!==void 0?p:null))}),a))}recalculateAndSaveOverlays(e,n){const r=Ka();let i=new Qe((o,a)=>o-a),s=le();return this.mutationQueue.getAllMutationBatchesAffectingDocumentKeys(e,n).next(o=>{for(const a of o)a.keys().forEach(u=>{const c=n.get(u);if(c===null)return;let h=r.get(u)||rn.empty();h=a.applyToLocalView(c,h),r.set(u,h);const p=(i.get(a.batchId)||le()).add(u);i=i.insert(a.batchId,p)})}).next(()=>{const o=[],a=i.getReverseIterator();for(;a.hasNext();){const u=a.getNext(),c=u.key,h=u.value,p=wx();h.forEach(m=>{if(!s.has(m)){const y=xx(n.get(m),r.get(m));y!==null&&p.set(m,y),s=s.add(m)}}),o.push(this.documentOverlayCache.saveOverlays(e,c,p))}return V.waitFor(o)}).next(()=>r)}recalculateAndSaveOverlaysForDocumentKeys(e,n){return this.remoteDocumentCache.getEntries(e,n).next(r=>this.recalculateAndSaveOverlays(e,r))}getDocumentsMatchingQuery(e,n,r,i){return function(o){return K.isDocumentKey(o.path)&&o.collectionGroup===null&&o.filters.length===0}(n)?this.getDocumentsMatchingDocumentQuery(e,n.path):mx(n)?this.getDocumentsMatchingCollectionGroupQuery(e,n,r,i):this.getDocumentsMatchingCollectionQuery(e,n,r,i)}getNextDocuments(e,n,r,i){return this.remoteDocumentCache.getAllFromCollectionGroup(e,n,r,i).next(s=>{const o=i-s.size>0?this.documentOverlayCache.getOverlaysForCollectionGroup(e,n,r.largestBatchId,i-s.size):V.resolve(Qi());let a=-1,u=s;return o.next(c=>V.forEach(c,(h,p)=>(a<p.largestBatchId&&(a=p.largestBatchId),s.get(h)?V.resolve():this.remoteDocumentCache.getEntry(e,h).next(m=>{u=u.insert(h,m)}))).next(()=>this.populateOverlays(e,c,s)).next(()=>this.computeViews(e,u,c,le())).next(h=>({batchId:a,changes:vx(h)})))})}getDocumentsMatchingDocumentQuery(e,n){return this.getDocument(e,new K(n)).next(r=>{let i=Da();return r.isFoundDocument()&&(i=i.insert(r.key,r)),i})}getDocumentsMatchingCollectionGroupQuery(e,n,r,i){const s=n.collectionGroup;let o=Da();return this.indexManager.getCollectionParents(e,s).next(a=>V.forEach(a,u=>{const c=function(p,m){return new Bo(m,null,p.explicitOrderBy.slice(),p.filters.slice(),p.limit,p.limitType,p.startAt,p.endAt)}(n,u.child(s));return this.getDocumentsMatchingCollectionQuery(e,c,r,i).next(h=>{h.forEach((p,m)=>{o=o.insert(p,m)})})}).next(()=>o))}getDocumentsMatchingCollectionQuery(e,n,r,i){let s;return this.documentOverlayCache.getOverlaysForCollection(e,n.path,r.largestBatchId).next(o=>(s=o,this.remoteDocumentCache.getDocumentsMatchingQuery(e,n,r,s,i))).next(o=>{s.forEach((u,c)=>{const h=c.getKey();o.get(h)===null&&(o=o.insert(h,kt.newInvalidDocument(h)))});let a=Da();return o.forEach((u,c)=>{const h=s.get(u);h!==void 0&&Qa(h.mutation,c,rn.empty(),et.now()),fh(n,c)&&(a=a.insert(u,c))}),a})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class qL{constructor(e){this.serializer=e,this.hr=new Map,this.Pr=new Map}getBundleMetadata(e,n){return V.resolve(this.hr.get(n))}saveBundleMetadata(e,n){return this.hr.set(n.id,function(i){return{id:i.id,version:i.version,createTime:Qn(i.createTime)}}(n)),V.resolve()}getNamedQuery(e,n){return V.resolve(this.Pr.get(n))}saveNamedQuery(e,n){return this.Pr.set(n.name,function(i){return{name:i.name,query:UL(i.bundledQuery),readTime:Qn(i.readTime)}}(n)),V.resolve()}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class GL{constructor(){this.overlays=new Qe(K.comparator),this.Ir=new Map}getOverlay(e,n){return V.resolve(this.overlays.get(n))}getOverlays(e,n){const r=Qi();return V.forEach(n,i=>this.getOverlay(e,i).next(s=>{s!==null&&r.set(i,s)})).next(()=>r)}saveOverlays(e,n,r){return r.forEach((i,s)=>{this.ht(e,n,s)}),V.resolve()}removeOverlaysForBatchId(e,n,r){const i=this.Ir.get(r);return i!==void 0&&(i.forEach(s=>this.overlays=this.overlays.remove(s)),this.Ir.delete(r)),V.resolve()}getOverlaysForCollection(e,n,r){const i=Qi(),s=n.length+1,o=new K(n.child("")),a=this.overlays.getIteratorFrom(o);for(;a.hasNext();){const u=a.getNext().value,c=u.getKey();if(!n.isPrefixOf(c.path))break;c.path.length===s&&u.largestBatchId>r&&i.set(u.getKey(),u)}return V.resolve(i)}getOverlaysForCollectionGroup(e,n,r,i){let s=new Qe((c,h)=>c-h);const o=this.overlays.getIterator();for(;o.hasNext();){const c=o.getNext().value;if(c.getKey().getCollectionGroup()===n&&c.largestBatchId>r){let h=s.get(c.largestBatchId);h===null&&(h=Qi(),s=s.insert(c.largestBatchId,h)),h.set(c.getKey(),c)}}const a=Qi(),u=s.getIterator();for(;u.hasNext()&&(u.getNext().value.forEach((c,h)=>a.set(c,h)),!(a.size()>=i)););return V.resolve(a)}ht(e,n,r){const i=this.overlays.get(r.key);if(i!==null){const o=this.Ir.get(i.largestBatchId).delete(r.key);this.Ir.set(i.largestBatchId,o)}this.overlays=this.overlays.insert(r.key,new gL(n,r));let s=this.Ir.get(n);s===void 0&&(s=le(),this.Ir.set(n,s)),this.Ir.set(n,s.add(r.key))}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class KL{constructor(){this.sessionToken=yt.EMPTY_BYTE_STRING}getSessionToken(e){return V.resolve(this.sessionToken)}setSessionToken(e,n){return this.sessionToken=n,V.resolve()}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class yy{constructor(){this.Tr=new mt(it.Er),this.dr=new mt(it.Ar)}isEmpty(){return this.Tr.isEmpty()}addReference(e,n){const r=new it(e,n);this.Tr=this.Tr.add(r),this.dr=this.dr.add(r)}Rr(e,n){e.forEach(r=>this.addReference(r,n))}removeReference(e,n){this.Vr(new it(e,n))}mr(e,n){e.forEach(r=>this.removeReference(r,n))}gr(e){const n=new K(new be([])),r=new it(n,e),i=new it(n,e+1),s=[];return this.dr.forEachInRange([r,i],o=>{this.Vr(o),s.push(o.key)}),s}pr(){this.Tr.forEach(e=>this.Vr(e))}Vr(e){this.Tr=this.Tr.delete(e),this.dr=this.dr.delete(e)}yr(e){const n=new K(new be([])),r=new it(n,e),i=new it(n,e+1);let s=le();return this.dr.forEachInRange([r,i],o=>{s=s.add(o.key)}),s}containsKey(e){const n=new it(e,0),r=this.Tr.firstAfterOrEqual(n);return r!==null&&e.isEqual(r.key)}}class it{constructor(e,n){this.key=e,this.wr=n}static Er(e,n){return K.comparator(e.key,n.key)||he(e.wr,n.wr)}static Ar(e,n){return he(e.wr,n.wr)||K.comparator(e.key,n.key)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class QL{constructor(e,n){this.indexManager=e,this.referenceDelegate=n,this.mutationQueue=[],this.Sr=1,this.br=new mt(it.Er)}checkEmpty(e){return V.resolve(this.mutationQueue.length===0)}addMutationBatch(e,n,r,i){const s=this.Sr;this.Sr++,this.mutationQueue.length>0&&this.mutationQueue[this.mutationQueue.length-1];const o=new mL(s,n,r,i);this.mutationQueue.push(o);for(const a of i)this.br=this.br.add(new it(a.key,s)),this.indexManager.addToCollectionParentIndex(e,a.key.path.popLast());return V.resolve(o)}lookupMutationBatch(e,n){return V.resolve(this.Dr(n))}getNextMutationBatchAfterBatchId(e,n){const r=n+1,i=this.vr(r),s=i<0?0:i;return V.resolve(this.mutationQueue.length>s?this.mutationQueue[s]:null)}getHighestUnacknowledgedBatchId(){return V.resolve(this.mutationQueue.length===0?-1:this.Sr-1)}getAllMutationBatches(e){return V.resolve(this.mutationQueue.slice())}getAllMutationBatchesAffectingDocumentKey(e,n){const r=new it(n,0),i=new it(n,Number.POSITIVE_INFINITY),s=[];return this.br.forEachInRange([r,i],o=>{const a=this.Dr(o.wr);s.push(a)}),V.resolve(s)}getAllMutationBatchesAffectingDocumentKeys(e,n){let r=new mt(he);return n.forEach(i=>{const s=new it(i,0),o=new it(i,Number.POSITIVE_INFINITY);this.br.forEachInRange([s,o],a=>{r=r.add(a.wr)})}),V.resolve(this.Cr(r))}getAllMutationBatchesAffectingQuery(e,n){const r=n.path,i=r.length+1;let s=r;K.isDocumentKey(s)||(s=s.child(""));const o=new it(new K(s),0);let a=new mt(he);return this.br.forEachWhile(u=>{const c=u.key.path;return!!r.isPrefixOf(c)&&(c.length===i&&(a=a.add(u.wr)),!0)},o),V.resolve(this.Cr(a))}Cr(e){const n=[];return e.forEach(r=>{const i=this.Dr(r);i!==null&&n.push(i)}),n}removeMutationBatch(e,n){ve(this.Fr(n.batchId,"removed")===0),this.mutationQueue.shift();let r=this.br;return V.forEach(n.mutations,i=>{const s=new it(i.key,n.batchId);return r=r.delete(s),this.referenceDelegate.markPotentiallyOrphaned(e,i.key)}).next(()=>{this.br=r})}On(e){}containsKey(e,n){const r=new it(n,0),i=this.br.firstAfterOrEqual(r);return V.resolve(n.isEqual(i&&i.key))}performConsistencyCheck(e){return this.mutationQueue.length,V.resolve()}Fr(e,n){return this.vr(e)}vr(e){return this.mutationQueue.length===0?0:e-this.mutationQueue[0].batchId}Dr(e){const n=this.vr(e);return n<0||n>=this.mutationQueue.length?null:this.mutationQueue[n]}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class YL{constructor(e){this.Mr=e,this.docs=function(){return new Qe(K.comparator)}(),this.size=0}setIndexManager(e){this.indexManager=e}addEntry(e,n){const r=n.key,i=this.docs.get(r),s=i?i.size:0,o=this.Mr(n);return this.docs=this.docs.insert(r,{document:n.mutableCopy(),size:o}),this.size+=o-s,this.indexManager.addToCollectionParentIndex(e,r.path.popLast())}removeEntry(e){const n=this.docs.get(e);n&&(this.docs=this.docs.remove(e),this.size-=n.size)}getEntry(e,n){const r=this.docs.get(n);return V.resolve(r?r.document.mutableCopy():kt.newInvalidDocument(n))}getEntries(e,n){let r=Pr();return n.forEach(i=>{const s=this.docs.get(i);r=r.insert(i,s?s.document.mutableCopy():kt.newInvalidDocument(i))}),V.resolve(r)}getDocumentsMatchingQuery(e,n,r,i){let s=Pr();const o=n.path,a=new K(o.child("")),u=this.docs.getIteratorFrom(a);for(;u.hasNext();){const{key:c,value:{document:h}}=u.getNext();if(!o.isPrefixOf(c.path))break;c.path.length>o.length+1||N2(P2(h),r)<=0||(i.has(h.key)||fh(n,h))&&(s=s.insert(h.key,h.mutableCopy()))}return V.resolve(s)}getAllFromCollectionGroup(e,n,r,i){J()}Or(e,n){return V.forEach(this.docs,r=>n(r))}newChangeBuffer(e){return new XL(this)}getSize(e){return V.resolve(this.size)}}class XL extends WL{constructor(e){super(),this.cr=e}applyChanges(e){const n=[];return this.changes.forEach((r,i)=>{i.isValidDocument()?n.push(this.cr.addEntry(e,i)):this.cr.removeEntry(r)}),V.waitFor(n)}getFromCache(e,n){return this.cr.getEntry(e,n)}getAllFromCache(e,n){return this.cr.getEntries(e,n)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class JL{constructor(e){this.persistence=e,this.Nr=new zo(n=>dy(n),hy),this.lastRemoteSnapshotVersion=ee.min(),this.highestTargetId=0,this.Lr=0,this.Br=new yy,this.targetCount=0,this.kr=Ao.Bn()}forEachTarget(e,n){return this.Nr.forEach((r,i)=>n(i)),V.resolve()}getLastRemoteSnapshotVersion(e){return V.resolve(this.lastRemoteSnapshotVersion)}getHighestSequenceNumber(e){return V.resolve(this.Lr)}allocateTargetId(e){return this.highestTargetId=this.kr.next(),V.resolve(this.highestTargetId)}setTargetsMetadata(e,n,r){return r&&(this.lastRemoteSnapshotVersion=r),n>this.Lr&&(this.Lr=n),V.resolve()}Kn(e){this.Nr.set(e.target,e);const n=e.targetId;n>this.highestTargetId&&(this.kr=new Ao(n),this.highestTargetId=n),e.sequenceNumber>this.Lr&&(this.Lr=e.sequenceNumber)}addTargetData(e,n){return this.Kn(n),this.targetCount+=1,V.resolve()}updateTargetData(e,n){return this.Kn(n),V.resolve()}removeTargetData(e,n){return this.Nr.delete(n.target),this.Br.gr(n.targetId),this.targetCount-=1,V.resolve()}removeTargets(e,n,r){let i=0;const s=[];return this.Nr.forEach((o,a)=>{a.sequenceNumber<=n&&r.get(a.targetId)===null&&(this.Nr.delete(o),s.push(this.removeMatchingKeysForTargetId(e,a.targetId)),i++)}),V.waitFor(s).next(()=>i)}getTargetCount(e){return V.resolve(this.targetCount)}getTargetData(e,n){const r=this.Nr.get(n)||null;return V.resolve(r)}addMatchingKeys(e,n,r){return this.Br.Rr(n,r),V.resolve()}removeMatchingKeys(e,n,r){this.Br.mr(n,r);const i=this.persistence.referenceDelegate,s=[];return i&&n.forEach(o=>{s.push(i.markPotentiallyOrphaned(e,o))}),V.waitFor(s)}removeMatchingKeysForTargetId(e,n){return this.Br.gr(n),V.resolve()}getMatchingKeysForTargetId(e,n){const r=this.Br.yr(n);return V.resolve(r)}containsKey(e,n){return V.resolve(this.Br.containsKey(n))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ZL{constructor(e,n){this.qr={},this.overlays={},this.Qr=new ay(0),this.Kr=!1,this.Kr=!0,this.$r=new KL,this.referenceDelegate=e(this),this.Ur=new JL(this),this.indexManager=new BL,this.remoteDocumentCache=function(i){return new YL(i)}(r=>this.referenceDelegate.Wr(r)),this.serializer=new VL(n),this.Gr=new qL(this.serializer)}start(){return Promise.resolve()}shutdown(){return this.Kr=!1,Promise.resolve()}get started(){return this.Kr}setDatabaseDeletedListener(){}setNetworkEnabled(){}getIndexManager(e){return this.indexManager}getDocumentOverlayCache(e){let n=this.overlays[e.toKey()];return n||(n=new GL,this.overlays[e.toKey()]=n),n}getMutationQueue(e,n){let r=this.qr[e.toKey()];return r||(r=new QL(n,this.referenceDelegate),this.qr[e.toKey()]=r),r}getGlobalsCache(){return this.$r}getTargetCache(){return this.Ur}getRemoteDocumentCache(){return this.remoteDocumentCache}getBundleCache(){return this.Gr}runTransaction(e,n,r){G("MemoryPersistence","Starting transaction:",e);const i=new ej(this.Qr.next());return this.referenceDelegate.zr(),r(i).next(s=>this.referenceDelegate.jr(i).next(()=>s)).toPromise().then(s=>(i.raiseOnCommittedEvent(),s))}Hr(e,n){return V.or(Object.values(this.qr).map(r=>()=>r.containsKey(e,n)))}}class ej extends O2{constructor(e){super(),this.currentSequenceNumber=e}}class _y{constructor(e){this.persistence=e,this.Jr=new yy,this.Yr=null}static Zr(e){return new _y(e)}get Xr(){if(this.Yr)return this.Yr;throw J()}addReference(e,n,r){return this.Jr.addReference(r,n),this.Xr.delete(r.toString()),V.resolve()}removeReference(e,n,r){return this.Jr.removeReference(r,n),this.Xr.add(r.toString()),V.resolve()}markPotentiallyOrphaned(e,n){return this.Xr.add(n.toString()),V.resolve()}removeTarget(e,n){this.Jr.gr(n.targetId).forEach(i=>this.Xr.add(i.toString()));const r=this.persistence.getTargetCache();return r.getMatchingKeysForTargetId(e,n.targetId).next(i=>{i.forEach(s=>this.Xr.add(s.toString()))}).next(()=>r.removeTargetData(e,n))}zr(){this.Yr=new Set}jr(e){const n=this.persistence.getRemoteDocumentCache().newChangeBuffer();return V.forEach(this.Xr,r=>{const i=K.fromPath(r);return this.ei(e,i).next(s=>{s||n.removeEntry(i,ee.min())})}).next(()=>(this.Yr=null,n.apply(e)))}updateLimboDocument(e,n){return this.ei(e,n).next(r=>{r?this.Xr.delete(n.toString()):this.Xr.add(n.toString())})}Wr(e){return 0}ei(e,n){return V.or([()=>V.resolve(this.Jr.containsKey(n)),()=>this.persistence.getTargetCache().containsKey(e,n),()=>this.persistence.Hr(e,n)])}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class vy{constructor(e,n,r,i){this.targetId=e,this.fromCache=n,this.$i=r,this.Ui=i}static Wi(e,n){let r=le(),i=le();for(const s of n.docChanges)switch(s.type){case 0:r=r.add(s.doc.key);break;case 1:i=i.add(s.doc.key)}return new vy(e,n.fromCache,r,i)}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class tj{constructor(){this._documentReadCount=0}get documentReadCount(){return this._documentReadCount}incrementDocumentReadCount(e){this._documentReadCount+=e}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class nj{constructor(){this.Gi=!1,this.zi=!1,this.ji=100,this.Hi=function(){return FN()?8:M2(Nt())>0?6:4}()}initialize(e,n){this.Ji=e,this.indexManager=n,this.Gi=!0}getDocumentsMatchingQuery(e,n,r,i){const s={result:null};return this.Yi(e,n).next(o=>{s.result=o}).next(()=>{if(!s.result)return this.Zi(e,n,i,r).next(o=>{s.result=o})}).next(()=>{if(s.result)return;const o=new tj;return this.Xi(e,n,o).next(a=>{if(s.result=a,this.zi)return this.es(e,n,o,a.size)})}).next(()=>s.result)}es(e,n,r,i){return r.documentReadCount<this.ji?(pa()<=ae.DEBUG&&G("QueryEngine","SDK will not create cache indexes for query:",Vs(n),"since it only creates cache indexes for collection contains","more than or equal to",this.ji,"documents"),V.resolve()):(pa()<=ae.DEBUG&&G("QueryEngine","Query:",Vs(n),"scans",r.documentReadCount,"local documents and returns",i,"documents as results."),r.documentReadCount>this.Hi*i?(pa()<=ae.DEBUG&&G("QueryEngine","The SDK decides to create cache indexes for query:",Vs(n),"as using cache indexes may help improve performance."),this.indexManager.createTargetIndexes(e,Kn(n))):V.resolve())}Yi(e,n){if(VE(n))return V.resolve(null);let r=Kn(n);return this.indexManager.getIndexType(e,r).next(i=>i===0?null:(n.limit!==null&&i===1&&(n=pd(n,null,"F"),r=Kn(n)),this.indexManager.getDocumentsMatchingTarget(e,r).next(s=>{const o=le(...s);return this.Ji.getDocuments(e,o).next(a=>this.indexManager.getMinOffset(e,r).next(u=>{const c=this.ts(n,a);return this.ns(n,c,o,u.readTime)?this.Yi(e,pd(n,null,"F")):this.rs(e,c,n,u)}))})))}Zi(e,n,r,i){return VE(n)||i.isEqual(ee.min())?V.resolve(null):this.Ji.getDocuments(e,r).next(s=>{const o=this.ts(n,s);return this.ns(n,o,r,i)?V.resolve(null):(pa()<=ae.DEBUG&&G("QueryEngine","Re-using previous result from %s to execute query: %s",i.toString(),Vs(n)),this.rs(e,o,n,b2(i,-1)).next(a=>a))})}ts(e,n){let r=new mt(yx(e));return n.forEach((i,s)=>{fh(e,s)&&(r=r.add(s))}),r}ns(e,n,r,i){if(e.limit===null)return!1;if(r.size!==n.size)return!0;const s=e.limitType==="F"?n.last():n.first();return!!s&&(s.hasPendingWrites||s.version.compareTo(i)>0)}Xi(e,n,r){return pa()<=ae.DEBUG&&G("QueryEngine","Using full collection scan to execute query:",Vs(n)),this.Ji.getDocumentsMatchingQuery(e,n,Ei.min(),r)}rs(e,n,r,i){return this.Ji.getDocumentsMatchingQuery(e,r,i).next(s=>(n.forEach(o=>{s=s.insert(o.key,o)}),s))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class rj{constructor(e,n,r,i){this.persistence=e,this.ss=n,this.serializer=i,this.os=new Qe(he),this._s=new zo(s=>dy(s),hy),this.us=new Map,this.cs=e.getRemoteDocumentCache(),this.Ur=e.getTargetCache(),this.Gr=e.getBundleCache(),this.ls(r)}ls(e){this.documentOverlayCache=this.persistence.getDocumentOverlayCache(e),this.indexManager=this.persistence.getIndexManager(e),this.mutationQueue=this.persistence.getMutationQueue(e,this.indexManager),this.localDocuments=new HL(this.cs,this.mutationQueue,this.documentOverlayCache,this.indexManager),this.cs.setIndexManager(this.indexManager),this.ss.initialize(this.localDocuments,this.indexManager)}collectGarbage(e){return this.persistence.runTransaction("Collect garbage","readwrite-primary",n=>e.collect(n,this.os))}}function ij(t,e,n,r){return new rj(t,e,n,r)}async function Vx(t,e){const n=te(t);return await n.persistence.runTransaction("Handle user change","readonly",r=>{let i;return n.mutationQueue.getAllMutationBatches(r).next(s=>(i=s,n.ls(e),n.mutationQueue.getAllMutationBatches(r))).next(s=>{const o=[],a=[];let u=le();for(const c of i){o.push(c.batchId);for(const h of c.mutations)u=u.add(h.key)}for(const c of s){a.push(c.batchId);for(const h of c.mutations)u=u.add(h.key)}return n.localDocuments.getDocuments(r,u).next(c=>({hs:c,removedBatchIds:o,addedBatchIds:a}))})})}function sj(t,e){const n=te(t);return n.persistence.runTransaction("Acknowledge batch","readwrite-primary",r=>{const i=e.batch.keys(),s=n.cs.newChangeBuffer({trackRemovals:!0});return function(a,u,c,h){const p=c.batch,m=p.keys();let y=V.resolve();return m.forEach(T=>{y=y.next(()=>h.getEntry(u,T)).next(A=>{const b=c.docVersions.get(T);ve(b!==null),A.version.compareTo(b)<0&&(p.applyToRemoteDocument(A,c),A.isValidDocument()&&(A.setReadTime(c.commitVersion),h.addEntry(A)))})}),y.next(()=>a.mutationQueue.removeMutationBatch(u,p))}(n,r,e,s).next(()=>s.apply(r)).next(()=>n.mutationQueue.performConsistencyCheck(r)).next(()=>n.documentOverlayCache.removeOverlaysForBatchId(r,i,e.batch.batchId)).next(()=>n.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(r,function(a){let u=le();for(let c=0;c<a.mutationResults.length;++c)a.mutationResults[c].transformResults.length>0&&(u=u.add(a.batch.mutations[c].key));return u}(e))).next(()=>n.localDocuments.getDocuments(r,i))})}function Ux(t){const e=te(t);return e.persistence.runTransaction("Get last remote snapshot version","readonly",n=>e.Ur.getLastRemoteSnapshotVersion(n))}function oj(t,e){const n=te(t),r=e.snapshotVersion;let i=n.os;return n.persistence.runTransaction("Apply remote event","readwrite-primary",s=>{const o=n.cs.newChangeBuffer({trackRemovals:!0});i=n.os;const a=[];e.targetChanges.forEach((h,p)=>{const m=i.get(p);if(!m)return;a.push(n.Ur.removeMatchingKeys(s,h.removedDocuments,p).next(()=>n.Ur.addMatchingKeys(s,h.addedDocuments,p)));let y=m.withSequenceNumber(s.currentSequenceNumber);e.targetMismatches.get(p)!==null?y=y.withResumeToken(yt.EMPTY_BYTE_STRING,ee.min()).withLastLimboFreeSnapshotVersion(ee.min()):h.resumeToken.approximateByteSize()>0&&(y=y.withResumeToken(h.resumeToken,r)),i=i.insert(p,y),function(A,b,I){return A.resumeToken.approximateByteSize()===0||b.snapshotVersion.toMicroseconds()-A.snapshotVersion.toMicroseconds()>=3e8?!0:I.addedDocuments.size+I.modifiedDocuments.size+I.removedDocuments.size>0}(m,y,h)&&a.push(n.Ur.updateTargetData(s,y))});let u=Pr(),c=le();if(e.documentUpdates.forEach(h=>{e.resolvedLimboDocuments.has(h)&&a.push(n.persistence.referenceDelegate.updateLimboDocument(s,h))}),a.push(aj(s,o,e.documentUpdates).next(h=>{u=h.Ps,c=h.Is})),!r.isEqual(ee.min())){const h=n.Ur.getLastRemoteSnapshotVersion(s).next(p=>n.Ur.setTargetsMetadata(s,s.currentSequenceNumber,r));a.push(h)}return V.waitFor(a).next(()=>o.apply(s)).next(()=>n.localDocuments.getLocalViewOfDocuments(s,u,c)).next(()=>u)}).then(s=>(n.os=i,s))}function aj(t,e,n){let r=le(),i=le();return n.forEach(s=>r=r.add(s)),e.getEntries(t,r).next(s=>{let o=Pr();return n.forEach((a,u)=>{const c=s.get(a);u.isFoundDocument()!==c.isFoundDocument()&&(i=i.add(a)),u.isNoDocument()&&u.version.isEqual(ee.min())?(e.removeEntry(a,u.readTime),o=o.insert(a,u)):!c.isValidDocument()||u.version.compareTo(c.version)>0||u.version.compareTo(c.version)===0&&c.hasPendingWrites?(e.addEntry(u),o=o.insert(a,u)):G("LocalStore","Ignoring outdated watch update for ",a,". Current version:",c.version," Watch version:",u.version)}),{Ps:o,Is:i}})}function lj(t,e){const n=te(t);return n.persistence.runTransaction("Get next mutation batch","readonly",r=>(e===void 0&&(e=-1),n.mutationQueue.getNextMutationBatchAfterBatchId(r,e)))}function uj(t,e){const n=te(t);return n.persistence.runTransaction("Allocate target","readwrite",r=>{let i;return n.Ur.getTargetData(r,e).next(s=>s?(i=s,V.resolve(i)):n.Ur.allocateTargetId(r).next(o=>(i=new ii(e,o,"TargetPurposeListen",r.currentSequenceNumber),n.Ur.addTargetData(r,i).next(()=>i))))}).then(r=>{const i=n.os.get(r.targetId);return(i===null||r.snapshotVersion.compareTo(i.snapshotVersion)>0)&&(n.os=n.os.insert(r.targetId,r),n._s.set(e,r.targetId)),r})}async function Dm(t,e,n){const r=te(t),i=r.os.get(e),s=n?"readwrite":"readwrite-primary";try{n||await r.persistence.runTransaction("Release target",s,o=>r.persistence.referenceDelegate.removeTarget(o,i))}catch(o){if(!Zl(o))throw o;G("LocalStore",`Failed to update sequence numbers for target ${e}: ${o}`)}r.os=r.os.remove(e),r._s.delete(i.target)}function YE(t,e,n){const r=te(t);let i=ee.min(),s=le();return r.persistence.runTransaction("Execute query","readwrite",o=>function(u,c,h){const p=te(u),m=p._s.get(h);return m!==void 0?V.resolve(p.os.get(m)):p.Ur.getTargetData(c,h)}(r,o,Kn(e)).next(a=>{if(a)return i=a.lastLimboFreeSnapshotVersion,r.Ur.getMatchingKeysForTargetId(o,a.targetId).next(u=>{s=u})}).next(()=>r.ss.getDocumentsMatchingQuery(o,e,n?i:ee.min(),n?s:le())).next(a=>(cj(r,Z2(e),a),{documents:a,Ts:s})))}function cj(t,e,n){let r=t.us.get(e)||ee.min();n.forEach((i,s)=>{s.readTime.compareTo(r)>0&&(r=s.readTime)}),t.us.set(e,r)}class XE{constructor(){this.activeTargetIds=sL()}fs(e){this.activeTargetIds=this.activeTargetIds.add(e)}gs(e){this.activeTargetIds=this.activeTargetIds.delete(e)}Vs(){const e={activeTargetIds:this.activeTargetIds.toArray(),updateTimeMs:Date.now()};return JSON.stringify(e)}}class dj{constructor(){this.so=new XE,this.oo={},this.onlineStateHandler=null,this.sequenceNumberHandler=null}addPendingMutation(e){}updateMutationState(e,n,r){}addLocalQueryTarget(e,n=!0){return n&&this.so.fs(e),this.oo[e]||"not-current"}updateQueryState(e,n,r){this.oo[e]=n}removeLocalQueryTarget(e){this.so.gs(e)}isLocalQueryTarget(e){return this.so.activeTargetIds.has(e)}clearQueryState(e){delete this.oo[e]}getAllActiveQueryTargets(){return this.so.activeTargetIds}isActiveQueryTarget(e){return this.so.activeTargetIds.has(e)}start(){return this.so=new XE,Promise.resolve()}handleUserChange(e,n,r){}setOnlineState(e){}shutdown(){}writeSequenceNumber(e){}notifyBundleLoaded(e){}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class hj{_o(e){}shutdown(){}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class JE{constructor(){this.ao=()=>this.uo(),this.co=()=>this.lo(),this.ho=[],this.Po()}_o(e){this.ho.push(e)}shutdown(){window.removeEventListener("online",this.ao),window.removeEventListener("offline",this.co)}Po(){window.addEventListener("online",this.ao),window.addEventListener("offline",this.co)}uo(){G("ConnectivityMonitor","Network connectivity changed: AVAILABLE");for(const e of this.ho)e(0)}lo(){G("ConnectivityMonitor","Network connectivity changed: UNAVAILABLE");for(const e of this.ho)e(1)}static D(){return typeof window<"u"&&window.addEventListener!==void 0&&window.removeEventListener!==void 0}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Xu=null;function Yf(){return Xu===null?Xu=function(){return 268435456+Math.round(2147483648*Math.random())}():Xu++,"0x"+Xu.toString(16)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const fj={BatchGetDocuments:"batchGet",Commit:"commit",RunQuery:"runQuery",RunAggregationQuery:"runAggregationQuery"};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class pj{constructor(e){this.Io=e.Io,this.To=e.To}Eo(e){this.Ao=e}Ro(e){this.Vo=e}mo(e){this.fo=e}onMessage(e){this.po=e}close(){this.To()}send(e){this.Io(e)}yo(){this.Ao()}wo(){this.Vo()}So(e){this.fo(e)}bo(e){this.po(e)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const St="WebChannelConnection";class mj extends class{constructor(n){this.databaseInfo=n,this.databaseId=n.databaseId;const r=n.ssl?"https":"http",i=encodeURIComponent(this.databaseId.projectId),s=encodeURIComponent(this.databaseId.database);this.Do=r+"://"+n.host,this.vo=`projects/${i}/databases/${s}`,this.Co=this.databaseId.database==="(default)"?`project_id=${i}`:`project_id=${i}&database_id=${s}`}get Fo(){return!1}Mo(n,r,i,s,o){const a=Yf(),u=this.xo(n,r.toUriEncodedString());G("RestConnection",`Sending RPC '${n}' ${a}:`,u,i);const c={"google-cloud-resource-prefix":this.vo,"x-goog-request-params":this.Co};return this.Oo(c,s,o),this.No(n,u,c,i).then(h=>(G("RestConnection",`Received RPC '${n}' ${a}: `,h),h),h=>{throw Io("RestConnection",`RPC '${n}' ${a} failed with error: `,h,"url: ",u,"request:",i),h})}Lo(n,r,i,s,o,a){return this.Mo(n,r,i,s,o)}Oo(n,r,i){n["X-Goog-Api-Client"]=function(){return"gl-js/ fire/"+Uo}(),n["Content-Type"]="text/plain",this.databaseInfo.appId&&(n["X-Firebase-GMPID"]=this.databaseInfo.appId),r&&r.headers.forEach((s,o)=>n[o]=s),i&&i.headers.forEach((s,o)=>n[o]=s)}xo(n,r){const i=fj[n];return`${this.Do}/v1/${r}:${i}`}terminate(){}}{constructor(e){super(e),this.forceLongPolling=e.forceLongPolling,this.autoDetectLongPolling=e.autoDetectLongPolling,this.useFetchStreams=e.useFetchStreams,this.longPollingOptions=e.longPollingOptions}No(e,n,r,i){const s=Yf();return new Promise((o,a)=>{const u=new ZC;u.setWithCredentials(!0),u.listenOnce(ex.COMPLETE,()=>{try{switch(u.getLastErrorCode()){case Ic.NO_ERROR:const h=u.getResponseJson();G(St,`XHR for RPC '${e}' ${s} received:`,JSON.stringify(h)),o(h);break;case Ic.TIMEOUT:G(St,`RPC '${e}' ${s} timed out`),a(new H(F.DEADLINE_EXCEEDED,"Request time out"));break;case Ic.HTTP_ERROR:const p=u.getStatus();if(G(St,`RPC '${e}' ${s} failed with status:`,p,"response text:",u.getResponseText()),p>0){let m=u.getResponseJson();Array.isArray(m)&&(m=m[0]);const y=m==null?void 0:m.error;if(y&&y.status&&y.message){const T=function(b){const I=b.toLowerCase().replace(/_/g,"-");return Object.values(F).indexOf(I)>=0?I:F.UNKNOWN}(y.status);a(new H(T,y.message))}else a(new H(F.UNKNOWN,"Server responded with status "+u.getStatus()))}else a(new H(F.UNAVAILABLE,"Connection failed."));break;default:J()}}finally{G(St,`RPC '${e}' ${s} completed.`)}});const c=JSON.stringify(i);G(St,`RPC '${e}' ${s} sending request:`,i),u.send(n,"POST",c,r,15)})}Bo(e,n,r){const i=Yf(),s=[this.Do,"/","google.firestore.v1.Firestore","/",e,"/channel"],o=rx(),a=nx(),u={httpSessionIdParam:"gsessionid",initMessageHeaders:{},messageUrlParams:{database:`projects/${this.databaseId.projectId}/databases/${this.databaseId.database}`},sendRawJson:!0,supportsCrossDomainXhr:!0,internalChannelParams:{forwardChannelRequestTimeoutMs:6e5},forceLongPolling:this.forceLongPolling,detectBufferingProxy:this.autoDetectLongPolling},c=this.longPollingOptions.timeoutSeconds;c!==void 0&&(u.longPollingTimeout=Math.round(1e3*c)),this.useFetchStreams&&(u.useFetchStreams=!0),this.Oo(u.initMessageHeaders,n,r),u.encodeInitMessageHeaders=!0;const h=s.join("");G(St,`Creating RPC '${e}' stream ${i}: ${h}`,u);const p=o.createWebChannel(h,u);let m=!1,y=!1;const T=new pj({Io:b=>{y?G(St,`Not sending because RPC '${e}' stream ${i} is closed:`,b):(m||(G(St,`Opening RPC '${e}' stream ${i} transport.`),p.open(),m=!0),G(St,`RPC '${e}' stream ${i} sending:`,b),p.send(b))},To:()=>p.close()}),A=(b,I,S)=>{b.listen(I,k=>{try{S(k)}catch(M){setTimeout(()=>{throw M},0)}})};return A(p,Na.EventType.OPEN,()=>{y||(G(St,`RPC '${e}' stream ${i} transport opened.`),T.yo())}),A(p,Na.EventType.CLOSE,()=>{y||(y=!0,G(St,`RPC '${e}' stream ${i} transport closed`),T.So())}),A(p,Na.EventType.ERROR,b=>{y||(y=!0,Io(St,`RPC '${e}' stream ${i} transport errored:`,b),T.So(new H(F.UNAVAILABLE,"The operation could not be completed")))}),A(p,Na.EventType.MESSAGE,b=>{var I;if(!y){const S=b.data[0];ve(!!S);const k=S,M=k.error||((I=k[0])===null||I===void 0?void 0:I.error);if(M){G(St,`RPC '${e}' stream ${i} received error:`,M);const P=M.status;let L=function(v){const C=$e[v];if(C!==void 0)return Rx(C)}(P),E=M.message;L===void 0&&(L=F.INTERNAL,E="Unknown error status: "+P+" with message "+M.message),y=!0,T.So(new H(L,E)),p.close()}else G(St,`RPC '${e}' stream ${i} received:`,S),T.bo(S)}}),A(a,tx.STAT_EVENT,b=>{b.stat===Tm.PROXY?G(St,`RPC '${e}' stream ${i} detected buffering proxy`):b.stat===Tm.NOPROXY&&G(St,`RPC '${e}' stream ${i} detected no buffering proxy`)}),setTimeout(()=>{T.wo()},0),T}}function Xf(){return typeof document<"u"?document:null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function yh(t){return new CL(t,!0)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Bx{constructor(e,n,r=1e3,i=1.5,s=6e4){this.ui=e,this.timerId=n,this.ko=r,this.qo=i,this.Qo=s,this.Ko=0,this.$o=null,this.Uo=Date.now(),this.reset()}reset(){this.Ko=0}Wo(){this.Ko=this.Qo}Go(e){this.cancel();const n=Math.floor(this.Ko+this.zo()),r=Math.max(0,Date.now()-this.Uo),i=Math.max(0,n-r);i>0&&G("ExponentialBackoff",`Backing off for ${i} ms (base delay: ${this.Ko} ms, delay with jitter: ${n} ms, last attempt: ${r} ms ago)`),this.$o=this.ui.enqueueAfterDelay(this.timerId,i,()=>(this.Uo=Date.now(),e())),this.Ko*=this.qo,this.Ko<this.ko&&(this.Ko=this.ko),this.Ko>this.Qo&&(this.Ko=this.Qo)}jo(){this.$o!==null&&(this.$o.skipDelay(),this.$o=null)}cancel(){this.$o!==null&&(this.$o.cancel(),this.$o=null)}zo(){return(Math.random()-.5)*this.Ko}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class zx{constructor(e,n,r,i,s,o,a,u){this.ui=e,this.Ho=r,this.Jo=i,this.connection=s,this.authCredentialsProvider=o,this.appCheckCredentialsProvider=a,this.listener=u,this.state=0,this.Yo=0,this.Zo=null,this.Xo=null,this.stream=null,this.e_=0,this.t_=new Bx(e,n)}n_(){return this.state===1||this.state===5||this.r_()}r_(){return this.state===2||this.state===3}start(){this.e_=0,this.state!==4?this.auth():this.i_()}async stop(){this.n_()&&await this.close(0)}s_(){this.state=0,this.t_.reset()}o_(){this.r_()&&this.Zo===null&&(this.Zo=this.ui.enqueueAfterDelay(this.Ho,6e4,()=>this.__()))}a_(e){this.u_(),this.stream.send(e)}async __(){if(this.r_())return this.close(0)}u_(){this.Zo&&(this.Zo.cancel(),this.Zo=null)}c_(){this.Xo&&(this.Xo.cancel(),this.Xo=null)}async close(e,n){this.u_(),this.c_(),this.t_.cancel(),this.Yo++,e!==4?this.t_.reset():n&&n.code===F.RESOURCE_EXHAUSTED?(br(n.toString()),br("Using maximum backoff delay to prevent overloading the backend."),this.t_.Wo()):n&&n.code===F.UNAUTHENTICATED&&this.state!==3&&(this.authCredentialsProvider.invalidateToken(),this.appCheckCredentialsProvider.invalidateToken()),this.stream!==null&&(this.l_(),this.stream.close(),this.stream=null),this.state=e,await this.listener.mo(n)}l_(){}auth(){this.state=1;const e=this.h_(this.Yo),n=this.Yo;Promise.all([this.authCredentialsProvider.getToken(),this.appCheckCredentialsProvider.getToken()]).then(([r,i])=>{this.Yo===n&&this.P_(r,i)},r=>{e(()=>{const i=new H(F.UNKNOWN,"Fetching auth token failed: "+r.message);return this.I_(i)})})}P_(e,n){const r=this.h_(this.Yo);this.stream=this.T_(e,n),this.stream.Eo(()=>{r(()=>this.listener.Eo())}),this.stream.Ro(()=>{r(()=>(this.state=2,this.Xo=this.ui.enqueueAfterDelay(this.Jo,1e4,()=>(this.r_()&&(this.state=3),Promise.resolve())),this.listener.Ro()))}),this.stream.mo(i=>{r(()=>this.I_(i))}),this.stream.onMessage(i=>{r(()=>++this.e_==1?this.E_(i):this.onNext(i))})}i_(){this.state=5,this.t_.Go(async()=>{this.state=0,this.start()})}I_(e){return G("PersistentStream",`close with error: ${e}`),this.stream=null,this.close(4,e)}h_(e){return n=>{this.ui.enqueueAndForget(()=>this.Yo===e?n():(G("PersistentStream","stream callback skipped by getCloseGuardedDispatcher."),Promise.resolve()))}}}class gj extends zx{constructor(e,n,r,i,s,o){super(e,"listen_stream_connection_backoff","listen_stream_idle","health_check_timeout",n,r,i,o),this.serializer=s}T_(e,n){return this.connection.Bo("Listen",e,n)}E_(e){return this.onNext(e)}onNext(e){this.t_.reset();const n=AL(this.serializer,e),r=function(s){if(!("targetChange"in s))return ee.min();const o=s.targetChange;return o.targetIds&&o.targetIds.length?ee.min():o.readTime?Qn(o.readTime):ee.min()}(e);return this.listener.d_(n,r)}A_(e){const n={};n.database=Nm(this.serializer),n.addTarget=function(s,o){let a;const u=o.target;if(a=km(u)?{documents:PL(s,u)}:{query:NL(s,u)._t},a.targetId=o.targetId,o.resumeToken.approximateByteSize()>0){a.resumeToken=Nx(s,o.resumeToken);const c=Rm(s,o.expectedCount);c!==null&&(a.expectedCount=c)}else if(o.snapshotVersion.compareTo(ee.min())>0){a.readTime=gd(s,o.snapshotVersion.toTimestamp());const c=Rm(s,o.expectedCount);c!==null&&(a.expectedCount=c)}return a}(this.serializer,e);const r=OL(this.serializer,e);r&&(n.labels=r),this.a_(n)}R_(e){const n={};n.database=Nm(this.serializer),n.removeTarget=e,this.a_(n)}}class yj extends zx{constructor(e,n,r,i,s,o){super(e,"write_stream_connection_backoff","write_stream_idle","health_check_timeout",n,r,i,o),this.serializer=s}get V_(){return this.e_>0}start(){this.lastStreamToken=void 0,super.start()}l_(){this.V_&&this.m_([])}T_(e,n){return this.connection.Bo("Write",e,n)}E_(e){return ve(!!e.streamToken),this.lastStreamToken=e.streamToken,ve(!e.writeResults||e.writeResults.length===0),this.listener.f_()}onNext(e){ve(!!e.streamToken),this.lastStreamToken=e.streamToken,this.t_.reset();const n=bL(e.writeResults,e.commitTime),r=Qn(e.commitTime);return this.listener.g_(r,n)}p_(){const e={};e.database=Nm(this.serializer),this.a_(e)}m_(e){const n={streamToken:this.lastStreamToken,writes:e.map(r=>RL(this.serializer,r))};this.a_(n)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class _j extends class{}{constructor(e,n,r,i){super(),this.authCredentials=e,this.appCheckCredentials=n,this.connection=r,this.serializer=i,this.y_=!1}w_(){if(this.y_)throw new H(F.FAILED_PRECONDITION,"The client has already been terminated.")}Mo(e,n,r,i){return this.w_(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then(([s,o])=>this.connection.Mo(e,bm(n,r),i,s,o)).catch(s=>{throw s.name==="FirebaseError"?(s.code===F.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),s):new H(F.UNKNOWN,s.toString())})}Lo(e,n,r,i,s){return this.w_(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then(([o,a])=>this.connection.Lo(e,bm(n,r),i,o,a,s)).catch(o=>{throw o.name==="FirebaseError"?(o.code===F.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),o):new H(F.UNKNOWN,o.toString())})}terminate(){this.y_=!0,this.connection.terminate()}}class vj{constructor(e,n){this.asyncQueue=e,this.onlineStateHandler=n,this.state="Unknown",this.S_=0,this.b_=null,this.D_=!0}v_(){this.S_===0&&(this.C_("Unknown"),this.b_=this.asyncQueue.enqueueAfterDelay("online_state_timeout",1e4,()=>(this.b_=null,this.F_("Backend didn't respond within 10 seconds."),this.C_("Offline"),Promise.resolve())))}M_(e){this.state==="Online"?this.C_("Unknown"):(this.S_++,this.S_>=1&&(this.x_(),this.F_(`Connection failed 1 times. Most recent error: ${e.toString()}`),this.C_("Offline")))}set(e){this.x_(),this.S_=0,e==="Online"&&(this.D_=!1),this.C_(e)}C_(e){e!==this.state&&(this.state=e,this.onlineStateHandler(e))}F_(e){const n=`Could not reach Cloud Firestore backend. ${e}
This typically indicates that your device does not have a healthy Internet connection at the moment. The client will operate in offline mode until it is able to successfully connect to the backend.`;this.D_?(br(n),this.D_=!1):G("OnlineStateTracker",n)}x_(){this.b_!==null&&(this.b_.cancel(),this.b_=null)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class wj{constructor(e,n,r,i,s){this.localStore=e,this.datastore=n,this.asyncQueue=r,this.remoteSyncer={},this.O_=[],this.N_=new Map,this.L_=new Set,this.B_=[],this.k_=s,this.k_._o(o=>{r.enqueueAndForget(async()=>{As(this)&&(G("RemoteStore","Restarting streams for network reachability change."),await async function(u){const c=te(u);c.L_.add(4),await nu(c),c.q_.set("Unknown"),c.L_.delete(4),await _h(c)}(this))})}),this.q_=new vj(r,i)}}async function _h(t){if(As(t))for(const e of t.B_)await e(!0)}async function nu(t){for(const e of t.B_)await e(!1)}function Wx(t,e){const n=te(t);n.N_.has(e.targetId)||(n.N_.set(e.targetId,e),Sy(n)?Ty(n):Wo(n).r_()&&Ey(n,e))}function wy(t,e){const n=te(t),r=Wo(n);n.N_.delete(e),r.r_()&&$x(n,e),n.N_.size===0&&(r.r_()?r.o_():As(n)&&n.q_.set("Unknown"))}function Ey(t,e){if(t.Q_.xe(e.targetId),e.resumeToken.approximateByteSize()>0||e.snapshotVersion.compareTo(ee.min())>0){const n=t.remoteSyncer.getRemoteKeysForTarget(e.targetId).size;e=e.withExpectedCount(n)}Wo(t).A_(e)}function $x(t,e){t.Q_.xe(e),Wo(t).R_(e)}function Ty(t){t.Q_=new EL({getRemoteKeysForTarget:e=>t.remoteSyncer.getRemoteKeysForTarget(e),ot:e=>t.N_.get(e)||null,tt:()=>t.datastore.serializer.databaseId}),Wo(t).start(),t.q_.v_()}function Sy(t){return As(t)&&!Wo(t).n_()&&t.N_.size>0}function As(t){return te(t).L_.size===0}function Hx(t){t.Q_=void 0}async function Ej(t){t.q_.set("Online")}async function Tj(t){t.N_.forEach((e,n)=>{Ey(t,e)})}async function Sj(t,e){Hx(t),Sy(t)?(t.q_.M_(e),Ty(t)):t.q_.set("Unknown")}async function Ij(t,e,n){if(t.q_.set("Online"),e instanceof Px&&e.state===2&&e.cause)try{await async function(i,s){const o=s.cause;for(const a of s.targetIds)i.N_.has(a)&&(await i.remoteSyncer.rejectListen(a,o),i.N_.delete(a),i.Q_.removeTarget(a))}(t,e)}catch(r){G("RemoteStore","Failed to remove targets %s: %s ",e.targetIds.join(","),r),await yd(t,r)}else if(e instanceof kc?t.Q_.Ke(e):e instanceof bx?t.Q_.He(e):t.Q_.We(e),!n.isEqual(ee.min()))try{const r=await Ux(t.localStore);n.compareTo(r)>=0&&await function(s,o){const a=s.Q_.rt(o);return a.targetChanges.forEach((u,c)=>{if(u.resumeToken.approximateByteSize()>0){const h=s.N_.get(c);h&&s.N_.set(c,h.withResumeToken(u.resumeToken,o))}}),a.targetMismatches.forEach((u,c)=>{const h=s.N_.get(u);if(!h)return;s.N_.set(u,h.withResumeToken(yt.EMPTY_BYTE_STRING,h.snapshotVersion)),$x(s,u);const p=new ii(h.target,u,c,h.sequenceNumber);Ey(s,p)}),s.remoteSyncer.applyRemoteEvent(a)}(t,n)}catch(r){G("RemoteStore","Failed to raise snapshot:",r),await yd(t,r)}}async function yd(t,e,n){if(!Zl(e))throw e;t.L_.add(1),await nu(t),t.q_.set("Offline"),n||(n=()=>Ux(t.localStore)),t.asyncQueue.enqueueRetryable(async()=>{G("RemoteStore","Retrying IndexedDB access"),await n(),t.L_.delete(1),await _h(t)})}function qx(t,e){return e().catch(n=>yd(t,n,e))}async function vh(t){const e=te(t),n=Si(e);let r=e.O_.length>0?e.O_[e.O_.length-1].batchId:-1;for(;Cj(e);)try{const i=await lj(e.localStore,r);if(i===null){e.O_.length===0&&n.o_();break}r=i.batchId,xj(e,i)}catch(i){await yd(e,i)}Gx(e)&&Kx(e)}function Cj(t){return As(t)&&t.O_.length<10}function xj(t,e){t.O_.push(e);const n=Si(t);n.r_()&&n.V_&&n.m_(e.mutations)}function Gx(t){return As(t)&&!Si(t).n_()&&t.O_.length>0}function Kx(t){Si(t).start()}async function kj(t){Si(t).p_()}async function Aj(t){const e=Si(t);for(const n of t.O_)e.m_(n.mutations)}async function Rj(t,e,n){const r=t.O_.shift(),i=py.from(r,e,n);await qx(t,()=>t.remoteSyncer.applySuccessfulWrite(i)),await vh(t)}async function bj(t,e){e&&Si(t).V_&&await async function(r,i){if(function(o){return _L(o)&&o!==F.ABORTED}(i.code)){const s=r.O_.shift();Si(r).s_(),await qx(r,()=>r.remoteSyncer.rejectFailedWrite(s.batchId,i)),await vh(r)}}(t,e),Gx(t)&&Kx(t)}async function ZE(t,e){const n=te(t);n.asyncQueue.verifyOperationInProgress(),G("RemoteStore","RemoteStore received new credentials");const r=As(n);n.L_.add(3),await nu(n),r&&n.q_.set("Unknown"),await n.remoteSyncer.handleCredentialChange(e),n.L_.delete(3),await _h(n)}async function Pj(t,e){const n=te(t);e?(n.L_.delete(2),await _h(n)):e||(n.L_.add(2),await nu(n),n.q_.set("Unknown"))}function Wo(t){return t.K_||(t.K_=function(n,r,i){const s=te(n);return s.w_(),new gj(r,s.connection,s.authCredentials,s.appCheckCredentials,s.serializer,i)}(t.datastore,t.asyncQueue,{Eo:Ej.bind(null,t),Ro:Tj.bind(null,t),mo:Sj.bind(null,t),d_:Ij.bind(null,t)}),t.B_.push(async e=>{e?(t.K_.s_(),Sy(t)?Ty(t):t.q_.set("Unknown")):(await t.K_.stop(),Hx(t))})),t.K_}function Si(t){return t.U_||(t.U_=function(n,r,i){const s=te(n);return s.w_(),new yj(r,s.connection,s.authCredentials,s.appCheckCredentials,s.serializer,i)}(t.datastore,t.asyncQueue,{Eo:()=>Promise.resolve(),Ro:kj.bind(null,t),mo:bj.bind(null,t),f_:Aj.bind(null,t),g_:Rj.bind(null,t)}),t.B_.push(async e=>{e?(t.U_.s_(),await vh(t)):(await t.U_.stop(),t.O_.length>0&&(G("RemoteStore",`Stopping write stream with ${t.O_.length} pending writes`),t.O_=[]))})),t.U_}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Iy{constructor(e,n,r,i,s){this.asyncQueue=e,this.timerId=n,this.targetTimeMs=r,this.op=i,this.removalCallback=s,this.deferred=new Tr,this.then=this.deferred.promise.then.bind(this.deferred.promise),this.deferred.promise.catch(o=>{})}get promise(){return this.deferred.promise}static createAndSchedule(e,n,r,i,s){const o=Date.now()+r,a=new Iy(e,n,o,i,s);return a.start(r),a}start(e){this.timerHandle=setTimeout(()=>this.handleDelayElapsed(),e)}skipDelay(){return this.handleDelayElapsed()}cancel(e){this.timerHandle!==null&&(this.clearTimeout(),this.deferred.reject(new H(F.CANCELLED,"Operation cancelled"+(e?": "+e:""))))}handleDelayElapsed(){this.asyncQueue.enqueueAndForget(()=>this.timerHandle!==null?(this.clearTimeout(),this.op().then(e=>this.deferred.resolve(e))):Promise.resolve())}clearTimeout(){this.timerHandle!==null&&(this.removalCallback(this),clearTimeout(this.timerHandle),this.timerHandle=null)}}function Cy(t,e){if(br("AsyncQueue",`${e}: ${t}`),Zl(t))return new H(F.UNAVAILABLE,`${e}: ${t}`);throw t}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ho{constructor(e){this.comparator=e?(n,r)=>e(n,r)||K.comparator(n.key,r.key):(n,r)=>K.comparator(n.key,r.key),this.keyedMap=Da(),this.sortedSet=new Qe(this.comparator)}static emptySet(e){return new ho(e.comparator)}has(e){return this.keyedMap.get(e)!=null}get(e){return this.keyedMap.get(e)}first(){return this.sortedSet.minKey()}last(){return this.sortedSet.maxKey()}isEmpty(){return this.sortedSet.isEmpty()}indexOf(e){const n=this.keyedMap.get(e);return n?this.sortedSet.indexOf(n):-1}get size(){return this.sortedSet.size}forEach(e){this.sortedSet.inorderTraversal((n,r)=>(e(n),!1))}add(e){const n=this.delete(e.key);return n.copy(n.keyedMap.insert(e.key,e),n.sortedSet.insert(e,null))}delete(e){const n=this.get(e);return n?this.copy(this.keyedMap.remove(e),this.sortedSet.remove(n)):this}isEqual(e){if(!(e instanceof ho)||this.size!==e.size)return!1;const n=this.sortedSet.getIterator(),r=e.sortedSet.getIterator();for(;n.hasNext();){const i=n.getNext().key,s=r.getNext().key;if(!i.isEqual(s))return!1}return!0}toString(){const e=[];return this.forEach(n=>{e.push(n.toString())}),e.length===0?"DocumentSet ()":`DocumentSet (
  `+e.join(`  
`)+`
)`}copy(e,n){const r=new ho;return r.comparator=this.comparator,r.keyedMap=e,r.sortedSet=n,r}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class e0{constructor(){this.W_=new Qe(K.comparator)}track(e){const n=e.doc.key,r=this.W_.get(n);r?e.type!==0&&r.type===3?this.W_=this.W_.insert(n,e):e.type===3&&r.type!==1?this.W_=this.W_.insert(n,{type:r.type,doc:e.doc}):e.type===2&&r.type===2?this.W_=this.W_.insert(n,{type:2,doc:e.doc}):e.type===2&&r.type===0?this.W_=this.W_.insert(n,{type:0,doc:e.doc}):e.type===1&&r.type===0?this.W_=this.W_.remove(n):e.type===1&&r.type===2?this.W_=this.W_.insert(n,{type:1,doc:r.doc}):e.type===0&&r.type===1?this.W_=this.W_.insert(n,{type:2,doc:e.doc}):J():this.W_=this.W_.insert(n,e)}G_(){const e=[];return this.W_.inorderTraversal((n,r)=>{e.push(r)}),e}}class Ro{constructor(e,n,r,i,s,o,a,u,c){this.query=e,this.docs=n,this.oldDocs=r,this.docChanges=i,this.mutatedKeys=s,this.fromCache=o,this.syncStateChanged=a,this.excludesMetadataChanges=u,this.hasCachedResults=c}static fromInitialDocuments(e,n,r,i,s){const o=[];return n.forEach(a=>{o.push({type:0,doc:a})}),new Ro(e,n,ho.emptySet(n),o,r,i,!0,!1,s)}get hasPendingWrites(){return!this.mutatedKeys.isEmpty()}isEqual(e){if(!(this.fromCache===e.fromCache&&this.hasCachedResults===e.hasCachedResults&&this.syncStateChanged===e.syncStateChanged&&this.mutatedKeys.isEqual(e.mutatedKeys)&&hh(this.query,e.query)&&this.docs.isEqual(e.docs)&&this.oldDocs.isEqual(e.oldDocs)))return!1;const n=this.docChanges,r=e.docChanges;if(n.length!==r.length)return!1;for(let i=0;i<n.length;i++)if(n[i].type!==r[i].type||!n[i].doc.isEqual(r[i].doc))return!1;return!0}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Nj{constructor(){this.z_=void 0,this.j_=[]}H_(){return this.j_.some(e=>e.J_())}}class Dj{constructor(){this.queries=t0(),this.onlineState="Unknown",this.Y_=new Set}terminate(){(function(n,r){const i=te(n),s=i.queries;i.queries=t0(),s.forEach((o,a)=>{for(const u of a.j_)u.onError(r)})})(this,new H(F.ABORTED,"Firestore shutting down"))}}function t0(){return new zo(t=>gx(t),hh)}async function xy(t,e){const n=te(t);let r=3;const i=e.query;let s=n.queries.get(i);s?!s.H_()&&e.J_()&&(r=2):(s=new Nj,r=e.J_()?0:1);try{switch(r){case 0:s.z_=await n.onListen(i,!0);break;case 1:s.z_=await n.onListen(i,!1);break;case 2:await n.onFirstRemoteStoreListen(i)}}catch(o){const a=Cy(o,`Initialization of query '${Vs(e.query)}' failed`);return void e.onError(a)}n.queries.set(i,s),s.j_.push(e),e.Z_(n.onlineState),s.z_&&e.X_(s.z_)&&Ay(n)}async function ky(t,e){const n=te(t),r=e.query;let i=3;const s=n.queries.get(r);if(s){const o=s.j_.indexOf(e);o>=0&&(s.j_.splice(o,1),s.j_.length===0?i=e.J_()?0:1:!s.H_()&&e.J_()&&(i=2))}switch(i){case 0:return n.queries.delete(r),n.onUnlisten(r,!0);case 1:return n.queries.delete(r),n.onUnlisten(r,!1);case 2:return n.onLastRemoteStoreUnlisten(r);default:return}}function Oj(t,e){const n=te(t);let r=!1;for(const i of e){const s=i.query,o=n.queries.get(s);if(o){for(const a of o.j_)a.X_(i)&&(r=!0);o.z_=i}}r&&Ay(n)}function Mj(t,e,n){const r=te(t),i=r.queries.get(e);if(i)for(const s of i.j_)s.onError(n);r.queries.delete(e)}function Ay(t){t.Y_.forEach(e=>{e.next()})}var Om,n0;(n0=Om||(Om={})).ea="default",n0.Cache="cache";class Ry{constructor(e,n,r){this.query=e,this.ta=n,this.na=!1,this.ra=null,this.onlineState="Unknown",this.options=r||{}}X_(e){if(!this.options.includeMetadataChanges){const r=[];for(const i of e.docChanges)i.type!==3&&r.push(i);e=new Ro(e.query,e.docs,e.oldDocs,r,e.mutatedKeys,e.fromCache,e.syncStateChanged,!0,e.hasCachedResults)}let n=!1;return this.na?this.ia(e)&&(this.ta.next(e),n=!0):this.sa(e,this.onlineState)&&(this.oa(e),n=!0),this.ra=e,n}onError(e){this.ta.error(e)}Z_(e){this.onlineState=e;let n=!1;return this.ra&&!this.na&&this.sa(this.ra,e)&&(this.oa(this.ra),n=!0),n}sa(e,n){if(!e.fromCache||!this.J_())return!0;const r=n!=="Offline";return(!this.options._a||!r)&&(!e.docs.isEmpty()||e.hasCachedResults||n==="Offline")}ia(e){if(e.docChanges.length>0)return!0;const n=this.ra&&this.ra.hasPendingWrites!==e.hasPendingWrites;return!(!e.syncStateChanged&&!n)&&this.options.includeMetadataChanges===!0}oa(e){e=Ro.fromInitialDocuments(e.query,e.docs,e.mutatedKeys,e.fromCache,e.hasCachedResults),this.na=!0,this.ta.next(e)}J_(){return this.options.source!==Om.Cache}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Qx{constructor(e){this.key=e}}class Yx{constructor(e){this.key=e}}class Lj{constructor(e,n){this.query=e,this.Ta=n,this.Ea=null,this.hasCachedResults=!1,this.current=!1,this.da=le(),this.mutatedKeys=le(),this.Aa=yx(e),this.Ra=new ho(this.Aa)}get Va(){return this.Ta}ma(e,n){const r=n?n.fa:new e0,i=n?n.Ra:this.Ra;let s=n?n.mutatedKeys:this.mutatedKeys,o=i,a=!1;const u=this.query.limitType==="F"&&i.size===this.query.limit?i.last():null,c=this.query.limitType==="L"&&i.size===this.query.limit?i.first():null;if(e.inorderTraversal((h,p)=>{const m=i.get(h),y=fh(this.query,p)?p:null,T=!!m&&this.mutatedKeys.has(m.key),A=!!y&&(y.hasLocalMutations||this.mutatedKeys.has(y.key)&&y.hasCommittedMutations);let b=!1;m&&y?m.data.isEqual(y.data)?T!==A&&(r.track({type:3,doc:y}),b=!0):this.ga(m,y)||(r.track({type:2,doc:y}),b=!0,(u&&this.Aa(y,u)>0||c&&this.Aa(y,c)<0)&&(a=!0)):!m&&y?(r.track({type:0,doc:y}),b=!0):m&&!y&&(r.track({type:1,doc:m}),b=!0,(u||c)&&(a=!0)),b&&(y?(o=o.add(y),s=A?s.add(h):s.delete(h)):(o=o.delete(h),s=s.delete(h)))}),this.query.limit!==null)for(;o.size>this.query.limit;){const h=this.query.limitType==="F"?o.last():o.first();o=o.delete(h.key),s=s.delete(h.key),r.track({type:1,doc:h})}return{Ra:o,fa:r,ns:a,mutatedKeys:s}}ga(e,n){return e.hasLocalMutations&&n.hasCommittedMutations&&!n.hasLocalMutations}applyChanges(e,n,r,i){const s=this.Ra;this.Ra=e.Ra,this.mutatedKeys=e.mutatedKeys;const o=e.fa.G_();o.sort((h,p)=>function(y,T){const A=b=>{switch(b){case 0:return 1;case 2:case 3:return 2;case 1:return 0;default:return J()}};return A(y)-A(T)}(h.type,p.type)||this.Aa(h.doc,p.doc)),this.pa(r),i=i!=null&&i;const a=n&&!i?this.ya():[],u=this.da.size===0&&this.current&&!i?1:0,c=u!==this.Ea;return this.Ea=u,o.length!==0||c?{snapshot:new Ro(this.query,e.Ra,s,o,e.mutatedKeys,u===0,c,!1,!!r&&r.resumeToken.approximateByteSize()>0),wa:a}:{wa:a}}Z_(e){return this.current&&e==="Offline"?(this.current=!1,this.applyChanges({Ra:this.Ra,fa:new e0,mutatedKeys:this.mutatedKeys,ns:!1},!1)):{wa:[]}}Sa(e){return!this.Ta.has(e)&&!!this.Ra.has(e)&&!this.Ra.get(e).hasLocalMutations}pa(e){e&&(e.addedDocuments.forEach(n=>this.Ta=this.Ta.add(n)),e.modifiedDocuments.forEach(n=>{}),e.removedDocuments.forEach(n=>this.Ta=this.Ta.delete(n)),this.current=e.current)}ya(){if(!this.current)return[];const e=this.da;this.da=le(),this.Ra.forEach(r=>{this.Sa(r.key)&&(this.da=this.da.add(r.key))});const n=[];return e.forEach(r=>{this.da.has(r)||n.push(new Yx(r))}),this.da.forEach(r=>{e.has(r)||n.push(new Qx(r))}),n}ba(e){this.Ta=e.Ts,this.da=le();const n=this.ma(e.documents);return this.applyChanges(n,!0)}Da(){return Ro.fromInitialDocuments(this.query,this.Ra,this.mutatedKeys,this.Ea===0,this.hasCachedResults)}}class jj{constructor(e,n,r){this.query=e,this.targetId=n,this.view=r}}class Fj{constructor(e){this.key=e,this.va=!1}}class Vj{constructor(e,n,r,i,s,o){this.localStore=e,this.remoteStore=n,this.eventManager=r,this.sharedClientState=i,this.currentUser=s,this.maxConcurrentLimboResolutions=o,this.Ca={},this.Fa=new zo(a=>gx(a),hh),this.Ma=new Map,this.xa=new Set,this.Oa=new Qe(K.comparator),this.Na=new Map,this.La=new yy,this.Ba={},this.ka=new Map,this.qa=Ao.kn(),this.onlineState="Unknown",this.Qa=void 0}get isPrimaryClient(){return this.Qa===!0}}async function Uj(t,e,n=!0){const r=nk(t);let i;const s=r.Fa.get(e);return s?(r.sharedClientState.addLocalQueryTarget(s.targetId),i=s.view.Da()):i=await Xx(r,e,n,!0),i}async function Bj(t,e){const n=nk(t);await Xx(n,e,!0,!1)}async function Xx(t,e,n,r){const i=await uj(t.localStore,Kn(e)),s=i.targetId,o=t.sharedClientState.addLocalQueryTarget(s,n);let a;return r&&(a=await zj(t,e,s,o==="current",i.resumeToken)),t.isPrimaryClient&&n&&Wx(t.remoteStore,i),a}async function zj(t,e,n,r,i){t.Ka=(p,m,y)=>async function(A,b,I,S){let k=b.view.ma(I);k.ns&&(k=await YE(A.localStore,b.query,!1).then(({documents:E})=>b.view.ma(E,k)));const M=S&&S.targetChanges.get(b.targetId),P=S&&S.targetMismatches.get(b.targetId)!=null,L=b.view.applyChanges(k,A.isPrimaryClient,M,P);return i0(A,b.targetId,L.wa),L.snapshot}(t,p,m,y);const s=await YE(t.localStore,e,!0),o=new Lj(e,s.Ts),a=o.ma(s.documents),u=tu.createSynthesizedTargetChangeForCurrentChange(n,r&&t.onlineState!=="Offline",i),c=o.applyChanges(a,t.isPrimaryClient,u);i0(t,n,c.wa);const h=new jj(e,n,o);return t.Fa.set(e,h),t.Ma.has(n)?t.Ma.get(n).push(e):t.Ma.set(n,[e]),c.snapshot}async function Wj(t,e,n){const r=te(t),i=r.Fa.get(e),s=r.Ma.get(i.targetId);if(s.length>1)return r.Ma.set(i.targetId,s.filter(o=>!hh(o,e))),void r.Fa.delete(e);r.isPrimaryClient?(r.sharedClientState.removeLocalQueryTarget(i.targetId),r.sharedClientState.isActiveQueryTarget(i.targetId)||await Dm(r.localStore,i.targetId,!1).then(()=>{r.sharedClientState.clearQueryState(i.targetId),n&&wy(r.remoteStore,i.targetId),Mm(r,i.targetId)}).catch(Jl)):(Mm(r,i.targetId),await Dm(r.localStore,i.targetId,!0))}async function $j(t,e){const n=te(t),r=n.Fa.get(e),i=n.Ma.get(r.targetId);n.isPrimaryClient&&i.length===1&&(n.sharedClientState.removeLocalQueryTarget(r.targetId),wy(n.remoteStore,r.targetId))}async function Hj(t,e,n){const r=Jj(t);try{const i=await function(o,a){const u=te(o),c=et.now(),h=a.reduce((y,T)=>y.add(T.key),le());let p,m;return u.persistence.runTransaction("Locally write mutations","readwrite",y=>{let T=Pr(),A=le();return u.cs.getEntries(y,h).next(b=>{T=b,T.forEach((I,S)=>{S.isValidDocument()||(A=A.add(I))})}).next(()=>u.localDocuments.getOverlayedDocuments(y,T)).next(b=>{p=b;const I=[];for(const S of a){const k=fL(S,p.get(S.key).overlayedDocument);k!=null&&I.push(new Di(S.key,k,lx(k.value.mapValue),Dn.exists(!0)))}return u.mutationQueue.addMutationBatch(y,c,I,a)}).next(b=>{m=b;const I=b.applyToLocalDocumentSet(p,A);return u.documentOverlayCache.saveOverlays(y,b.batchId,I)})}).then(()=>({batchId:m.batchId,changes:vx(p)}))}(r.localStore,e);r.sharedClientState.addPendingMutation(i.batchId),function(o,a,u){let c=o.Ba[o.currentUser.toKey()];c||(c=new Qe(he)),c=c.insert(a,u),o.Ba[o.currentUser.toKey()]=c}(r,i.batchId,n),await ru(r,i.changes),await vh(r.remoteStore)}catch(i){const s=Cy(i,"Failed to persist write");n.reject(s)}}async function Jx(t,e){const n=te(t);try{const r=await oj(n.localStore,e);e.targetChanges.forEach((i,s)=>{const o=n.Na.get(s);o&&(ve(i.addedDocuments.size+i.modifiedDocuments.size+i.removedDocuments.size<=1),i.addedDocuments.size>0?o.va=!0:i.modifiedDocuments.size>0?ve(o.va):i.removedDocuments.size>0&&(ve(o.va),o.va=!1))}),await ru(n,r,e)}catch(r){await Jl(r)}}function r0(t,e,n){const r=te(t);if(r.isPrimaryClient&&n===0||!r.isPrimaryClient&&n===1){const i=[];r.Fa.forEach((s,o)=>{const a=o.view.Z_(e);a.snapshot&&i.push(a.snapshot)}),function(o,a){const u=te(o);u.onlineState=a;let c=!1;u.queries.forEach((h,p)=>{for(const m of p.j_)m.Z_(a)&&(c=!0)}),c&&Ay(u)}(r.eventManager,e),i.length&&r.Ca.d_(i),r.onlineState=e,r.isPrimaryClient&&r.sharedClientState.setOnlineState(e)}}async function qj(t,e,n){const r=te(t);r.sharedClientState.updateQueryState(e,"rejected",n);const i=r.Na.get(e),s=i&&i.key;if(s){let o=new Qe(K.comparator);o=o.insert(s,kt.newNoDocument(s,ee.min()));const a=le().add(s),u=new gh(ee.min(),new Map,new Qe(he),o,a);await Jx(r,u),r.Oa=r.Oa.remove(s),r.Na.delete(e),by(r)}else await Dm(r.localStore,e,!1).then(()=>Mm(r,e,n)).catch(Jl)}async function Gj(t,e){const n=te(t),r=e.batch.batchId;try{const i=await sj(n.localStore,e);ek(n,r,null),Zx(n,r),n.sharedClientState.updateMutationState(r,"acknowledged"),await ru(n,i)}catch(i){await Jl(i)}}async function Kj(t,e,n){const r=te(t);try{const i=await function(o,a){const u=te(o);return u.persistence.runTransaction("Reject batch","readwrite-primary",c=>{let h;return u.mutationQueue.lookupMutationBatch(c,a).next(p=>(ve(p!==null),h=p.keys(),u.mutationQueue.removeMutationBatch(c,p))).next(()=>u.mutationQueue.performConsistencyCheck(c)).next(()=>u.documentOverlayCache.removeOverlaysForBatchId(c,h,a)).next(()=>u.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(c,h)).next(()=>u.localDocuments.getDocuments(c,h))})}(r.localStore,e);ek(r,e,n),Zx(r,e),r.sharedClientState.updateMutationState(e,"rejected",n),await ru(r,i)}catch(i){await Jl(i)}}function Zx(t,e){(t.ka.get(e)||[]).forEach(n=>{n.resolve()}),t.ka.delete(e)}function ek(t,e,n){const r=te(t);let i=r.Ba[r.currentUser.toKey()];if(i){const s=i.get(e);s&&(n?s.reject(n):s.resolve(),i=i.remove(e)),r.Ba[r.currentUser.toKey()]=i}}function Mm(t,e,n=null){t.sharedClientState.removeLocalQueryTarget(e);for(const r of t.Ma.get(e))t.Fa.delete(r),n&&t.Ca.$a(r,n);t.Ma.delete(e),t.isPrimaryClient&&t.La.gr(e).forEach(r=>{t.La.containsKey(r)||tk(t,r)})}function tk(t,e){t.xa.delete(e.path.canonicalString());const n=t.Oa.get(e);n!==null&&(wy(t.remoteStore,n),t.Oa=t.Oa.remove(e),t.Na.delete(n),by(t))}function i0(t,e,n){for(const r of n)r instanceof Qx?(t.La.addReference(r.key,e),Qj(t,r)):r instanceof Yx?(G("SyncEngine","Document no longer in limbo: "+r.key),t.La.removeReference(r.key,e),t.La.containsKey(r.key)||tk(t,r.key)):J()}function Qj(t,e){const n=e.key,r=n.path.canonicalString();t.Oa.get(n)||t.xa.has(r)||(G("SyncEngine","New document in limbo: "+n),t.xa.add(r),by(t))}function by(t){for(;t.xa.size>0&&t.Oa.size<t.maxConcurrentLimboResolutions;){const e=t.xa.values().next().value;t.xa.delete(e);const n=new K(be.fromString(e)),r=t.qa.next();t.Na.set(r,new Fj(n)),t.Oa=t.Oa.insert(n,r),Wx(t.remoteStore,new ii(Kn(dh(n.path)),r,"TargetPurposeLimboResolution",ay.oe))}}async function ru(t,e,n){const r=te(t),i=[],s=[],o=[];r.Fa.isEmpty()||(r.Fa.forEach((a,u)=>{o.push(r.Ka(u,e,n).then(c=>{var h;if((c||n)&&r.isPrimaryClient){const p=c?!c.fromCache:(h=n==null?void 0:n.targetChanges.get(u.targetId))===null||h===void 0?void 0:h.current;r.sharedClientState.updateQueryState(u.targetId,p?"current":"not-current")}if(c){i.push(c);const p=vy.Wi(u.targetId,c);s.push(p)}}))}),await Promise.all(o),r.Ca.d_(i),await async function(u,c){const h=te(u);try{await h.persistence.runTransaction("notifyLocalViewChanges","readwrite",p=>V.forEach(c,m=>V.forEach(m.$i,y=>h.persistence.referenceDelegate.addReference(p,m.targetId,y)).next(()=>V.forEach(m.Ui,y=>h.persistence.referenceDelegate.removeReference(p,m.targetId,y)))))}catch(p){if(!Zl(p))throw p;G("LocalStore","Failed to update sequence numbers: "+p)}for(const p of c){const m=p.targetId;if(!p.fromCache){const y=h.os.get(m),T=y.snapshotVersion,A=y.withLastLimboFreeSnapshotVersion(T);h.os=h.os.insert(m,A)}}}(r.localStore,s))}async function Yj(t,e){const n=te(t);if(!n.currentUser.isEqual(e)){G("SyncEngine","User change. New user:",e.toKey());const r=await Vx(n.localStore,e);n.currentUser=e,function(s,o){s.ka.forEach(a=>{a.forEach(u=>{u.reject(new H(F.CANCELLED,o))})}),s.ka.clear()}(n,"'waitForPendingWrites' promise is rejected due to a user change."),n.sharedClientState.handleUserChange(e,r.removedBatchIds,r.addedBatchIds),await ru(n,r.hs)}}function Xj(t,e){const n=te(t),r=n.Na.get(e);if(r&&r.va)return le().add(r.key);{let i=le();const s=n.Ma.get(e);if(!s)return i;for(const o of s){const a=n.Fa.get(o);i=i.unionWith(a.view.Va)}return i}}function nk(t){const e=te(t);return e.remoteStore.remoteSyncer.applyRemoteEvent=Jx.bind(null,e),e.remoteStore.remoteSyncer.getRemoteKeysForTarget=Xj.bind(null,e),e.remoteStore.remoteSyncer.rejectListen=qj.bind(null,e),e.Ca.d_=Oj.bind(null,e.eventManager),e.Ca.$a=Mj.bind(null,e.eventManager),e}function Jj(t){const e=te(t);return e.remoteStore.remoteSyncer.applySuccessfulWrite=Gj.bind(null,e),e.remoteStore.remoteSyncer.rejectFailedWrite=Kj.bind(null,e),e}class _d{constructor(){this.kind="memory",this.synchronizeTabs=!1}async initialize(e){this.serializer=yh(e.databaseInfo.databaseId),this.sharedClientState=this.Wa(e),this.persistence=this.Ga(e),await this.persistence.start(),this.localStore=this.za(e),this.gcScheduler=this.ja(e,this.localStore),this.indexBackfillerScheduler=this.Ha(e,this.localStore)}ja(e,n){return null}Ha(e,n){return null}za(e){return ij(this.persistence,new nj,e.initialUser,this.serializer)}Ga(e){return new ZL(_y.Zr,this.serializer)}Wa(e){return new dj}async terminate(){var e,n;(e=this.gcScheduler)===null||e===void 0||e.stop(),(n=this.indexBackfillerScheduler)===null||n===void 0||n.stop(),this.sharedClientState.shutdown(),await this.persistence.shutdown()}}_d.provider={build:()=>new _d};class Lm{async initialize(e,n){this.localStore||(this.localStore=e.localStore,this.sharedClientState=e.sharedClientState,this.datastore=this.createDatastore(n),this.remoteStore=this.createRemoteStore(n),this.eventManager=this.createEventManager(n),this.syncEngine=this.createSyncEngine(n,!e.synchronizeTabs),this.sharedClientState.onlineStateHandler=r=>r0(this.syncEngine,r,1),this.remoteStore.remoteSyncer.handleCredentialChange=Yj.bind(null,this.syncEngine),await Pj(this.remoteStore,this.syncEngine.isPrimaryClient))}createEventManager(e){return function(){return new Dj}()}createDatastore(e){const n=yh(e.databaseInfo.databaseId),r=function(s){return new mj(s)}(e.databaseInfo);return function(s,o,a,u){return new _j(s,o,a,u)}(e.authCredentials,e.appCheckCredentials,r,n)}createRemoteStore(e){return function(r,i,s,o,a){return new wj(r,i,s,o,a)}(this.localStore,this.datastore,e.asyncQueue,n=>r0(this.syncEngine,n,0),function(){return JE.D()?new JE:new hj}())}createSyncEngine(e,n){return function(i,s,o,a,u,c,h){const p=new Vj(i,s,o,a,u,c);return h&&(p.Qa=!0),p}(this.localStore,this.remoteStore,this.eventManager,this.sharedClientState,e.initialUser,e.maxConcurrentLimboResolutions,n)}async terminate(){var e,n;await async function(i){const s=te(i);G("RemoteStore","RemoteStore shutting down."),s.L_.add(5),await nu(s),s.k_.shutdown(),s.q_.set("Unknown")}(this.remoteStore),(e=this.datastore)===null||e===void 0||e.terminate(),(n=this.eventManager)===null||n===void 0||n.terminate()}}Lm.provider={build:()=>new Lm};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Py{constructor(e){this.observer=e,this.muted=!1}next(e){this.muted||this.observer.next&&this.Ya(this.observer.next,e)}error(e){this.muted||(this.observer.error?this.Ya(this.observer.error,e):br("Uncaught Error in snapshot listener:",e.toString()))}Za(){this.muted=!0}Ya(e,n){setTimeout(()=>{this.muted||e(n)},0)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Zj{constructor(e,n,r,i,s){this.authCredentials=e,this.appCheckCredentials=n,this.asyncQueue=r,this.databaseInfo=i,this.user=Ct.UNAUTHENTICATED,this.clientId=sx.newId(),this.authCredentialListener=()=>Promise.resolve(),this.appCheckCredentialListener=()=>Promise.resolve(),this._uninitializedComponentsProvider=s,this.authCredentials.start(r,async o=>{G("FirestoreClient","Received user=",o.uid),await this.authCredentialListener(o),this.user=o}),this.appCheckCredentials.start(r,o=>(G("FirestoreClient","Received new app check token=",o),this.appCheckCredentialListener(o,this.user)))}get configuration(){return{asyncQueue:this.asyncQueue,databaseInfo:this.databaseInfo,clientId:this.clientId,authCredentials:this.authCredentials,appCheckCredentials:this.appCheckCredentials,initialUser:this.user,maxConcurrentLimboResolutions:100}}setCredentialChangeListener(e){this.authCredentialListener=e}setAppCheckTokenChangeListener(e){this.appCheckCredentialListener=e}terminate(){this.asyncQueue.enterRestrictedMode();const e=new Tr;return this.asyncQueue.enqueueAndForgetEvenWhileRestricted(async()=>{try{this._onlineComponents&&await this._onlineComponents.terminate(),this._offlineComponents&&await this._offlineComponents.terminate(),this.authCredentials.shutdown(),this.appCheckCredentials.shutdown(),e.resolve()}catch(n){const r=Cy(n,"Failed to shutdown persistence");e.reject(r)}}),e.promise}}async function Jf(t,e){t.asyncQueue.verifyOperationInProgress(),G("FirestoreClient","Initializing OfflineComponentProvider");const n=t.configuration;await e.initialize(n);let r=n.initialUser;t.setCredentialChangeListener(async i=>{r.isEqual(i)||(await Vx(e.localStore,i),r=i)}),e.persistence.setDatabaseDeletedListener(()=>t.terminate()),t._offlineComponents=e}async function s0(t,e){t.asyncQueue.verifyOperationInProgress();const n=await eF(t);G("FirestoreClient","Initializing OnlineComponentProvider"),await e.initialize(n,t.configuration),t.setCredentialChangeListener(r=>ZE(e.remoteStore,r)),t.setAppCheckTokenChangeListener((r,i)=>ZE(e.remoteStore,i)),t._onlineComponents=e}async function eF(t){if(!t._offlineComponents)if(t._uninitializedComponentsProvider){G("FirestoreClient","Using user provided OfflineComponentProvider");try{await Jf(t,t._uninitializedComponentsProvider._offline)}catch(e){const n=e;if(!function(i){return i.name==="FirebaseError"?i.code===F.FAILED_PRECONDITION||i.code===F.UNIMPLEMENTED:!(typeof DOMException<"u"&&i instanceof DOMException)||i.code===22||i.code===20||i.code===11}(n))throw n;Io("Error using user provided cache. Falling back to memory cache: "+n),await Jf(t,new _d)}}else G("FirestoreClient","Using default OfflineComponentProvider"),await Jf(t,new _d);return t._offlineComponents}async function rk(t){return t._onlineComponents||(t._uninitializedComponentsProvider?(G("FirestoreClient","Using user provided OnlineComponentProvider"),await s0(t,t._uninitializedComponentsProvider._online)):(G("FirestoreClient","Using default OnlineComponentProvider"),await s0(t,new Lm))),t._onlineComponents}function tF(t){return rk(t).then(e=>e.syncEngine)}async function vd(t){const e=await rk(t),n=e.eventManager;return n.onListen=Uj.bind(null,e.syncEngine),n.onUnlisten=Wj.bind(null,e.syncEngine),n.onFirstRemoteStoreListen=Bj.bind(null,e.syncEngine),n.onLastRemoteStoreUnlisten=$j.bind(null,e.syncEngine),n}function nF(t,e,n={}){const r=new Tr;return t.asyncQueue.enqueueAndForget(async()=>function(s,o,a,u,c){const h=new Py({next:m=>{h.Za(),o.enqueueAndForget(()=>ky(s,p));const y=m.docs.has(a);!y&&m.fromCache?c.reject(new H(F.UNAVAILABLE,"Failed to get document because the client is offline.")):y&&m.fromCache&&u&&u.source==="server"?c.reject(new H(F.UNAVAILABLE,'Failed to get document from server. (However, this document does exist in the local cache. Run again without setting source to "server" to retrieve the cached document.)')):c.resolve(m)},error:m=>c.reject(m)}),p=new Ry(dh(a.path),h,{includeMetadataChanges:!0,_a:!0});return xy(s,p)}(await vd(t),t.asyncQueue,e,n,r)),r.promise}function rF(t,e,n={}){const r=new Tr;return t.asyncQueue.enqueueAndForget(async()=>function(s,o,a,u,c){const h=new Py({next:m=>{h.Za(),o.enqueueAndForget(()=>ky(s,p)),m.fromCache&&u.source==="server"?c.reject(new H(F.UNAVAILABLE,'Failed to get documents from server. (However, these documents may exist in the local cache. Run again without setting source to "server" to retrieve the cached documents.)')):c.resolve(m)},error:m=>c.reject(m)}),p=new Ry(a,h,{includeMetadataChanges:!0,_a:!0});return xy(s,p)}(await vd(t),t.asyncQueue,e,n,r)),r.promise}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ik(t){const e={};return t.timeoutSeconds!==void 0&&(e.timeoutSeconds=t.timeoutSeconds),e}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const o0=new Map;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function sk(t,e,n){if(!n)throw new H(F.INVALID_ARGUMENT,`Function ${t}() cannot be called with an empty ${e}.`)}function iF(t,e,n,r){if(e===!0&&r===!0)throw new H(F.INVALID_ARGUMENT,`${t} and ${n} cannot be used together.`)}function a0(t){if(!K.isDocumentKey(t))throw new H(F.INVALID_ARGUMENT,`Invalid document reference. Document references must have an even number of segments, but ${t} has ${t.length}.`)}function l0(t){if(K.isDocumentKey(t))throw new H(F.INVALID_ARGUMENT,`Invalid collection reference. Collection references must have an odd number of segments, but ${t} has ${t.length}.`)}function wh(t){if(t===void 0)return"undefined";if(t===null)return"null";if(typeof t=="string")return t.length>20&&(t=`${t.substring(0,20)}...`),JSON.stringify(t);if(typeof t=="number"||typeof t=="boolean")return""+t;if(typeof t=="object"){if(t instanceof Array)return"an array";{const e=function(r){return r.constructor?r.constructor.name:null}(t);return e?`a custom ${e} object`:"an object"}}return typeof t=="function"?"a function":J()}function on(t,e){if("_delegate"in t&&(t=t._delegate),!(t instanceof e)){if(e.name===t.constructor.name)throw new H(F.INVALID_ARGUMENT,"Type does not match the expected instance. Did you pass a reference from a different Firestore SDK?");{const n=wh(t);throw new H(F.INVALID_ARGUMENT,`Expected type '${e.name}', but it was: ${n}`)}}return t}function sF(t,e){if(e<=0)throw new H(F.INVALID_ARGUMENT,`Function ${t}() requires a positive number, but it was: ${e}.`)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class u0{constructor(e){var n,r;if(e.host===void 0){if(e.ssl!==void 0)throw new H(F.INVALID_ARGUMENT,"Can't provide ssl option if host option is not set");this.host="firestore.googleapis.com",this.ssl=!0}else this.host=e.host,this.ssl=(n=e.ssl)===null||n===void 0||n;if(this.credentials=e.credentials,this.ignoreUndefinedProperties=!!e.ignoreUndefinedProperties,this.localCache=e.localCache,e.cacheSizeBytes===void 0)this.cacheSizeBytes=41943040;else{if(e.cacheSizeBytes!==-1&&e.cacheSizeBytes<1048576)throw new H(F.INVALID_ARGUMENT,"cacheSizeBytes must be at least 1048576");this.cacheSizeBytes=e.cacheSizeBytes}iF("experimentalForceLongPolling",e.experimentalForceLongPolling,"experimentalAutoDetectLongPolling",e.experimentalAutoDetectLongPolling),this.experimentalForceLongPolling=!!e.experimentalForceLongPolling,this.experimentalForceLongPolling?this.experimentalAutoDetectLongPolling=!1:e.experimentalAutoDetectLongPolling===void 0?this.experimentalAutoDetectLongPolling=!0:this.experimentalAutoDetectLongPolling=!!e.experimentalAutoDetectLongPolling,this.experimentalLongPollingOptions=ik((r=e.experimentalLongPollingOptions)!==null&&r!==void 0?r:{}),function(s){if(s.timeoutSeconds!==void 0){if(isNaN(s.timeoutSeconds))throw new H(F.INVALID_ARGUMENT,`invalid long polling timeout: ${s.timeoutSeconds} (must not be NaN)`);if(s.timeoutSeconds<5)throw new H(F.INVALID_ARGUMENT,`invalid long polling timeout: ${s.timeoutSeconds} (minimum allowed value is 5)`);if(s.timeoutSeconds>30)throw new H(F.INVALID_ARGUMENT,`invalid long polling timeout: ${s.timeoutSeconds} (maximum allowed value is 30)`)}}(this.experimentalLongPollingOptions),this.useFetchStreams=!!e.useFetchStreams}isEqual(e){return this.host===e.host&&this.ssl===e.ssl&&this.credentials===e.credentials&&this.cacheSizeBytes===e.cacheSizeBytes&&this.experimentalForceLongPolling===e.experimentalForceLongPolling&&this.experimentalAutoDetectLongPolling===e.experimentalAutoDetectLongPolling&&function(r,i){return r.timeoutSeconds===i.timeoutSeconds}(this.experimentalLongPollingOptions,e.experimentalLongPollingOptions)&&this.ignoreUndefinedProperties===e.ignoreUndefinedProperties&&this.useFetchStreams===e.useFetchStreams}}class Eh{constructor(e,n,r,i){this._authCredentials=e,this._appCheckCredentials=n,this._databaseId=r,this._app=i,this.type="firestore-lite",this._persistenceKey="(lite)",this._settings=new u0({}),this._settingsFrozen=!1,this._terminateTask="notTerminated"}get app(){if(!this._app)throw new H(F.FAILED_PRECONDITION,"Firestore was not initialized using the Firebase SDK. 'app' is not available");return this._app}get _initialized(){return this._settingsFrozen}get _terminated(){return this._terminateTask!=="notTerminated"}_setSettings(e){if(this._settingsFrozen)throw new H(F.FAILED_PRECONDITION,"Firestore has already been started and its settings can no longer be changed. You can only modify settings before calling any other methods on a Firestore object.");this._settings=new u0(e),e.credentials!==void 0&&(this._authCredentials=function(r){if(!r)return new E2;switch(r.type){case"firstParty":return new C2(r.sessionIndex||"0",r.iamToken||null,r.authTokenFactory||null);case"provider":return r.client;default:throw new H(F.INVALID_ARGUMENT,"makeAuthCredentialsProvider failed due to invalid credential type")}}(e.credentials))}_getSettings(){return this._settings}_freezeSettings(){return this._settingsFrozen=!0,this._settings}_delete(){return this._terminateTask==="notTerminated"&&(this._terminateTask=this._terminate()),this._terminateTask}async _restart(){this._terminateTask==="notTerminated"?await this._terminate():this._terminateTask="notTerminated"}toJSON(){return{app:this._app,databaseId:this._databaseId,settings:this._settings}}_terminate(){return function(n){const r=o0.get(n);r&&(G("ComponentProvider","Removing Datastore"),o0.delete(n),r.terminate())}(this),Promise.resolve()}}function oF(t,e,n,r={}){var i;const s=(t=on(t,Eh))._getSettings(),o=`${e}:${n}`;if(s.host!=="firestore.googleapis.com"&&s.host!==o&&Io("Host has been set in both settings() and connectFirestoreEmulator(), emulator host will be used."),t._setSettings(Object.assign(Object.assign({},s),{host:o,ssl:!1})),r.mockUserToken){let a,u;if(typeof r.mockUserToken=="string")a=r.mockUserToken,u=Ct.MOCK_USER;else{a=aC(r.mockUserToken,(i=t._app)===null||i===void 0?void 0:i.options.projectId);const c=r.mockUserToken.sub||r.mockUserToken.user_id;if(!c)throw new H(F.INVALID_ARGUMENT,"mockUserToken must contain 'sub' or 'user_id' field!");u=new Ct(c)}t._authCredentials=new T2(new ix(a,u))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class jr{constructor(e,n,r){this.converter=n,this._query=r,this.type="query",this.firestore=e}withConverter(e){return new jr(this.firestore,e,this._query)}}class Rt{constructor(e,n,r){this.converter=n,this._key=r,this.type="document",this.firestore=e}get _path(){return this._key.path}get id(){return this._key.path.lastSegment()}get path(){return this._key.path.canonicalString()}get parent(){return new yi(this.firestore,this.converter,this._key.path.popLast())}withConverter(e){return new Rt(this.firestore,e,this._key)}}class yi extends jr{constructor(e,n,r){super(e,n,dh(r)),this._path=r,this.type="collection"}get id(){return this._query.path.lastSegment()}get path(){return this._query.path.canonicalString()}get parent(){const e=this._path.popLast();return e.isEmpty()?null:new Rt(this.firestore,null,new K(e))}withConverter(e){return new yi(this.firestore,e,this._path)}}function Te(t,e,...n){if(t=pe(t),sk("collection","path",e),t instanceof Eh){const r=be.fromString(e,...n);return l0(r),new yi(t,null,r)}{if(!(t instanceof Rt||t instanceof yi))throw new H(F.INVALID_ARGUMENT,"Expected first argument to collection() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const r=t._path.child(be.fromString(e,...n));return l0(r),new yi(t.firestore,null,r)}}function Xe(t,e,...n){if(t=pe(t),arguments.length===1&&(e=sx.newId()),sk("doc","path",e),t instanceof Eh){const r=be.fromString(e,...n);return a0(r),new Rt(t,null,new K(r))}{if(!(t instanceof Rt||t instanceof yi))throw new H(F.INVALID_ARGUMENT,"Expected first argument to collection() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const r=t._path.child(be.fromString(e,...n));return a0(r),new Rt(t.firestore,t instanceof yi?t.converter:null,new K(r))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class c0{constructor(e=Promise.resolve()){this.Pu=[],this.Iu=!1,this.Tu=[],this.Eu=null,this.du=!1,this.Au=!1,this.Ru=[],this.t_=new Bx(this,"async_queue_retry"),this.Vu=()=>{const r=Xf();r&&G("AsyncQueue","Visibility state changed to "+r.visibilityState),this.t_.jo()},this.mu=e;const n=Xf();n&&typeof n.addEventListener=="function"&&n.addEventListener("visibilitychange",this.Vu)}get isShuttingDown(){return this.Iu}enqueueAndForget(e){this.enqueue(e)}enqueueAndForgetEvenWhileRestricted(e){this.fu(),this.gu(e)}enterRestrictedMode(e){if(!this.Iu){this.Iu=!0,this.Au=e||!1;const n=Xf();n&&typeof n.removeEventListener=="function"&&n.removeEventListener("visibilitychange",this.Vu)}}enqueue(e){if(this.fu(),this.Iu)return new Promise(()=>{});const n=new Tr;return this.gu(()=>this.Iu&&this.Au?Promise.resolve():(e().then(n.resolve,n.reject),n.promise)).then(()=>n.promise)}enqueueRetryable(e){this.enqueueAndForget(()=>(this.Pu.push(e),this.pu()))}async pu(){if(this.Pu.length!==0){try{await this.Pu[0](),this.Pu.shift(),this.t_.reset()}catch(e){if(!Zl(e))throw e;G("AsyncQueue","Operation failed with retryable error: "+e)}this.Pu.length>0&&this.t_.Go(()=>this.pu())}}gu(e){const n=this.mu.then(()=>(this.du=!0,e().catch(r=>{this.Eu=r,this.du=!1;const i=function(o){let a=o.message||"";return o.stack&&(a=o.stack.includes(o.message)?o.stack:o.message+`
`+o.stack),a}(r);throw br("INTERNAL UNHANDLED ERROR: ",i),r}).then(r=>(this.du=!1,r))));return this.mu=n,n}enqueueAfterDelay(e,n,r){this.fu(),this.Ru.indexOf(e)>-1&&(n=0);const i=Iy.createAndSchedule(this,e,n,r,s=>this.yu(s));return this.Tu.push(i),i}fu(){this.Eu&&J()}verifyOperationInProgress(){}async wu(){let e;do e=this.mu,await e;while(e!==this.mu)}Su(e){for(const n of this.Tu)if(n.timerId===e)return!0;return!1}bu(e){return this.wu().then(()=>{this.Tu.sort((n,r)=>n.targetTimeMs-r.targetTimeMs);for(const n of this.Tu)if(n.skipDelay(),e!=="all"&&n.timerId===e)break;return this.wu()})}Du(e){this.Ru.push(e)}yu(e){const n=this.Tu.indexOf(e);this.Tu.splice(n,1)}}function d0(t){return function(n,r){if(typeof n!="object"||n===null)return!1;const i=n;for(const s of r)if(s in i&&typeof i[s]=="function")return!0;return!1}(t,["next","error","complete"])}class Ii extends Eh{constructor(e,n,r,i){super(e,n,r,i),this.type="firestore",this._queue=new c0,this._persistenceKey=(i==null?void 0:i.name)||"[DEFAULT]"}async _terminate(){if(this._firestoreClient){const e=this._firestoreClient.terminate();this._queue=new c0(e),this._firestoreClient=void 0,await e}}}function aF(t,e){const n=typeof t=="object"?t:oh(),r=typeof t=="string"?t:"(default)",i=Is(n,"firestore").getImmediate({identifier:r});if(!i._initialized){const s=iC("firestore");s&&oF(i,...s)}return i}function Th(t){if(t._terminated)throw new H(F.FAILED_PRECONDITION,"The client has already been terminated.");return t._firestoreClient||lF(t),t._firestoreClient}function lF(t){var e,n,r;const i=t._freezeSettings(),s=function(a,u,c,h){return new F2(a,u,c,h.host,h.ssl,h.experimentalForceLongPolling,h.experimentalAutoDetectLongPolling,ik(h.experimentalLongPollingOptions),h.useFetchStreams)}(t._databaseId,((e=t._app)===null||e===void 0?void 0:e.options.appId)||"",t._persistenceKey,i);t._componentsProvider||!((n=i.localCache)===null||n===void 0)&&n._offlineComponentProvider&&(!((r=i.localCache)===null||r===void 0)&&r._onlineComponentProvider)&&(t._componentsProvider={_offline:i.localCache._offlineComponentProvider,_online:i.localCache._onlineComponentProvider}),t._firestoreClient=new Zj(t._authCredentials,t._appCheckCredentials,t._queue,s,t._componentsProvider&&function(a){const u=a==null?void 0:a._online.build();return{_offline:a==null?void 0:a._offline.build(u),_online:u}}(t._componentsProvider))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class bo{constructor(e){this._byteString=e}static fromBase64String(e){try{return new bo(yt.fromBase64String(e))}catch(n){throw new H(F.INVALID_ARGUMENT,"Failed to construct data from Base64 string: "+n)}}static fromUint8Array(e){return new bo(yt.fromUint8Array(e))}toBase64(){return this._byteString.toBase64()}toUint8Array(){return this._byteString.toUint8Array()}toString(){return"Bytes(base64: "+this.toBase64()+")"}isEqual(e){return this._byteString.isEqual(e._byteString)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Sh{constructor(...e){for(let n=0;n<e.length;++n)if(e[n].length===0)throw new H(F.INVALID_ARGUMENT,"Invalid field name at argument $(i + 1). Field names must not be empty.");this._internalPath=new ht(e)}isEqual(e){return this._internalPath.isEqual(e._internalPath)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ih{constructor(e){this._methodName=e}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ny{constructor(e,n){if(!isFinite(e)||e<-90||e>90)throw new H(F.INVALID_ARGUMENT,"Latitude must be a number between -90 and 90, but was: "+e);if(!isFinite(n)||n<-180||n>180)throw new H(F.INVALID_ARGUMENT,"Longitude must be a number between -180 and 180, but was: "+n);this._lat=e,this._long=n}get latitude(){return this._lat}get longitude(){return this._long}isEqual(e){return this._lat===e._lat&&this._long===e._long}toJSON(){return{latitude:this._lat,longitude:this._long}}_compareTo(e){return he(this._lat,e._lat)||he(this._long,e._long)}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Dy{constructor(e){this._values=(e||[]).map(n=>n)}toArray(){return this._values.map(e=>e)}isEqual(e){return function(r,i){if(r.length!==i.length)return!1;for(let s=0;s<r.length;++s)if(r[s]!==i[s])return!1;return!0}(this._values,e._values)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const uF=/^__.*__$/;class cF{constructor(e,n,r){this.data=e,this.fieldMask=n,this.fieldTransforms=r}toMutation(e,n){return this.fieldMask!==null?new Di(e,this.data,this.fieldMask,n,this.fieldTransforms):new eu(e,this.data,n,this.fieldTransforms)}}class ok{constructor(e,n,r){this.data=e,this.fieldMask=n,this.fieldTransforms=r}toMutation(e,n){return new Di(e,this.data,this.fieldMask,n,this.fieldTransforms)}}function ak(t){switch(t){case 0:case 2:case 1:return!0;case 3:case 4:return!1;default:throw J()}}class Oy{constructor(e,n,r,i,s,o){this.settings=e,this.databaseId=n,this.serializer=r,this.ignoreUndefinedProperties=i,s===void 0&&this.vu(),this.fieldTransforms=s||[],this.fieldMask=o||[]}get path(){return this.settings.path}get Cu(){return this.settings.Cu}Fu(e){return new Oy(Object.assign(Object.assign({},this.settings),e),this.databaseId,this.serializer,this.ignoreUndefinedProperties,this.fieldTransforms,this.fieldMask)}Mu(e){var n;const r=(n=this.path)===null||n===void 0?void 0:n.child(e),i=this.Fu({path:r,xu:!1});return i.Ou(e),i}Nu(e){var n;const r=(n=this.path)===null||n===void 0?void 0:n.child(e),i=this.Fu({path:r,xu:!1});return i.vu(),i}Lu(e){return this.Fu({path:void 0,xu:!0})}Bu(e){return wd(e,this.settings.methodName,this.settings.ku||!1,this.path,this.settings.qu)}contains(e){return this.fieldMask.find(n=>e.isPrefixOf(n))!==void 0||this.fieldTransforms.find(n=>e.isPrefixOf(n.field))!==void 0}vu(){if(this.path)for(let e=0;e<this.path.length;e++)this.Ou(this.path.get(e))}Ou(e){if(e.length===0)throw this.Bu("Document fields must not be empty");if(ak(this.Cu)&&uF.test(e))throw this.Bu('Document fields cannot begin and end with "__"')}}class dF{constructor(e,n,r){this.databaseId=e,this.ignoreUndefinedProperties=n,this.serializer=r||yh(e)}Qu(e,n,r,i=!1){return new Oy({Cu:e,methodName:n,qu:r,path:ht.emptyPath(),xu:!1,ku:i},this.databaseId,this.serializer,this.ignoreUndefinedProperties)}}function Ch(t){const e=t._freezeSettings(),n=yh(t._databaseId);return new dF(t._databaseId,!!e.ignoreUndefinedProperties,n)}function lk(t,e,n,r,i,s={}){const o=t.Qu(s.merge||s.mergeFields?2:0,e,n,i);Ly("Data must be an object, but it was:",o,r);const a=uk(r,o);let u,c;if(s.merge)u=new rn(o.fieldMask),c=o.fieldTransforms;else if(s.mergeFields){const h=[];for(const p of s.mergeFields){const m=jm(e,p,n);if(!o.contains(m))throw new H(F.INVALID_ARGUMENT,`Field '${m}' is specified in your field mask but missing from your input data.`);dk(h,m)||h.push(m)}u=new rn(h),c=o.fieldTransforms.filter(p=>u.covers(p.field))}else u=null,c=o.fieldTransforms;return new cF(new Bt(a),u,c)}class xh extends Ih{_toFieldTransform(e){if(e.Cu!==2)throw e.Cu===1?e.Bu(`${this._methodName}() can only appear at the top level of your update data`):e.Bu(`${this._methodName}() cannot be used with set() unless you pass {merge:true}`);return e.fieldMask.push(e.path),null}isEqual(e){return e instanceof xh}}class My extends Ih{_toFieldTransform(e){return new uL(e.path,new Al)}isEqual(e){return e instanceof My}}function hF(t,e,n,r){const i=t.Qu(1,e,n);Ly("Data must be an object, but it was:",i,r);const s=[],o=Bt.empty();ks(r,(u,c)=>{const h=jy(e,u,n);c=pe(c);const p=i.Nu(h);if(c instanceof xh)s.push(h);else{const m=iu(c,p);m!=null&&(s.push(h),o.set(h,m))}});const a=new rn(s);return new ok(o,a,i.fieldTransforms)}function fF(t,e,n,r,i,s){const o=t.Qu(1,e,n),a=[jm(e,r,n)],u=[i];if(s.length%2!=0)throw new H(F.INVALID_ARGUMENT,`Function ${e}() needs to be called with an even number of arguments that alternate between field names and values.`);for(let m=0;m<s.length;m+=2)a.push(jm(e,s[m])),u.push(s[m+1]);const c=[],h=Bt.empty();for(let m=a.length-1;m>=0;--m)if(!dk(c,a[m])){const y=a[m];let T=u[m];T=pe(T);const A=o.Nu(y);if(T instanceof xh)c.push(y);else{const b=iu(T,A);b!=null&&(c.push(y),h.set(y,b))}}const p=new rn(c);return new ok(h,p,o.fieldTransforms)}function pF(t,e,n,r=!1){return iu(n,t.Qu(r?4:3,e))}function iu(t,e){if(ck(t=pe(t)))return Ly("Unsupported field value:",e,t),uk(t,e);if(t instanceof Ih)return function(r,i){if(!ak(i.Cu))throw i.Bu(`${r._methodName}() can only be used with update() and set()`);if(!i.path)throw i.Bu(`${r._methodName}() is not currently supported inside arrays`);const s=r._toFieldTransform(i);s&&i.fieldTransforms.push(s)}(t,e),null;if(t===void 0&&e.ignoreUndefinedProperties)return null;if(e.path&&e.fieldMask.push(e.path),t instanceof Array){if(e.settings.xu&&e.Cu!==4)throw e.Bu("Nested arrays are not supported");return function(r,i){const s=[];let o=0;for(const a of r){let u=iu(a,i.Lu(o));u==null&&(u={nullValue:"NULL_VALUE"}),s.push(u),o++}return{arrayValue:{values:s}}}(t,e)}return function(r,i){if((r=pe(r))===null)return{nullValue:"NULL_VALUE"};if(typeof r=="number")return oL(i.serializer,r);if(typeof r=="boolean")return{booleanValue:r};if(typeof r=="string")return{stringValue:r};if(r instanceof Date){const s=et.fromDate(r);return{timestampValue:gd(i.serializer,s)}}if(r instanceof et){const s=new et(r.seconds,1e3*Math.floor(r.nanoseconds/1e3));return{timestampValue:gd(i.serializer,s)}}if(r instanceof Ny)return{geoPointValue:{latitude:r.latitude,longitude:r.longitude}};if(r instanceof bo)return{bytesValue:Nx(i.serializer,r._byteString)};if(r instanceof Rt){const s=i.databaseId,o=r.firestore._databaseId;if(!o.isEqual(s))throw i.Bu(`Document reference is for database ${o.projectId}/${o.database} but should be for database ${s.projectId}/${s.database}`);return{referenceValue:gy(r.firestore._databaseId||i.databaseId,r._key.path)}}if(r instanceof Dy)return function(o,a){return{mapValue:{fields:{__type__:{stringValue:"__vector__"},value:{arrayValue:{values:o.toArray().map(u=>{if(typeof u!="number")throw a.Bu("VectorValues must only contain numeric values.");return fy(a.serializer,u)})}}}}}}(r,i);throw i.Bu(`Unsupported field value: ${wh(r)}`)}(t,e)}function uk(t,e){const n={};return ox(t)?e.path&&e.path.length>0&&e.fieldMask.push(e.path):ks(t,(r,i)=>{const s=iu(i,e.Mu(r));s!=null&&(n[r]=s)}),{mapValue:{fields:n}}}function ck(t){return!(typeof t!="object"||t===null||t instanceof Array||t instanceof Date||t instanceof et||t instanceof Ny||t instanceof bo||t instanceof Rt||t instanceof Ih||t instanceof Dy)}function Ly(t,e,n){if(!ck(n)||!function(i){return typeof i=="object"&&i!==null&&(Object.getPrototypeOf(i)===Object.prototype||Object.getPrototypeOf(i)===null)}(n)){const r=wh(n);throw r==="an object"?e.Bu(t+" a custom object"):e.Bu(t+" "+r)}}function jm(t,e,n){if((e=pe(e))instanceof Sh)return e._internalPath;if(typeof e=="string")return jy(t,e);throw wd("Field path arguments must be of type string or ",t,!1,void 0,n)}const mF=new RegExp("[~\\*/\\[\\]]");function jy(t,e,n){if(e.search(mF)>=0)throw wd(`Invalid field path (${e}). Paths must not contain '~', '*', '/', '[', or ']'`,t,!1,void 0,n);try{return new Sh(...e.split("."))._internalPath}catch{throw wd(`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`,t,!1,void 0,n)}}function wd(t,e,n,r,i){const s=r&&!r.isEmpty(),o=i!==void 0;let a=`Function ${e}() called with invalid data`;n&&(a+=" (via `toFirestore()`)"),a+=". ";let u="";return(s||o)&&(u+=" (found",s&&(u+=` in field ${r}`),o&&(u+=` in document ${i}`),u+=")"),new H(F.INVALID_ARGUMENT,a+t+u)}function dk(t,e){return t.some(n=>n.isEqual(e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class hk{constructor(e,n,r,i,s){this._firestore=e,this._userDataWriter=n,this._key=r,this._document=i,this._converter=s}get id(){return this._key.path.lastSegment()}get ref(){return new Rt(this._firestore,this._converter,this._key)}exists(){return this._document!==null}data(){if(this._document){if(this._converter){const e=new gF(this._firestore,this._userDataWriter,this._key,this._document,null);return this._converter.fromFirestore(e)}return this._userDataWriter.convertValue(this._document.data.value)}}get(e){if(this._document){const n=this._document.data.field(kh("DocumentSnapshot.get",e));if(n!==null)return this._userDataWriter.convertValue(n)}}}class gF extends hk{data(){return super.data()}}function kh(t,e){return typeof e=="string"?jy(t,e):e instanceof Sh?e._internalPath:e._delegate._internalPath}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function fk(t){if(t.limitType==="L"&&t.explicitOrderBy.length===0)throw new H(F.UNIMPLEMENTED,"limitToLast() queries require specifying at least one orderBy() clause")}class Fy{}let Vy=class extends Fy{};function He(t,e,...n){let r=[];e instanceof Fy&&r.push(e),r=r.concat(n),function(s){const o=s.filter(u=>u instanceof Uy).length,a=s.filter(u=>u instanceof Ah).length;if(o>1||o>0&&a>0)throw new H(F.INVALID_ARGUMENT,"InvalidQuery. When using composite filters, you cannot use more than one filter at the top level. Consider nesting the multiple filters within an `and(...)` statement. For example: change `query(query, where(...), or(...))` to `query(query, and(where(...), or(...)))`.")}(r);for(const i of r)t=i._apply(t);return t}class Ah extends Vy{constructor(e,n,r){super(),this._field=e,this._op=n,this._value=r,this.type="where"}static _create(e,n,r){return new Ah(e,n,r)}_apply(e){const n=this._parse(e);return pk(e._query,n),new jr(e.firestore,e.converter,Am(e._query,n))}_parse(e){const n=Ch(e.firestore);return function(s,o,a,u,c,h,p){let m;if(c.isKeyField()){if(h==="array-contains"||h==="array-contains-any")throw new H(F.INVALID_ARGUMENT,`Invalid Query. You can't perform '${h}' queries on documentId().`);if(h==="in"||h==="not-in"){f0(p,h);const y=[];for(const T of p)y.push(h0(u,s,T));m={arrayValue:{values:y}}}else m=h0(u,s,p)}else h!=="in"&&h!=="not-in"&&h!=="array-contains-any"||f0(p,h),m=pF(a,o,p,h==="in"||h==="not-in");return Ge.create(c,h,m)}(e._query,"where",n,e.firestore._databaseId,this._field,this._op,this._value)}}function De(t,e,n){const r=e,i=kh("where",t);return Ah._create(i,r,n)}class Uy extends Fy{constructor(e,n){super(),this.type=e,this._queryConstraints=n}static _create(e,n){return new Uy(e,n)}_parse(e){const n=this._queryConstraints.map(r=>r._parse(e)).filter(r=>r.getFilters().length>0);return n.length===1?n[0]:Fn.create(n,this._getOperator())}_apply(e){const n=this._parse(e);return n.getFilters().length===0?e:(function(i,s){let o=i;const a=s.getFlattenedFilters();for(const u of a)pk(o,u),o=Am(o,u)}(e._query,n),new jr(e.firestore,e.converter,Am(e._query,n)))}_getQueryConstraints(){return this._queryConstraints}_getOperator(){return this.type==="and"?"and":"or"}}class By extends Vy{constructor(e,n){super(),this._field=e,this._direction=n,this.type="orderBy"}static _create(e,n){return new By(e,n)}_apply(e){const n=function(i,s,o){if(i.startAt!==null)throw new H(F.INVALID_ARGUMENT,"Invalid query. You must not call startAt() or startAfter() before calling orderBy().");if(i.endAt!==null)throw new H(F.INVALID_ARGUMENT,"Invalid query. You must not call endAt() or endBefore() before calling orderBy().");return new kl(s,o)}(e._query,this._field,this._direction);return new jr(e.firestore,e.converter,function(i,s){const o=i.explicitOrderBy.concat([s]);return new Bo(i.path,i.collectionGroup,o,i.filters.slice(),i.limit,i.limitType,i.startAt,i.endAt)}(e._query,n))}}function si(t,e="asc"){const n=e,r=kh("orderBy",t);return By._create(r,n)}class zy extends Vy{constructor(e,n,r){super(),this.type=e,this._limit=n,this._limitType=r}static _create(e,n,r){return new zy(e,n,r)}_apply(e){return new jr(e.firestore,e.converter,pd(e._query,this._limit,this._limitType))}}function ma(t){return sF("limit",t),zy._create("limit",t,"F")}function h0(t,e,n){if(typeof(n=pe(n))=="string"){if(n==="")throw new H(F.INVALID_ARGUMENT,"Invalid query. When querying with documentId(), you must provide a valid document ID, but it was an empty string.");if(!mx(e)&&n.indexOf("/")!==-1)throw new H(F.INVALID_ARGUMENT,`Invalid query. When querying a collection by documentId(), you must provide a plain document ID, but '${n}' contains a '/' character.`);const r=e.path.child(be.fromString(n));if(!K.isDocumentKey(r))throw new H(F.INVALID_ARGUMENT,`Invalid query. When querying a collection group by documentId(), the value provided must result in a valid document path, but '${r}' is not because it has an odd number of segments (${r.length}).`);return DE(t,new K(r))}if(n instanceof Rt)return DE(t,n._key);throw new H(F.INVALID_ARGUMENT,`Invalid query. When querying with documentId(), you must provide a valid string or a DocumentReference, but it was: ${wh(n)}.`)}function f0(t,e){if(!Array.isArray(t)||t.length===0)throw new H(F.INVALID_ARGUMENT,`Invalid Query. A non-empty array is required for '${e.toString()}' filters.`)}function pk(t,e){const n=function(i,s){for(const o of i)for(const a of o.getFlattenedFilters())if(s.indexOf(a.op)>=0)return a.op;return null}(t.filters,function(i){switch(i){case"!=":return["!=","not-in"];case"array-contains-any":case"in":return["not-in"];case"not-in":return["array-contains-any","in","not-in","!="];default:return[]}}(e.op));if(n!==null)throw n===e.op?new H(F.INVALID_ARGUMENT,`Invalid query. You cannot use more than one '${e.op.toString()}' filter.`):new H(F.INVALID_ARGUMENT,`Invalid query. You cannot use '${e.op.toString()}' filters with '${n.toString()}' filters.`)}class yF{convertValue(e,n="none"){switch(ps(e)){case 0:return null;case 1:return e.booleanValue;case 2:return ze(e.integerValue||e.doubleValue);case 3:return this.convertTimestamp(e.timestampValue);case 4:return this.convertServerTimestamp(e,n);case 5:return e.stringValue;case 6:return this.convertBytes(fs(e.bytesValue));case 7:return this.convertReference(e.referenceValue);case 8:return this.convertGeoPoint(e.geoPointValue);case 9:return this.convertArray(e.arrayValue,n);case 11:return this.convertObject(e.mapValue,n);case 10:return this.convertVectorValue(e.mapValue);default:throw J()}}convertObject(e,n){return this.convertObjectMap(e.fields,n)}convertObjectMap(e,n="none"){const r={};return ks(e,(i,s)=>{r[i]=this.convertValue(s,n)}),r}convertVectorValue(e){var n,r,i;const s=(i=(r=(n=e.fields)===null||n===void 0?void 0:n.value.arrayValue)===null||r===void 0?void 0:r.values)===null||i===void 0?void 0:i.map(o=>ze(o.doubleValue));return new Dy(s)}convertGeoPoint(e){return new Ny(ze(e.latitude),ze(e.longitude))}convertArray(e,n){return(e.values||[]).map(r=>this.convertValue(r,n))}convertServerTimestamp(e,n){switch(n){case"previous":const r=uy(e);return r==null?null:this.convertValue(r,n);case"estimate":return this.convertTimestamp(Il(e));default:return null}}convertTimestamp(e){const n=Ti(e);return new et(n.seconds,n.nanos)}convertDocumentKey(e,n){const r=be.fromString(e);ve(Fx(r));const i=new Cl(r.get(1),r.get(3)),s=new K(r.popFirst(5));return i.isEqual(n)||br(`Document ${s} contains a document reference within a different database (${i.projectId}/${i.database}) which is not supported. It will be treated as a reference in the current database (${n.projectId}/${n.database}) instead.`),s}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function mk(t,e,n){let r;return r=t?t.toFirestore(e):e,r}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ma{constructor(e,n){this.hasPendingWrites=e,this.fromCache=n}isEqual(e){return this.hasPendingWrites===e.hasPendingWrites&&this.fromCache===e.fromCache}}class gk extends hk{constructor(e,n,r,i,s,o){super(e,n,r,i,o),this._firestore=e,this._firestoreImpl=e,this.metadata=s}exists(){return super.exists()}data(e={}){if(this._document){if(this._converter){const n=new Ac(this._firestore,this._userDataWriter,this._key,this._document,this.metadata,null);return this._converter.fromFirestore(n,e)}return this._userDataWriter.convertValue(this._document.data.value,e.serverTimestamps)}}get(e,n={}){if(this._document){const r=this._document.data.field(kh("DocumentSnapshot.get",e));if(r!==null)return this._userDataWriter.convertValue(r,n.serverTimestamps)}}}class Ac extends gk{data(e={}){return super.data(e)}}class yk{constructor(e,n,r,i){this._firestore=e,this._userDataWriter=n,this._snapshot=i,this.metadata=new Ma(i.hasPendingWrites,i.fromCache),this.query=r}get docs(){const e=[];return this.forEach(n=>e.push(n)),e}get size(){return this._snapshot.docs.size}get empty(){return this.size===0}forEach(e,n){this._snapshot.docs.forEach(r=>{e.call(n,new Ac(this._firestore,this._userDataWriter,r.key,r,new Ma(this._snapshot.mutatedKeys.has(r.key),this._snapshot.fromCache),this.query.converter))})}docChanges(e={}){const n=!!e.includeMetadataChanges;if(n&&this._snapshot.excludesMetadataChanges)throw new H(F.INVALID_ARGUMENT,"To include metadata changes with your document changes, you must also pass { includeMetadataChanges:true } to onSnapshot().");return this._cachedChanges&&this._cachedChangesIncludeMetadataChanges===n||(this._cachedChanges=function(i,s){if(i._snapshot.oldDocs.isEmpty()){let o=0;return i._snapshot.docChanges.map(a=>{const u=new Ac(i._firestore,i._userDataWriter,a.doc.key,a.doc,new Ma(i._snapshot.mutatedKeys.has(a.doc.key),i._snapshot.fromCache),i.query.converter);return a.doc,{type:"added",doc:u,oldIndex:-1,newIndex:o++}})}{let o=i._snapshot.oldDocs;return i._snapshot.docChanges.filter(a=>s||a.type!==3).map(a=>{const u=new Ac(i._firestore,i._userDataWriter,a.doc.key,a.doc,new Ma(i._snapshot.mutatedKeys.has(a.doc.key),i._snapshot.fromCache),i.query.converter);let c=-1,h=-1;return a.type!==0&&(c=o.indexOf(a.doc.key),o=o.delete(a.doc.key)),a.type!==1&&(o=o.add(a.doc),h=o.indexOf(a.doc.key)),{type:_F(a.type),doc:u,oldIndex:c,newIndex:h}})}}(this,n),this._cachedChangesIncludeMetadataChanges=n),this._cachedChanges}}function _F(t){switch(t){case 0:return"added";case 2:case 3:return"modified";case 1:return"removed";default:return J()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Rh(t){t=on(t,Rt);const e=on(t.firestore,Ii);return nF(Th(e),t._key).then(n=>_k(e,t,n))}class Wy extends yF{constructor(e){super(),this.firestore=e}convertBytes(e){return new bo(e)}convertReference(e){const n=this.convertDocumentKey(e,this.firestore._databaseId);return new Rt(this.firestore,null,n)}}function pn(t){t=on(t,jr);const e=on(t.firestore,Ii),n=Th(e),r=new Wy(e);return fk(t._query),rF(n,t._query).then(i=>new yk(e,r,t,i))}function bh(t,e,n){t=on(t,Rt);const r=on(t.firestore,Ii),i=mk(t.converter,e);return $y(r,[lk(Ch(r),"setDoc",t._key,i,t.converter!==null,n).toMutation(t._key,Dn.none())])}function Yn(t,e,n,...r){t=on(t,Rt);const i=on(t.firestore,Ii),s=Ch(i);let o;return o=typeof(e=pe(e))=="string"||e instanceof Sh?fF(s,"updateDoc",t._key,e,n,r):hF(s,"updateDoc",t._key,e),$y(i,[o.toMutation(t._key,Dn.exists(!0))])}function Ed(t,e){const n=on(t.firestore,Ii),r=Xe(t),i=mk(t.converter,e);return $y(n,[lk(Ch(t.firestore),"addDoc",r._key,i,t.converter!==null,{}).toMutation(r._key,Dn.exists(!1))]).then(()=>r)}function en(t,...e){var n,r,i;t=pe(t);let s={includeMetadataChanges:!1,source:"default"},o=0;typeof e[o]!="object"||d0(e[o])||(s=e[o],o++);const a={includeMetadataChanges:s.includeMetadataChanges,source:s.source};if(d0(e[o])){const p=e[o];e[o]=(n=p.next)===null||n===void 0?void 0:n.bind(p),e[o+1]=(r=p.error)===null||r===void 0?void 0:r.bind(p),e[o+2]=(i=p.complete)===null||i===void 0?void 0:i.bind(p)}let u,c,h;if(t instanceof Rt)c=on(t.firestore,Ii),h=dh(t._key.path),u={next:p=>{e[o]&&e[o](_k(c,t,p))},error:e[o+1],complete:e[o+2]};else{const p=on(t,jr);c=on(p.firestore,Ii),h=p._query;const m=new Wy(c);u={next:y=>{e[o]&&e[o](new yk(c,m,p,y))},error:e[o+1],complete:e[o+2]},fk(t._query)}return function(m,y,T,A){const b=new Py(A),I=new Ry(y,b,T);return m.asyncQueue.enqueueAndForget(async()=>xy(await vd(m),I)),()=>{b.Za(),m.asyncQueue.enqueueAndForget(async()=>ky(await vd(m),I))}}(Th(c),h,a,u)}function $y(t,e){return function(r,i){const s=new Tr;return r.asyncQueue.enqueueAndForget(async()=>Hj(await tF(r),i,s)),s.promise}(Th(t),e)}function _k(t,e,n){const r=n.docs.get(e._key),i=new Wy(t);return new gk(t,i,e._key,r,new Ma(n.hasPendingWrites,n.fromCache),e.converter)}function gn(){return new My("serverTimestamp")}(function(e,n=!0){(function(i){Uo=i})(Cs),Ln(new wn("firestore",(r,{instanceIdentifier:i,options:s})=>{const o=r.getProvider("app").getImmediate(),a=new Ii(new S2(r.getProvider("auth-internal")),new k2(r.getProvider("app-check-internal")),function(c,h){if(!Object.prototype.hasOwnProperty.apply(c.options,["projectId"]))throw new H(F.INVALID_ARGUMENT,'"projectId" not provided in firebase.initializeApp.');return new Cl(c.options.projectId,h)}(o,i),o);return s=Object.assign({useFetchStreams:n},s),a._setSettings(s),a},"PUBLIC").setMultipleInstances(!0)),Qt(AE,"4.7.3",e),Qt(AE,"4.7.3","esm2017")})();var vF="firebase",wF="10.14.1";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */Qt(vF,wF,"app");var p0={};const m0="@firebase/database",g0="1.0.8";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let vk="";function EF(t){vk=t}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class TF{constructor(e){this.domStorage_=e,this.prefix_="firebase:"}set(e,n){n==null?this.domStorage_.removeItem(this.prefixedName_(e)):this.domStorage_.setItem(this.prefixedName_(e),at(n))}get(e){const n=this.domStorage_.getItem(this.prefixedName_(e));return n==null?null:wl(n)}remove(e){this.domStorage_.removeItem(this.prefixedName_(e))}prefixedName_(e){return this.prefix_+e}toString(){return this.domStorage_.toString()}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class SF{constructor(){this.cache_={},this.isInMemoryStorage=!0}set(e,n){n==null?delete this.cache_[e]:this.cache_[e]=n}get(e){return tr(this.cache_,e)?this.cache_[e]:null}remove(e){delete this.cache_[e]}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const wk=function(t){try{if(typeof window<"u"&&typeof window[t]<"u"){const e=window[t];return e.setItem("firebase:sentinel","cache"),e.removeItem("firebase:sentinel"),new TF(e)}}catch{}return new SF},Yi=wk("localStorage"),IF=wk("sessionStorage");/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const fo=new ih("@firebase/database"),CF=function(){let t=1;return function(){return t++}}(),Ek=function(t){const e=QN(t),n=new HN;n.update(e);const r=n.digest();return Gg.encodeByteArray(r)},su=function(...t){let e="";for(let n=0;n<t.length;n++){const r=t[n];Array.isArray(r)||r&&typeof r=="object"&&typeof r.length=="number"?e+=su.apply(null,r):typeof r=="object"?e+=at(r):e+=r,e+=" "}return e};let Ya=null,y0=!0;const xF=function(t,e){B(!0,"Can't turn on custom loggers persistently."),fo.logLevel=ae.VERBOSE,Ya=fo.log.bind(fo)},At=function(...t){if(y0===!0&&(y0=!1,Ya===null&&IF.get("logging_enabled")===!0&&xF()),Ya){const e=su.apply(null,t);Ya(e)}},ou=function(t){return function(...e){At(t,...e)}},Fm=function(...t){const e="FIREBASE INTERNAL ERROR: "+su(...t);fo.error(e)},Nr=function(...t){const e=`FIREBASE FATAL ERROR: ${su(...t)}`;throw fo.error(e),new Error(e)},Yt=function(...t){const e="FIREBASE WARNING: "+su(...t);fo.warn(e)},kF=function(){typeof window<"u"&&window.location&&window.location.protocol&&window.location.protocol.indexOf("https:")!==-1&&Yt("Insecure Firebase access from a secure page. Please use https in calls to new Firebase().")},Hy=function(t){return typeof t=="number"&&(t!==t||t===Number.POSITIVE_INFINITY||t===Number.NEGATIVE_INFINITY)},AF=function(t){if(document.readyState==="complete")t();else{let e=!1;const n=function(){if(!document.body){setTimeout(n,Math.floor(10));return}e||(e=!0,t())};document.addEventListener?(document.addEventListener("DOMContentLoaded",n,!1),window.addEventListener("load",n,!1)):document.attachEvent&&(document.attachEvent("onreadystatechange",()=>{document.readyState==="complete"&&n()}),window.attachEvent("onload",n))}},ms="[MIN_NAME]",Ci="[MAX_NAME]",$o=function(t,e){if(t===e)return 0;if(t===ms||e===Ci)return-1;if(e===ms||t===Ci)return 1;{const n=_0(t),r=_0(e);return n!==null?r!==null?n-r===0?t.length-e.length:n-r:-1:r!==null?1:t<e?-1:1}},RF=function(t,e){return t===e?0:t<e?-1:1},ga=function(t,e){if(e&&t in e)return e[t];throw new Error("Missing required key ("+t+") in object: "+at(e))},qy=function(t){if(typeof t!="object"||t===null)return at(t);const e=[];for(const r in t)e.push(r);e.sort();let n="{";for(let r=0;r<e.length;r++)r!==0&&(n+=","),n+=at(e[r]),n+=":",n+=qy(t[e[r]]);return n+="}",n},Tk=function(t,e){const n=t.length;if(n<=e)return[t];const r=[];for(let i=0;i<n;i+=e)i+e>n?r.push(t.substring(i,n)):r.push(t.substring(i,i+e));return r};function Xt(t,e){for(const n in t)t.hasOwnProperty(n)&&e(n,t[n])}const Sk=function(t){B(!Hy(t),"Invalid JSON number");const e=11,n=52,r=(1<<e-1)-1;let i,s,o,a,u;t===0?(s=0,o=0,i=1/t===-1/0?1:0):(i=t<0,t=Math.abs(t),t>=Math.pow(2,1-r)?(a=Math.min(Math.floor(Math.log(t)/Math.LN2),r),s=a+r,o=Math.round(t*Math.pow(2,n-a)-Math.pow(2,n))):(s=0,o=Math.round(t/Math.pow(2,1-r-n))));const c=[];for(u=n;u;u-=1)c.push(o%2?1:0),o=Math.floor(o/2);for(u=e;u;u-=1)c.push(s%2?1:0),s=Math.floor(s/2);c.push(i?1:0),c.reverse();const h=c.join("");let p="";for(u=0;u<64;u+=8){let m=parseInt(h.substr(u,8),2).toString(16);m.length===1&&(m="0"+m),p=p+m}return p.toLowerCase()},bF=function(){return!!(typeof window=="object"&&window.chrome&&window.chrome.extension&&!/^chrome/.test(window.location.href))},PF=function(){return typeof Windows=="object"&&typeof Windows.UI=="object"};function NF(t,e){let n="Unknown Error";t==="too_big"?n="The data requested exceeds the maximum size that can be accessed with a single request.":t==="permission_denied"?n="Client doesn't have permission to access the desired data.":t==="unavailable"&&(n="The service is unavailable");const r=new Error(t+" at "+e._path.toString()+": "+n);return r.code=t.toUpperCase(),r}const DF=new RegExp("^-?(0*)\\d{1,10}$"),OF=-2147483648,MF=2147483647,_0=function(t){if(DF.test(t)){const e=Number(t);if(e>=OF&&e<=MF)return e}return null},Ho=function(t){try{t()}catch(e){setTimeout(()=>{const n=e.stack||"";throw Yt("Exception was thrown by user callback.",n),e},Math.floor(0))}},LF=function(){return(typeof window=="object"&&window.navigator&&window.navigator.userAgent||"").search(/googlebot|google webmaster tools|bingbot|yahoo! slurp|baiduspider|yandexbot|duckduckbot/i)>=0},Xa=function(t,e){const n=setTimeout(t,e);return typeof n=="number"&&typeof Deno<"u"&&Deno.unrefTimer?Deno.unrefTimer(n):typeof n=="object"&&n.unref&&n.unref(),n};/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class jF{constructor(e,n){this.appName_=e,this.appCheckProvider=n,this.appCheck=n==null?void 0:n.getImmediate({optional:!0}),this.appCheck||n==null||n.get().then(r=>this.appCheck=r)}getToken(e){return this.appCheck?this.appCheck.getToken(e):new Promise((n,r)=>{setTimeout(()=>{this.appCheck?this.getToken(e).then(n,r):n(null)},0)})}addTokenChangeListener(e){var n;(n=this.appCheckProvider)===null||n===void 0||n.get().then(r=>r.addTokenListener(e))}notifyForInvalidToken(){Yt(`Provided AppCheck credentials for the app named "${this.appName_}" are invalid. This usually indicates your app was not initialized correctly.`)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class FF{constructor(e,n,r){this.appName_=e,this.firebaseOptions_=n,this.authProvider_=r,this.auth_=null,this.auth_=r.getImmediate({optional:!0}),this.auth_||r.onInit(i=>this.auth_=i)}getToken(e){return this.auth_?this.auth_.getToken(e).catch(n=>n&&n.code==="auth/token-not-initialized"?(At("Got auth/token-not-initialized error.  Treating as null token."),null):Promise.reject(n)):new Promise((n,r)=>{setTimeout(()=>{this.auth_?this.getToken(e).then(n,r):n(null)},0)})}addTokenChangeListener(e){this.auth_?this.auth_.addAuthTokenListener(e):this.authProvider_.get().then(n=>n.addAuthTokenListener(e))}removeTokenChangeListener(e){this.authProvider_.get().then(n=>n.removeAuthTokenListener(e))}notifyForInvalidToken(){let e='Provided authentication credentials for the app named "'+this.appName_+'" are invalid. This usually indicates your app was not initialized correctly. ';"credential"in this.firebaseOptions_?e+='Make sure the "credential" property provided to initializeApp() is authorized to access the specified "databaseURL" and is from the correct project.':"serviceAccount"in this.firebaseOptions_?e+='Make sure the "serviceAccount" property provided to initializeApp() is authorized to access the specified "databaseURL" and is from the correct project.':e+='Make sure the "apiKey" and "databaseURL" properties provided to initializeApp() match the values provided for your app at https://console.firebase.google.com/.',Yt(e)}}class Rc{constructor(e){this.accessToken=e}getToken(e){return Promise.resolve({accessToken:this.accessToken})}addTokenChangeListener(e){e(this.accessToken)}removeTokenChangeListener(e){}notifyForInvalidToken(){}}Rc.OWNER="owner";/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Gy="5",Ik="v",Ck="s",xk="r",kk="f",Ak=/(console\.firebase|firebase-console-\w+\.corp|firebase\.corp)\.google\.com/,Rk="ls",bk="p",Vm="ac",Pk="websocket",Nk="long_polling";/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Dk{constructor(e,n,r,i,s=!1,o="",a=!1,u=!1){this.secure=n,this.namespace=r,this.webSocketOnly=i,this.nodeAdmin=s,this.persistenceKey=o,this.includeNamespaceInQueryParams=a,this.isUsingEmulator=u,this._host=e.toLowerCase(),this._domain=this._host.substr(this._host.indexOf(".")+1),this.internalHost=Yi.get("host:"+e)||this._host}isCacheableHost(){return this.internalHost.substr(0,2)==="s-"}isCustomHost(){return this._domain!=="firebaseio.com"&&this._domain!=="firebaseio-demo.com"}get host(){return this._host}set host(e){e!==this.internalHost&&(this.internalHost=e,this.isCacheableHost()&&Yi.set("host:"+this._host,this.internalHost))}toString(){let e=this.toURLString();return this.persistenceKey&&(e+="<"+this.persistenceKey+">"),e}toURLString(){const e=this.secure?"https://":"http://",n=this.includeNamespaceInQueryParams?`?ns=${this.namespace}`:"";return`${e}${this.host}/${n}`}}function VF(t){return t.host!==t.internalHost||t.isCustomHost()||t.includeNamespaceInQueryParams}function Ok(t,e,n){B(typeof e=="string","typeof type must == string"),B(typeof n=="object","typeof params must == object");let r;if(e===Pk)r=(t.secure?"wss://":"ws://")+t.internalHost+"/.ws?";else if(e===Nk)r=(t.secure?"https://":"http://")+t.internalHost+"/.lp?";else throw new Error("Unknown connection type: "+e);VF(t)&&(n.ns=t.namespace);const i=[];return Xt(n,(s,o)=>{i.push(s+"="+o)}),r+i.join("&")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class UF{constructor(){this.counters_={}}incrementCounter(e,n=1){tr(this.counters_,e)||(this.counters_[e]=0),this.counters_[e]+=n}get(){return kN(this.counters_)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Zf={},ep={};function Ky(t){const e=t.toString();return Zf[e]||(Zf[e]=new UF),Zf[e]}function BF(t,e){const n=t.toString();return ep[n]||(ep[n]=e()),ep[n]}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class zF{constructor(e){this.onMessage_=e,this.pendingResponses=[],this.currentResponseNum=0,this.closeAfterResponse=-1,this.onClose=null}closeAfter(e,n){this.closeAfterResponse=e,this.onClose=n,this.closeAfterResponse<this.currentResponseNum&&(this.onClose(),this.onClose=null)}handleResponse(e,n){for(this.pendingResponses[e]=n;this.pendingResponses[this.currentResponseNum];){const r=this.pendingResponses[this.currentResponseNum];delete this.pendingResponses[this.currentResponseNum];for(let i=0;i<r.length;++i)r[i]&&Ho(()=>{this.onMessage_(r[i])});if(this.currentResponseNum===this.closeAfterResponse){this.onClose&&(this.onClose(),this.onClose=null);break}this.currentResponseNum++}}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const v0="start",WF="close",$F="pLPCommand",HF="pRTLPCB",Mk="id",Lk="pw",jk="ser",qF="cb",GF="seg",KF="ts",QF="d",YF="dframe",Fk=1870,Vk=30,XF=Fk-Vk,JF=25e3,ZF=3e4;class to{constructor(e,n,r,i,s,o,a){this.connId=e,this.repoInfo=n,this.applicationId=r,this.appCheckToken=i,this.authToken=s,this.transportSessionId=o,this.lastSessionId=a,this.bytesSent=0,this.bytesReceived=0,this.everConnected_=!1,this.log_=ou(e),this.stats_=Ky(n),this.urlFn=u=>(this.appCheckToken&&(u[Vm]=this.appCheckToken),Ok(n,Nk,u))}open(e,n){this.curSegmentNum=0,this.onDisconnect_=n,this.myPacketOrderer=new zF(e),this.isClosed_=!1,this.connectTimeoutTimer_=setTimeout(()=>{this.log_("Timed out trying to connect."),this.onClosed_(),this.connectTimeoutTimer_=null},Math.floor(ZF)),AF(()=>{if(this.isClosed_)return;this.scriptTagHolder=new Qy((...s)=>{const[o,a,u,c,h]=s;if(this.incrementIncomingBytes_(s),!!this.scriptTagHolder)if(this.connectTimeoutTimer_&&(clearTimeout(this.connectTimeoutTimer_),this.connectTimeoutTimer_=null),this.everConnected_=!0,o===v0)this.id=a,this.password=u;else if(o===WF)a?(this.scriptTagHolder.sendNewPolls=!1,this.myPacketOrderer.closeAfter(a,()=>{this.onClosed_()})):this.onClosed_();else throw new Error("Unrecognized command received: "+o)},(...s)=>{const[o,a]=s;this.incrementIncomingBytes_(s),this.myPacketOrderer.handleResponse(o,a)},()=>{this.onClosed_()},this.urlFn);const r={};r[v0]="t",r[jk]=Math.floor(Math.random()*1e8),this.scriptTagHolder.uniqueCallbackIdentifier&&(r[qF]=this.scriptTagHolder.uniqueCallbackIdentifier),r[Ik]=Gy,this.transportSessionId&&(r[Ck]=this.transportSessionId),this.lastSessionId&&(r[Rk]=this.lastSessionId),this.applicationId&&(r[bk]=this.applicationId),this.appCheckToken&&(r[Vm]=this.appCheckToken),typeof location<"u"&&location.hostname&&Ak.test(location.hostname)&&(r[xk]=kk);const i=this.urlFn(r);this.log_("Connecting via long-poll to "+i),this.scriptTagHolder.addTag(i,()=>{})})}start(){this.scriptTagHolder.startLongPoll(this.id,this.password),this.addDisconnectPingFrame(this.id,this.password)}static forceAllow(){to.forceAllow_=!0}static forceDisallow(){to.forceDisallow_=!0}static isAvailable(){return to.forceAllow_?!0:!to.forceDisallow_&&typeof document<"u"&&document.createElement!=null&&!bF()&&!PF()}markConnectionHealthy(){}shutdown_(){this.isClosed_=!0,this.scriptTagHolder&&(this.scriptTagHolder.close(),this.scriptTagHolder=null),this.myDisconnFrame&&(document.body.removeChild(this.myDisconnFrame),this.myDisconnFrame=null),this.connectTimeoutTimer_&&(clearTimeout(this.connectTimeoutTimer_),this.connectTimeoutTimer_=null)}onClosed_(){this.isClosed_||(this.log_("Longpoll is closing itself"),this.shutdown_(),this.onDisconnect_&&(this.onDisconnect_(this.everConnected_),this.onDisconnect_=null))}close(){this.isClosed_||(this.log_("Longpoll is being closed."),this.shutdown_())}send(e){const n=at(e);this.bytesSent+=n.length,this.stats_.incrementCounter("bytes_sent",n.length);const r=tC(n),i=Tk(r,XF);for(let s=0;s<i.length;s++)this.scriptTagHolder.enqueueSegment(this.curSegmentNum,i.length,i[s]),this.curSegmentNum++}addDisconnectPingFrame(e,n){this.myDisconnFrame=document.createElement("iframe");const r={};r[YF]="t",r[Mk]=e,r[Lk]=n,this.myDisconnFrame.src=this.urlFn(r),this.myDisconnFrame.style.display="none",document.body.appendChild(this.myDisconnFrame)}incrementIncomingBytes_(e){const n=at(e).length;this.bytesReceived+=n,this.stats_.incrementCounter("bytes_received",n)}}class Qy{constructor(e,n,r,i){this.onDisconnect=r,this.urlFn=i,this.outstandingRequests=new Set,this.pendingSegs=[],this.currentSerial=Math.floor(Math.random()*1e8),this.sendNewPolls=!0;{this.uniqueCallbackIdentifier=CF(),window[$F+this.uniqueCallbackIdentifier]=e,window[HF+this.uniqueCallbackIdentifier]=n,this.myIFrame=Qy.createIFrame_();let s="";this.myIFrame.src&&this.myIFrame.src.substr(0,11)==="javascript:"&&(s='<script>document.domain="'+document.domain+'";<\/script>');const o="<html><body>"+s+"</body></html>";try{this.myIFrame.doc.open(),this.myIFrame.doc.write(o),this.myIFrame.doc.close()}catch(a){At("frame writing exception"),a.stack&&At(a.stack),At(a)}}}static createIFrame_(){const e=document.createElement("iframe");if(e.style.display="none",document.body){document.body.appendChild(e);try{e.contentWindow.document||At("No IE domain setting required")}catch{const r=document.domain;e.src="javascript:void((function(){document.open();document.domain='"+r+"';document.close();})())"}}else throw"Document body has not initialized. Wait to initialize Firebase until after the document is ready.";return e.contentDocument?e.doc=e.contentDocument:e.contentWindow?e.doc=e.contentWindow.document:e.document&&(e.doc=e.document),e}close(){this.alive=!1,this.myIFrame&&(this.myIFrame.doc.body.textContent="",setTimeout(()=>{this.myIFrame!==null&&(document.body.removeChild(this.myIFrame),this.myIFrame=null)},Math.floor(0)));const e=this.onDisconnect;e&&(this.onDisconnect=null,e())}startLongPoll(e,n){for(this.myID=e,this.myPW=n,this.alive=!0;this.newRequest_(););}newRequest_(){if(this.alive&&this.sendNewPolls&&this.outstandingRequests.size<(this.pendingSegs.length>0?2:1)){this.currentSerial++;const e={};e[Mk]=this.myID,e[Lk]=this.myPW,e[jk]=this.currentSerial;let n=this.urlFn(e),r="",i=0;for(;this.pendingSegs.length>0&&this.pendingSegs[0].d.length+Vk+r.length<=Fk;){const o=this.pendingSegs.shift();r=r+"&"+GF+i+"="+o.seg+"&"+KF+i+"="+o.ts+"&"+QF+i+"="+o.d,i++}return n=n+r,this.addLongPollTag_(n,this.currentSerial),!0}else return!1}enqueueSegment(e,n,r){this.pendingSegs.push({seg:e,ts:n,d:r}),this.alive&&this.newRequest_()}addLongPollTag_(e,n){this.outstandingRequests.add(n);const r=()=>{this.outstandingRequests.delete(n),this.newRequest_()},i=setTimeout(r,Math.floor(JF)),s=()=>{clearTimeout(i),r()};this.addTag(e,s)}addTag(e,n){setTimeout(()=>{try{if(!this.sendNewPolls)return;const r=this.myIFrame.doc.createElement("script");r.type="text/javascript",r.async=!0,r.src=e,r.onload=r.onreadystatechange=function(){const i=r.readyState;(!i||i==="loaded"||i==="complete")&&(r.onload=r.onreadystatechange=null,r.parentNode&&r.parentNode.removeChild(r),n())},r.onerror=()=>{At("Long-poll script failed to load: "+e),this.sendNewPolls=!1,this.close()},this.myIFrame.doc.body.appendChild(r)}catch{}},Math.floor(1))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const eV=16384,tV=45e3;let Td=null;typeof MozWebSocket<"u"?Td=MozWebSocket:typeof WebSocket<"u"&&(Td=WebSocket);class An{constructor(e,n,r,i,s,o,a){this.connId=e,this.applicationId=r,this.appCheckToken=i,this.authToken=s,this.keepaliveTimer=null,this.frames=null,this.totalFrames=0,this.bytesSent=0,this.bytesReceived=0,this.log_=ou(this.connId),this.stats_=Ky(n),this.connURL=An.connectionURL_(n,o,a,i,r),this.nodeAdmin=n.nodeAdmin}static connectionURL_(e,n,r,i,s){const o={};return o[Ik]=Gy,typeof location<"u"&&location.hostname&&Ak.test(location.hostname)&&(o[xk]=kk),n&&(o[Ck]=n),r&&(o[Rk]=r),i&&(o[Vm]=i),s&&(o[bk]=s),Ok(e,Pk,o)}open(e,n){this.onDisconnect=n,this.onMessage=e,this.log_("Websocket connecting to "+this.connURL),this.everConnected_=!1,Yi.set("previous_websocket_failure",!0);try{let r;jN(),this.mySock=new Td(this.connURL,[],r)}catch(r){this.log_("Error instantiating WebSocket.");const i=r.message||r.data;i&&this.log_(i),this.onClosed_();return}this.mySock.onopen=()=>{this.log_("Websocket connected."),this.everConnected_=!0},this.mySock.onclose=()=>{this.log_("Websocket connection was disconnected."),this.mySock=null,this.onClosed_()},this.mySock.onmessage=r=>{this.handleIncomingFrame(r)},this.mySock.onerror=r=>{this.log_("WebSocket error.  Closing connection.");const i=r.message||r.data;i&&this.log_(i),this.onClosed_()}}start(){}static forceDisallow(){An.forceDisallow_=!0}static isAvailable(){let e=!1;if(typeof navigator<"u"&&navigator.userAgent){const n=/Android ([0-9]{0,}\.[0-9]{0,})/,r=navigator.userAgent.match(n);r&&r.length>1&&parseFloat(r[1])<4.4&&(e=!0)}return!e&&Td!==null&&!An.forceDisallow_}static previouslyFailed(){return Yi.isInMemoryStorage||Yi.get("previous_websocket_failure")===!0}markConnectionHealthy(){Yi.remove("previous_websocket_failure")}appendFrame_(e){if(this.frames.push(e),this.frames.length===this.totalFrames){const n=this.frames.join("");this.frames=null;const r=wl(n);this.onMessage(r)}}handleNewFrameCount_(e){this.totalFrames=e,this.frames=[]}extractFrameCount_(e){if(B(this.frames===null,"We already have a frame buffer"),e.length<=6){const n=Number(e);if(!isNaN(n))return this.handleNewFrameCount_(n),null}return this.handleNewFrameCount_(1),e}handleIncomingFrame(e){if(this.mySock===null)return;const n=e.data;if(this.bytesReceived+=n.length,this.stats_.incrementCounter("bytes_received",n.length),this.resetKeepAlive(),this.frames!==null)this.appendFrame_(n);else{const r=this.extractFrameCount_(n);r!==null&&this.appendFrame_(r)}}send(e){this.resetKeepAlive();const n=at(e);this.bytesSent+=n.length,this.stats_.incrementCounter("bytes_sent",n.length);const r=Tk(n,eV);r.length>1&&this.sendString_(String(r.length));for(let i=0;i<r.length;i++)this.sendString_(r[i])}shutdown_(){this.isClosed_=!0,this.keepaliveTimer&&(clearInterval(this.keepaliveTimer),this.keepaliveTimer=null),this.mySock&&(this.mySock.close(),this.mySock=null)}onClosed_(){this.isClosed_||(this.log_("WebSocket is closing itself"),this.shutdown_(),this.onDisconnect&&(this.onDisconnect(this.everConnected_),this.onDisconnect=null))}close(){this.isClosed_||(this.log_("WebSocket is being closed"),this.shutdown_())}resetKeepAlive(){clearInterval(this.keepaliveTimer),this.keepaliveTimer=setInterval(()=>{this.mySock&&this.sendString_("0"),this.resetKeepAlive()},Math.floor(tV))}sendString_(e){try{this.mySock.send(e)}catch(n){this.log_("Exception thrown from WebSocket.send():",n.message||n.data,"Closing connection."),setTimeout(this.onClosed_.bind(this),0)}}}An.responsesRequiredToBeHealthy=2;An.healthyTimeout=3e4;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Pl{constructor(e){this.initTransports_(e)}static get ALL_TRANSPORTS(){return[to,An]}static get IS_TRANSPORT_INITIALIZED(){return this.globalTransportInitialized_}initTransports_(e){const n=An&&An.isAvailable();let r=n&&!An.previouslyFailed();if(e.webSocketOnly&&(n||Yt("wss:// URL used, but browser isn't known to support websockets.  Trying anyway."),r=!0),r)this.transports_=[An];else{const i=this.transports_=[];for(const s of Pl.ALL_TRANSPORTS)s&&s.isAvailable()&&i.push(s);Pl.globalTransportInitialized_=!0}}initialTransport(){if(this.transports_.length>0)return this.transports_[0];throw new Error("No transports available")}upgradeTransport(){return this.transports_.length>1?this.transports_[1]:null}}Pl.globalTransportInitialized_=!1;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const nV=6e4,rV=5e3,iV=10*1024,sV=100*1024,tp="t",w0="d",oV="s",E0="r",aV="e",T0="o",S0="a",I0="n",C0="p",lV="h";class uV{constructor(e,n,r,i,s,o,a,u,c,h){this.id=e,this.repoInfo_=n,this.applicationId_=r,this.appCheckToken_=i,this.authToken_=s,this.onMessage_=o,this.onReady_=a,this.onDisconnect_=u,this.onKill_=c,this.lastSessionId=h,this.connectionCount=0,this.pendingDataMessages=[],this.state_=0,this.log_=ou("c:"+this.id+":"),this.transportManager_=new Pl(n),this.log_("Connection created"),this.start_()}start_(){const e=this.transportManager_.initialTransport();this.conn_=new e(this.nextTransportId_(),this.repoInfo_,this.applicationId_,this.appCheckToken_,this.authToken_,null,this.lastSessionId),this.primaryResponsesRequired_=e.responsesRequiredToBeHealthy||0;const n=this.connReceiver_(this.conn_),r=this.disconnReceiver_(this.conn_);this.tx_=this.conn_,this.rx_=this.conn_,this.secondaryConn_=null,this.isHealthy_=!1,setTimeout(()=>{this.conn_&&this.conn_.open(n,r)},Math.floor(0));const i=e.healthyTimeout||0;i>0&&(this.healthyTimeout_=Xa(()=>{this.healthyTimeout_=null,this.isHealthy_||(this.conn_&&this.conn_.bytesReceived>sV?(this.log_("Connection exceeded healthy timeout but has received "+this.conn_.bytesReceived+" bytes.  Marking connection healthy."),this.isHealthy_=!0,this.conn_.markConnectionHealthy()):this.conn_&&this.conn_.bytesSent>iV?this.log_("Connection exceeded healthy timeout but has sent "+this.conn_.bytesSent+" bytes.  Leaving connection alive."):(this.log_("Closing unhealthy connection after timeout."),this.close()))},Math.floor(i)))}nextTransportId_(){return"c:"+this.id+":"+this.connectionCount++}disconnReceiver_(e){return n=>{e===this.conn_?this.onConnectionLost_(n):e===this.secondaryConn_?(this.log_("Secondary connection lost."),this.onSecondaryConnectionLost_()):this.log_("closing an old connection")}}connReceiver_(e){return n=>{this.state_!==2&&(e===this.rx_?this.onPrimaryMessageReceived_(n):e===this.secondaryConn_?this.onSecondaryMessageReceived_(n):this.log_("message on old connection"))}}sendRequest(e){const n={t:"d",d:e};this.sendData_(n)}tryCleanupConnection(){this.tx_===this.secondaryConn_&&this.rx_===this.secondaryConn_&&(this.log_("cleaning up and promoting a connection: "+this.secondaryConn_.connId),this.conn_=this.secondaryConn_,this.secondaryConn_=null)}onSecondaryControl_(e){if(tp in e){const n=e[tp];n===S0?this.upgradeIfSecondaryHealthy_():n===E0?(this.log_("Got a reset on secondary, closing it"),this.secondaryConn_.close(),(this.tx_===this.secondaryConn_||this.rx_===this.secondaryConn_)&&this.close()):n===T0&&(this.log_("got pong on secondary."),this.secondaryResponsesRequired_--,this.upgradeIfSecondaryHealthy_())}}onSecondaryMessageReceived_(e){const n=ga("t",e),r=ga("d",e);if(n==="c")this.onSecondaryControl_(r);else if(n==="d")this.pendingDataMessages.push(r);else throw new Error("Unknown protocol layer: "+n)}upgradeIfSecondaryHealthy_(){this.secondaryResponsesRequired_<=0?(this.log_("Secondary connection is healthy."),this.isHealthy_=!0,this.secondaryConn_.markConnectionHealthy(),this.proceedWithUpgrade_()):(this.log_("sending ping on secondary."),this.secondaryConn_.send({t:"c",d:{t:C0,d:{}}}))}proceedWithUpgrade_(){this.secondaryConn_.start(),this.log_("sending client ack on secondary"),this.secondaryConn_.send({t:"c",d:{t:S0,d:{}}}),this.log_("Ending transmission on primary"),this.conn_.send({t:"c",d:{t:I0,d:{}}}),this.tx_=this.secondaryConn_,this.tryCleanupConnection()}onPrimaryMessageReceived_(e){const n=ga("t",e),r=ga("d",e);n==="c"?this.onControl_(r):n==="d"&&this.onDataMessage_(r)}onDataMessage_(e){this.onPrimaryResponse_(),this.onMessage_(e)}onPrimaryResponse_(){this.isHealthy_||(this.primaryResponsesRequired_--,this.primaryResponsesRequired_<=0&&(this.log_("Primary connection is healthy."),this.isHealthy_=!0,this.conn_.markConnectionHealthy()))}onControl_(e){const n=ga(tp,e);if(w0 in e){const r=e[w0];if(n===lV){const i=Object.assign({},r);this.repoInfo_.isUsingEmulator&&(i.h=this.repoInfo_.host),this.onHandshake_(i)}else if(n===I0){this.log_("recvd end transmission on primary"),this.rx_=this.secondaryConn_;for(let i=0;i<this.pendingDataMessages.length;++i)this.onDataMessage_(this.pendingDataMessages[i]);this.pendingDataMessages=[],this.tryCleanupConnection()}else n===oV?this.onConnectionShutdown_(r):n===E0?this.onReset_(r):n===aV?Fm("Server Error: "+r):n===T0?(this.log_("got pong on primary."),this.onPrimaryResponse_(),this.sendPingOnPrimaryIfNecessary_()):Fm("Unknown control packet command: "+n)}}onHandshake_(e){const n=e.ts,r=e.v,i=e.h;this.sessionId=e.s,this.repoInfo_.host=i,this.state_===0&&(this.conn_.start(),this.onConnectionEstablished_(this.conn_,n),Gy!==r&&Yt("Protocol version mismatch detected"),this.tryStartUpgrade_())}tryStartUpgrade_(){const e=this.transportManager_.upgradeTransport();e&&this.startUpgrade_(e)}startUpgrade_(e){this.secondaryConn_=new e(this.nextTransportId_(),this.repoInfo_,this.applicationId_,this.appCheckToken_,this.authToken_,this.sessionId),this.secondaryResponsesRequired_=e.responsesRequiredToBeHealthy||0;const n=this.connReceiver_(this.secondaryConn_),r=this.disconnReceiver_(this.secondaryConn_);this.secondaryConn_.open(n,r),Xa(()=>{this.secondaryConn_&&(this.log_("Timed out trying to upgrade."),this.secondaryConn_.close())},Math.floor(nV))}onReset_(e){this.log_("Reset packet received.  New host: "+e),this.repoInfo_.host=e,this.state_===1?this.close():(this.closeConnections_(),this.start_())}onConnectionEstablished_(e,n){this.log_("Realtime connection established."),this.conn_=e,this.state_=1,this.onReady_&&(this.onReady_(n,this.sessionId),this.onReady_=null),this.primaryResponsesRequired_===0?(this.log_("Primary connection is healthy."),this.isHealthy_=!0):Xa(()=>{this.sendPingOnPrimaryIfNecessary_()},Math.floor(rV))}sendPingOnPrimaryIfNecessary_(){!this.isHealthy_&&this.state_===1&&(this.log_("sending ping on primary."),this.sendData_({t:"c",d:{t:C0,d:{}}}))}onSecondaryConnectionLost_(){const e=this.secondaryConn_;this.secondaryConn_=null,(this.tx_===e||this.rx_===e)&&this.close()}onConnectionLost_(e){this.conn_=null,!e&&this.state_===0?(this.log_("Realtime connection failed."),this.repoInfo_.isCacheableHost()&&(Yi.remove("host:"+this.repoInfo_.host),this.repoInfo_.internalHost=this.repoInfo_.host)):this.state_===1&&this.log_("Realtime connection lost."),this.close()}onConnectionShutdown_(e){this.log_("Connection shutdown command received. Shutting down..."),this.onKill_&&(this.onKill_(e),this.onKill_=null),this.onDisconnect_=null,this.close()}sendData_(e){if(this.state_!==1)throw"Connection is not connected";this.tx_.send(e)}close(){this.state_!==2&&(this.log_("Closing realtime connection."),this.state_=2,this.closeConnections_(),this.onDisconnect_&&(this.onDisconnect_(),this.onDisconnect_=null))}closeConnections_(){this.log_("Shutting down all connections"),this.conn_&&(this.conn_.close(),this.conn_=null),this.secondaryConn_&&(this.secondaryConn_.close(),this.secondaryConn_=null),this.healthyTimeout_&&(clearTimeout(this.healthyTimeout_),this.healthyTimeout_=null)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Uk{put(e,n,r,i){}merge(e,n,r,i){}refreshAuthToken(e){}refreshAppCheckToken(e){}onDisconnectPut(e,n,r){}onDisconnectMerge(e,n,r){}onDisconnectCancel(e,n){}reportStats(e){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Bk{constructor(e){this.allowedEvents_=e,this.listeners_={},B(Array.isArray(e)&&e.length>0,"Requires a non-empty array")}trigger(e,...n){if(Array.isArray(this.listeners_[e])){const r=[...this.listeners_[e]];for(let i=0;i<r.length;i++)r[i].callback.apply(r[i].context,n)}}on(e,n,r){this.validateEventType_(e),this.listeners_[e]=this.listeners_[e]||[],this.listeners_[e].push({callback:n,context:r});const i=this.getInitialEvent(e);i&&n.apply(r,i)}off(e,n,r){this.validateEventType_(e);const i=this.listeners_[e]||[];for(let s=0;s<i.length;s++)if(i[s].callback===n&&(!r||r===i[s].context)){i.splice(s,1);return}}validateEventType_(e){B(this.allowedEvents_.find(n=>n===e),"Unknown event: "+e)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Sd extends Bk{constructor(){super(["online"]),this.online_=!0,typeof window<"u"&&typeof window.addEventListener<"u"&&!Kg()&&(window.addEventListener("online",()=>{this.online_||(this.online_=!0,this.trigger("online",!0))},!1),window.addEventListener("offline",()=>{this.online_&&(this.online_=!1,this.trigger("online",!1))},!1))}static getInstance(){return new Sd}getInitialEvent(e){return B(e==="online","Unknown event type: "+e),[this.online_]}currentlyOnline(){return this.online_}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const x0=32,k0=768;class we{constructor(e,n){if(n===void 0){this.pieces_=e.split("/");let r=0;for(let i=0;i<this.pieces_.length;i++)this.pieces_[i].length>0&&(this.pieces_[r]=this.pieces_[i],r++);this.pieces_.length=r,this.pieceNum_=0}else this.pieces_=e,this.pieceNum_=n}toString(){let e="";for(let n=this.pieceNum_;n<this.pieces_.length;n++)this.pieces_[n]!==""&&(e+="/"+this.pieces_[n]);return e||"/"}}function fe(){return new we("")}function re(t){return t.pieceNum_>=t.pieces_.length?null:t.pieces_[t.pieceNum_]}function xi(t){return t.pieces_.length-t.pieceNum_}function Se(t){let e=t.pieceNum_;return e<t.pieces_.length&&e++,new we(t.pieces_,e)}function zk(t){return t.pieceNum_<t.pieces_.length?t.pieces_[t.pieces_.length-1]:null}function cV(t){let e="";for(let n=t.pieceNum_;n<t.pieces_.length;n++)t.pieces_[n]!==""&&(e+="/"+encodeURIComponent(String(t.pieces_[n])));return e||"/"}function Wk(t,e=0){return t.pieces_.slice(t.pieceNum_+e)}function $k(t){if(t.pieceNum_>=t.pieces_.length)return null;const e=[];for(let n=t.pieceNum_;n<t.pieces_.length-1;n++)e.push(t.pieces_[n]);return new we(e,0)}function Je(t,e){const n=[];for(let r=t.pieceNum_;r<t.pieces_.length;r++)n.push(t.pieces_[r]);if(e instanceof we)for(let r=e.pieceNum_;r<e.pieces_.length;r++)n.push(e.pieces_[r]);else{const r=e.split("/");for(let i=0;i<r.length;i++)r[i].length>0&&n.push(r[i])}return new we(n,0)}function ie(t){return t.pieceNum_>=t.pieces_.length}function $t(t,e){const n=re(t),r=re(e);if(n===null)return e;if(n===r)return $t(Se(t),Se(e));throw new Error("INTERNAL ERROR: innerPath ("+e+") is not within outerPath ("+t+")")}function Yy(t,e){if(xi(t)!==xi(e))return!1;for(let n=t.pieceNum_,r=e.pieceNum_;n<=t.pieces_.length;n++,r++)if(t.pieces_[n]!==e.pieces_[r])return!1;return!0}function Rn(t,e){let n=t.pieceNum_,r=e.pieceNum_;if(xi(t)>xi(e))return!1;for(;n<t.pieces_.length;){if(t.pieces_[n]!==e.pieces_[r])return!1;++n,++r}return!0}class dV{constructor(e,n){this.errorPrefix_=n,this.parts_=Wk(e,0),this.byteLength_=Math.max(1,this.parts_.length);for(let r=0;r<this.parts_.length;r++)this.byteLength_+=rh(this.parts_[r]);Hk(this)}}function hV(t,e){t.parts_.length>0&&(t.byteLength_+=1),t.parts_.push(e),t.byteLength_+=rh(e),Hk(t)}function fV(t){const e=t.parts_.pop();t.byteLength_-=rh(e),t.parts_.length>0&&(t.byteLength_-=1)}function Hk(t){if(t.byteLength_>k0)throw new Error(t.errorPrefix_+"has a key path longer than "+k0+" bytes ("+t.byteLength_+").");if(t.parts_.length>x0)throw new Error(t.errorPrefix_+"path specified exceeds the maximum depth that can be written ("+x0+") or object contains a cycle "+$i(t))}function $i(t){return t.parts_.length===0?"":"in property '"+t.parts_.join(".")+"'"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Xy extends Bk{constructor(){super(["visible"]);let e,n;typeof document<"u"&&typeof document.addEventListener<"u"&&(typeof document.hidden<"u"?(n="visibilitychange",e="hidden"):typeof document.mozHidden<"u"?(n="mozvisibilitychange",e="mozHidden"):typeof document.msHidden<"u"?(n="msvisibilitychange",e="msHidden"):typeof document.webkitHidden<"u"&&(n="webkitvisibilitychange",e="webkitHidden")),this.visible_=!0,n&&document.addEventListener(n,()=>{const r=!document[e];r!==this.visible_&&(this.visible_=r,this.trigger("visible",r))},!1)}static getInstance(){return new Xy}getInitialEvent(e){return B(e==="visible","Unknown event type: "+e),[this.visible_]}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ya=1e3,pV=60*5*1e3,A0=30*1e3,mV=1.3,gV=3e4,yV="server_kill",R0=3;class Sr extends Uk{constructor(e,n,r,i,s,o,a,u){if(super(),this.repoInfo_=e,this.applicationId_=n,this.onDataUpdate_=r,this.onConnectStatus_=i,this.onServerInfoUpdate_=s,this.authTokenProvider_=o,this.appCheckTokenProvider_=a,this.authOverride_=u,this.id=Sr.nextPersistentConnectionId_++,this.log_=ou("p:"+this.id+":"),this.interruptReasons_={},this.listens=new Map,this.outstandingPuts_=[],this.outstandingGets_=[],this.outstandingPutCount_=0,this.outstandingGetCount_=0,this.onDisconnectRequestQueue_=[],this.connected_=!1,this.reconnectDelay_=ya,this.maxReconnectDelay_=pV,this.securityDebugCallback_=null,this.lastSessionId=null,this.establishConnectionTimer_=null,this.visible_=!1,this.requestCBHash_={},this.requestNumber_=0,this.realtime_=null,this.authToken_=null,this.appCheckToken_=null,this.forceTokenRefresh_=!1,this.invalidAuthTokenCount_=0,this.invalidAppCheckTokenCount_=0,this.firstConnection_=!0,this.lastConnectionAttemptTime_=null,this.lastConnectionEstablishedTime_=null,u)throw new Error("Auth override specified in options, but not supported on non Node.js platforms");Xy.getInstance().on("visible",this.onVisible_,this),e.host.indexOf("fblocal")===-1&&Sd.getInstance().on("online",this.onOnline_,this)}sendRequest(e,n,r){const i=++this.requestNumber_,s={r:i,a:e,b:n};this.log_(at(s)),B(this.connected_,"sendRequest call when we're not connected not allowed."),this.realtime_.sendRequest(s),r&&(this.requestCBHash_[i]=r)}get(e){this.initConnection_();const n=new nh,i={action:"g",request:{p:e._path.toString(),q:e._queryObject},onComplete:o=>{const a=o.d;o.s==="ok"?n.resolve(a):n.reject(a)}};this.outstandingGets_.push(i),this.outstandingGetCount_++;const s=this.outstandingGets_.length-1;return this.connected_&&this.sendGet_(s),n.promise}listen(e,n,r,i){this.initConnection_();const s=e._queryIdentifier,o=e._path.toString();this.log_("Listen called for "+o+" "+s),this.listens.has(o)||this.listens.set(o,new Map),B(e._queryParams.isDefault()||!e._queryParams.loadsAllData(),"listen() called for non-default but complete query"),B(!this.listens.get(o).has(s),"listen() called twice for same path/queryId.");const a={onComplete:i,hashFn:n,query:e,tag:r};this.listens.get(o).set(s,a),this.connected_&&this.sendListen_(a)}sendGet_(e){const n=this.outstandingGets_[e];this.sendRequest("g",n.request,r=>{delete this.outstandingGets_[e],this.outstandingGetCount_--,this.outstandingGetCount_===0&&(this.outstandingGets_=[]),n.onComplete&&n.onComplete(r)})}sendListen_(e){const n=e.query,r=n._path.toString(),i=n._queryIdentifier;this.log_("Listen on "+r+" for "+i);const s={p:r},o="q";e.tag&&(s.q=n._queryObject,s.t=e.tag),s.h=e.hashFn(),this.sendRequest(o,s,a=>{const u=a.d,c=a.s;Sr.warnOnListenWarnings_(u,n),(this.listens.get(r)&&this.listens.get(r).get(i))===e&&(this.log_("listen response",a),c!=="ok"&&this.removeListen_(r,i),e.onComplete&&e.onComplete(c,u))})}static warnOnListenWarnings_(e,n){if(e&&typeof e=="object"&&tr(e,"w")){const r=To(e,"w");if(Array.isArray(r)&&~r.indexOf("no_index")){const i='".indexOn": "'+n._queryParams.getIndex().toString()+'"',s=n._path.toString();Yt(`Using an unspecified index. Your data will be downloaded and filtered on the client. Consider adding ${i} at ${s} to your security rules for better performance.`)}}}refreshAuthToken(e){this.authToken_=e,this.log_("Auth token refreshed"),this.authToken_?this.tryAuth():this.connected_&&this.sendRequest("unauth",{},()=>{}),this.reduceReconnectDelayIfAdminCredential_(e)}reduceReconnectDelayIfAdminCredential_(e){(e&&e.length===40||$N(e))&&(this.log_("Admin auth credential detected.  Reducing max reconnect time."),this.maxReconnectDelay_=A0)}refreshAppCheckToken(e){this.appCheckToken_=e,this.log_("App check token refreshed"),this.appCheckToken_?this.tryAppCheck():this.connected_&&this.sendRequest("unappeck",{},()=>{})}tryAuth(){if(this.connected_&&this.authToken_){const e=this.authToken_,n=WN(e)?"auth":"gauth",r={cred:e};this.authOverride_===null?r.noauth=!0:typeof this.authOverride_=="object"&&(r.authvar=this.authOverride_),this.sendRequest(n,r,i=>{const s=i.s,o=i.d||"error";this.authToken_===e&&(s==="ok"?this.invalidAuthTokenCount_=0:this.onAuthRevoked_(s,o))})}}tryAppCheck(){this.connected_&&this.appCheckToken_&&this.sendRequest("appcheck",{token:this.appCheckToken_},e=>{const n=e.s,r=e.d||"error";n==="ok"?this.invalidAppCheckTokenCount_=0:this.onAppCheckRevoked_(n,r)})}unlisten(e,n){const r=e._path.toString(),i=e._queryIdentifier;this.log_("Unlisten called for "+r+" "+i),B(e._queryParams.isDefault()||!e._queryParams.loadsAllData(),"unlisten() called for non-default but complete query"),this.removeListen_(r,i)&&this.connected_&&this.sendUnlisten_(r,i,e._queryObject,n)}sendUnlisten_(e,n,r,i){this.log_("Unlisten on "+e+" for "+n);const s={p:e},o="n";i&&(s.q=r,s.t=i),this.sendRequest(o,s)}onDisconnectPut(e,n,r){this.initConnection_(),this.connected_?this.sendOnDisconnect_("o",e,n,r):this.onDisconnectRequestQueue_.push({pathString:e,action:"o",data:n,onComplete:r})}onDisconnectMerge(e,n,r){this.initConnection_(),this.connected_?this.sendOnDisconnect_("om",e,n,r):this.onDisconnectRequestQueue_.push({pathString:e,action:"om",data:n,onComplete:r})}onDisconnectCancel(e,n){this.initConnection_(),this.connected_?this.sendOnDisconnect_("oc",e,null,n):this.onDisconnectRequestQueue_.push({pathString:e,action:"oc",data:null,onComplete:n})}sendOnDisconnect_(e,n,r,i){const s={p:n,d:r};this.log_("onDisconnect "+e,s),this.sendRequest(e,s,o=>{i&&setTimeout(()=>{i(o.s,o.d)},Math.floor(0))})}put(e,n,r,i){this.putInternal("p",e,n,r,i)}merge(e,n,r,i){this.putInternal("m",e,n,r,i)}putInternal(e,n,r,i,s){this.initConnection_();const o={p:n,d:r};s!==void 0&&(o.h=s),this.outstandingPuts_.push({action:e,request:o,onComplete:i}),this.outstandingPutCount_++;const a=this.outstandingPuts_.length-1;this.connected_?this.sendPut_(a):this.log_("Buffering put: "+n)}sendPut_(e){const n=this.outstandingPuts_[e].action,r=this.outstandingPuts_[e].request,i=this.outstandingPuts_[e].onComplete;this.outstandingPuts_[e].queued=this.connected_,this.sendRequest(n,r,s=>{this.log_(n+" response",s),delete this.outstandingPuts_[e],this.outstandingPutCount_--,this.outstandingPutCount_===0&&(this.outstandingPuts_=[]),i&&i(s.s,s.d)})}reportStats(e){if(this.connected_){const n={c:e};this.log_("reportStats",n),this.sendRequest("s",n,r=>{if(r.s!=="ok"){const s=r.d;this.log_("reportStats","Error sending stats: "+s)}})}}onDataMessage_(e){if("r"in e){this.log_("from server: "+at(e));const n=e.r,r=this.requestCBHash_[n];r&&(delete this.requestCBHash_[n],r(e.b))}else{if("error"in e)throw"A server-side error has occurred: "+e.error;"a"in e&&this.onDataPush_(e.a,e.b)}}onDataPush_(e,n){this.log_("handleServerMessage",e,n),e==="d"?this.onDataUpdate_(n.p,n.d,!1,n.t):e==="m"?this.onDataUpdate_(n.p,n.d,!0,n.t):e==="c"?this.onListenRevoked_(n.p,n.q):e==="ac"?this.onAuthRevoked_(n.s,n.d):e==="apc"?this.onAppCheckRevoked_(n.s,n.d):e==="sd"?this.onSecurityDebugPacket_(n):Fm("Unrecognized action received from server: "+at(e)+`
Are you using the latest client?`)}onReady_(e,n){this.log_("connection ready"),this.connected_=!0,this.lastConnectionEstablishedTime_=new Date().getTime(),this.handleTimestamp_(e),this.lastSessionId=n,this.firstConnection_&&this.sendConnectStats_(),this.restoreState_(),this.firstConnection_=!1,this.onConnectStatus_(!0)}scheduleConnect_(e){B(!this.realtime_,"Scheduling a connect when we're already connected/ing?"),this.establishConnectionTimer_&&clearTimeout(this.establishConnectionTimer_),this.establishConnectionTimer_=setTimeout(()=>{this.establishConnectionTimer_=null,this.establishConnection_()},Math.floor(e))}initConnection_(){!this.realtime_&&this.firstConnection_&&this.scheduleConnect_(0)}onVisible_(e){e&&!this.visible_&&this.reconnectDelay_===this.maxReconnectDelay_&&(this.log_("Window became visible.  Reducing delay."),this.reconnectDelay_=ya,this.realtime_||this.scheduleConnect_(0)),this.visible_=e}onOnline_(e){e?(this.log_("Browser went online."),this.reconnectDelay_=ya,this.realtime_||this.scheduleConnect_(0)):(this.log_("Browser went offline.  Killing connection."),this.realtime_&&this.realtime_.close())}onRealtimeDisconnect_(){if(this.log_("data client disconnected"),this.connected_=!1,this.realtime_=null,this.cancelSentTransactions_(),this.requestCBHash_={},this.shouldReconnect_()){this.visible_?this.lastConnectionEstablishedTime_&&(new Date().getTime()-this.lastConnectionEstablishedTime_>gV&&(this.reconnectDelay_=ya),this.lastConnectionEstablishedTime_=null):(this.log_("Window isn't visible.  Delaying reconnect."),this.reconnectDelay_=this.maxReconnectDelay_,this.lastConnectionAttemptTime_=new Date().getTime());const e=new Date().getTime()-this.lastConnectionAttemptTime_;let n=Math.max(0,this.reconnectDelay_-e);n=Math.random()*n,this.log_("Trying to reconnect in "+n+"ms"),this.scheduleConnect_(n),this.reconnectDelay_=Math.min(this.maxReconnectDelay_,this.reconnectDelay_*mV)}this.onConnectStatus_(!1)}async establishConnection_(){if(this.shouldReconnect_()){this.log_("Making a connection attempt"),this.lastConnectionAttemptTime_=new Date().getTime(),this.lastConnectionEstablishedTime_=null;const e=this.onDataMessage_.bind(this),n=this.onReady_.bind(this),r=this.onRealtimeDisconnect_.bind(this),i=this.id+":"+Sr.nextConnectionId_++,s=this.lastSessionId;let o=!1,a=null;const u=function(){a?a.close():(o=!0,r())},c=function(p){B(a,"sendRequest call when we're not connected not allowed."),a.sendRequest(p)};this.realtime_={close:u,sendRequest:c};const h=this.forceTokenRefresh_;this.forceTokenRefresh_=!1;try{const[p,m]=await Promise.all([this.authTokenProvider_.getToken(h),this.appCheckTokenProvider_.getToken(h)]);o?At("getToken() completed but was canceled"):(At("getToken() completed. Creating connection."),this.authToken_=p&&p.accessToken,this.appCheckToken_=m&&m.token,a=new uV(i,this.repoInfo_,this.applicationId_,this.appCheckToken_,this.authToken_,e,n,r,y=>{Yt(y+" ("+this.repoInfo_.toString()+")"),this.interrupt(yV)},s))}catch(p){this.log_("Failed to get token: "+p),o||(this.repoInfo_.nodeAdmin&&Yt(p),u())}}}interrupt(e){At("Interrupting connection for reason: "+e),this.interruptReasons_[e]=!0,this.realtime_?this.realtime_.close():(this.establishConnectionTimer_&&(clearTimeout(this.establishConnectionTimer_),this.establishConnectionTimer_=null),this.connected_&&this.onRealtimeDisconnect_())}resume(e){At("Resuming connection for reason: "+e),delete this.interruptReasons_[e],fm(this.interruptReasons_)&&(this.reconnectDelay_=ya,this.realtime_||this.scheduleConnect_(0))}handleTimestamp_(e){const n=e-new Date().getTime();this.onServerInfoUpdate_({serverTimeOffset:n})}cancelSentTransactions_(){for(let e=0;e<this.outstandingPuts_.length;e++){const n=this.outstandingPuts_[e];n&&"h"in n.request&&n.queued&&(n.onComplete&&n.onComplete("disconnect"),delete this.outstandingPuts_[e],this.outstandingPutCount_--)}this.outstandingPutCount_===0&&(this.outstandingPuts_=[])}onListenRevoked_(e,n){let r;n?r=n.map(s=>qy(s)).join("$"):r="default";const i=this.removeListen_(e,r);i&&i.onComplete&&i.onComplete("permission_denied")}removeListen_(e,n){const r=new we(e).toString();let i;if(this.listens.has(r)){const s=this.listens.get(r);i=s.get(n),s.delete(n),s.size===0&&this.listens.delete(r)}else i=void 0;return i}onAuthRevoked_(e,n){At("Auth token revoked: "+e+"/"+n),this.authToken_=null,this.forceTokenRefresh_=!0,this.realtime_.close(),(e==="invalid_token"||e==="permission_denied")&&(this.invalidAuthTokenCount_++,this.invalidAuthTokenCount_>=R0&&(this.reconnectDelay_=A0,this.authTokenProvider_.notifyForInvalidToken()))}onAppCheckRevoked_(e,n){At("App check token revoked: "+e+"/"+n),this.appCheckToken_=null,this.forceTokenRefresh_=!0,(e==="invalid_token"||e==="permission_denied")&&(this.invalidAppCheckTokenCount_++,this.invalidAppCheckTokenCount_>=R0&&this.appCheckTokenProvider_.notifyForInvalidToken())}onSecurityDebugPacket_(e){this.securityDebugCallback_?this.securityDebugCallback_(e):"msg"in e&&console.log("FIREBASE: "+e.msg.replace(`
`,`
FIREBASE: `))}restoreState_(){this.tryAuth(),this.tryAppCheck();for(const e of this.listens.values())for(const n of e.values())this.sendListen_(n);for(let e=0;e<this.outstandingPuts_.length;e++)this.outstandingPuts_[e]&&this.sendPut_(e);for(;this.onDisconnectRequestQueue_.length;){const e=this.onDisconnectRequestQueue_.shift();this.sendOnDisconnect_(e.action,e.pathString,e.data,e.onComplete)}for(let e=0;e<this.outstandingGets_.length;e++)this.outstandingGets_[e]&&this.sendGet_(e)}sendConnectStats_(){const e={};let n="js";e["sdk."+n+"."+vk.replace(/\./g,"-")]=1,Kg()?e["framework.cordova"]=1:lC()&&(e["framework.reactnative"]=1),this.reportStats(e)}shouldReconnect_(){const e=Sd.getInstance().currentlyOnline();return fm(this.interruptReasons_)&&e}}Sr.nextPersistentConnectionId_=0;Sr.nextConnectionId_=0;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class se{constructor(e,n){this.name=e,this.node=n}static Wrap(e,n){return new se(e,n)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ph{getCompare(){return this.compare.bind(this)}indexedValueChanged(e,n){const r=new se(ms,e),i=new se(ms,n);return this.compare(r,i)!==0}minPost(){return se.MIN}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Ju;class qk extends Ph{static get __EMPTY_NODE(){return Ju}static set __EMPTY_NODE(e){Ju=e}compare(e,n){return $o(e.name,n.name)}isDefinedOn(e){throw Fo("KeyIndex.isDefinedOn not expected to be called.")}indexedValueChanged(e,n){return!1}minPost(){return se.MIN}maxPost(){return new se(Ci,Ju)}makePost(e,n){return B(typeof e=="string","KeyIndex indexValue must always be a string."),new se(e,Ju)}toString(){return".key"}}const is=new qk;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Zu{constructor(e,n,r,i,s=null){this.isReverse_=i,this.resultGenerator_=s,this.nodeStack_=[];let o=1;for(;!e.isEmpty();)if(e=e,o=n?r(e.key,n):1,i&&(o*=-1),o<0)this.isReverse_?e=e.left:e=e.right;else if(o===0){this.nodeStack_.push(e);break}else this.nodeStack_.push(e),this.isReverse_?e=e.right:e=e.left}getNext(){if(this.nodeStack_.length===0)return null;let e=this.nodeStack_.pop(),n;if(this.resultGenerator_?n=this.resultGenerator_(e.key,e.value):n={key:e.key,value:e.value},this.isReverse_)for(e=e.left;!e.isEmpty();)this.nodeStack_.push(e),e=e.right;else for(e=e.right;!e.isEmpty();)this.nodeStack_.push(e),e=e.left;return n}hasNext(){return this.nodeStack_.length>0}peek(){if(this.nodeStack_.length===0)return null;const e=this.nodeStack_[this.nodeStack_.length-1];return this.resultGenerator_?this.resultGenerator_(e.key,e.value):{key:e.key,value:e.value}}}class ot{constructor(e,n,r,i,s){this.key=e,this.value=n,this.color=r??ot.RED,this.left=i??Ht.EMPTY_NODE,this.right=s??Ht.EMPTY_NODE}copy(e,n,r,i,s){return new ot(e??this.key,n??this.value,r??this.color,i??this.left,s??this.right)}count(){return this.left.count()+1+this.right.count()}isEmpty(){return!1}inorderTraversal(e){return this.left.inorderTraversal(e)||!!e(this.key,this.value)||this.right.inorderTraversal(e)}reverseTraversal(e){return this.right.reverseTraversal(e)||e(this.key,this.value)||this.left.reverseTraversal(e)}min_(){return this.left.isEmpty()?this:this.left.min_()}minKey(){return this.min_().key}maxKey(){return this.right.isEmpty()?this.key:this.right.maxKey()}insert(e,n,r){let i=this;const s=r(e,i.key);return s<0?i=i.copy(null,null,null,i.left.insert(e,n,r),null):s===0?i=i.copy(null,n,null,null,null):i=i.copy(null,null,null,null,i.right.insert(e,n,r)),i.fixUp_()}removeMin_(){if(this.left.isEmpty())return Ht.EMPTY_NODE;let e=this;return!e.left.isRed_()&&!e.left.left.isRed_()&&(e=e.moveRedLeft_()),e=e.copy(null,null,null,e.left.removeMin_(),null),e.fixUp_()}remove(e,n){let r,i;if(r=this,n(e,r.key)<0)!r.left.isEmpty()&&!r.left.isRed_()&&!r.left.left.isRed_()&&(r=r.moveRedLeft_()),r=r.copy(null,null,null,r.left.remove(e,n),null);else{if(r.left.isRed_()&&(r=r.rotateRight_()),!r.right.isEmpty()&&!r.right.isRed_()&&!r.right.left.isRed_()&&(r=r.moveRedRight_()),n(e,r.key)===0){if(r.right.isEmpty())return Ht.EMPTY_NODE;i=r.right.min_(),r=r.copy(i.key,i.value,null,null,r.right.removeMin_())}r=r.copy(null,null,null,null,r.right.remove(e,n))}return r.fixUp_()}isRed_(){return this.color}fixUp_(){let e=this;return e.right.isRed_()&&!e.left.isRed_()&&(e=e.rotateLeft_()),e.left.isRed_()&&e.left.left.isRed_()&&(e=e.rotateRight_()),e.left.isRed_()&&e.right.isRed_()&&(e=e.colorFlip_()),e}moveRedLeft_(){let e=this.colorFlip_();return e.right.left.isRed_()&&(e=e.copy(null,null,null,null,e.right.rotateRight_()),e=e.rotateLeft_(),e=e.colorFlip_()),e}moveRedRight_(){let e=this.colorFlip_();return e.left.left.isRed_()&&(e=e.rotateRight_(),e=e.colorFlip_()),e}rotateLeft_(){const e=this.copy(null,null,ot.RED,null,this.right.left);return this.right.copy(null,null,this.color,e,null)}rotateRight_(){const e=this.copy(null,null,ot.RED,this.left.right,null);return this.left.copy(null,null,this.color,null,e)}colorFlip_(){const e=this.left.copy(null,null,!this.left.color,null,null),n=this.right.copy(null,null,!this.right.color,null,null);return this.copy(null,null,!this.color,e,n)}checkMaxDepth_(){const e=this.check_();return Math.pow(2,e)<=this.count()+1}check_(){if(this.isRed_()&&this.left.isRed_())throw new Error("Red node has red child("+this.key+","+this.value+")");if(this.right.isRed_())throw new Error("Right child of ("+this.key+","+this.value+") is red");const e=this.left.check_();if(e!==this.right.check_())throw new Error("Black depths differ");return e+(this.isRed_()?0:1)}}ot.RED=!0;ot.BLACK=!1;class _V{copy(e,n,r,i,s){return this}insert(e,n,r){return new ot(e,n,null)}remove(e,n){return this}count(){return 0}isEmpty(){return!0}inorderTraversal(e){return!1}reverseTraversal(e){return!1}minKey(){return null}maxKey(){return null}check_(){return 0}isRed_(){return!1}}class Ht{constructor(e,n=Ht.EMPTY_NODE){this.comparator_=e,this.root_=n}insert(e,n){return new Ht(this.comparator_,this.root_.insert(e,n,this.comparator_).copy(null,null,ot.BLACK,null,null))}remove(e){return new Ht(this.comparator_,this.root_.remove(e,this.comparator_).copy(null,null,ot.BLACK,null,null))}get(e){let n,r=this.root_;for(;!r.isEmpty();){if(n=this.comparator_(e,r.key),n===0)return r.value;n<0?r=r.left:n>0&&(r=r.right)}return null}getPredecessorKey(e){let n,r=this.root_,i=null;for(;!r.isEmpty();)if(n=this.comparator_(e,r.key),n===0){if(r.left.isEmpty())return i?i.key:null;for(r=r.left;!r.right.isEmpty();)r=r.right;return r.key}else n<0?r=r.left:n>0&&(i=r,r=r.right);throw new Error("Attempted to find predecessor key for a nonexistent key.  What gives?")}isEmpty(){return this.root_.isEmpty()}count(){return this.root_.count()}minKey(){return this.root_.minKey()}maxKey(){return this.root_.maxKey()}inorderTraversal(e){return this.root_.inorderTraversal(e)}reverseTraversal(e){return this.root_.reverseTraversal(e)}getIterator(e){return new Zu(this.root_,null,this.comparator_,!1,e)}getIteratorFrom(e,n){return new Zu(this.root_,e,this.comparator_,!1,n)}getReverseIteratorFrom(e,n){return new Zu(this.root_,e,this.comparator_,!0,n)}getReverseIterator(e){return new Zu(this.root_,null,this.comparator_,!0,e)}}Ht.EMPTY_NODE=new _V;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vV(t,e){return $o(t.name,e.name)}function Jy(t,e){return $o(t,e)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Um;function wV(t){Um=t}const Gk=function(t){return typeof t=="number"?"number:"+Sk(t):"string:"+t},Kk=function(t){if(t.isLeafNode()){const e=t.val();B(typeof e=="string"||typeof e=="number"||typeof e=="object"&&tr(e,".sv"),"Priority must be a string or number.")}else B(t===Um||t.isEmpty(),"priority of unexpected type.");B(t===Um||t.getPriority().isEmpty(),"Priority nodes can't have a priority of their own.")};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let b0;class rt{constructor(e,n=rt.__childrenNodeConstructor.EMPTY_NODE){this.value_=e,this.priorityNode_=n,this.lazyHash_=null,B(this.value_!==void 0&&this.value_!==null,"LeafNode shouldn't be created with null/undefined value."),Kk(this.priorityNode_)}static set __childrenNodeConstructor(e){b0=e}static get __childrenNodeConstructor(){return b0}isLeafNode(){return!0}getPriority(){return this.priorityNode_}updatePriority(e){return new rt(this.value_,e)}getImmediateChild(e){return e===".priority"?this.priorityNode_:rt.__childrenNodeConstructor.EMPTY_NODE}getChild(e){return ie(e)?this:re(e)===".priority"?this.priorityNode_:rt.__childrenNodeConstructor.EMPTY_NODE}hasChild(){return!1}getPredecessorChildName(e,n){return null}updateImmediateChild(e,n){return e===".priority"?this.updatePriority(n):n.isEmpty()&&e!==".priority"?this:rt.__childrenNodeConstructor.EMPTY_NODE.updateImmediateChild(e,n).updatePriority(this.priorityNode_)}updateChild(e,n){const r=re(e);return r===null?n:n.isEmpty()&&r!==".priority"?this:(B(r!==".priority"||xi(e)===1,".priority must be the last token in a path"),this.updateImmediateChild(r,rt.__childrenNodeConstructor.EMPTY_NODE.updateChild(Se(e),n)))}isEmpty(){return!1}numChildren(){return 0}forEachChild(e,n){return!1}val(e){return e&&!this.getPriority().isEmpty()?{".value":this.getValue(),".priority":this.getPriority().val()}:this.getValue()}hash(){if(this.lazyHash_===null){let e="";this.priorityNode_.isEmpty()||(e+="priority:"+Gk(this.priorityNode_.val())+":");const n=typeof this.value_;e+=n+":",n==="number"?e+=Sk(this.value_):e+=this.value_,this.lazyHash_=Ek(e)}return this.lazyHash_}getValue(){return this.value_}compareTo(e){return e===rt.__childrenNodeConstructor.EMPTY_NODE?1:e instanceof rt.__childrenNodeConstructor?-1:(B(e.isLeafNode(),"Unknown node type"),this.compareToLeafNode_(e))}compareToLeafNode_(e){const n=typeof e.value_,r=typeof this.value_,i=rt.VALUE_TYPE_ORDER.indexOf(n),s=rt.VALUE_TYPE_ORDER.indexOf(r);return B(i>=0,"Unknown leaf type: "+n),B(s>=0,"Unknown leaf type: "+r),i===s?r==="object"?0:this.value_<e.value_?-1:this.value_===e.value_?0:1:s-i}withIndex(){return this}isIndexed(){return!0}equals(e){if(e===this)return!0;if(e.isLeafNode()){const n=e;return this.value_===n.value_&&this.priorityNode_.equals(n.priorityNode_)}else return!1}}rt.VALUE_TYPE_ORDER=["object","boolean","number","string"];/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Qk,Yk;function EV(t){Qk=t}function TV(t){Yk=t}class SV extends Ph{compare(e,n){const r=e.node.getPriority(),i=n.node.getPriority(),s=r.compareTo(i);return s===0?$o(e.name,n.name):s}isDefinedOn(e){return!e.getPriority().isEmpty()}indexedValueChanged(e,n){return!e.getPriority().equals(n.getPriority())}minPost(){return se.MIN}maxPost(){return new se(Ci,new rt("[PRIORITY-POST]",Yk))}makePost(e,n){const r=Qk(e);return new se(n,new rt("[PRIORITY-POST]",r))}toString(){return".priority"}}const Me=new SV;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const IV=Math.log(2);class CV{constructor(e){const n=s=>parseInt(Math.log(s)/IV,10),r=s=>parseInt(Array(s+1).join("1"),2);this.count=n(e+1),this.current_=this.count-1;const i=r(this.count);this.bits_=e+1&i}nextBitIsOne(){const e=!(this.bits_&1<<this.current_);return this.current_--,e}}const Id=function(t,e,n,r){t.sort(e);const i=function(u,c){const h=c-u;let p,m;if(h===0)return null;if(h===1)return p=t[u],m=n?n(p):p,new ot(m,p.node,ot.BLACK,null,null);{const y=parseInt(h/2,10)+u,T=i(u,y),A=i(y+1,c);return p=t[y],m=n?n(p):p,new ot(m,p.node,ot.BLACK,T,A)}},s=function(u){let c=null,h=null,p=t.length;const m=function(T,A){const b=p-T,I=p;p-=T;const S=i(b+1,I),k=t[b],M=n?n(k):k;y(new ot(M,k.node,A,null,S))},y=function(T){c?(c.left=T,c=T):(h=T,c=T)};for(let T=0;T<u.count;++T){const A=u.nextBitIsOne(),b=Math.pow(2,u.count-(T+1));A?m(b,ot.BLACK):(m(b,ot.BLACK),m(b,ot.RED))}return h},o=new CV(t.length),a=s(o);return new Ht(r||e,a)};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let np;const Ms={};class _r{constructor(e,n){this.indexes_=e,this.indexSet_=n}static get Default(){return B(Ms&&Me,"ChildrenNode.ts has not been loaded"),np=np||new _r({".priority":Ms},{".priority":Me}),np}get(e){const n=To(this.indexes_,e);if(!n)throw new Error("No index defined for "+e);return n instanceof Ht?n:null}hasIndex(e){return tr(this.indexSet_,e.toString())}addIndex(e,n){B(e!==is,"KeyIndex always exists and isn't meant to be added to the IndexMap.");const r=[];let i=!1;const s=n.getIterator(se.Wrap);let o=s.getNext();for(;o;)i=i||e.isDefinedOn(o.node),r.push(o),o=s.getNext();let a;i?a=Id(r,e.getCompare()):a=Ms;const u=e.toString(),c=Object.assign({},this.indexSet_);c[u]=e;const h=Object.assign({},this.indexes_);return h[u]=a,new _r(h,c)}addToIndexes(e,n){const r=rd(this.indexes_,(i,s)=>{const o=To(this.indexSet_,s);if(B(o,"Missing index implementation for "+s),i===Ms)if(o.isDefinedOn(e.node)){const a=[],u=n.getIterator(se.Wrap);let c=u.getNext();for(;c;)c.name!==e.name&&a.push(c),c=u.getNext();return a.push(e),Id(a,o.getCompare())}else return Ms;else{const a=n.get(e.name);let u=i;return a&&(u=u.remove(new se(e.name,a))),u.insert(e,e.node)}});return new _r(r,this.indexSet_)}removeFromIndexes(e,n){const r=rd(this.indexes_,i=>{if(i===Ms)return i;{const s=n.get(e.name);return s?i.remove(new se(e.name,s)):i}});return new _r(r,this.indexSet_)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let _a;class Y{constructor(e,n,r){this.children_=e,this.priorityNode_=n,this.indexMap_=r,this.lazyHash_=null,this.priorityNode_&&Kk(this.priorityNode_),this.children_.isEmpty()&&B(!this.priorityNode_||this.priorityNode_.isEmpty(),"An empty node cannot have a priority")}static get EMPTY_NODE(){return _a||(_a=new Y(new Ht(Jy),null,_r.Default))}isLeafNode(){return!1}getPriority(){return this.priorityNode_||_a}updatePriority(e){return this.children_.isEmpty()?this:new Y(this.children_,e,this.indexMap_)}getImmediateChild(e){if(e===".priority")return this.getPriority();{const n=this.children_.get(e);return n===null?_a:n}}getChild(e){const n=re(e);return n===null?this:this.getImmediateChild(n).getChild(Se(e))}hasChild(e){return this.children_.get(e)!==null}updateImmediateChild(e,n){if(B(n,"We should always be passing snapshot nodes"),e===".priority")return this.updatePriority(n);{const r=new se(e,n);let i,s;n.isEmpty()?(i=this.children_.remove(e),s=this.indexMap_.removeFromIndexes(r,this.children_)):(i=this.children_.insert(e,n),s=this.indexMap_.addToIndexes(r,this.children_));const o=i.isEmpty()?_a:this.priorityNode_;return new Y(i,o,s)}}updateChild(e,n){const r=re(e);if(r===null)return n;{B(re(e)!==".priority"||xi(e)===1,".priority must be the last token in a path");const i=this.getImmediateChild(r).updateChild(Se(e),n);return this.updateImmediateChild(r,i)}}isEmpty(){return this.children_.isEmpty()}numChildren(){return this.children_.count()}val(e){if(this.isEmpty())return null;const n={};let r=0,i=0,s=!0;if(this.forEachChild(Me,(o,a)=>{n[o]=a.val(e),r++,s&&Y.INTEGER_REGEXP_.test(o)?i=Math.max(i,Number(o)):s=!1}),!e&&s&&i<2*r){const o=[];for(const a in n)o[a]=n[a];return o}else return e&&!this.getPriority().isEmpty()&&(n[".priority"]=this.getPriority().val()),n}hash(){if(this.lazyHash_===null){let e="";this.getPriority().isEmpty()||(e+="priority:"+Gk(this.getPriority().val())+":"),this.forEachChild(Me,(n,r)=>{const i=r.hash();i!==""&&(e+=":"+n+":"+i)}),this.lazyHash_=e===""?"":Ek(e)}return this.lazyHash_}getPredecessorChildName(e,n,r){const i=this.resolveIndex_(r);if(i){const s=i.getPredecessorKey(new se(e,n));return s?s.name:null}else return this.children_.getPredecessorKey(e)}getFirstChildName(e){const n=this.resolveIndex_(e);if(n){const r=n.minKey();return r&&r.name}else return this.children_.minKey()}getFirstChild(e){const n=this.getFirstChildName(e);return n?new se(n,this.children_.get(n)):null}getLastChildName(e){const n=this.resolveIndex_(e);if(n){const r=n.maxKey();return r&&r.name}else return this.children_.maxKey()}getLastChild(e){const n=this.getLastChildName(e);return n?new se(n,this.children_.get(n)):null}forEachChild(e,n){const r=this.resolveIndex_(e);return r?r.inorderTraversal(i=>n(i.name,i.node)):this.children_.inorderTraversal(n)}getIterator(e){return this.getIteratorFrom(e.minPost(),e)}getIteratorFrom(e,n){const r=this.resolveIndex_(n);if(r)return r.getIteratorFrom(e,i=>i);{const i=this.children_.getIteratorFrom(e.name,se.Wrap);let s=i.peek();for(;s!=null&&n.compare(s,e)<0;)i.getNext(),s=i.peek();return i}}getReverseIterator(e){return this.getReverseIteratorFrom(e.maxPost(),e)}getReverseIteratorFrom(e,n){const r=this.resolveIndex_(n);if(r)return r.getReverseIteratorFrom(e,i=>i);{const i=this.children_.getReverseIteratorFrom(e.name,se.Wrap);let s=i.peek();for(;s!=null&&n.compare(s,e)>0;)i.getNext(),s=i.peek();return i}}compareTo(e){return this.isEmpty()?e.isEmpty()?0:-1:e.isLeafNode()||e.isEmpty()?1:e===au?-1:0}withIndex(e){if(e===is||this.indexMap_.hasIndex(e))return this;{const n=this.indexMap_.addIndex(e,this.children_);return new Y(this.children_,this.priorityNode_,n)}}isIndexed(e){return e===is||this.indexMap_.hasIndex(e)}equals(e){if(e===this)return!0;if(e.isLeafNode())return!1;{const n=e;if(this.getPriority().equals(n.getPriority()))if(this.children_.count()===n.children_.count()){const r=this.getIterator(Me),i=n.getIterator(Me);let s=r.getNext(),o=i.getNext();for(;s&&o;){if(s.name!==o.name||!s.node.equals(o.node))return!1;s=r.getNext(),o=i.getNext()}return s===null&&o===null}else return!1;else return!1}}resolveIndex_(e){return e===is?null:this.indexMap_.get(e.toString())}}Y.INTEGER_REGEXP_=/^(0|[1-9]\d*)$/;class xV extends Y{constructor(){super(new Ht(Jy),Y.EMPTY_NODE,_r.Default)}compareTo(e){return e===this?0:1}equals(e){return e===this}getPriority(){return this}getImmediateChild(e){return Y.EMPTY_NODE}isEmpty(){return!1}}const au=new xV;Object.defineProperties(se,{MIN:{value:new se(ms,Y.EMPTY_NODE)},MAX:{value:new se(Ci,au)}});qk.__EMPTY_NODE=Y.EMPTY_NODE;rt.__childrenNodeConstructor=Y;wV(au);TV(au);/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const kV=!0;function dt(t,e=null){if(t===null)return Y.EMPTY_NODE;if(typeof t=="object"&&".priority"in t&&(e=t[".priority"]),B(e===null||typeof e=="string"||typeof e=="number"||typeof e=="object"&&".sv"in e,"Invalid priority type found: "+typeof e),typeof t=="object"&&".value"in t&&t[".value"]!==null&&(t=t[".value"]),typeof t!="object"||".sv"in t){const n=t;return new rt(n,dt(e))}if(!(t instanceof Array)&&kV){const n=[];let r=!1;if(Xt(t,(o,a)=>{if(o.substring(0,1)!=="."){const u=dt(a);u.isEmpty()||(r=r||!u.getPriority().isEmpty(),n.push(new se(o,u)))}}),n.length===0)return Y.EMPTY_NODE;const s=Id(n,vV,o=>o.name,Jy);if(r){const o=Id(n,Me.getCompare());return new Y(s,dt(e),new _r({".priority":o},{".priority":Me}))}else return new Y(s,dt(e),_r.Default)}else{let n=Y.EMPTY_NODE;return Xt(t,(r,i)=>{if(tr(t,r)&&r.substring(0,1)!=="."){const s=dt(i);(s.isLeafNode()||!s.isEmpty())&&(n=n.updateImmediateChild(r,s))}}),n.updatePriority(dt(e))}}EV(dt);/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Zy extends Ph{constructor(e){super(),this.indexPath_=e,B(!ie(e)&&re(e)!==".priority","Can't create PathIndex with empty path or .priority key")}extractChild(e){return e.getChild(this.indexPath_)}isDefinedOn(e){return!e.getChild(this.indexPath_).isEmpty()}compare(e,n){const r=this.extractChild(e.node),i=this.extractChild(n.node),s=r.compareTo(i);return s===0?$o(e.name,n.name):s}makePost(e,n){const r=dt(e),i=Y.EMPTY_NODE.updateChild(this.indexPath_,r);return new se(n,i)}maxPost(){const e=Y.EMPTY_NODE.updateChild(this.indexPath_,au);return new se(Ci,e)}toString(){return Wk(this.indexPath_,0).join("/")}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class AV extends Ph{compare(e,n){const r=e.node.compareTo(n.node);return r===0?$o(e.name,n.name):r}isDefinedOn(e){return!0}indexedValueChanged(e,n){return!e.equals(n)}minPost(){return se.MIN}maxPost(){return se.MAX}makePost(e,n){const r=dt(e);return new se(n,r)}toString(){return".value"}}const Xk=new AV;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Jk(t){return{type:"value",snapshotNode:t}}function Po(t,e){return{type:"child_added",snapshotNode:e,childName:t}}function Nl(t,e){return{type:"child_removed",snapshotNode:e,childName:t}}function Dl(t,e,n){return{type:"child_changed",snapshotNode:e,childName:t,oldSnap:n}}function RV(t,e){return{type:"child_moved",snapshotNode:e,childName:t}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class e_{constructor(e){this.index_=e}updateChild(e,n,r,i,s,o){B(e.isIndexed(this.index_),"A node must be indexed if only a child is updated");const a=e.getImmediateChild(n);return a.getChild(i).equals(r.getChild(i))&&a.isEmpty()===r.isEmpty()||(o!=null&&(r.isEmpty()?e.hasChild(n)?o.trackChildChange(Nl(n,a)):B(e.isLeafNode(),"A child remove without an old child only makes sense on a leaf node"):a.isEmpty()?o.trackChildChange(Po(n,r)):o.trackChildChange(Dl(n,r,a))),e.isLeafNode()&&r.isEmpty())?e:e.updateImmediateChild(n,r).withIndex(this.index_)}updateFullNode(e,n,r){return r!=null&&(e.isLeafNode()||e.forEachChild(Me,(i,s)=>{n.hasChild(i)||r.trackChildChange(Nl(i,s))}),n.isLeafNode()||n.forEachChild(Me,(i,s)=>{if(e.hasChild(i)){const o=e.getImmediateChild(i);o.equals(s)||r.trackChildChange(Dl(i,s,o))}else r.trackChildChange(Po(i,s))})),n.withIndex(this.index_)}updatePriority(e,n){return e.isEmpty()?Y.EMPTY_NODE:e.updatePriority(n)}filtersNodes(){return!1}getIndexedFilter(){return this}getIndex(){return this.index_}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ol{constructor(e){this.indexedFilter_=new e_(e.getIndex()),this.index_=e.getIndex(),this.startPost_=Ol.getStartPost_(e),this.endPost_=Ol.getEndPost_(e),this.startIsInclusive_=!e.startAfterSet_,this.endIsInclusive_=!e.endBeforeSet_}getStartPost(){return this.startPost_}getEndPost(){return this.endPost_}matches(e){const n=this.startIsInclusive_?this.index_.compare(this.getStartPost(),e)<=0:this.index_.compare(this.getStartPost(),e)<0,r=this.endIsInclusive_?this.index_.compare(e,this.getEndPost())<=0:this.index_.compare(e,this.getEndPost())<0;return n&&r}updateChild(e,n,r,i,s,o){return this.matches(new se(n,r))||(r=Y.EMPTY_NODE),this.indexedFilter_.updateChild(e,n,r,i,s,o)}updateFullNode(e,n,r){n.isLeafNode()&&(n=Y.EMPTY_NODE);let i=n.withIndex(this.index_);i=i.updatePriority(Y.EMPTY_NODE);const s=this;return n.forEachChild(Me,(o,a)=>{s.matches(new se(o,a))||(i=i.updateImmediateChild(o,Y.EMPTY_NODE))}),this.indexedFilter_.updateFullNode(e,i,r)}updatePriority(e,n){return e}filtersNodes(){return!0}getIndexedFilter(){return this.indexedFilter_}getIndex(){return this.index_}static getStartPost_(e){if(e.hasStart()){const n=e.getIndexStartName();return e.getIndex().makePost(e.getIndexStartValue(),n)}else return e.getIndex().minPost()}static getEndPost_(e){if(e.hasEnd()){const n=e.getIndexEndName();return e.getIndex().makePost(e.getIndexEndValue(),n)}else return e.getIndex().maxPost()}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class bV{constructor(e){this.withinDirectionalStart=n=>this.reverse_?this.withinEndPost(n):this.withinStartPost(n),this.withinDirectionalEnd=n=>this.reverse_?this.withinStartPost(n):this.withinEndPost(n),this.withinStartPost=n=>{const r=this.index_.compare(this.rangedFilter_.getStartPost(),n);return this.startIsInclusive_?r<=0:r<0},this.withinEndPost=n=>{const r=this.index_.compare(n,this.rangedFilter_.getEndPost());return this.endIsInclusive_?r<=0:r<0},this.rangedFilter_=new Ol(e),this.index_=e.getIndex(),this.limit_=e.getLimit(),this.reverse_=!e.isViewFromLeft(),this.startIsInclusive_=!e.startAfterSet_,this.endIsInclusive_=!e.endBeforeSet_}updateChild(e,n,r,i,s,o){return this.rangedFilter_.matches(new se(n,r))||(r=Y.EMPTY_NODE),e.getImmediateChild(n).equals(r)?e:e.numChildren()<this.limit_?this.rangedFilter_.getIndexedFilter().updateChild(e,n,r,i,s,o):this.fullLimitUpdateChild_(e,n,r,s,o)}updateFullNode(e,n,r){let i;if(n.isLeafNode()||n.isEmpty())i=Y.EMPTY_NODE.withIndex(this.index_);else if(this.limit_*2<n.numChildren()&&n.isIndexed(this.index_)){i=Y.EMPTY_NODE.withIndex(this.index_);let s;this.reverse_?s=n.getReverseIteratorFrom(this.rangedFilter_.getEndPost(),this.index_):s=n.getIteratorFrom(this.rangedFilter_.getStartPost(),this.index_);let o=0;for(;s.hasNext()&&o<this.limit_;){const a=s.getNext();if(this.withinDirectionalStart(a))if(this.withinDirectionalEnd(a))i=i.updateImmediateChild(a.name,a.node),o++;else break;else continue}}else{i=n.withIndex(this.index_),i=i.updatePriority(Y.EMPTY_NODE);let s;this.reverse_?s=i.getReverseIterator(this.index_):s=i.getIterator(this.index_);let o=0;for(;s.hasNext();){const a=s.getNext();o<this.limit_&&this.withinDirectionalStart(a)&&this.withinDirectionalEnd(a)?o++:i=i.updateImmediateChild(a.name,Y.EMPTY_NODE)}}return this.rangedFilter_.getIndexedFilter().updateFullNode(e,i,r)}updatePriority(e,n){return e}filtersNodes(){return!0}getIndexedFilter(){return this.rangedFilter_.getIndexedFilter()}getIndex(){return this.index_}fullLimitUpdateChild_(e,n,r,i,s){let o;if(this.reverse_){const p=this.index_.getCompare();o=(m,y)=>p(y,m)}else o=this.index_.getCompare();const a=e;B(a.numChildren()===this.limit_,"");const u=new se(n,r),c=this.reverse_?a.getFirstChild(this.index_):a.getLastChild(this.index_),h=this.rangedFilter_.matches(u);if(a.hasChild(n)){const p=a.getImmediateChild(n);let m=i.getChildAfterChild(this.index_,c,this.reverse_);for(;m!=null&&(m.name===n||a.hasChild(m.name));)m=i.getChildAfterChild(this.index_,m,this.reverse_);const y=m==null?1:o(m,u);if(h&&!r.isEmpty()&&y>=0)return s!=null&&s.trackChildChange(Dl(n,r,p)),a.updateImmediateChild(n,r);{s!=null&&s.trackChildChange(Nl(n,p));const A=a.updateImmediateChild(n,Y.EMPTY_NODE);return m!=null&&this.rangedFilter_.matches(m)?(s!=null&&s.trackChildChange(Po(m.name,m.node)),A.updateImmediateChild(m.name,m.node)):A}}else return r.isEmpty()?e:h&&o(c,u)>=0?(s!=null&&(s.trackChildChange(Nl(c.name,c.node)),s.trackChildChange(Po(n,r))),a.updateImmediateChild(n,r).updateImmediateChild(c.name,Y.EMPTY_NODE)):e}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class t_{constructor(){this.limitSet_=!1,this.startSet_=!1,this.startNameSet_=!1,this.startAfterSet_=!1,this.endSet_=!1,this.endNameSet_=!1,this.endBeforeSet_=!1,this.limit_=0,this.viewFrom_="",this.indexStartValue_=null,this.indexStartName_="",this.indexEndValue_=null,this.indexEndName_="",this.index_=Me}hasStart(){return this.startSet_}isViewFromLeft(){return this.viewFrom_===""?this.startSet_:this.viewFrom_==="l"}getIndexStartValue(){return B(this.startSet_,"Only valid if start has been set"),this.indexStartValue_}getIndexStartName(){return B(this.startSet_,"Only valid if start has been set"),this.startNameSet_?this.indexStartName_:ms}hasEnd(){return this.endSet_}getIndexEndValue(){return B(this.endSet_,"Only valid if end has been set"),this.indexEndValue_}getIndexEndName(){return B(this.endSet_,"Only valid if end has been set"),this.endNameSet_?this.indexEndName_:Ci}hasLimit(){return this.limitSet_}hasAnchoredLimit(){return this.limitSet_&&this.viewFrom_!==""}getLimit(){return B(this.limitSet_,"Only valid if limit has been set"),this.limit_}getIndex(){return this.index_}loadsAllData(){return!(this.startSet_||this.endSet_||this.limitSet_)}isDefault(){return this.loadsAllData()&&this.index_===Me}copy(){const e=new t_;return e.limitSet_=this.limitSet_,e.limit_=this.limit_,e.startSet_=this.startSet_,e.startAfterSet_=this.startAfterSet_,e.indexStartValue_=this.indexStartValue_,e.startNameSet_=this.startNameSet_,e.indexStartName_=this.indexStartName_,e.endSet_=this.endSet_,e.endBeforeSet_=this.endBeforeSet_,e.indexEndValue_=this.indexEndValue_,e.endNameSet_=this.endNameSet_,e.indexEndName_=this.indexEndName_,e.index_=this.index_,e.viewFrom_=this.viewFrom_,e}}function PV(t){return t.loadsAllData()?new e_(t.getIndex()):t.hasLimit()?new bV(t):new Ol(t)}function NV(t,e){const n=t.copy();return n.limitSet_=!0,n.limit_=e,n.viewFrom_="r",n}function DV(t,e){const n=t.copy();return n.index_=e,n}function P0(t){const e={};if(t.isDefault())return e;let n;if(t.index_===Me?n="$priority":t.index_===Xk?n="$value":t.index_===is?n="$key":(B(t.index_ instanceof Zy,"Unrecognized index type!"),n=t.index_.toString()),e.orderBy=at(n),t.startSet_){const r=t.startAfterSet_?"startAfter":"startAt";e[r]=at(t.indexStartValue_),t.startNameSet_&&(e[r]+=","+at(t.indexStartName_))}if(t.endSet_){const r=t.endBeforeSet_?"endBefore":"endAt";e[r]=at(t.indexEndValue_),t.endNameSet_&&(e[r]+=","+at(t.indexEndName_))}return t.limitSet_&&(t.isViewFromLeft()?e.limitToFirst=t.limit_:e.limitToLast=t.limit_),e}function N0(t){const e={};if(t.startSet_&&(e.sp=t.indexStartValue_,t.startNameSet_&&(e.sn=t.indexStartName_),e.sin=!t.startAfterSet_),t.endSet_&&(e.ep=t.indexEndValue_,t.endNameSet_&&(e.en=t.indexEndName_),e.ein=!t.endBeforeSet_),t.limitSet_){e.l=t.limit_;let n=t.viewFrom_;n===""&&(t.isViewFromLeft()?n="l":n="r"),e.vf=n}return t.index_!==Me&&(e.i=t.index_.toString()),e}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Cd extends Uk{constructor(e,n,r,i){super(),this.repoInfo_=e,this.onDataUpdate_=n,this.authTokenProvider_=r,this.appCheckTokenProvider_=i,this.log_=ou("p:rest:"),this.listens_={}}reportStats(e){throw new Error("Method not implemented.")}static getListenId_(e,n){return n!==void 0?"tag$"+n:(B(e._queryParams.isDefault(),"should have a tag if it's not a default query."),e._path.toString())}listen(e,n,r,i){const s=e._path.toString();this.log_("Listen called for "+s+" "+e._queryIdentifier);const o=Cd.getListenId_(e,r),a={};this.listens_[o]=a;const u=P0(e._queryParams);this.restRequest_(s+".json",u,(c,h)=>{let p=h;if(c===404&&(p=null,c=null),c===null&&this.onDataUpdate_(s,p,!1,r),To(this.listens_,o)===a){let m;c?c===401?m="permission_denied":m="rest_error:"+c:m="ok",i(m,null)}})}unlisten(e,n){const r=Cd.getListenId_(e,n);delete this.listens_[r]}get(e){const n=P0(e._queryParams),r=e._path.toString(),i=new nh;return this.restRequest_(r+".json",n,(s,o)=>{let a=o;s===404&&(a=null,s=null),s===null?(this.onDataUpdate_(r,a,!1,null),i.resolve(a)):i.reject(new Error(a))}),i.promise}refreshAuthToken(e){}restRequest_(e,n={},r){return n.format="export",Promise.all([this.authTokenProvider_.getToken(!1),this.appCheckTokenProvider_.getToken(!1)]).then(([i,s])=>{i&&i.accessToken&&(n.auth=i.accessToken),s&&s.token&&(n.ac=s.token);const o=(this.repoInfo_.secure?"https://":"http://")+this.repoInfo_.host+e+"?ns="+this.repoInfo_.namespace+Vo(n);this.log_("Sending REST request for "+o);const a=new XMLHttpRequest;a.onreadystatechange=()=>{if(r&&a.readyState===4){this.log_("REST Response for "+o+" received. status:",a.status,"response:",a.responseText);let u=null;if(a.status>=200&&a.status<300){try{u=wl(a.responseText)}catch{Yt("Failed to parse JSON response for "+o+": "+a.responseText)}r(null,u)}else a.status!==401&&a.status!==404&&Yt("Got unsuccessful REST response for "+o+" Status: "+a.status),r(a.status);r=null}},a.open("GET",o,!0),a.send()})}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class OV{constructor(){this.rootNode_=Y.EMPTY_NODE}getNode(e){return this.rootNode_.getChild(e)}updateSnapshot(e,n){this.rootNode_=this.rootNode_.updateChild(e,n)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function xd(){return{value:null,children:new Map}}function Zk(t,e,n){if(ie(e))t.value=n,t.children.clear();else if(t.value!==null)t.value=t.value.updateChild(e,n);else{const r=re(e);t.children.has(r)||t.children.set(r,xd());const i=t.children.get(r);e=Se(e),Zk(i,e,n)}}function Bm(t,e,n){t.value!==null?n(e,t.value):MV(t,(r,i)=>{const s=new we(e.toString()+"/"+r);Bm(i,s,n)})}function MV(t,e){t.children.forEach((n,r)=>{e(r,n)})}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class LV{constructor(e){this.collection_=e,this.last_=null}get(){const e=this.collection_.get(),n=Object.assign({},e);return this.last_&&Xt(this.last_,(r,i)=>{n[r]=n[r]-i}),this.last_=e,n}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const D0=10*1e3,jV=30*1e3,FV=5*60*1e3;class VV{constructor(e,n){this.server_=n,this.statsToReport_={},this.statsListener_=new LV(e);const r=D0+(jV-D0)*Math.random();Xa(this.reportStats_.bind(this),Math.floor(r))}reportStats_(){const e=this.statsListener_.get(),n={};let r=!1;Xt(e,(i,s)=>{s>0&&tr(this.statsToReport_,i)&&(n[i]=s,r=!0)}),r&&this.server_.reportStats(n),Xa(this.reportStats_.bind(this),Math.floor(Math.random()*2*FV))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var bn;(function(t){t[t.OVERWRITE=0]="OVERWRITE",t[t.MERGE=1]="MERGE",t[t.ACK_USER_WRITE=2]="ACK_USER_WRITE",t[t.LISTEN_COMPLETE=3]="LISTEN_COMPLETE"})(bn||(bn={}));function e1(){return{fromUser:!0,fromServer:!1,queryId:null,tagged:!1}}function n_(){return{fromUser:!1,fromServer:!0,queryId:null,tagged:!1}}function r_(t){return{fromUser:!1,fromServer:!0,queryId:t,tagged:!0}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class kd{constructor(e,n,r){this.path=e,this.affectedTree=n,this.revert=r,this.type=bn.ACK_USER_WRITE,this.source=e1()}operationForChild(e){if(ie(this.path)){if(this.affectedTree.value!=null)return B(this.affectedTree.children.isEmpty(),"affectedTree should not have overlapping affected paths."),this;{const n=this.affectedTree.subtree(new we(e));return new kd(fe(),n,this.revert)}}else return B(re(this.path)===e,"operationForChild called for unrelated child."),new kd(Se(this.path),this.affectedTree,this.revert)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ml{constructor(e,n){this.source=e,this.path=n,this.type=bn.LISTEN_COMPLETE}operationForChild(e){return ie(this.path)?new Ml(this.source,fe()):new Ml(this.source,Se(this.path))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gs{constructor(e,n,r){this.source=e,this.path=n,this.snap=r,this.type=bn.OVERWRITE}operationForChild(e){return ie(this.path)?new gs(this.source,fe(),this.snap.getImmediateChild(e)):new gs(this.source,Se(this.path),this.snap)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ll{constructor(e,n,r){this.source=e,this.path=n,this.children=r,this.type=bn.MERGE}operationForChild(e){if(ie(this.path)){const n=this.children.subtree(new we(e));return n.isEmpty()?null:n.value?new gs(this.source,fe(),n.value):new Ll(this.source,fe(),n)}else return B(re(this.path)===e,"Can't get a merge for a child not on the path of the operation"),new Ll(this.source,Se(this.path),this.children)}toString(){return"Operation("+this.path+": "+this.source.toString()+" merge: "+this.children.toString()+")"}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ys{constructor(e,n,r){this.node_=e,this.fullyInitialized_=n,this.filtered_=r}isFullyInitialized(){return this.fullyInitialized_}isFiltered(){return this.filtered_}isCompleteForPath(e){if(ie(e))return this.isFullyInitialized()&&!this.filtered_;const n=re(e);return this.isCompleteForChild(n)}isCompleteForChild(e){return this.isFullyInitialized()&&!this.filtered_||this.node_.hasChild(e)}getNode(){return this.node_}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class UV{constructor(e){this.query_=e,this.index_=this.query_._queryParams.getIndex()}}function BV(t,e,n,r){const i=[],s=[];return e.forEach(o=>{o.type==="child_changed"&&t.index_.indexedValueChanged(o.oldSnap,o.snapshotNode)&&s.push(RV(o.childName,o.snapshotNode))}),va(t,i,"child_removed",e,r,n),va(t,i,"child_added",e,r,n),va(t,i,"child_moved",s,r,n),va(t,i,"child_changed",e,r,n),va(t,i,"value",e,r,n),i}function va(t,e,n,r,i,s){const o=r.filter(a=>a.type===n);o.sort((a,u)=>WV(t,a,u)),o.forEach(a=>{const u=zV(t,a,s);i.forEach(c=>{c.respondsTo(a.type)&&e.push(c.createEvent(u,t.query_))})})}function zV(t,e,n){return e.type==="value"||e.type==="child_removed"||(e.prevName=n.getPredecessorChildName(e.childName,e.snapshotNode,t.index_)),e}function WV(t,e,n){if(e.childName==null||n.childName==null)throw Fo("Should only compare child_ events.");const r=new se(e.childName,e.snapshotNode),i=new se(n.childName,n.snapshotNode);return t.index_.compare(r,i)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Nh(t,e){return{eventCache:t,serverCache:e}}function Ja(t,e,n,r){return Nh(new ys(e,n,r),t.serverCache)}function t1(t,e,n,r){return Nh(t.eventCache,new ys(e,n,r))}function zm(t){return t.eventCache.isFullyInitialized()?t.eventCache.getNode():null}function _s(t){return t.serverCache.isFullyInitialized()?t.serverCache.getNode():null}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let rp;const $V=()=>(rp||(rp=new Ht(RF)),rp);class Re{constructor(e,n=$V()){this.value=e,this.children=n}static fromObject(e){let n=new Re(null);return Xt(e,(r,i)=>{n=n.set(new we(r),i)}),n}isEmpty(){return this.value===null&&this.children.isEmpty()}findRootMostMatchingPathAndValue(e,n){if(this.value!=null&&n(this.value))return{path:fe(),value:this.value};if(ie(e))return null;{const r=re(e),i=this.children.get(r);if(i!==null){const s=i.findRootMostMatchingPathAndValue(Se(e),n);return s!=null?{path:Je(new we(r),s.path),value:s.value}:null}else return null}}findRootMostValueAndPath(e){return this.findRootMostMatchingPathAndValue(e,()=>!0)}subtree(e){if(ie(e))return this;{const n=re(e),r=this.children.get(n);return r!==null?r.subtree(Se(e)):new Re(null)}}set(e,n){if(ie(e))return new Re(n,this.children);{const r=re(e),s=(this.children.get(r)||new Re(null)).set(Se(e),n),o=this.children.insert(r,s);return new Re(this.value,o)}}remove(e){if(ie(e))return this.children.isEmpty()?new Re(null):new Re(null,this.children);{const n=re(e),r=this.children.get(n);if(r){const i=r.remove(Se(e));let s;return i.isEmpty()?s=this.children.remove(n):s=this.children.insert(n,i),this.value===null&&s.isEmpty()?new Re(null):new Re(this.value,s)}else return this}}get(e){if(ie(e))return this.value;{const n=re(e),r=this.children.get(n);return r?r.get(Se(e)):null}}setTree(e,n){if(ie(e))return n;{const r=re(e),s=(this.children.get(r)||new Re(null)).setTree(Se(e),n);let o;return s.isEmpty()?o=this.children.remove(r):o=this.children.insert(r,s),new Re(this.value,o)}}fold(e){return this.fold_(fe(),e)}fold_(e,n){const r={};return this.children.inorderTraversal((i,s)=>{r[i]=s.fold_(Je(e,i),n)}),n(e,this.value,r)}findOnPath(e,n){return this.findOnPath_(e,fe(),n)}findOnPath_(e,n,r){const i=this.value?r(n,this.value):!1;if(i)return i;if(ie(e))return null;{const s=re(e),o=this.children.get(s);return o?o.findOnPath_(Se(e),Je(n,s),r):null}}foreachOnPath(e,n){return this.foreachOnPath_(e,fe(),n)}foreachOnPath_(e,n,r){if(ie(e))return this;{this.value&&r(n,this.value);const i=re(e),s=this.children.get(i);return s?s.foreachOnPath_(Se(e),Je(n,i),r):new Re(null)}}foreach(e){this.foreach_(fe(),e)}foreach_(e,n){this.children.inorderTraversal((r,i)=>{i.foreach_(Je(e,r),n)}),this.value&&n(e,this.value)}foreachChild(e){this.children.inorderTraversal((n,r)=>{r.value&&e(n,r.value)})}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class On{constructor(e){this.writeTree_=e}static empty(){return new On(new Re(null))}}function Za(t,e,n){if(ie(e))return new On(new Re(n));{const r=t.writeTree_.findRootMostValueAndPath(e);if(r!=null){const i=r.path;let s=r.value;const o=$t(i,e);return s=s.updateChild(o,n),new On(t.writeTree_.set(i,s))}else{const i=new Re(n),s=t.writeTree_.setTree(e,i);return new On(s)}}}function O0(t,e,n){let r=t;return Xt(n,(i,s)=>{r=Za(r,Je(e,i),s)}),r}function M0(t,e){if(ie(e))return On.empty();{const n=t.writeTree_.setTree(e,new Re(null));return new On(n)}}function Wm(t,e){return Rs(t,e)!=null}function Rs(t,e){const n=t.writeTree_.findRootMostValueAndPath(e);return n!=null?t.writeTree_.get(n.path).getChild($t(n.path,e)):null}function L0(t){const e=[],n=t.writeTree_.value;return n!=null?n.isLeafNode()||n.forEachChild(Me,(r,i)=>{e.push(new se(r,i))}):t.writeTree_.children.inorderTraversal((r,i)=>{i.value!=null&&e.push(new se(r,i.value))}),e}function _i(t,e){if(ie(e))return t;{const n=Rs(t,e);return n!=null?new On(new Re(n)):new On(t.writeTree_.subtree(e))}}function $m(t){return t.writeTree_.isEmpty()}function No(t,e){return n1(fe(),t.writeTree_,e)}function n1(t,e,n){if(e.value!=null)return n.updateChild(t,e.value);{let r=null;return e.children.inorderTraversal((i,s)=>{i===".priority"?(B(s.value!==null,"Priority writes must always be leaf nodes"),r=s.value):n=n1(Je(t,i),s,n)}),!n.getChild(t).isEmpty()&&r!==null&&(n=n.updateChild(Je(t,".priority"),r)),n}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function i_(t,e){return o1(e,t)}function HV(t,e,n,r,i){B(r>t.lastWriteId,"Stacking an older write on top of newer ones"),i===void 0&&(i=!0),t.allWrites.push({path:e,snap:n,writeId:r,visible:i}),i&&(t.visibleWrites=Za(t.visibleWrites,e,n)),t.lastWriteId=r}function qV(t,e){for(let n=0;n<t.allWrites.length;n++){const r=t.allWrites[n];if(r.writeId===e)return r}return null}function GV(t,e){const n=t.allWrites.findIndex(a=>a.writeId===e);B(n>=0,"removeWrite called with nonexistent writeId.");const r=t.allWrites[n];t.allWrites.splice(n,1);let i=r.visible,s=!1,o=t.allWrites.length-1;for(;i&&o>=0;){const a=t.allWrites[o];a.visible&&(o>=n&&KV(a,r.path)?i=!1:Rn(r.path,a.path)&&(s=!0)),o--}if(i){if(s)return QV(t),!0;if(r.snap)t.visibleWrites=M0(t.visibleWrites,r.path);else{const a=r.children;Xt(a,u=>{t.visibleWrites=M0(t.visibleWrites,Je(r.path,u))})}return!0}else return!1}function KV(t,e){if(t.snap)return Rn(t.path,e);for(const n in t.children)if(t.children.hasOwnProperty(n)&&Rn(Je(t.path,n),e))return!0;return!1}function QV(t){t.visibleWrites=r1(t.allWrites,YV,fe()),t.allWrites.length>0?t.lastWriteId=t.allWrites[t.allWrites.length-1].writeId:t.lastWriteId=-1}function YV(t){return t.visible}function r1(t,e,n){let r=On.empty();for(let i=0;i<t.length;++i){const s=t[i];if(e(s)){const o=s.path;let a;if(s.snap)Rn(n,o)?(a=$t(n,o),r=Za(r,a,s.snap)):Rn(o,n)&&(a=$t(o,n),r=Za(r,fe(),s.snap.getChild(a)));else if(s.children){if(Rn(n,o))a=$t(n,o),r=O0(r,a,s.children);else if(Rn(o,n))if(a=$t(o,n),ie(a))r=O0(r,fe(),s.children);else{const u=To(s.children,re(a));if(u){const c=u.getChild(Se(a));r=Za(r,fe(),c)}}}else throw Fo("WriteRecord should have .snap or .children")}}return r}function i1(t,e,n,r,i){if(!r&&!i){const s=Rs(t.visibleWrites,e);if(s!=null)return s;{const o=_i(t.visibleWrites,e);if($m(o))return n;if(n==null&&!Wm(o,fe()))return null;{const a=n||Y.EMPTY_NODE;return No(o,a)}}}else{const s=_i(t.visibleWrites,e);if(!i&&$m(s))return n;if(!i&&n==null&&!Wm(s,fe()))return null;{const o=function(c){return(c.visible||i)&&(!r||!~r.indexOf(c.writeId))&&(Rn(c.path,e)||Rn(e,c.path))},a=r1(t.allWrites,o,e),u=n||Y.EMPTY_NODE;return No(a,u)}}}function XV(t,e,n){let r=Y.EMPTY_NODE;const i=Rs(t.visibleWrites,e);if(i)return i.isLeafNode()||i.forEachChild(Me,(s,o)=>{r=r.updateImmediateChild(s,o)}),r;if(n){const s=_i(t.visibleWrites,e);return n.forEachChild(Me,(o,a)=>{const u=No(_i(s,new we(o)),a);r=r.updateImmediateChild(o,u)}),L0(s).forEach(o=>{r=r.updateImmediateChild(o.name,o.node)}),r}else{const s=_i(t.visibleWrites,e);return L0(s).forEach(o=>{r=r.updateImmediateChild(o.name,o.node)}),r}}function JV(t,e,n,r,i){B(r||i,"Either existingEventSnap or existingServerSnap must exist");const s=Je(e,n);if(Wm(t.visibleWrites,s))return null;{const o=_i(t.visibleWrites,s);return $m(o)?i.getChild(n):No(o,i.getChild(n))}}function ZV(t,e,n,r){const i=Je(e,n),s=Rs(t.visibleWrites,i);if(s!=null)return s;if(r.isCompleteForChild(n)){const o=_i(t.visibleWrites,i);return No(o,r.getNode().getImmediateChild(n))}else return null}function e4(t,e){return Rs(t.visibleWrites,e)}function t4(t,e,n,r,i,s,o){let a;const u=_i(t.visibleWrites,e),c=Rs(u,fe());if(c!=null)a=c;else if(n!=null)a=No(u,n);else return[];if(a=a.withIndex(o),!a.isEmpty()&&!a.isLeafNode()){const h=[],p=o.getCompare(),m=s?a.getReverseIteratorFrom(r,o):a.getIteratorFrom(r,o);let y=m.getNext();for(;y&&h.length<i;)p(y,r)!==0&&h.push(y),y=m.getNext();return h}else return[]}function n4(){return{visibleWrites:On.empty(),allWrites:[],lastWriteId:-1}}function Ad(t,e,n,r){return i1(t.writeTree,t.treePath,e,n,r)}function s_(t,e){return XV(t.writeTree,t.treePath,e)}function j0(t,e,n,r){return JV(t.writeTree,t.treePath,e,n,r)}function Rd(t,e){return e4(t.writeTree,Je(t.treePath,e))}function r4(t,e,n,r,i,s){return t4(t.writeTree,t.treePath,e,n,r,i,s)}function o_(t,e,n){return ZV(t.writeTree,t.treePath,e,n)}function s1(t,e){return o1(Je(t.treePath,e),t.writeTree)}function o1(t,e){return{treePath:t,writeTree:e}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class i4{constructor(){this.changeMap=new Map}trackChildChange(e){const n=e.type,r=e.childName;B(n==="child_added"||n==="child_changed"||n==="child_removed","Only child changes supported for tracking"),B(r!==".priority","Only non-priority child changes can be tracked.");const i=this.changeMap.get(r);if(i){const s=i.type;if(n==="child_added"&&s==="child_removed")this.changeMap.set(r,Dl(r,e.snapshotNode,i.snapshotNode));else if(n==="child_removed"&&s==="child_added")this.changeMap.delete(r);else if(n==="child_removed"&&s==="child_changed")this.changeMap.set(r,Nl(r,i.oldSnap));else if(n==="child_changed"&&s==="child_added")this.changeMap.set(r,Po(r,e.snapshotNode));else if(n==="child_changed"&&s==="child_changed")this.changeMap.set(r,Dl(r,e.snapshotNode,i.oldSnap));else throw Fo("Illegal combination of changes: "+e+" occurred after "+i)}else this.changeMap.set(r,e)}getChanges(){return Array.from(this.changeMap.values())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class s4{getCompleteChild(e){return null}getChildAfterChild(e,n,r){return null}}const a1=new s4;class a_{constructor(e,n,r=null){this.writes_=e,this.viewCache_=n,this.optCompleteServerCache_=r}getCompleteChild(e){const n=this.viewCache_.eventCache;if(n.isCompleteForChild(e))return n.getNode().getImmediateChild(e);{const r=this.optCompleteServerCache_!=null?new ys(this.optCompleteServerCache_,!0,!1):this.viewCache_.serverCache;return o_(this.writes_,e,r)}}getChildAfterChild(e,n,r){const i=this.optCompleteServerCache_!=null?this.optCompleteServerCache_:_s(this.viewCache_),s=r4(this.writes_,i,n,1,r,e);return s.length===0?null:s[0]}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function o4(t){return{filter:t}}function a4(t,e){B(e.eventCache.getNode().isIndexed(t.filter.getIndex()),"Event snap not indexed"),B(e.serverCache.getNode().isIndexed(t.filter.getIndex()),"Server snap not indexed")}function l4(t,e,n,r,i){const s=new i4;let o,a;if(n.type===bn.OVERWRITE){const c=n;c.source.fromUser?o=Hm(t,e,c.path,c.snap,r,i,s):(B(c.source.fromServer,"Unknown source."),a=c.source.tagged||e.serverCache.isFiltered()&&!ie(c.path),o=bd(t,e,c.path,c.snap,r,i,a,s))}else if(n.type===bn.MERGE){const c=n;c.source.fromUser?o=c4(t,e,c.path,c.children,r,i,s):(B(c.source.fromServer,"Unknown source."),a=c.source.tagged||e.serverCache.isFiltered(),o=qm(t,e,c.path,c.children,r,i,a,s))}else if(n.type===bn.ACK_USER_WRITE){const c=n;c.revert?o=f4(t,e,c.path,r,i,s):o=d4(t,e,c.path,c.affectedTree,r,i,s)}else if(n.type===bn.LISTEN_COMPLETE)o=h4(t,e,n.path,r,s);else throw Fo("Unknown operation type: "+n.type);const u=s.getChanges();return u4(e,o,u),{viewCache:o,changes:u}}function u4(t,e,n){const r=e.eventCache;if(r.isFullyInitialized()){const i=r.getNode().isLeafNode()||r.getNode().isEmpty(),s=zm(t);(n.length>0||!t.eventCache.isFullyInitialized()||i&&!r.getNode().equals(s)||!r.getNode().getPriority().equals(s.getPriority()))&&n.push(Jk(zm(e)))}}function l1(t,e,n,r,i,s){const o=e.eventCache;if(Rd(r,n)!=null)return e;{let a,u;if(ie(n))if(B(e.serverCache.isFullyInitialized(),"If change path is empty, we must have complete server data"),e.serverCache.isFiltered()){const c=_s(e),h=c instanceof Y?c:Y.EMPTY_NODE,p=s_(r,h);a=t.filter.updateFullNode(e.eventCache.getNode(),p,s)}else{const c=Ad(r,_s(e));a=t.filter.updateFullNode(e.eventCache.getNode(),c,s)}else{const c=re(n);if(c===".priority"){B(xi(n)===1,"Can't have a priority with additional path components");const h=o.getNode();u=e.serverCache.getNode();const p=j0(r,n,h,u);p!=null?a=t.filter.updatePriority(h,p):a=o.getNode()}else{const h=Se(n);let p;if(o.isCompleteForChild(c)){u=e.serverCache.getNode();const m=j0(r,n,o.getNode(),u);m!=null?p=o.getNode().getImmediateChild(c).updateChild(h,m):p=o.getNode().getImmediateChild(c)}else p=o_(r,c,e.serverCache);p!=null?a=t.filter.updateChild(o.getNode(),c,p,h,i,s):a=o.getNode()}}return Ja(e,a,o.isFullyInitialized()||ie(n),t.filter.filtersNodes())}}function bd(t,e,n,r,i,s,o,a){const u=e.serverCache;let c;const h=o?t.filter:t.filter.getIndexedFilter();if(ie(n))c=h.updateFullNode(u.getNode(),r,null);else if(h.filtersNodes()&&!u.isFiltered()){const y=u.getNode().updateChild(n,r);c=h.updateFullNode(u.getNode(),y,null)}else{const y=re(n);if(!u.isCompleteForPath(n)&&xi(n)>1)return e;const T=Se(n),b=u.getNode().getImmediateChild(y).updateChild(T,r);y===".priority"?c=h.updatePriority(u.getNode(),b):c=h.updateChild(u.getNode(),y,b,T,a1,null)}const p=t1(e,c,u.isFullyInitialized()||ie(n),h.filtersNodes()),m=new a_(i,p,s);return l1(t,p,n,i,m,a)}function Hm(t,e,n,r,i,s,o){const a=e.eventCache;let u,c;const h=new a_(i,e,s);if(ie(n))c=t.filter.updateFullNode(e.eventCache.getNode(),r,o),u=Ja(e,c,!0,t.filter.filtersNodes());else{const p=re(n);if(p===".priority")c=t.filter.updatePriority(e.eventCache.getNode(),r),u=Ja(e,c,a.isFullyInitialized(),a.isFiltered());else{const m=Se(n),y=a.getNode().getImmediateChild(p);let T;if(ie(m))T=r;else{const A=h.getCompleteChild(p);A!=null?zk(m)===".priority"&&A.getChild($k(m)).isEmpty()?T=A:T=A.updateChild(m,r):T=Y.EMPTY_NODE}if(y.equals(T))u=e;else{const A=t.filter.updateChild(a.getNode(),p,T,m,h,o);u=Ja(e,A,a.isFullyInitialized(),t.filter.filtersNodes())}}}return u}function F0(t,e){return t.eventCache.isCompleteForChild(e)}function c4(t,e,n,r,i,s,o){let a=e;return r.foreach((u,c)=>{const h=Je(n,u);F0(e,re(h))&&(a=Hm(t,a,h,c,i,s,o))}),r.foreach((u,c)=>{const h=Je(n,u);F0(e,re(h))||(a=Hm(t,a,h,c,i,s,o))}),a}function V0(t,e,n){return n.foreach((r,i)=>{e=e.updateChild(r,i)}),e}function qm(t,e,n,r,i,s,o,a){if(e.serverCache.getNode().isEmpty()&&!e.serverCache.isFullyInitialized())return e;let u=e,c;ie(n)?c=r:c=new Re(null).setTree(n,r);const h=e.serverCache.getNode();return c.children.inorderTraversal((p,m)=>{if(h.hasChild(p)){const y=e.serverCache.getNode().getImmediateChild(p),T=V0(t,y,m);u=bd(t,u,new we(p),T,i,s,o,a)}}),c.children.inorderTraversal((p,m)=>{const y=!e.serverCache.isCompleteForChild(p)&&m.value===null;if(!h.hasChild(p)&&!y){const T=e.serverCache.getNode().getImmediateChild(p),A=V0(t,T,m);u=bd(t,u,new we(p),A,i,s,o,a)}}),u}function d4(t,e,n,r,i,s,o){if(Rd(i,n)!=null)return e;const a=e.serverCache.isFiltered(),u=e.serverCache;if(r.value!=null){if(ie(n)&&u.isFullyInitialized()||u.isCompleteForPath(n))return bd(t,e,n,u.getNode().getChild(n),i,s,a,o);if(ie(n)){let c=new Re(null);return u.getNode().forEachChild(is,(h,p)=>{c=c.set(new we(h),p)}),qm(t,e,n,c,i,s,a,o)}else return e}else{let c=new Re(null);return r.foreach((h,p)=>{const m=Je(n,h);u.isCompleteForPath(m)&&(c=c.set(h,u.getNode().getChild(m)))}),qm(t,e,n,c,i,s,a,o)}}function h4(t,e,n,r,i){const s=e.serverCache,o=t1(e,s.getNode(),s.isFullyInitialized()||ie(n),s.isFiltered());return l1(t,o,n,r,a1,i)}function f4(t,e,n,r,i,s){let o;if(Rd(r,n)!=null)return e;{const a=new a_(r,e,i),u=e.eventCache.getNode();let c;if(ie(n)||re(n)===".priority"){let h;if(e.serverCache.isFullyInitialized())h=Ad(r,_s(e));else{const p=e.serverCache.getNode();B(p instanceof Y,"serverChildren would be complete if leaf node"),h=s_(r,p)}h=h,c=t.filter.updateFullNode(u,h,s)}else{const h=re(n);let p=o_(r,h,e.serverCache);p==null&&e.serverCache.isCompleteForChild(h)&&(p=u.getImmediateChild(h)),p!=null?c=t.filter.updateChild(u,h,p,Se(n),a,s):e.eventCache.getNode().hasChild(h)?c=t.filter.updateChild(u,h,Y.EMPTY_NODE,Se(n),a,s):c=u,c.isEmpty()&&e.serverCache.isFullyInitialized()&&(o=Ad(r,_s(e)),o.isLeafNode()&&(c=t.filter.updateFullNode(c,o,s)))}return o=e.serverCache.isFullyInitialized()||Rd(r,fe())!=null,Ja(e,c,o,t.filter.filtersNodes())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class p4{constructor(e,n){this.query_=e,this.eventRegistrations_=[];const r=this.query_._queryParams,i=new e_(r.getIndex()),s=PV(r);this.processor_=o4(s);const o=n.serverCache,a=n.eventCache,u=i.updateFullNode(Y.EMPTY_NODE,o.getNode(),null),c=s.updateFullNode(Y.EMPTY_NODE,a.getNode(),null),h=new ys(u,o.isFullyInitialized(),i.filtersNodes()),p=new ys(c,a.isFullyInitialized(),s.filtersNodes());this.viewCache_=Nh(p,h),this.eventGenerator_=new UV(this.query_)}get query(){return this.query_}}function m4(t){return t.viewCache_.serverCache.getNode()}function g4(t,e){const n=_s(t.viewCache_);return n&&(t.query._queryParams.loadsAllData()||!ie(e)&&!n.getImmediateChild(re(e)).isEmpty())?n.getChild(e):null}function U0(t){return t.eventRegistrations_.length===0}function y4(t,e){t.eventRegistrations_.push(e)}function B0(t,e,n){const r=[];if(n){B(e==null,"A cancel should cancel all event registrations.");const i=t.query._path;t.eventRegistrations_.forEach(s=>{const o=s.createCancelEvent(n,i);o&&r.push(o)})}if(e){let i=[];for(let s=0;s<t.eventRegistrations_.length;++s){const o=t.eventRegistrations_[s];if(!o.matches(e))i.push(o);else if(e.hasAnyCallback()){i=i.concat(t.eventRegistrations_.slice(s+1));break}}t.eventRegistrations_=i}else t.eventRegistrations_=[];return r}function z0(t,e,n,r){e.type===bn.MERGE&&e.source.queryId!==null&&(B(_s(t.viewCache_),"We should always have a full cache before handling merges"),B(zm(t.viewCache_),"Missing event cache, even though we have a server cache"));const i=t.viewCache_,s=l4(t.processor_,i,e,n,r);return a4(t.processor_,s.viewCache),B(s.viewCache.serverCache.isFullyInitialized()||!i.serverCache.isFullyInitialized(),"Once a server snap is complete, it should never go back"),t.viewCache_=s.viewCache,u1(t,s.changes,s.viewCache.eventCache.getNode(),null)}function _4(t,e){const n=t.viewCache_.eventCache,r=[];return n.getNode().isLeafNode()||n.getNode().forEachChild(Me,(s,o)=>{r.push(Po(s,o))}),n.isFullyInitialized()&&r.push(Jk(n.getNode())),u1(t,r,n.getNode(),e)}function u1(t,e,n,r){const i=r?[r]:t.eventRegistrations_;return BV(t.eventGenerator_,e,n,i)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Pd;class v4{constructor(){this.views=new Map}}function w4(t){B(!Pd,"__referenceConstructor has already been defined"),Pd=t}function E4(){return B(Pd,"Reference.ts has not been loaded"),Pd}function T4(t){return t.views.size===0}function l_(t,e,n,r){const i=e.source.queryId;if(i!==null){const s=t.views.get(i);return B(s!=null,"SyncTree gave us an op for an invalid query."),z0(s,e,n,r)}else{let s=[];for(const o of t.views.values())s=s.concat(z0(o,e,n,r));return s}}function S4(t,e,n,r,i){const s=e._queryIdentifier,o=t.views.get(s);if(!o){let a=Ad(n,i?r:null),u=!1;a?u=!0:r instanceof Y?(a=s_(n,r),u=!1):(a=Y.EMPTY_NODE,u=!1);const c=Nh(new ys(a,u,!1),new ys(r,i,!1));return new p4(e,c)}return o}function I4(t,e,n,r,i,s){const o=S4(t,e,r,i,s);return t.views.has(e._queryIdentifier)||t.views.set(e._queryIdentifier,o),y4(o,n),_4(o,n)}function C4(t,e,n,r){const i=e._queryIdentifier,s=[];let o=[];const a=ki(t);if(i==="default")for(const[u,c]of t.views.entries())o=o.concat(B0(c,n,r)),U0(c)&&(t.views.delete(u),c.query._queryParams.loadsAllData()||s.push(c.query));else{const u=t.views.get(i);u&&(o=o.concat(B0(u,n,r)),U0(u)&&(t.views.delete(i),u.query._queryParams.loadsAllData()||s.push(u.query)))}return a&&!ki(t)&&s.push(new(E4())(e._repo,e._path)),{removed:s,events:o}}function c1(t){const e=[];for(const n of t.views.values())n.query._queryParams.loadsAllData()||e.push(n);return e}function po(t,e){let n=null;for(const r of t.views.values())n=n||g4(r,e);return n}function d1(t,e){if(e._queryParams.loadsAllData())return Dh(t);{const r=e._queryIdentifier;return t.views.get(r)}}function h1(t,e){return d1(t,e)!=null}function ki(t){return Dh(t)!=null}function Dh(t){for(const e of t.views.values())if(e.query._queryParams.loadsAllData())return e;return null}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Nd;function x4(t){B(!Nd,"__referenceConstructor has already been defined"),Nd=t}function k4(){return B(Nd,"Reference.ts has not been loaded"),Nd}let A4=1;class W0{constructor(e){this.listenProvider_=e,this.syncPointTree_=new Re(null),this.pendingWriteTree_=n4(),this.tagToQueryMap=new Map,this.queryToTagMap=new Map}}function f1(t,e,n,r,i){return HV(t.pendingWriteTree_,e,n,r,i),i?lu(t,new gs(e1(),e,n)):[]}function Xi(t,e,n=!1){const r=qV(t.pendingWriteTree_,e);if(GV(t.pendingWriteTree_,e)){let s=new Re(null);return r.snap!=null?s=s.set(fe(),!0):Xt(r.children,o=>{s=s.set(new we(o),!0)}),lu(t,new kd(r.path,s,n))}else return[]}function Oh(t,e,n){return lu(t,new gs(n_(),e,n))}function R4(t,e,n){const r=Re.fromObject(n);return lu(t,new Ll(n_(),e,r))}function b4(t,e){return lu(t,new Ml(n_(),e))}function P4(t,e,n){const r=c_(t,n);if(r){const i=d_(r),s=i.path,o=i.queryId,a=$t(s,e),u=new Ml(r_(o),a);return h_(t,s,u)}else return[]}function Gm(t,e,n,r,i=!1){const s=e._path,o=t.syncPointTree_.get(s);let a=[];if(o&&(e._queryIdentifier==="default"||h1(o,e))){const u=C4(o,e,n,r);T4(o)&&(t.syncPointTree_=t.syncPointTree_.remove(s));const c=u.removed;if(a=u.events,!i){const h=c.findIndex(m=>m._queryParams.loadsAllData())!==-1,p=t.syncPointTree_.findOnPath(s,(m,y)=>ki(y));if(h&&!p){const m=t.syncPointTree_.subtree(s);if(!m.isEmpty()){const y=O4(m);for(let T=0;T<y.length;++T){const A=y[T],b=A.query,I=g1(t,A);t.listenProvider_.startListening(el(b),Dd(t,b),I.hashFn,I.onComplete)}}}!p&&c.length>0&&!r&&(h?t.listenProvider_.stopListening(el(e),null):c.forEach(m=>{const y=t.queryToTagMap.get(Mh(m));t.listenProvider_.stopListening(el(m),y)}))}M4(t,c)}return a}function N4(t,e,n,r){const i=c_(t,r);if(i!=null){const s=d_(i),o=s.path,a=s.queryId,u=$t(o,e),c=new gs(r_(a),u,n);return h_(t,o,c)}else return[]}function D4(t,e,n,r){const i=c_(t,r);if(i){const s=d_(i),o=s.path,a=s.queryId,u=$t(o,e),c=Re.fromObject(n),h=new Ll(r_(a),u,c);return h_(t,o,h)}else return[]}function $0(t,e,n,r=!1){const i=e._path;let s=null,o=!1;t.syncPointTree_.foreachOnPath(i,(m,y)=>{const T=$t(m,i);s=s||po(y,T),o=o||ki(y)});let a=t.syncPointTree_.get(i);a?(o=o||ki(a),s=s||po(a,fe())):(a=new v4,t.syncPointTree_=t.syncPointTree_.set(i,a));let u;s!=null?u=!0:(u=!1,s=Y.EMPTY_NODE,t.syncPointTree_.subtree(i).foreachChild((y,T)=>{const A=po(T,fe());A&&(s=s.updateImmediateChild(y,A))}));const c=h1(a,e);if(!c&&!e._queryParams.loadsAllData()){const m=Mh(e);B(!t.queryToTagMap.has(m),"View does not exist, but we have a tag");const y=L4();t.queryToTagMap.set(m,y),t.tagToQueryMap.set(y,m)}const h=i_(t.pendingWriteTree_,i);let p=I4(a,e,n,h,s,u);if(!c&&!o&&!r){const m=d1(a,e);p=p.concat(j4(t,e,m))}return p}function u_(t,e,n){const i=t.pendingWriteTree_,s=t.syncPointTree_.findOnPath(e,(o,a)=>{const u=$t(o,e),c=po(a,u);if(c)return c});return i1(i,e,s,n,!0)}function lu(t,e){return p1(e,t.syncPointTree_,null,i_(t.pendingWriteTree_,fe()))}function p1(t,e,n,r){if(ie(t.path))return m1(t,e,n,r);{const i=e.get(fe());n==null&&i!=null&&(n=po(i,fe()));let s=[];const o=re(t.path),a=t.operationForChild(o),u=e.children.get(o);if(u&&a){const c=n?n.getImmediateChild(o):null,h=s1(r,o);s=s.concat(p1(a,u,c,h))}return i&&(s=s.concat(l_(i,t,r,n))),s}}function m1(t,e,n,r){const i=e.get(fe());n==null&&i!=null&&(n=po(i,fe()));let s=[];return e.children.inorderTraversal((o,a)=>{const u=n?n.getImmediateChild(o):null,c=s1(r,o),h=t.operationForChild(o);h&&(s=s.concat(m1(h,a,u,c)))}),i&&(s=s.concat(l_(i,t,r,n))),s}function g1(t,e){const n=e.query,r=Dd(t,n);return{hashFn:()=>(m4(e)||Y.EMPTY_NODE).hash(),onComplete:i=>{if(i==="ok")return r?P4(t,n._path,r):b4(t,n._path);{const s=NF(i,n);return Gm(t,n,null,s)}}}}function Dd(t,e){const n=Mh(e);return t.queryToTagMap.get(n)}function Mh(t){return t._path.toString()+"$"+t._queryIdentifier}function c_(t,e){return t.tagToQueryMap.get(e)}function d_(t){const e=t.indexOf("$");return B(e!==-1&&e<t.length-1,"Bad queryKey."),{queryId:t.substr(e+1),path:new we(t.substr(0,e))}}function h_(t,e,n){const r=t.syncPointTree_.get(e);B(r,"Missing sync point for query tag that we're tracking");const i=i_(t.pendingWriteTree_,e);return l_(r,n,i,null)}function O4(t){return t.fold((e,n,r)=>{if(n&&ki(n))return[Dh(n)];{let i=[];return n&&(i=c1(n)),Xt(r,(s,o)=>{i=i.concat(o)}),i}})}function el(t){return t._queryParams.loadsAllData()&&!t._queryParams.isDefault()?new(k4())(t._repo,t._path):t}function M4(t,e){for(let n=0;n<e.length;++n){const r=e[n];if(!r._queryParams.loadsAllData()){const i=Mh(r),s=t.queryToTagMap.get(i);t.queryToTagMap.delete(i),t.tagToQueryMap.delete(s)}}}function L4(){return A4++}function j4(t,e,n){const r=e._path,i=Dd(t,e),s=g1(t,n),o=t.listenProvider_.startListening(el(e),i,s.hashFn,s.onComplete),a=t.syncPointTree_.subtree(r);if(i)B(!ki(a.value),"If we're adding a query, it shouldn't be shadowed");else{const u=a.fold((c,h,p)=>{if(!ie(c)&&h&&ki(h))return[Dh(h).query];{let m=[];return h&&(m=m.concat(c1(h).map(y=>y.query))),Xt(p,(y,T)=>{m=m.concat(T)}),m}});for(let c=0;c<u.length;++c){const h=u[c];t.listenProvider_.stopListening(el(h),Dd(t,h))}}return o}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class f_{constructor(e){this.node_=e}getImmediateChild(e){const n=this.node_.getImmediateChild(e);return new f_(n)}node(){return this.node_}}class p_{constructor(e,n){this.syncTree_=e,this.path_=n}getImmediateChild(e){const n=Je(this.path_,e);return new p_(this.syncTree_,n)}node(){return u_(this.syncTree_,this.path_)}}const F4=function(t){return t=t||{},t.timestamp=t.timestamp||new Date().getTime(),t},H0=function(t,e,n){if(!t||typeof t!="object")return t;if(B(".sv"in t,"Unexpected leaf node or priority contents"),typeof t[".sv"]=="string")return V4(t[".sv"],e,n);if(typeof t[".sv"]=="object")return U4(t[".sv"],e);B(!1,"Unexpected server value: "+JSON.stringify(t,null,2))},V4=function(t,e,n){switch(t){case"timestamp":return n.timestamp;default:B(!1,"Unexpected server value: "+t)}},U4=function(t,e,n){t.hasOwnProperty("increment")||B(!1,"Unexpected server value: "+JSON.stringify(t,null,2));const r=t.increment;typeof r!="number"&&B(!1,"Unexpected increment value: "+r);const i=e.node();if(B(i!==null&&typeof i<"u","Expected ChildrenNode.EMPTY_NODE for nulls"),!i.isLeafNode())return r;const o=i.getValue();return typeof o!="number"?r:o+r},B4=function(t,e,n,r){return m_(e,new p_(n,t),r)},y1=function(t,e,n){return m_(t,new f_(e),n)};function m_(t,e,n){const r=t.getPriority().val(),i=H0(r,e.getImmediateChild(".priority"),n);let s;if(t.isLeafNode()){const o=t,a=H0(o.getValue(),e,n);return a!==o.getValue()||i!==o.getPriority().val()?new rt(a,dt(i)):t}else{const o=t;return s=o,i!==o.getPriority().val()&&(s=s.updatePriority(new rt(i))),o.forEachChild(Me,(a,u)=>{const c=m_(u,e.getImmediateChild(a),n);c!==u&&(s=s.updateImmediateChild(a,c))}),s}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class g_{constructor(e="",n=null,r={children:{},childCount:0}){this.name=e,this.parent=n,this.node=r}}function y_(t,e){let n=e instanceof we?e:new we(e),r=t,i=re(n);for(;i!==null;){const s=To(r.node.children,i)||{children:{},childCount:0};r=new g_(i,r,s),n=Se(n),i=re(n)}return r}function qo(t){return t.node.value}function _1(t,e){t.node.value=e,Km(t)}function v1(t){return t.node.childCount>0}function z4(t){return qo(t)===void 0&&!v1(t)}function Lh(t,e){Xt(t.node.children,(n,r)=>{e(new g_(n,t,r))})}function w1(t,e,n,r){n&&e(t),Lh(t,i=>{w1(i,e,!0)})}function W4(t,e,n){let r=t.parent;for(;r!==null;){if(e(r))return!0;r=r.parent}return!1}function uu(t){return new we(t.parent===null?t.name:uu(t.parent)+"/"+t.name)}function Km(t){t.parent!==null&&$4(t.parent,t.name,t)}function $4(t,e,n){const r=z4(n),i=tr(t.node.children,e);r&&i?(delete t.node.children[e],t.node.childCount--,Km(t)):!r&&!i&&(t.node.children[e]=n.node,t.node.childCount++,Km(t))}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const H4=/[\[\].#$\/\u0000-\u001F\u007F]/,q4=/[\[\].#$\u0000-\u001F\u007F]/,ip=10*1024*1024,E1=function(t){return typeof t=="string"&&t.length!==0&&!H4.test(t)},T1=function(t){return typeof t=="string"&&t.length!==0&&!q4.test(t)},G4=function(t){return t&&(t=t.replace(/^\/*\.info(\/|$)/,"/")),T1(t)},q0=function(t){return t===null||typeof t=="string"||typeof t=="number"&&!Hy(t)||t&&typeof t=="object"&&tr(t,".sv")},S1=function(t,e,n,r){r&&e===void 0||__(Qg(t,"value"),e,n)},__=function(t,e,n){const r=n instanceof we?new dV(n,t):n;if(e===void 0)throw new Error(t+"contains undefined "+$i(r));if(typeof e=="function")throw new Error(t+"contains a function "+$i(r)+" with contents = "+e.toString());if(Hy(e))throw new Error(t+"contains "+e.toString()+" "+$i(r));if(typeof e=="string"&&e.length>ip/3&&rh(e)>ip)throw new Error(t+"contains a string greater than "+ip+" utf8 bytes "+$i(r)+" ('"+e.substring(0,50)+"...')");if(e&&typeof e=="object"){let i=!1,s=!1;if(Xt(e,(o,a)=>{if(o===".value")i=!0;else if(o!==".priority"&&o!==".sv"&&(s=!0,!E1(o)))throw new Error(t+" contains an invalid key ("+o+") "+$i(r)+`.  Keys must be non-empty strings and can't contain ".", "#", "$", "/", "[", or "]"`);hV(r,o),__(t,a,r),fV(r)}),i&&s)throw new Error(t+' contains ".value" child '+$i(r)+" in addition to actual children.")}},v_=function(t,e,n,r){if(!T1(n))throw new Error(Qg(t,e)+'was an invalid path = "'+n+`". Paths must be non-empty strings and can't contain ".", "#", "$", "[", or "]"`)},K4=function(t,e,n,r){n&&(n=n.replace(/^\/*\.info(\/|$)/,"/")),v_(t,e,n)},I1=function(t,e){if(re(e)===".info")throw new Error(t+" failed = Can't modify data under /.info/")},Q4=function(t,e){const n=e.path.toString();if(typeof e.repoInfo.host!="string"||e.repoInfo.host.length===0||!E1(e.repoInfo.namespace)&&e.repoInfo.host.split(":")[0]!=="localhost"||n.length!==0&&!G4(n))throw new Error(Qg(t,"url")+`must be a valid firebase URL and the path can't contain ".", "#", "$", "[", or "]".`)};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Y4{constructor(){this.eventLists_=[],this.recursionDepth_=0}}function w_(t,e){let n=null;for(let r=0;r<e.length;r++){const i=e[r],s=i.getPath();n!==null&&!Yy(s,n.path)&&(t.eventLists_.push(n),n=null),n===null&&(n={events:[],path:s}),n.events.push(i)}n&&t.eventLists_.push(n)}function C1(t,e,n){w_(t,n),x1(t,r=>Yy(r,e))}function Dr(t,e,n){w_(t,n),x1(t,r=>Rn(r,e)||Rn(e,r))}function x1(t,e){t.recursionDepth_++;let n=!0;for(let r=0;r<t.eventLists_.length;r++){const i=t.eventLists_[r];if(i){const s=i.path;e(s)?(X4(t.eventLists_[r]),t.eventLists_[r]=null):n=!1}}n&&(t.eventLists_=[]),t.recursionDepth_--}function X4(t){for(let e=0;e<t.events.length;e++){const n=t.events[e];if(n!==null){t.events[e]=null;const r=n.getEventRunner();Ya&&At("event: "+n.toString()),Ho(r)}}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const J4="repo_interrupt",Z4=25;class e6{constructor(e,n,r,i){this.repoInfo_=e,this.forceRestClient_=n,this.authTokenProvider_=r,this.appCheckProvider_=i,this.dataUpdateCount=0,this.statsListener_=null,this.eventQueue_=new Y4,this.nextWriteId_=1,this.interceptServerDataCallback_=null,this.onDisconnect_=xd(),this.transactionQueueTree_=new g_,this.persistentConnection_=null,this.key=this.repoInfo_.toURLString()}toString(){return(this.repoInfo_.secure?"https://":"http://")+this.repoInfo_.host}}function t6(t,e,n){if(t.stats_=Ky(t.repoInfo_),t.forceRestClient_||LF())t.server_=new Cd(t.repoInfo_,(r,i,s,o)=>{G0(t,r,i,s,o)},t.authTokenProvider_,t.appCheckProvider_),setTimeout(()=>K0(t,!0),0);else{if(typeof n<"u"&&n!==null){if(typeof n!="object")throw new Error("Only objects are supported for option databaseAuthVariableOverride");try{at(n)}catch(r){throw new Error("Invalid authOverride provided: "+r)}}t.persistentConnection_=new Sr(t.repoInfo_,e,(r,i,s,o)=>{G0(t,r,i,s,o)},r=>{K0(t,r)},r=>{n6(t,r)},t.authTokenProvider_,t.appCheckProvider_,n),t.server_=t.persistentConnection_}t.authTokenProvider_.addTokenChangeListener(r=>{t.server_.refreshAuthToken(r)}),t.appCheckProvider_.addTokenChangeListener(r=>{t.server_.refreshAppCheckToken(r.token)}),t.statsReporter_=BF(t.repoInfo_,()=>new VV(t.stats_,t.server_)),t.infoData_=new OV,t.infoSyncTree_=new W0({startListening:(r,i,s,o)=>{let a=[];const u=t.infoData_.getNode(r._path);return u.isEmpty()||(a=Oh(t.infoSyncTree_,r._path,u),setTimeout(()=>{o("ok")},0)),a},stopListening:()=>{}}),T_(t,"connected",!1),t.serverSyncTree_=new W0({startListening:(r,i,s,o)=>(t.server_.listen(r,s,i,(a,u)=>{const c=o(a,u);Dr(t.eventQueue_,r._path,c)}),[]),stopListening:(r,i)=>{t.server_.unlisten(r,i)}})}function k1(t){const n=t.infoData_.getNode(new we(".info/serverTimeOffset")).val()||0;return new Date().getTime()+n}function E_(t){return F4({timestamp:k1(t)})}function G0(t,e,n,r,i){t.dataUpdateCount++;const s=new we(e);n=t.interceptServerDataCallback_?t.interceptServerDataCallback_(e,n):n;let o=[];if(i)if(r){const u=rd(n,c=>dt(c));o=D4(t.serverSyncTree_,s,u,i)}else{const u=dt(n);o=N4(t.serverSyncTree_,s,u,i)}else if(r){const u=rd(n,c=>dt(c));o=R4(t.serverSyncTree_,s,u)}else{const u=dt(n);o=Oh(t.serverSyncTree_,s,u)}let a=s;o.length>0&&(a=jh(t,s)),Dr(t.eventQueue_,a,o)}function K0(t,e){T_(t,"connected",e),e===!1&&i6(t)}function n6(t,e){Xt(e,(n,r)=>{T_(t,n,r)})}function T_(t,e,n){const r=new we("/.info/"+e),i=dt(n);t.infoData_.updateSnapshot(r,i);const s=Oh(t.infoSyncTree_,r,i);Dr(t.eventQueue_,r,s)}function A1(t){return t.nextWriteId_++}function r6(t,e,n,r,i){S_(t,"set",{path:e.toString(),value:n,priority:r});const s=E_(t),o=dt(n,r),a=u_(t.serverSyncTree_,e),u=y1(o,a,s),c=A1(t),h=f1(t.serverSyncTree_,e,u,c,!0);w_(t.eventQueue_,h),t.server_.put(e.toString(),o.val(!0),(m,y)=>{const T=m==="ok";T||Yt("set at "+e+" failed: "+m);const A=Xi(t.serverSyncTree_,c,!T);Dr(t.eventQueue_,e,A),a6(t,i,m,y)});const p=O1(t,e);jh(t,p),Dr(t.eventQueue_,p,[])}function i6(t){S_(t,"onDisconnectEvents");const e=E_(t),n=xd();Bm(t.onDisconnect_,fe(),(i,s)=>{const o=B4(i,s,t.serverSyncTree_,e);Zk(n,i,o)});let r=[];Bm(n,fe(),(i,s)=>{r=r.concat(Oh(t.serverSyncTree_,i,s));const o=O1(t,i);jh(t,o)}),t.onDisconnect_=xd(),Dr(t.eventQueue_,fe(),r)}function s6(t,e,n){let r;re(e._path)===".info"?r=$0(t.infoSyncTree_,e,n):r=$0(t.serverSyncTree_,e,n),C1(t.eventQueue_,e._path,r)}function R1(t,e,n){let r;re(e._path)===".info"?r=Gm(t.infoSyncTree_,e,n):r=Gm(t.serverSyncTree_,e,n),C1(t.eventQueue_,e._path,r)}function o6(t){t.persistentConnection_&&t.persistentConnection_.interrupt(J4)}function S_(t,...e){let n="";t.persistentConnection_&&(n=t.persistentConnection_.id+":"),At(n,...e)}function a6(t,e,n,r){e&&Ho(()=>{if(n==="ok")e(null);else{const i=(n||"error").toUpperCase();let s=i;r&&(s+=": "+r);const o=new Error(s);o.code=i,e(o)}})}function b1(t,e,n){return u_(t.serverSyncTree_,e,n)||Y.EMPTY_NODE}function I_(t,e=t.transactionQueueTree_){if(e||Fh(t,e),qo(e)){const n=N1(t,e);B(n.length>0,"Sending zero length transaction queue"),n.every(i=>i.status===0)&&l6(t,uu(e),n)}else v1(e)&&Lh(e,n=>{I_(t,n)})}function l6(t,e,n){const r=n.map(c=>c.currentWriteId),i=b1(t,e,r);let s=i;const o=i.hash();for(let c=0;c<n.length;c++){const h=n[c];B(h.status===0,"tryToSendTransactionQueue_: items in queue should all be run."),h.status=1,h.retryCount++;const p=$t(e,h.path);s=s.updateChild(p,h.currentOutputSnapshotRaw)}const a=s.val(!0),u=e;t.server_.put(u.toString(),a,c=>{S_(t,"transaction put response",{path:u.toString(),status:c});let h=[];if(c==="ok"){const p=[];for(let m=0;m<n.length;m++)n[m].status=2,h=h.concat(Xi(t.serverSyncTree_,n[m].currentWriteId)),n[m].onComplete&&p.push(()=>n[m].onComplete(null,!0,n[m].currentOutputSnapshotResolved)),n[m].unwatcher();Fh(t,y_(t.transactionQueueTree_,e)),I_(t,t.transactionQueueTree_),Dr(t.eventQueue_,e,h);for(let m=0;m<p.length;m++)Ho(p[m])}else{if(c==="datastale")for(let p=0;p<n.length;p++)n[p].status===3?n[p].status=4:n[p].status=0;else{Yt("transaction at "+u.toString()+" failed: "+c);for(let p=0;p<n.length;p++)n[p].status=4,n[p].abortReason=c}jh(t,e)}},o)}function jh(t,e){const n=P1(t,e),r=uu(n),i=N1(t,n);return u6(t,i,r),r}function u6(t,e,n){if(e.length===0)return;const r=[];let i=[];const o=e.filter(a=>a.status===0).map(a=>a.currentWriteId);for(let a=0;a<e.length;a++){const u=e[a],c=$t(n,u.path);let h=!1,p;if(B(c!==null,"rerunTransactionsUnderNode_: relativePath should not be null."),u.status===4)h=!0,p=u.abortReason,i=i.concat(Xi(t.serverSyncTree_,u.currentWriteId,!0));else if(u.status===0)if(u.retryCount>=Z4)h=!0,p="maxretry",i=i.concat(Xi(t.serverSyncTree_,u.currentWriteId,!0));else{const m=b1(t,u.path,o);u.currentInputSnapshot=m;const y=e[a].update(m.val());if(y!==void 0){__("transaction failed: Data returned ",y,u.path);let T=dt(y);typeof y=="object"&&y!=null&&tr(y,".priority")||(T=T.updatePriority(m.getPriority()));const b=u.currentWriteId,I=E_(t),S=y1(T,m,I);u.currentOutputSnapshotRaw=T,u.currentOutputSnapshotResolved=S,u.currentWriteId=A1(t),o.splice(o.indexOf(b),1),i=i.concat(f1(t.serverSyncTree_,u.path,S,u.currentWriteId,u.applyLocally)),i=i.concat(Xi(t.serverSyncTree_,b,!0))}else h=!0,p="nodata",i=i.concat(Xi(t.serverSyncTree_,u.currentWriteId,!0))}Dr(t.eventQueue_,n,i),i=[],h&&(e[a].status=2,function(m){setTimeout(m,Math.floor(0))}(e[a].unwatcher),e[a].onComplete&&(p==="nodata"?r.push(()=>e[a].onComplete(null,!1,e[a].currentInputSnapshot)):r.push(()=>e[a].onComplete(new Error(p),!1,null))))}Fh(t,t.transactionQueueTree_);for(let a=0;a<r.length;a++)Ho(r[a]);I_(t,t.transactionQueueTree_)}function P1(t,e){let n,r=t.transactionQueueTree_;for(n=re(e);n!==null&&qo(r)===void 0;)r=y_(r,n),e=Se(e),n=re(e);return r}function N1(t,e){const n=[];return D1(t,e,n),n.sort((r,i)=>r.order-i.order),n}function D1(t,e,n){const r=qo(e);if(r)for(let i=0;i<r.length;i++)n.push(r[i]);Lh(e,i=>{D1(t,i,n)})}function Fh(t,e){const n=qo(e);if(n){let r=0;for(let i=0;i<n.length;i++)n[i].status!==2&&(n[r]=n[i],r++);n.length=r,_1(e,n.length>0?n:void 0)}Lh(e,r=>{Fh(t,r)})}function O1(t,e){const n=uu(P1(t,e)),r=y_(t.transactionQueueTree_,e);return W4(r,i=>{sp(t,i)}),sp(t,r),w1(r,i=>{sp(t,i)}),n}function sp(t,e){const n=qo(e);if(n){const r=[];let i=[],s=-1;for(let o=0;o<n.length;o++)n[o].status===3||(n[o].status===1?(B(s===o-1,"All SENT items should be at beginning of queue."),s=o,n[o].status=3,n[o].abortReason="set"):(B(n[o].status===0,"Unexpected transaction status in abort"),n[o].unwatcher(),i=i.concat(Xi(t.serverSyncTree_,n[o].currentWriteId,!0)),n[o].onComplete&&r.push(n[o].onComplete.bind(null,new Error("set"),!1,null))));s===-1?_1(e,void 0):n.length=s+1,Dr(t.eventQueue_,uu(e),i);for(let o=0;o<r.length;o++)Ho(r[o])}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function c6(t){let e="";const n=t.split("/");for(let r=0;r<n.length;r++)if(n[r].length>0){let i=n[r];try{i=decodeURIComponent(i.replace(/\+/g," "))}catch{}e+="/"+i}return e}function d6(t){const e={};t.charAt(0)==="?"&&(t=t.substring(1));for(const n of t.split("&")){if(n.length===0)continue;const r=n.split("=");r.length===2?e[decodeURIComponent(r[0])]=decodeURIComponent(r[1]):Yt(`Invalid query segment '${n}' in query '${t}'`)}return e}const Q0=function(t,e){const n=h6(t),r=n.namespace;n.domain==="firebase.com"&&Nr(n.host+" is no longer supported. Please use <YOUR FIREBASE>.firebaseio.com instead"),(!r||r==="undefined")&&n.domain!=="localhost"&&Nr("Cannot parse Firebase url. Please use https://<YOUR FIREBASE>.firebaseio.com"),n.secure||kF();const i=n.scheme==="ws"||n.scheme==="wss";return{repoInfo:new Dk(n.host,n.secure,r,i,e,"",r!==n.subdomain),path:new we(n.pathString)}},h6=function(t){let e="",n="",r="",i="",s="",o=!0,a="https",u=443;if(typeof t=="string"){let c=t.indexOf("//");c>=0&&(a=t.substring(0,c-1),t=t.substring(c+2));let h=t.indexOf("/");h===-1&&(h=t.length);let p=t.indexOf("?");p===-1&&(p=t.length),e=t.substring(0,Math.min(h,p)),h<p&&(i=c6(t.substring(h,p)));const m=d6(t.substring(Math.min(t.length,p)));c=e.indexOf(":"),c>=0?(o=a==="https"||a==="wss",u=parseInt(e.substring(c+1),10)):c=e.length;const y=e.slice(0,c);if(y.toLowerCase()==="localhost")n="localhost";else if(y.split(".").length<=2)n=y;else{const T=e.indexOf(".");r=e.substring(0,T).toLowerCase(),n=e.substring(T+1),s=r}"ns"in m&&(s=m.ns)}return{host:e,port:u,domain:n,subdomain:r,secure:o,scheme:a,pathString:i,namespace:s}};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Y0="-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz",f6=function(){let t=0;const e=[];return function(n){const r=n===t;t=n;let i;const s=new Array(8);for(i=7;i>=0;i--)s[i]=Y0.charAt(n%64),n=Math.floor(n/64);B(n===0,"Cannot push at time == 0");let o=s.join("");if(r){for(i=11;i>=0&&e[i]===63;i--)e[i]=0;e[i]++}else for(i=0;i<12;i++)e[i]=Math.floor(Math.random()*64);for(i=0;i<12;i++)o+=Y0.charAt(e[i]);return B(o.length===20,"nextPushId: Length should be 20."),o}}();/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class p6{constructor(e,n,r,i){this.eventType=e,this.eventRegistration=n,this.snapshot=r,this.prevName=i}getPath(){const e=this.snapshot.ref;return this.eventType==="value"?e._path:e.parent._path}getEventType(){return this.eventType}getEventRunner(){return this.eventRegistration.getEventRunner(this)}toString(){return this.getPath().toString()+":"+this.eventType+":"+at(this.snapshot.exportVal())}}class m6{constructor(e,n,r){this.eventRegistration=e,this.error=n,this.path=r}getPath(){return this.path}getEventType(){return"cancel"}getEventRunner(){return this.eventRegistration.getEventRunner(this)}toString(){return this.path.toString()+":cancel"}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class M1{constructor(e,n){this.snapshotCallback=e,this.cancelCallback=n}onValue(e,n){this.snapshotCallback.call(null,e,n)}onCancel(e){return B(this.hasCancelCallback,"Raising a cancel event on a listener with no cancel callback"),this.cancelCallback.call(null,e)}get hasCancelCallback(){return!!this.cancelCallback}matches(e){return this.snapshotCallback===e.snapshotCallback||this.snapshotCallback.userCallback!==void 0&&this.snapshotCallback.userCallback===e.snapshotCallback.userCallback&&this.snapshotCallback.context===e.snapshotCallback.context}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class cu{constructor(e,n,r,i){this._repo=e,this._path=n,this._queryParams=r,this._orderByCalled=i}get key(){return ie(this._path)?null:zk(this._path)}get ref(){return new Oi(this._repo,this._path)}get _queryIdentifier(){const e=N0(this._queryParams),n=qy(e);return n==="{}"?"default":n}get _queryObject(){return N0(this._queryParams)}isEqual(e){if(e=pe(e),!(e instanceof cu))return!1;const n=this._repo===e._repo,r=Yy(this._path,e._path),i=this._queryIdentifier===e._queryIdentifier;return n&&r&&i}toJSON(){return this.toString()}toString(){return this._repo.toString()+cV(this._path)}}function g6(t,e){if(t._orderByCalled===!0)throw new Error(e+": You can't combine multiple orderBy calls.")}function y6(t){let e=null,n=null;if(t.hasStart()&&(e=t.getIndexStartValue()),t.hasEnd()&&(n=t.getIndexEndValue()),t.getIndex()===is){const r="Query: When ordering by key, you may only pass one argument to startAt(), endAt(), or equalTo().",i="Query: When ordering by key, the argument passed to startAt(), startAfter(), endAt(), endBefore(), or equalTo() must be a string.";if(t.hasStart()){if(t.getIndexStartName()!==ms)throw new Error(r);if(typeof e!="string")throw new Error(i)}if(t.hasEnd()){if(t.getIndexEndName()!==Ci)throw new Error(r);if(typeof n!="string")throw new Error(i)}}else if(t.getIndex()===Me){if(e!=null&&!q0(e)||n!=null&&!q0(n))throw new Error("Query: When ordering by priority, the first argument passed to startAt(), startAfter() endAt(), endBefore(), or equalTo() must be a valid priority value (null, a number, or a string).")}else if(B(t.getIndex()instanceof Zy||t.getIndex()===Xk,"unknown index type."),e!=null&&typeof e=="object"||n!=null&&typeof n=="object")throw new Error("Query: First argument passed to startAt(), startAfter(), endAt(), endBefore(), or equalTo() cannot be an object.")}class Oi extends cu{constructor(e,n){super(e,n,new t_,!1)}get parent(){const e=$k(this._path);return e===null?null:new Oi(this._repo,e)}get root(){let e=this;for(;e.parent!==null;)e=e.parent;return e}}class Od{constructor(e,n,r){this._node=e,this.ref=n,this._index=r}get priority(){return this._node.getPriority().val()}get key(){return this.ref.key}get size(){return this._node.numChildren()}child(e){const n=new we(e),r=jl(this.ref,e);return new Od(this._node.getChild(n),r,Me)}exists(){return!this._node.isEmpty()}exportVal(){return this._node.val(!0)}forEach(e){return this._node.isLeafNode()?!1:!!this._node.forEachChild(this._index,(r,i)=>e(new Od(i,jl(this.ref,r),Me)))}hasChild(e){const n=new we(e);return!this._node.getChild(n).isEmpty()}hasChildren(){return this._node.isLeafNode()?!1:!this._node.isEmpty()}toJSON(){return this.exportVal()}val(){return this._node.val()}}function X0(t,e){return t=pe(t),t._checkNotDeleted("ref"),e!==void 0?jl(t._root,e):t._root}function jl(t,e){return t=pe(t),re(t._path)===null?K4("child","path",e):v_("child","path",e),new Oi(t._repo,Je(t._path,e))}function _6(t,e){t=pe(t),I1("push",t._path),S1("push",e,t._path,!0);const n=k1(t._repo),r=f6(n),i=jl(t,r),s=jl(t,r);let o;return e!=null?o=v6(s,e).then(()=>s):o=Promise.resolve(s),i.then=o.then.bind(o),i.catch=o.then.bind(o,void 0),i}function v6(t,e){t=pe(t),I1("set",t._path),S1("set",e,t._path,!1);const n=new nh;return r6(t._repo,t._path,e,null,n.wrapCallback(()=>{})),n.promise}class Vh{constructor(e){this.callbackContext=e}respondsTo(e){return e==="value"}createEvent(e,n){const r=n._queryParams.getIndex();return new p6("value",this,new Od(e.snapshotNode,new Oi(n._repo,n._path),r))}getEventRunner(e){return e.getEventType()==="cancel"?()=>this.callbackContext.onCancel(e.error):()=>this.callbackContext.onValue(e.snapshot,null)}createCancelEvent(e,n){return this.callbackContext.hasCancelCallback?new m6(this,e,n):null}matches(e){return e instanceof Vh?!e.callbackContext||!this.callbackContext?!0:e.callbackContext.matches(this.callbackContext):!1}hasAnyCallback(){return this.callbackContext!==null}}function w6(t,e,n,r,i){const s=new M1(n,void 0),o=new Vh(s);return s6(t._repo,t,o),()=>R1(t._repo,t,o)}function E6(t,e,n,r){return w6(t,"value",e)}function T6(t,e,n){let r=null;const i=n?new M1(n):null;r=new Vh(i),R1(t._repo,t,r)}class L1{}class S6 extends L1{constructor(e){super(),this._limit=e,this.type="limitToLast"}_apply(e){if(e._queryParams.hasLimit())throw new Error("limitToLast: Limit was already set (by another call to limitToFirst or limitToLast).");return new cu(e._repo,e._path,NV(e._queryParams,this._limit),e._orderByCalled)}}function I6(t){if(Math.floor(t)!==t||t<=0)throw new Error("limitToLast: First argument must be a positive integer.");return new S6(t)}class C6 extends L1{constructor(e){super(),this._path=e,this.type="orderByChild"}_apply(e){g6(e,"orderByChild");const n=new we(this._path);if(ie(n))throw new Error("orderByChild: cannot pass in empty path. Use orderByValue() instead.");const r=new Zy(n),i=DV(e._queryParams,r);return y6(i),new cu(e._repo,e._path,i,!0)}}function x6(t){return v_("orderByChild","path",t),new C6(t)}function k6(t,...e){let n=pe(t);for(const r of e)n=r._apply(n);return n}w4(Oi);x4(Oi);/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const A6="FIREBASE_DATABASE_EMULATOR_HOST",Qm={};let R6=!1;function b6(t,e,n,r){t.repoInfo_=new Dk(`${e}:${n}`,!1,t.repoInfo_.namespace,t.repoInfo_.webSocketOnly,t.repoInfo_.nodeAdmin,t.repoInfo_.persistenceKey,t.repoInfo_.includeNamespaceInQueryParams,!0),r&&(t.authTokenProvider_=r)}function P6(t,e,n,r,i){let s=r||t.options.databaseURL;s===void 0&&(t.options.projectId||Nr("Can't determine Firebase Database URL. Be sure to include  a Project ID when calling firebase.initializeApp()."),At("Using default host for project ",t.options.projectId),s=`${t.options.projectId}-default-rtdb.firebaseio.com`);let o=Q0(s,i),a=o.repoInfo,u;typeof process<"u"&&p0&&(u=p0[A6]),u?(s=`http://${u}?ns=${a.namespace}`,o=Q0(s,i),a=o.repoInfo):o.repoInfo.secure;const c=new FF(t.name,t.options,e);Q4("Invalid Firebase Database URL",o),ie(o.path)||Nr("Database URL must point to the root of a Firebase Database (not including a child path).");const h=D6(a,t,c,new jF(t.name,n));return new O6(h,t)}function N6(t,e){const n=Qm[e];(!n||n[t.key]!==t)&&Nr(`Database ${e}(${t.repoInfo_}) has already been deleted.`),o6(t),delete n[t.key]}function D6(t,e,n,r){let i=Qm[e.name];i||(i={},Qm[e.name]=i);let s=i[t.toURLString()];return s&&Nr("Database initialized multiple times. Please make sure the format of the database URL matches with each database() call."),s=new e6(t,R6,n,r),i[t.toURLString()]=s,s}class O6{constructor(e,n){this._repoInternal=e,this.app=n,this.type="database",this._instanceStarted=!1}get _repo(){return this._instanceStarted||(t6(this._repoInternal,this.app.options.appId,this.app.options.databaseAuthVariableOverride),this._instanceStarted=!0),this._repoInternal}get _root(){return this._rootInternal||(this._rootInternal=new Oi(this._repo,fe())),this._rootInternal}_delete(){return this._rootInternal!==null&&(N6(this._repo,this.app.name),this._repoInternal=null,this._rootInternal=null),Promise.resolve()}_checkNotDeleted(e){this._rootInternal===null&&Nr("Cannot call "+e+" on a deleted database.")}}function M6(t=oh(),e){const n=Is(t,"database").getImmediate({identifier:e});if(!n._instanceStarted){const r=iC("database");r&&L6(n,...r)}return n}function L6(t,e,n,r={}){t=pe(t),t._checkNotDeleted("useEmulator"),t._instanceStarted&&Nr("Cannot call useEmulator() after instance has already been initialized.");const i=t._repoInternal;let s;if(i.repoInfo_.nodeAdmin)r.mockUserToken&&Nr('mockUserToken is not supported by the Admin SDK. For client access with mock users, please use the "firebase" package instead of "firebase-admin".'),s=new Rc(Rc.OWNER);else if(r.mockUserToken){const o=typeof r.mockUserToken=="string"?r.mockUserToken:aC(r.mockUserToken,t.app.options.projectId);s=new Rc(o)}b6(i,e,n,s)}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function j6(t){EF(Cs),Ln(new wn("database",(e,{instanceIdentifier:n})=>{const r=e.getProvider("app").getImmediate(),i=e.getProvider("auth-internal"),s=e.getProvider("app-check-internal");return P6(r,i,s,n)},"PUBLIC").setMultipleInstances(!0)),Qt(m0,g0,t),Qt(m0,g0,"esm2017")}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const F6={".sv":"timestamp"};function V6(){return F6}Sr.prototype.simpleListen=function(t,e){this.sendRequest("q",{p:t},e)};Sr.prototype.echo=function(t,e){this.sendRequest("echo",{d:t},e)};j6();const j1="@firebase/installations",C_="0.6.9";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const F1=1e4,V1=`w:${C_}`,U1="FIS_v2",U6="https://firebaseinstallations.googleapis.com/v1",B6=60*60*1e3,z6="installations",W6="Installations";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const $6={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"not-registered":"Firebase Installation is not registered.","installation-not-found":"Firebase Installation not found.","request-failed":'{$requestName} request failed with error "{$serverCode} {$serverStatus}: {$serverMessage}"',"app-offline":"Could not process request. Application offline.","delete-pending-registration":"Can't delete installation while there is a pending registration request."},vs=new Ss(z6,W6,$6);function B1(t){return t instanceof er&&t.code.includes("request-failed")}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function z1({projectId:t}){return`${U6}/projects/${t}/installations`}function W1(t){return{token:t.token,requestStatus:2,expiresIn:q6(t.expiresIn),creationTime:Date.now()}}async function $1(t,e){const r=(await e.json()).error;return vs.create("request-failed",{requestName:t,serverCode:r.code,serverMessage:r.message,serverStatus:r.status})}function H1({apiKey:t}){return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":t})}function H6(t,{refreshToken:e}){const n=H1(t);return n.append("Authorization",G6(e)),n}async function q1(t){const e=await t();return e.status>=500&&e.status<600?t():e}function q6(t){return Number(t.replace("s","000"))}function G6(t){return`${U1} ${t}`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function K6({appConfig:t,heartbeatServiceProvider:e},{fid:n}){const r=z1(t),i=H1(t),s=e.getImmediate({optional:!0});if(s){const c=await s.getHeartbeatsHeader();c&&i.append("x-firebase-client",c)}const o={fid:n,authVersion:U1,appId:t.appId,sdkVersion:V1},a={method:"POST",headers:i,body:JSON.stringify(o)},u=await q1(()=>fetch(r,a));if(u.ok){const c=await u.json();return{fid:c.fid||n,registrationStatus:2,refreshToken:c.refreshToken,authToken:W1(c.authToken)}}else throw await $1("Create Installation",u)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function G1(t){return new Promise(e=>{setTimeout(e,t)})}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Q6(t){return btoa(String.fromCharCode(...t)).replace(/\+/g,"-").replace(/\//g,"_")}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Y6=/^[cdef][\w-]{21}$/,Ym="";function X6(){try{const t=new Uint8Array(17);(self.crypto||self.msCrypto).getRandomValues(t),t[0]=112+t[0]%16;const n=J6(t);return Y6.test(n)?n:Ym}catch{return Ym}}function J6(t){return Q6(t).substr(0,22)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Uh(t){return`${t.appName}!${t.appId}`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const K1=new Map;function Q1(t,e){const n=Uh(t);Y1(n,e),Z6(n,e)}function Y1(t,e){const n=K1.get(t);if(n)for(const r of n)r(e)}function Z6(t,e){const n=eU();n&&n.postMessage({key:t,fid:e}),tU()}let Ji=null;function eU(){return!Ji&&"BroadcastChannel"in self&&(Ji=new BroadcastChannel("[Firebase] FID Change"),Ji.onmessage=t=>{Y1(t.data.key,t.data.fid)}),Ji}function tU(){K1.size===0&&Ji&&(Ji.close(),Ji=null)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const nU="firebase-installations-database",rU=1,ws="firebase-installations-store";let op=null;function x_(){return op||(op=sh(nU,rU,{upgrade:(t,e)=>{switch(e){case 0:t.createObjectStore(ws)}}})),op}async function Md(t,e){const n=Uh(t),i=(await x_()).transaction(ws,"readwrite"),s=i.objectStore(ws),o=await s.get(n);return await s.put(e,n),await i.done,(!o||o.fid!==e.fid)&&Q1(t,e.fid),e}async function X1(t){const e=Uh(t),r=(await x_()).transaction(ws,"readwrite");await r.objectStore(ws).delete(e),await r.done}async function Bh(t,e){const n=Uh(t),i=(await x_()).transaction(ws,"readwrite"),s=i.objectStore(ws),o=await s.get(n),a=e(o);return a===void 0?await s.delete(n):await s.put(a,n),await i.done,a&&(!o||o.fid!==a.fid)&&Q1(t,a.fid),a}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function k_(t){let e;const n=await Bh(t.appConfig,r=>{const i=iU(r),s=sU(t,i);return e=s.registrationPromise,s.installationEntry});return n.fid===Ym?{installationEntry:await e}:{installationEntry:n,registrationPromise:e}}function iU(t){const e=t||{fid:X6(),registrationStatus:0};return J1(e)}function sU(t,e){if(e.registrationStatus===0){if(!navigator.onLine){const i=Promise.reject(vs.create("app-offline"));return{installationEntry:e,registrationPromise:i}}const n={fid:e.fid,registrationStatus:1,registrationTime:Date.now()},r=oU(t,n);return{installationEntry:n,registrationPromise:r}}else return e.registrationStatus===1?{installationEntry:e,registrationPromise:aU(t)}:{installationEntry:e}}async function oU(t,e){try{const n=await K6(t,e);return Md(t.appConfig,n)}catch(n){throw B1(n)&&n.customData.serverCode===409?await X1(t.appConfig):await Md(t.appConfig,{fid:e.fid,registrationStatus:0}),n}}async function aU(t){let e=await J0(t.appConfig);for(;e.registrationStatus===1;)await G1(100),e=await J0(t.appConfig);if(e.registrationStatus===0){const{installationEntry:n,registrationPromise:r}=await k_(t);return r||n}return e}function J0(t){return Bh(t,e=>{if(!e)throw vs.create("installation-not-found");return J1(e)})}function J1(t){return lU(t)?{fid:t.fid,registrationStatus:0}:t}function lU(t){return t.registrationStatus===1&&t.registrationTime+F1<Date.now()}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function uU({appConfig:t,heartbeatServiceProvider:e},n){const r=cU(t,n),i=H6(t,n),s=e.getImmediate({optional:!0});if(s){const c=await s.getHeartbeatsHeader();c&&i.append("x-firebase-client",c)}const o={installation:{sdkVersion:V1,appId:t.appId}},a={method:"POST",headers:i,body:JSON.stringify(o)},u=await q1(()=>fetch(r,a));if(u.ok){const c=await u.json();return W1(c)}else throw await $1("Generate Auth Token",u)}function cU(t,{fid:e}){return`${z1(t)}/${e}/authTokens:generate`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function A_(t,e=!1){let n;const r=await Bh(t.appConfig,s=>{if(!Z1(s))throw vs.create("not-registered");const o=s.authToken;if(!e&&fU(o))return s;if(o.requestStatus===1)return n=dU(t,e),s;{if(!navigator.onLine)throw vs.create("app-offline");const a=mU(s);return n=hU(t,a),a}});return n?await n:r.authToken}async function dU(t,e){let n=await Z0(t.appConfig);for(;n.authToken.requestStatus===1;)await G1(100),n=await Z0(t.appConfig);const r=n.authToken;return r.requestStatus===0?A_(t,e):r}function Z0(t){return Bh(t,e=>{if(!Z1(e))throw vs.create("not-registered");const n=e.authToken;return gU(n)?Object.assign(Object.assign({},e),{authToken:{requestStatus:0}}):e})}async function hU(t,e){try{const n=await uU(t,e),r=Object.assign(Object.assign({},e),{authToken:n});return await Md(t.appConfig,r),n}catch(n){if(B1(n)&&(n.customData.serverCode===401||n.customData.serverCode===404))await X1(t.appConfig);else{const r=Object.assign(Object.assign({},e),{authToken:{requestStatus:0}});await Md(t.appConfig,r)}throw n}}function Z1(t){return t!==void 0&&t.registrationStatus===2}function fU(t){return t.requestStatus===2&&!pU(t)}function pU(t){const e=Date.now();return e<t.creationTime||t.creationTime+t.expiresIn<e+B6}function mU(t){const e={requestStatus:1,requestTime:Date.now()};return Object.assign(Object.assign({},t),{authToken:e})}function gU(t){return t.requestStatus===1&&t.requestTime+F1<Date.now()}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function yU(t){const e=t,{installationEntry:n,registrationPromise:r}=await k_(e);return r?r.catch(console.error):A_(e).catch(console.error),n.fid}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function _U(t,e=!1){const n=t;return await vU(n),(await A_(n,e)).token}async function vU(t){const{registrationPromise:e}=await k_(t);e&&await e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function wU(t){if(!t||!t.options)throw ap("App Configuration");if(!t.name)throw ap("App Name");const e=["projectId","apiKey","appId"];for(const n of e)if(!t.options[n])throw ap(n);return{appName:t.name,projectId:t.options.projectId,apiKey:t.options.apiKey,appId:t.options.appId}}function ap(t){return vs.create("missing-app-config-values",{valueName:t})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const eA="installations",EU="installations-internal",TU=t=>{const e=t.getProvider("app").getImmediate(),n=wU(e),r=Is(e,"heartbeat");return{app:e,appConfig:n,heartbeatServiceProvider:r,_delete:()=>Promise.resolve()}},SU=t=>{const e=t.getProvider("app").getImmediate(),n=Is(e,eA).getImmediate();return{getId:()=>yU(n),getToken:i=>_U(n,i)}};function IU(){Ln(new wn(eA,TU,"PUBLIC")),Ln(new wn(EU,SU,"PRIVATE"))}IU();Qt(j1,C_);Qt(j1,C_,"esm2017");/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const CU="/firebase-messaging-sw.js",xU="/firebase-cloud-messaging-push-scope",tA="BDOU99-h67HcA6JeFXHbSNMu7e2yNNu3RzoMj8TM4W88jITfq7ZmPvIM1Iv-4_l2LxQcYwhqby2xGpWwzjfAnG4",kU="https://fcmregistrations.googleapis.com/v1",nA="google.c.a.c_id",AU="google.c.a.c_l",RU="google.c.a.ts",bU="google.c.a.e";var eT;(function(t){t[t.DATA_MESSAGE=1]="DATA_MESSAGE",t[t.DISPLAY_NOTIFICATION=3]="DISPLAY_NOTIFICATION"})(eT||(eT={}));/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except
 * in compliance with the License. You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under the License
 * is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express
 * or implied. See the License for the specific language governing permissions and limitations under
 * the License.
 */var Fl;(function(t){t.PUSH_RECEIVED="push-received",t.NOTIFICATION_CLICKED="notification-clicked"})(Fl||(Fl={}));/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function dr(t){const e=new Uint8Array(t);return btoa(String.fromCharCode(...e)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_")}function PU(t){const e="=".repeat((4-t.length%4)%4),n=(t+e).replace(/\-/g,"+").replace(/_/g,"/"),r=atob(n),i=new Uint8Array(r.length);for(let s=0;s<r.length;++s)i[s]=r.charCodeAt(s);return i}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const lp="fcm_token_details_db",NU=5,tT="fcm_token_object_Store";async function DU(t){if("databases"in indexedDB&&!(await indexedDB.databases()).map(s=>s.name).includes(lp))return null;let e=null;return(await sh(lp,NU,{upgrade:async(r,i,s,o)=>{var a;if(i<2||!r.objectStoreNames.contains(tT))return;const u=o.objectStore(tT),c=await u.index("fcmSenderId").get(t);if(await u.clear(),!!c){if(i===2){const h=c;if(!h.auth||!h.p256dh||!h.endpoint)return;e={token:h.fcmToken,createTime:(a=h.createTime)!==null&&a!==void 0?a:Date.now(),subscriptionOptions:{auth:h.auth,p256dh:h.p256dh,endpoint:h.endpoint,swScope:h.swScope,vapidKey:typeof h.vapidKey=="string"?h.vapidKey:dr(h.vapidKey)}}}else if(i===3){const h=c;e={token:h.fcmToken,createTime:h.createTime,subscriptionOptions:{auth:dr(h.auth),p256dh:dr(h.p256dh),endpoint:h.endpoint,swScope:h.swScope,vapidKey:dr(h.vapidKey)}}}else if(i===4){const h=c;e={token:h.fcmToken,createTime:h.createTime,subscriptionOptions:{auth:dr(h.auth),p256dh:dr(h.p256dh),endpoint:h.endpoint,swScope:h.swScope,vapidKey:dr(h.vapidKey)}}}}}})).close(),await $f(lp),await $f("fcm_vapid_details_db"),await $f("undefined"),OU(e)?e:null}function OU(t){if(!t||!t.subscriptionOptions)return!1;const{subscriptionOptions:e}=t;return typeof t.createTime=="number"&&t.createTime>0&&typeof t.token=="string"&&t.token.length>0&&typeof e.auth=="string"&&e.auth.length>0&&typeof e.p256dh=="string"&&e.p256dh.length>0&&typeof e.endpoint=="string"&&e.endpoint.length>0&&typeof e.swScope=="string"&&e.swScope.length>0&&typeof e.vapidKey=="string"&&e.vapidKey.length>0}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const MU="firebase-messaging-database",LU=1,Vl="firebase-messaging-store";let up=null;function rA(){return up||(up=sh(MU,LU,{upgrade:(t,e)=>{switch(e){case 0:t.createObjectStore(Vl)}}})),up}async function jU(t){const e=iA(t),r=await(await rA()).transaction(Vl).objectStore(Vl).get(e);if(r)return r;{const i=await DU(t.appConfig.senderId);if(i)return await R_(t,i),i}}async function R_(t,e){const n=iA(t),i=(await rA()).transaction(Vl,"readwrite");return await i.objectStore(Vl).put(e,n),await i.done,e}function iA({appConfig:t}){return t.appId}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const FU={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"only-available-in-window":"This method is available in a Window context.","only-available-in-sw":"This method is available in a service worker context.","permission-default":"The notification permission was not granted and dismissed instead.","permission-blocked":"The notification permission was not granted and blocked instead.","unsupported-browser":"This browser doesn't support the API's required to use the Firebase SDK.","indexed-db-unsupported":"This browser doesn't support indexedDb.open() (ex. Safari iFrame, Firefox Private Browsing, etc)","failed-service-worker-registration":"We are unable to register the default service worker. {$browserErrorMessage}","token-subscribe-failed":"A problem occurred while subscribing the user to FCM: {$errorInfo}","token-subscribe-no-token":"FCM returned no token when subscribing the user to push.","token-unsubscribe-failed":"A problem occurred while unsubscribing the user from FCM: {$errorInfo}","token-update-failed":"A problem occurred while updating the user from FCM: {$errorInfo}","token-update-no-token":"FCM returned no token when updating the user to push.","use-sw-after-get-token":"The useServiceWorker() method may only be called once and must be called before calling getToken() to ensure your service worker is used.","invalid-sw-registration":"The input to useServiceWorker() must be a ServiceWorkerRegistration.","invalid-bg-handler":"The input to setBackgroundMessageHandler() must be a function.","invalid-vapid-key":"The public VAPID key must be a string.","use-vapid-key-after-get-token":"The usePublicVapidKey() method may only be called once and must be called before calling getToken() to ensure your VAPID key is used."},bt=new Ss("messaging","Messaging",FU);/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function VU(t,e){const n=await P_(t),r=sA(e),i={method:"POST",headers:n,body:JSON.stringify(r)};let s;try{s=await(await fetch(b_(t.appConfig),i)).json()}catch(o){throw bt.create("token-subscribe-failed",{errorInfo:o==null?void 0:o.toString()})}if(s.error){const o=s.error.message;throw bt.create("token-subscribe-failed",{errorInfo:o})}if(!s.token)throw bt.create("token-subscribe-no-token");return s.token}async function UU(t,e){const n=await P_(t),r=sA(e.subscriptionOptions),i={method:"PATCH",headers:n,body:JSON.stringify(r)};let s;try{s=await(await fetch(`${b_(t.appConfig)}/${e.token}`,i)).json()}catch(o){throw bt.create("token-update-failed",{errorInfo:o==null?void 0:o.toString()})}if(s.error){const o=s.error.message;throw bt.create("token-update-failed",{errorInfo:o})}if(!s.token)throw bt.create("token-update-no-token");return s.token}async function BU(t,e){const r={method:"DELETE",headers:await P_(t)};try{const s=await(await fetch(`${b_(t.appConfig)}/${e}`,r)).json();if(s.error){const o=s.error.message;throw bt.create("token-unsubscribe-failed",{errorInfo:o})}}catch(i){throw bt.create("token-unsubscribe-failed",{errorInfo:i==null?void 0:i.toString()})}}function b_({projectId:t}){return`${kU}/projects/${t}/registrations`}async function P_({appConfig:t,installations:e}){const n=await e.getToken();return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":t.apiKey,"x-goog-firebase-installations-auth":`FIS ${n}`})}function sA({p256dh:t,auth:e,endpoint:n,vapidKey:r}){const i={web:{endpoint:n,auth:e,p256dh:t}};return r!==tA&&(i.web.applicationPubKey=r),i}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const zU=7*24*60*60*1e3;async function WU(t){const e=await HU(t.swRegistration,t.vapidKey),n={vapidKey:t.vapidKey,swScope:t.swRegistration.scope,endpoint:e.endpoint,auth:dr(e.getKey("auth")),p256dh:dr(e.getKey("p256dh"))},r=await jU(t.firebaseDependencies);if(r){if(qU(r.subscriptionOptions,n))return Date.now()>=r.createTime+zU?$U(t,{token:r.token,createTime:Date.now(),subscriptionOptions:n}):r.token;try{await BU(t.firebaseDependencies,r.token)}catch(i){console.warn(i)}return nT(t.firebaseDependencies,n)}else return nT(t.firebaseDependencies,n)}async function $U(t,e){try{const n=await UU(t.firebaseDependencies,e),r=Object.assign(Object.assign({},e),{token:n,createTime:Date.now()});return await R_(t.firebaseDependencies,r),n}catch(n){throw n}}async function nT(t,e){const r={token:await VU(t,e),createTime:Date.now(),subscriptionOptions:e};return await R_(t,r),r.token}async function HU(t,e){const n=await t.pushManager.getSubscription();return n||t.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:PU(e)})}function qU(t,e){const n=e.vapidKey===t.vapidKey,r=e.endpoint===t.endpoint,i=e.auth===t.auth,s=e.p256dh===t.p256dh;return n&&r&&i&&s}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function rT(t){const e={from:t.from,collapseKey:t.collapse_key,messageId:t.fcmMessageId};return GU(e,t),KU(e,t),QU(e,t),e}function GU(t,e){if(!e.notification)return;t.notification={};const n=e.notification.title;n&&(t.notification.title=n);const r=e.notification.body;r&&(t.notification.body=r);const i=e.notification.image;i&&(t.notification.image=i);const s=e.notification.icon;s&&(t.notification.icon=s)}function KU(t,e){e.data&&(t.data=e.data)}function QU(t,e){var n,r,i,s,o;if(!e.fcmOptions&&!(!((n=e.notification)===null||n===void 0)&&n.click_action))return;t.fcmOptions={};const a=(i=(r=e.fcmOptions)===null||r===void 0?void 0:r.link)!==null&&i!==void 0?i:(s=e.notification)===null||s===void 0?void 0:s.click_action;a&&(t.fcmOptions.link=a);const u=(o=e.fcmOptions)===null||o===void 0?void 0:o.analytics_label;u&&(t.fcmOptions.analyticsLabel=u)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function YU(t){return typeof t=="object"&&!!t&&nA in t}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function XU(t){if(!t||!t.options)throw cp("App Configuration Object");if(!t.name)throw cp("App Name");const e=["projectId","apiKey","appId","messagingSenderId"],{options:n}=t;for(const r of e)if(!n[r])throw cp(r);return{appName:t.name,projectId:n.projectId,apiKey:n.apiKey,appId:n.appId,senderId:n.messagingSenderId}}function cp(t){return bt.create("missing-app-config-values",{valueName:t})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class JU{constructor(e,n,r){this.deliveryMetricsExportedToBigQueryEnabled=!1,this.onBackgroundMessageHandler=null,this.onMessageHandler=null,this.logEvents=[],this.isLogServiceStarted=!1;const i=XU(e);this.firebaseDependencies={app:e,appConfig:i,installations:n,analyticsProvider:r}}_delete(){return Promise.resolve()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ZU(t){try{t.swRegistration=await navigator.serviceWorker.register(CU,{scope:xU}),t.swRegistration.update().catch(()=>{})}catch(e){throw bt.create("failed-service-worker-registration",{browserErrorMessage:e==null?void 0:e.message})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function eB(t,e){if(!e&&!t.swRegistration&&await ZU(t),!(!e&&t.swRegistration)){if(!(e instanceof ServiceWorkerRegistration))throw bt.create("invalid-sw-registration");t.swRegistration=e}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function tB(t,e){e?t.vapidKey=e:t.vapidKey||(t.vapidKey=tA)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function oA(t,e){if(!navigator)throw bt.create("only-available-in-window");if(Notification.permission==="default"&&await Notification.requestPermission(),Notification.permission!=="granted")throw bt.create("permission-blocked");return await tB(t,e==null?void 0:e.vapidKey),await eB(t,e==null?void 0:e.serviceWorkerRegistration),WU(t)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function nB(t,e,n){const r=rB(e);(await t.firebaseDependencies.analyticsProvider.get()).logEvent(r,{message_id:n[nA],message_name:n[AU],message_time:n[RU],message_device_time:Math.floor(Date.now()/1e3)})}function rB(t){switch(t){case Fl.NOTIFICATION_CLICKED:return"notification_open";case Fl.PUSH_RECEIVED:return"notification_foreground";default:throw new Error}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function iB(t,e){const n=e.data;if(!n.isFirebaseMessaging)return;t.onMessageHandler&&n.messageType===Fl.PUSH_RECEIVED&&(typeof t.onMessageHandler=="function"?t.onMessageHandler(rT(n)):t.onMessageHandler.next(rT(n)));const r=n.data;YU(r)&&r[bU]==="1"&&await nB(t,n.messageType,r)}const iT="@firebase/messaging",sT="0.12.12";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const sB=t=>{const e=new JU(t.getProvider("app").getImmediate(),t.getProvider("installations-internal").getImmediate(),t.getProvider("analytics-internal"));return navigator.serviceWorker.addEventListener("message",n=>iB(e,n)),e},oB=t=>{const e=t.getProvider("messaging").getImmediate();return{getToken:r=>oA(e,r)}};function aB(){Ln(new wn("messaging",sB,"PUBLIC")),Ln(new wn("messaging-internal",oB,"PRIVATE")),Qt(iT,sT),Qt(iT,sT,"esm2017")}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function aA(){try{await cC()}catch{return!1}return typeof window<"u"&&uC()&&VN()&&"serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window&&"fetch"in window&&ServiceWorkerRegistration.prototype.hasOwnProperty("showNotification")&&PushSubscription.prototype.hasOwnProperty("getKey")}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function lB(t,e){if(!navigator)throw bt.create("only-available-in-window");return t.onMessageHandler=e,()=>{t.onMessageHandler=null}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function uB(t=oh()){return aA().then(e=>{if(!e)throw bt.create("unsupported-browser")},e=>{throw bt.create("indexed-db-unsupported")}),Is(pe(t),"messaging").getImmediate()}async function cB(t,e){return t=pe(t),oA(t,e)}function dB(t,e){return t=pe(t),lB(t,e)}aB();const hB={apiKey:"AIzaSyBNCh-srEPeruNzhAqkz_IrxzsbcBpQuLI",authDomain:"attendance-app-982d8.firebaseapp.com",projectId:"attendance-app-982d8",storageBucket:"attendance-app-982d8.firebasestorage.app",messagingSenderId:"157352217728",appId:"1:157352217728:web:8a45cc4da67c904bf6ea65",databaseURL:"https://attendance-app-982d8-default-rtdb.firebaseio.com"},fB="BHQZ1ZN1O5cHNWYBUoAwaCSkZkfABSSbVZwoefwq8WMbzWasipr4WsijQib9ZvXw43vwYmHGjUsxVg8eE5x8wKk",zh=pC(hB),ei=v2(zh),Z=aF(zh),oT=M6(zh);let ec=null;const pB=async()=>ec||(await aA()&&(ec=uB(zh)),ec),Ve={USERS:"users",ATTENDANCE:"attendance",BEACONS:"beacons"},mB={EMPLOYEE:"employee"},aT={PRESENT:"present",LATE:"late"},gB={PENDING:"pending"},oi={WORKING:"working",ON_BREAK:"on_break",OVERTIME:"overtime",CLIENT_VISIT:"client_visit",OFFLINE:"offline"};class yB{constructor(){Nv(this,"_foregroundUnsub",null)}async init(e){try{const n=await pB();if(!n){console.info("[NotificationService] FCM not supported in this browser.");return}let r=null;try{r=await navigator.serviceWorker.register("/firebase-messaging-sw.js",{scope:"/"})}catch(o){console.warn("[NotificationService] SW registration failed:",o);return}if(await Notification.requestPermission()!=="granted"){console.warn("[NotificationService] Notification permission denied.");return}const s=await cB(n,{vapidKey:fB,serviceWorkerRegistration:r});s&&e&&await this._saveToken(e,s),this._foregroundUnsub=dB(n,o=>{this._handleForegroundMessage(o)})}catch(n){console.warn("[NotificationService] init error:",n)}}async _saveToken(e,n){try{await Yn(Xe(Z,Ve.USERS,e),{fcmToken:n,fcmPlatform:"web"})}catch(r){console.warn("[NotificationService] Failed to save FCM token:",r)}}_handleForegroundMessage(e){const{title:n,body:r}=e.notification||{},i={title:n||"Attendance App",body:r||"",data:e.data||{}};window.dispatchEvent(new CustomEvent("fcm-foreground-message",{detail:i}))}destroy(){this._foregroundUnsub&&(this._foregroundUnsub(),this._foregroundUnsub=null)}}const _B=new yB,lA=N.createContext(null),vB=({children:t})=>{const[e,n]=N.useState(null),[r,i]=N.useState(null),[s,o]=N.useState(!0),a=N.useRef(null),u=N.useRef(null);N.useEffect(()=>{const y=aM(ei,T=>{if(u.current&&clearTimeout(u.current),a.current&&(a.current(),a.current=null),T){n(T);let A=!1;a.current=en(Xe(Z,Ve.USERS,T.uid),b=>{if(b.exists())u.current&&clearTimeout(u.current),A=!0,i({id:b.id,...b.data()}),o(!1),_B.init(T.uid).catch(()=>{});else{if(u.current)return;u.current=setTimeout(()=>{u.current=null,i(null),o(!1)},1e4)}},()=>{A||(i(null),o(!1))})}else n(null),i(null),o(!1)});return()=>{y(),a.current&&a.current(),u.current&&clearTimeout(u.current)}},[]);const c=(y,T)=>nM(ei,y.trim().toLowerCase(),T),h=()=>lM(ei),p=y=>eM(ei,y.trim().toLowerCase()),m=async({name:y,email:T,password:A,phone:b,jobTitle:I,department:S,isAdmin:k,adminCode:M})=>{if(k&&M!=="ADMIN2024")throw new Error("Invalid admin registration code.");const E=(await tM(ei,T.trim().toLowerCase(),A)).user.uid;await bh(Xe(Z,Ve.USERS,E),{name:y.trim(),email:T.trim().toLowerCase(),phone:(b==null?void 0:b.trim())??"",jobTitle:(I==null?void 0:I.trim())??"",department:(S==null?void 0:S.trim())??"",role:k?"admin":"employee",createdAt:gn()})};return d.jsx(lA.Provider,{value:{user:e,profile:r,loading:s,login:c,logout:h,resetPassword:p,register:m},children:t})},cn=()=>{const t=N.useContext(lA);if(!t)throw new Error("useAuth must be used within AuthProvider");return t};let Vt=null;const ne={show:(t,e="default")=>Vt==null?void 0:Vt({msg:t,type:e}),success:t=>Vt==null?void 0:Vt({msg:t,type:"success"}),error:t=>Vt==null?void 0:Vt({msg:t,type:"error"}),info:t=>Vt==null?void 0:Vt({msg:t,type:"info"})};function wB(){const[t,e]=N.useState([]),n=N.useCallback(({msg:r,type:i})=>{const s=Date.now();e(o=>[...o,{id:s,msg:r,type:i}]),setTimeout(()=>e(o=>o.filter(a=>a.id!==s)),3500)},[]);return N.useEffect(()=>(Vt=n,()=>{Vt=null}),[n]),N.useEffect(()=>{const r=i=>{const{title:s,body:o}=i.detail;ne.info(`${s}: ${o}`)};return window.addEventListener("fcm-foreground-message",r),()=>window.removeEventListener("fcm-foreground-message",r)},[]),t.length?d.jsx("div",{className:"toast-container",children:t.map(r=>d.jsx("div",{className:`toast toast-${r.type}`,children:r.msg},r.id))}):null}const Ls="leaveRequests",wa="adminAlerts";class EB{async submitRequest(e,n,{startDate:r,endDate:i,reason:s,type:o,date:a}){return(await Ed(Te(Z,Ls),{employeeId:e,employeeName:n,userId:e,userName:n,startDate:r||a,endDate:i||a,date:a||r,reason:s,type:o||"annual",status:gB.PENDING,createdAt:gn(),adminRemark:null})).id}subscribeToMyRequests(e,n){const r=He(Te(Z,Ls),De("userId","==",e),si("createdAt","desc"));return en(r,i=>{n(i.docs.map(s=>({id:s.id,...s.data()})))})}subscribeEmployeeDateRequest(e,n,r){const i=He(Te(Z,Ls),De("userId","==",e),De("date","==",n));return en(i,s=>{if(s.empty){r(null);return}const o=s.docs[0];r({id:o.id,...o.data()})})}subscribeToAllRequests(e){const n=He(Te(Z,Ls),si("createdAt","desc"));return en(n,r=>{e(r.docs.map(i=>({id:i.id,...i.data()})))})}subscribeAllRequests(e){return this.subscribeToAllRequests(e)}subscribePendingCount(e){const n=He(Te(Z,Ls),De("status","==","pending"));return en(n,r=>e(r.size))}async resolveRequest(e,n,r=""){await Yn(Xe(Z,Ls,e),{status:n,adminRemark:r||null,reviewedAt:gn()})}async updateStatus(e,n,r=""){return this.resolveRequest(e,n,r)}subscribeUnreadAlerts(e){const n=He(Te(Z,wa),De("read","==",!1),si("createdAt","desc"));return en(n,r=>{e(r.docs.map(i=>({id:i.id,...i.data()})))})}subscribeUnreadAlertsCount(e){const n=He(Te(Z,wa),De("read","==",!1));return en(n,r=>e(r.size))}async dismissAlert(e){await Yn(Xe(Z,wa,e),{read:!0})}async dismissAllAlerts(){const e=He(Te(Z,wa),De("read","==",!1)),r=(await pn(e)).docs.map(i=>Yn(i.ref,{read:!0}));await Promise.all(r)}async createAdminAlert({type:e,employeeId:n,employeeName:r,date:i,message:s}){await Ed(Te(Z,wa),{type:e,employeeId:n,employeeName:r,date:i,message:s,read:!1,createdAt:gn()})}}const tn=new EB,TB=[{path:"/dashboard",icon:"🏠",label:"Home"},{path:"/history",icon:"📅",label:"History"},{path:"/leave",icon:"🌴",label:"Leave"},{path:"/conversations",icon:"💬",label:"Chat"},{path:"/profile",icon:"👤",label:"Profile"}],SB=[{path:"/admin",icon:"📊",label:"Dashboard"},{path:"/employees",icon:"👥",label:"Team"},{path:"/reports",icon:"📈",label:"Reports"},{path:"/requests",icon:"📋",label:"Requests",badge:!0},{path:"/conversations",icon:"💬",label:"Chat"},{path:"/profile",icon:"👤",label:"Profile"}];function IB(){const{profile:t}=cn(),e=jo(),n=Zn(),[r,i]=N.useState(0);N.useEffect(()=>{if((t==null?void 0:t.role)!=="admin")return;let o=0,a=0;const u=()=>i(o+a),c=tn.subscribePendingCount(p=>{o=p,u()}),h=tn.subscribeUnreadAlertsCount(p=>{a=p,u()});return()=>{c(),h()}},[t==null?void 0:t.role]);const s=(t==null?void 0:t.role)==="admin"?SB:TB;return d.jsx("nav",{style:Ui.nav,children:s.map(o=>{const a=e.pathname===o.path||o.path!=="/"&&e.pathname.startsWith(o.path);return d.jsxs("button",{onClick:()=>n(o.path),style:{...Ui.tab,...a?Ui.tabActive:{}},children:[d.jsxs("div",{style:{position:"relative",display:"inline-flex"},children:[d.jsx("span",{style:Ui.icon,children:o.icon}),o.badge&&r>0&&d.jsx("span",{style:Ui.badge,children:r>9?"9+":r})]}),d.jsx("span",{style:{...Ui.label,...a?Ui.labelActive:{}},children:o.label})]},o.path)})})}const Ui={nav:{position:"fixed",bottom:0,left:0,right:0,height:"var(--bottom-nav-h)",background:"var(--surface)",borderTop:"1px solid var(--border)",display:"flex",alignItems:"center",zIndex:200,paddingBottom:"env(safe-area-inset-bottom)"},tab:{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"2px",background:"none",border:"none",cursor:"pointer",padding:"6px 2px",WebkitTapHighlightColor:"transparent",minWidth:0},tabActive:{},icon:{fontSize:"20px",lineHeight:1},label:{fontSize:"10px",fontWeight:600,color:"var(--text-muted)",whiteSpace:"nowrap"},labelActive:{color:"var(--primary)"},badge:{position:"absolute",top:-4,right:-6,background:"#DC2626",color:"#fff",borderRadius:"50%",width:14,height:14,fontSize:8,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",border:"1.5px solid var(--surface)"}},CB=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.navigator.standalone,lT=()=>window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===!0;function xB(){const[t,e]=N.useState(null),[n,r]=N.useState(!1),[i,s]=N.useState(!1);N.useEffect(()=>{if(lT()||i)return;const a=u=>{u.preventDefault(),e(u)};if(window.addEventListener("beforeinstallprompt",a),CB()){const u=setTimeout(()=>r(!0),3e3);return()=>{window.removeEventListener("beforeinstallprompt",a),clearTimeout(u)}}return()=>window.removeEventListener("beforeinstallprompt",a)},[i]);const o=async()=>{if(!t)return;t.prompt();const{outcome:a}=await t.userChoice;a==="accepted"&&e(null),s(!0)};return i||lT()?null:n?d.jsxs("div",{className:"install-banner",children:[d.jsx("span",{style:{fontSize:28},children:"📲"}),d.jsxs("div",{style:{flex:1},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:"Install Attendance App"}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-secondary)",marginTop:2},children:["Tap ",d.jsx("strong",{children:"Share"})," → ",d.jsx("strong",{children:"Add to Home Screen"})," to enable push notifications on iOS."]})]}),d.jsx("button",{className:"btn btn-ghost",onClick:()=>s(!0),style:{padding:"6px 10px",fontSize:13},children:"✕"})]}):t?d.jsxs("div",{className:"install-banner",children:[d.jsx("span",{style:{fontSize:28},children:"📲"}),d.jsxs("div",{style:{flex:1},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:"Install Attendance App"}),d.jsx("div",{style:{fontSize:12,color:"var(--text-secondary)",marginTop:2},children:"Install for offline access and push notifications."})]}),d.jsx("button",{className:"btn btn-primary",onClick:o,style:{padding:"8px 14px",fontSize:13},children:"Install"}),d.jsx("button",{className:"btn btn-ghost",onClick:()=>s(!0),style:{padding:"6px 10px",fontSize:13},children:"✕"})]}):null}function kB({onBack:t}){const{register:e}=cn(),[n,r]=N.useState(""),[i,s]=N.useState(""),[o,a]=N.useState(""),[u,c]=N.useState(""),[h,p]=N.useState(""),[m,y]=N.useState(""),[T,A]=N.useState(!1),[b,I]=N.useState(""),[S,k]=N.useState(!1),[M,P]=N.useState(!1),[L,E]=N.useState(!1),_=async v=>{if(v.preventDefault(),!n.trim()||!i.trim()||!o){ne.error("Please fill in your name, email and password.");return}if(o.length<6){ne.error("Password must be at least 6 characters.");return}E(!0);try{await e({name:n,email:i,password:o,phone:u,jobTitle:h,department:m,isAdmin:T,adminCode:b})}catch(C){ne.error(C.message||"Registration failed.")}finally{E(!1)}};return d.jsx("div",{style:nt.root,children:d.jsxs("div",{style:nt.inner,children:[d.jsx("button",{type:"button",onClick:t,style:nt.back,children:"← Back"}),d.jsxs("div",{className:"card",style:nt.card,children:[d.jsx("h2",{style:nt.title,children:"Create Account"}),d.jsx("p",{style:{color:"var(--text-secondary)",fontSize:14,marginBottom:20},children:"Fill in your details below"}),d.jsxs("form",{onSubmit:_,children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Full Name *"}),d.jsx("input",{className:"input",type:"text",placeholder:"John Doe",value:n,onChange:v=>r(v.target.value)})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Email *"}),d.jsx("input",{className:"input",type:"email",placeholder:"you@company.com",value:i,onChange:v=>s(v.target.value),autoCapitalize:"none",autoComplete:"email"})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Password *"}),d.jsxs("div",{style:nt.pwWrap,children:[d.jsx("input",{className:"input",type:S?"text":"password",placeholder:"Min. 6 characters",value:o,onChange:v=>a(v.target.value),style:{paddingRight:48}}),d.jsx("button",{type:"button",onClick:()=>k(!S),style:nt.eyeBtn,tabIndex:-1,children:S?"👁️":"🔒"})]})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Phone Number"}),d.jsx("input",{className:"input",type:"tel",placeholder:"+1 234 567 8900",value:u,onChange:v=>c(v.target.value)})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Job Title / Role"}),d.jsx("input",{className:"input",type:"text",placeholder:"e.g. Software Engineer",value:h,onChange:v=>p(v.target.value)})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Department"}),d.jsx("input",{className:"input",type:"text",placeholder:"e.g. Engineering",value:m,onChange:v=>y(v.target.value)})]}),d.jsxs("div",{style:nt.toggleRow,children:[d.jsx("span",{style:nt.toggleLabel,children:"Register as Admin"}),d.jsxs("label",{style:nt.switch,children:[d.jsx("input",{type:"checkbox",checked:T,onChange:v=>A(v.target.checked),style:{display:"none"}}),d.jsx("span",{style:{...nt.slider,...T?nt.sliderOn:{}},children:d.jsx("span",{style:{...nt.thumb,...T?nt.thumbOn:{}}})})]})]}),T&&d.jsxs(d.Fragment,{children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Admin Registration Code"}),d.jsxs("div",{style:nt.pwWrap,children:[d.jsx("input",{className:"input",type:M?"text":"password",placeholder:"Enter admin code",value:b,onChange:v=>I(v.target.value),style:{paddingRight:48}}),d.jsx("button",{type:"button",onClick:()=>P(!M),style:nt.eyeBtn,tabIndex:-1,children:M?"👁️":"🔒"})]})]}),d.jsx("p",{style:{fontSize:12,color:"var(--text-secondary)",marginTop:-8,marginBottom:16},children:"Contact your IT department for the admin registration code."})]}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:L,style:{marginTop:4},children:L?d.jsx("span",{className:"spinner"}):"Create Account"})]})]}),d.jsxs("div",{style:nt.footer,children:[d.jsx("span",{style:{fontSize:14,color:"var(--text-secondary)"},children:"Already have an account? "}),d.jsx("button",{type:"button",onClick:t,style:nt.link,children:"Sign In"})]})]})})}const nt={root:{minHeight:"100vh",background:"var(--bg)",display:"flex",alignItems:"flex-start",justifyContent:"center",padding:24,overflowY:"auto"},inner:{width:"100%",maxWidth:420,paddingTop:48},back:{background:"none",border:"none",color:"var(--primary)",fontSize:15,fontWeight:600,cursor:"pointer",marginBottom:20,padding:0},card:{padding:28,marginBottom:16},title:{fontSize:22,fontWeight:700,marginBottom:4},pwWrap:{position:"relative"},eyeBtn:{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",fontSize:18,padding:"4px 6px"},toggleRow:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16},toggleLabel:{fontSize:13,fontWeight:600,color:"var(--text)"},switch:{cursor:"pointer",display:"inline-flex"},slider:{width:48,height:28,borderRadius:14,background:"var(--border)",display:"flex",alignItems:"center",padding:3,transition:"background .2s"},sliderOn:{background:"var(--primary)"},thumb:{width:22,height:22,borderRadius:"50%",background:"#fff",boxShadow:"0 1px 4px rgba(0,0,0,.2)",transition:"transform .2s"},thumbOn:{transform:"translateX(20px)"},footer:{display:"flex",justifyContent:"center",gap:4,marginTop:16,paddingBottom:24},link:{background:"none",border:"none",color:"var(--primary)",fontSize:14,fontWeight:700,cursor:"pointer"}};function AB(){const{login:t,resetPassword:e}=cn(),[n,r]=N.useState(!1),[i,s]=N.useState(""),[o,a]=N.useState(""),[u,c]=N.useState(!1),[h,p]=N.useState(!1),[m,y]=N.useState(!1),[T,A]=N.useState(""),[b,I]=N.useState(!1),[S,k]=N.useState(!1);if(n)return d.jsx(kB,{onBack:()=>r(!1)});const M=async L=>{if(L.preventDefault(),!i.trim()||!o){ne.error("Please enter your email and password.");return}p(!0);try{await t(i,o)}catch(E){ne.error(E.message||"Login failed.")}finally{p(!1)}},P=async L=>{if(L.preventDefault(),!T.trim()){ne.error("Enter your email address.");return}I(!0);try{await e(T),k(!0)}catch(E){ne.error(E.message||"Failed to send reset email.")}finally{I(!1)}};return d.jsxs("div",{style:dn.root,children:[d.jsxs("div",{style:dn.inner,children:[d.jsxs("div",{style:dn.header,children:[d.jsx("div",{style:dn.logoBox,children:d.jsx("span",{style:dn.logoText,children:"A"})}),d.jsx("h1",{style:dn.appName,children:"Attendance App"}),d.jsx("p",{style:dn.tagline,children:"Track presence. Effortlessly."})]}),d.jsxs("div",{className:"card",style:dn.card,children:[d.jsx("h2",{style:dn.title,children:"Welcome back"}),d.jsx("p",{style:{color:"var(--text-secondary)",fontSize:14,marginBottom:24},children:"Sign in to your account"}),d.jsxs("form",{onSubmit:M,children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Email"}),d.jsx("input",{className:"input",type:"email",placeholder:"you@example.com",value:i,onChange:L=>s(L.target.value),autoComplete:"email"})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Password"}),d.jsxs("div",{style:dn.pwWrap,children:[d.jsx("input",{className:"input",type:u?"text":"password",placeholder:"••••••••",value:o,onChange:L=>a(L.target.value),style:{paddingRight:48},autoComplete:"current-password"}),d.jsx("button",{type:"button",onClick:()=>c(!u),style:dn.eyeBtn,tabIndex:-1,children:u?"👁️":"🔒"})]})]}),d.jsx("div",{style:{textAlign:"right",marginTop:-8,marginBottom:20},children:d.jsx("button",{type:"button",onClick:()=>{A(i.trim()),k(!1),y(!0)},style:dn.forgotLink,children:"Forgot password?"})}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:h,children:h?d.jsx("span",{className:"spinner"}):"Sign In"})]})]}),d.jsxs("div",{style:{display:"flex",justifyContent:"center",gap:4,marginTop:8},children:[d.jsx("span",{style:{fontSize:14,color:"var(--text-secondary)"},children:"Don't have an account?"}),d.jsx("button",{type:"button",onClick:()=>r(!0),style:{background:"none",border:"none",color:"var(--primary)",fontSize:14,fontWeight:700,cursor:"pointer"},children:"Register"})]})]}),m&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>y(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:L=>L.stopPropagation(),children:[d.jsx("div",{style:{textAlign:"center",marginBottom:20},children:d.jsx("div",{style:{fontSize:40},children:"🔑"})}),S?d.jsxs("div",{style:{textAlign:"center"},children:[d.jsx("div",{style:{fontSize:44,marginBottom:8},children:"✅"}),d.jsx("h3",{style:{fontSize:20,fontWeight:800,marginBottom:8},children:"Email Sent!"}),d.jsxs("p",{style:{fontSize:14,color:"var(--text-secondary)",marginBottom:24},children:["A password reset link has been sent to ",d.jsx("strong",{children:T}),". Check your inbox and spam folder."]}),d.jsx("button",{className:"btn btn-primary btn-lg btn-full",onClick:()=>y(!1),children:"Back to Sign In"})]}):d.jsxs("form",{onSubmit:P,children:[d.jsx("h3",{style:{fontSize:20,fontWeight:800,marginBottom:8,textAlign:"center"},children:"Reset Password"}),d.jsx("p",{style:{fontSize:14,color:"var(--text-secondary)",textAlign:"center",marginBottom:24},children:"Enter the email linked to your account and we'll send a reset link."}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Email Address"}),d.jsx("input",{className:"input",type:"email",placeholder:"you@example.com",value:T,onChange:L=>A(L.target.value)})]}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:b,children:b?d.jsx("span",{className:"spinner"}):"Send Reset Link"}),d.jsx("button",{type:"button",className:"btn btn-ghost btn-full",style:{marginTop:12},onClick:()=>y(!1),children:"Cancel"})]})]})})]})}const dn={root:{minHeight:"100vh",background:"var(--bg)",display:"flex",alignItems:"center",justifyContent:"center",padding:24,overflowY:"auto"},inner:{width:"100%",maxWidth:420},header:{textAlign:"center",marginBottom:32},logoBox:{width:68,height:68,borderRadius:20,background:"var(--primary)",display:"inline-flex",alignItems:"center",justifyContent:"center",marginBottom:12},logoText:{fontSize:34,fontWeight:800,color:"#fff"},appName:{fontSize:24,fontWeight:800,marginBottom:4},tagline:{fontSize:14,color:"var(--text-secondary)"},card:{padding:28,marginBottom:16},title:{fontSize:20,fontWeight:700,marginBottom:4},pwWrap:{position:"relative"},eyeBtn:{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",fontSize:18,padding:"4px 6px"},forgotLink:{background:"none",border:"none",color:"var(--primary)",fontSize:13,fontWeight:600,cursor:"pointer"}};function En(t){const e=Object.prototype.toString.call(t);return t instanceof Date||typeof t=="object"&&e==="[object Date]"?new t.constructor(+t):typeof t=="number"||e==="[object Number]"||typeof t=="string"||e==="[object String]"?new Date(t):new Date(NaN)}function Or(t,e){return t instanceof Date?new t.constructor(e):new Date(e)}function uA(t,e){const n=En(t);return isNaN(e)?Or(t,NaN):(e&&n.setDate(n.getDate()+e),n)}const cA=6048e5,RB=864e5,dA=6e4,hA=36e5;let bB={};function Wh(){return bB}function Ul(t,e){var a,u,c,h;const n=Wh(),r=(e==null?void 0:e.weekStartsOn)??((u=(a=e==null?void 0:e.locale)==null?void 0:a.options)==null?void 0:u.weekStartsOn)??n.weekStartsOn??((h=(c=n.locale)==null?void 0:c.options)==null?void 0:h.weekStartsOn)??0,i=En(t),s=i.getDay(),o=(s<r?7:0)+s-r;return i.setDate(i.getDate()-o),i.setHours(0,0,0,0),i}function Ld(t){return Ul(t,{weekStartsOn:1})}function fA(t){const e=En(t),n=e.getFullYear(),r=Or(t,0);r.setFullYear(n+1,0,4),r.setHours(0,0,0,0);const i=Ld(r),s=Or(t,0);s.setFullYear(n,0,4),s.setHours(0,0,0,0);const o=Ld(s);return e.getTime()>=i.getTime()?n+1:e.getTime()>=o.getTime()?n:n-1}function jd(t){const e=En(t);return e.setHours(0,0,0,0),e}function uT(t){const e=En(t),n=new Date(Date.UTC(e.getFullYear(),e.getMonth(),e.getDate(),e.getHours(),e.getMinutes(),e.getSeconds(),e.getMilliseconds()));return n.setUTCFullYear(e.getFullYear()),+t-+n}function PB(t,e){const n=jd(t),r=jd(e),i=+n-uT(n),s=+r-uT(r);return Math.round((i-s)/RB)}function NB(t){const e=fA(t),n=Or(t,0);return n.setFullYear(e,0,4),n.setHours(0,0,0,0),Ld(n)}function pA(t){return Or(t,Date.now())}function mA(t,e){const n=jd(t),r=jd(e);return+n==+r}function DB(t){return t instanceof Date||typeof t=="object"&&Object.prototype.toString.call(t)==="[object Date]"}function OB(t){if(!DB(t)&&typeof t!="number")return!1;const e=En(t);return!isNaN(Number(e))}function MB(t){const e=En(t),n=Or(t,0);return n.setFullYear(e.getFullYear(),0,1),n.setHours(0,0,0,0),n}const LB={lessThanXSeconds:{one:"less than a second",other:"less than {{count}} seconds"},xSeconds:{one:"1 second",other:"{{count}} seconds"},halfAMinute:"half a minute",lessThanXMinutes:{one:"less than a minute",other:"less than {{count}} minutes"},xMinutes:{one:"1 minute",other:"{{count}} minutes"},aboutXHours:{one:"about 1 hour",other:"about {{count}} hours"},xHours:{one:"1 hour",other:"{{count}} hours"},xDays:{one:"1 day",other:"{{count}} days"},aboutXWeeks:{one:"about 1 week",other:"about {{count}} weeks"},xWeeks:{one:"1 week",other:"{{count}} weeks"},aboutXMonths:{one:"about 1 month",other:"about {{count}} months"},xMonths:{one:"1 month",other:"{{count}} months"},aboutXYears:{one:"about 1 year",other:"about {{count}} years"},xYears:{one:"1 year",other:"{{count}} years"},overXYears:{one:"over 1 year",other:"over {{count}} years"},almostXYears:{one:"almost 1 year",other:"almost {{count}} years"}},jB=(t,e,n)=>{let r;const i=LB[t];return typeof i=="string"?r=i:e===1?r=i.one:r=i.other.replace("{{count}}",e.toString()),n!=null&&n.addSuffix?n.comparison&&n.comparison>0?"in "+r:r+" ago":r};function dp(t){return(e={})=>{const n=e.width?String(e.width):t.defaultWidth;return t.formats[n]||t.formats[t.defaultWidth]}}const FB={full:"EEEE, MMMM do, y",long:"MMMM do, y",medium:"MMM d, y",short:"MM/dd/yyyy"},VB={full:"h:mm:ss a zzzz",long:"h:mm:ss a z",medium:"h:mm:ss a",short:"h:mm a"},UB={full:"{{date}} 'at' {{time}}",long:"{{date}} 'at' {{time}}",medium:"{{date}}, {{time}}",short:"{{date}}, {{time}}"},BB={date:dp({formats:FB,defaultWidth:"full"}),time:dp({formats:VB,defaultWidth:"full"}),dateTime:dp({formats:UB,defaultWidth:"full"})},zB={lastWeek:"'last' eeee 'at' p",yesterday:"'yesterday at' p",today:"'today at' p",tomorrow:"'tomorrow at' p",nextWeek:"eeee 'at' p",other:"P"},WB=(t,e,n,r)=>zB[t];function Ea(t){return(e,n)=>{const r=n!=null&&n.context?String(n.context):"standalone";let i;if(r==="formatting"&&t.formattingValues){const o=t.defaultFormattingWidth||t.defaultWidth,a=n!=null&&n.width?String(n.width):o;i=t.formattingValues[a]||t.formattingValues[o]}else{const o=t.defaultWidth,a=n!=null&&n.width?String(n.width):t.defaultWidth;i=t.values[a]||t.values[o]}const s=t.argumentCallback?t.argumentCallback(e):e;return i[s]}}const $B={narrow:["B","A"],abbreviated:["BC","AD"],wide:["Before Christ","Anno Domini"]},HB={narrow:["1","2","3","4"],abbreviated:["Q1","Q2","Q3","Q4"],wide:["1st quarter","2nd quarter","3rd quarter","4th quarter"]},qB={narrow:["J","F","M","A","M","J","J","A","S","O","N","D"],abbreviated:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],wide:["January","February","March","April","May","June","July","August","September","October","November","December"]},GB={narrow:["S","M","T","W","T","F","S"],short:["Su","Mo","Tu","We","Th","Fr","Sa"],abbreviated:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],wide:["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]},KB={narrow:{am:"a",pm:"p",midnight:"mi",noon:"n",morning:"morning",afternoon:"afternoon",evening:"evening",night:"night"},abbreviated:{am:"AM",pm:"PM",midnight:"midnight",noon:"noon",morning:"morning",afternoon:"afternoon",evening:"evening",night:"night"},wide:{am:"a.m.",pm:"p.m.",midnight:"midnight",noon:"noon",morning:"morning",afternoon:"afternoon",evening:"evening",night:"night"}},QB={narrow:{am:"a",pm:"p",midnight:"mi",noon:"n",morning:"in the morning",afternoon:"in the afternoon",evening:"in the evening",night:"at night"},abbreviated:{am:"AM",pm:"PM",midnight:"midnight",noon:"noon",morning:"in the morning",afternoon:"in the afternoon",evening:"in the evening",night:"at night"},wide:{am:"a.m.",pm:"p.m.",midnight:"midnight",noon:"noon",morning:"in the morning",afternoon:"in the afternoon",evening:"in the evening",night:"at night"}},YB=(t,e)=>{const n=Number(t),r=n%100;if(r>20||r<10)switch(r%10){case 1:return n+"st";case 2:return n+"nd";case 3:return n+"rd"}return n+"th"},XB={ordinalNumber:YB,era:Ea({values:$B,defaultWidth:"wide"}),quarter:Ea({values:HB,defaultWidth:"wide",argumentCallback:t=>t-1}),month:Ea({values:qB,defaultWidth:"wide"}),day:Ea({values:GB,defaultWidth:"wide"}),dayPeriod:Ea({values:KB,defaultWidth:"wide",formattingValues:QB,defaultFormattingWidth:"wide"})};function Ta(t){return(e,n={})=>{const r=n.width,i=r&&t.matchPatterns[r]||t.matchPatterns[t.defaultMatchWidth],s=e.match(i);if(!s)return null;const o=s[0],a=r&&t.parsePatterns[r]||t.parsePatterns[t.defaultParseWidth],u=Array.isArray(a)?ZB(a,p=>p.test(o)):JB(a,p=>p.test(o));let c;c=t.valueCallback?t.valueCallback(u):u,c=n.valueCallback?n.valueCallback(c):c;const h=e.slice(o.length);return{value:c,rest:h}}}function JB(t,e){for(const n in t)if(Object.prototype.hasOwnProperty.call(t,n)&&e(t[n]))return n}function ZB(t,e){for(let n=0;n<t.length;n++)if(e(t[n]))return n}function ez(t){return(e,n={})=>{const r=e.match(t.matchPattern);if(!r)return null;const i=r[0],s=e.match(t.parsePattern);if(!s)return null;let o=t.valueCallback?t.valueCallback(s[0]):s[0];o=n.valueCallback?n.valueCallback(o):o;const a=e.slice(i.length);return{value:o,rest:a}}}const tz=/^(\d+)(th|st|nd|rd)?/i,nz=/\d+/i,rz={narrow:/^(b|a)/i,abbreviated:/^(b\.?\s?c\.?|b\.?\s?c\.?\s?e\.?|a\.?\s?d\.?|c\.?\s?e\.?)/i,wide:/^(before christ|before common era|anno domini|common era)/i},iz={any:[/^b/i,/^(a|c)/i]},sz={narrow:/^[1234]/i,abbreviated:/^q[1234]/i,wide:/^[1234](th|st|nd|rd)? quarter/i},oz={any:[/1/i,/2/i,/3/i,/4/i]},az={narrow:/^[jfmasond]/i,abbreviated:/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i,wide:/^(january|february|march|april|may|june|july|august|september|october|november|december)/i},lz={narrow:[/^j/i,/^f/i,/^m/i,/^a/i,/^m/i,/^j/i,/^j/i,/^a/i,/^s/i,/^o/i,/^n/i,/^d/i],any:[/^ja/i,/^f/i,/^mar/i,/^ap/i,/^may/i,/^jun/i,/^jul/i,/^au/i,/^s/i,/^o/i,/^n/i,/^d/i]},uz={narrow:/^[smtwf]/i,short:/^(su|mo|tu|we|th|fr|sa)/i,abbreviated:/^(sun|mon|tue|wed|thu|fri|sat)/i,wide:/^(sunday|monday|tuesday|wednesday|thursday|friday|saturday)/i},cz={narrow:[/^s/i,/^m/i,/^t/i,/^w/i,/^t/i,/^f/i,/^s/i],any:[/^su/i,/^m/i,/^tu/i,/^w/i,/^th/i,/^f/i,/^sa/i]},dz={narrow:/^(a|p|mi|n|(in the|at) (morning|afternoon|evening|night))/i,any:/^([ap]\.?\s?m\.?|midnight|noon|(in the|at) (morning|afternoon|evening|night))/i},hz={any:{am:/^a/i,pm:/^p/i,midnight:/^mi/i,noon:/^no/i,morning:/morning/i,afternoon:/afternoon/i,evening:/evening/i,night:/night/i}},fz={ordinalNumber:ez({matchPattern:tz,parsePattern:nz,valueCallback:t=>parseInt(t,10)}),era:Ta({matchPatterns:rz,defaultMatchWidth:"wide",parsePatterns:iz,defaultParseWidth:"any"}),quarter:Ta({matchPatterns:sz,defaultMatchWidth:"wide",parsePatterns:oz,defaultParseWidth:"any",valueCallback:t=>t+1}),month:Ta({matchPatterns:az,defaultMatchWidth:"wide",parsePatterns:lz,defaultParseWidth:"any"}),day:Ta({matchPatterns:uz,defaultMatchWidth:"wide",parsePatterns:cz,defaultParseWidth:"any"}),dayPeriod:Ta({matchPatterns:dz,defaultMatchWidth:"any",parsePatterns:hz,defaultParseWidth:"any"})},pz={code:"en-US",formatDistance:jB,formatLong:BB,formatRelative:WB,localize:XB,match:fz,options:{weekStartsOn:0,firstWeekContainsDate:1}};function mz(t){const e=En(t);return PB(e,MB(e))+1}function gz(t){const e=En(t),n=+Ld(e)-+NB(e);return Math.round(n/cA)+1}function gA(t,e){var h,p,m,y;const n=En(t),r=n.getFullYear(),i=Wh(),s=(e==null?void 0:e.firstWeekContainsDate)??((p=(h=e==null?void 0:e.locale)==null?void 0:h.options)==null?void 0:p.firstWeekContainsDate)??i.firstWeekContainsDate??((y=(m=i.locale)==null?void 0:m.options)==null?void 0:y.firstWeekContainsDate)??1,o=Or(t,0);o.setFullYear(r+1,0,s),o.setHours(0,0,0,0);const a=Ul(o,e),u=Or(t,0);u.setFullYear(r,0,s),u.setHours(0,0,0,0);const c=Ul(u,e);return n.getTime()>=a.getTime()?r+1:n.getTime()>=c.getTime()?r:r-1}function yz(t,e){var a,u,c,h;const n=Wh(),r=(e==null?void 0:e.firstWeekContainsDate)??((u=(a=e==null?void 0:e.locale)==null?void 0:a.options)==null?void 0:u.firstWeekContainsDate)??n.firstWeekContainsDate??((h=(c=n.locale)==null?void 0:c.options)==null?void 0:h.firstWeekContainsDate)??1,i=gA(t,e),s=Or(t,0);return s.setFullYear(i,0,r),s.setHours(0,0,0,0),Ul(s,e)}function _z(t,e){const n=En(t),r=+Ul(n,e)-+yz(n,e);return Math.round(r/cA)+1}function ye(t,e){const n=t<0?"-":"",r=Math.abs(t).toString().padStart(e,"0");return n+r}const Wr={y(t,e){const n=t.getFullYear(),r=n>0?n:1-n;return ye(e==="yy"?r%100:r,e.length)},M(t,e){const n=t.getMonth();return e==="M"?String(n+1):ye(n+1,2)},d(t,e){return ye(t.getDate(),e.length)},a(t,e){const n=t.getHours()/12>=1?"pm":"am";switch(e){case"a":case"aa":return n.toUpperCase();case"aaa":return n;case"aaaaa":return n[0];case"aaaa":default:return n==="am"?"a.m.":"p.m."}},h(t,e){return ye(t.getHours()%12||12,e.length)},H(t,e){return ye(t.getHours(),e.length)},m(t,e){return ye(t.getMinutes(),e.length)},s(t,e){return ye(t.getSeconds(),e.length)},S(t,e){const n=e.length,r=t.getMilliseconds(),i=Math.trunc(r*Math.pow(10,n-3));return ye(i,e.length)}},js={midnight:"midnight",noon:"noon",morning:"morning",afternoon:"afternoon",evening:"evening",night:"night"},cT={G:function(t,e,n){const r=t.getFullYear()>0?1:0;switch(e){case"G":case"GG":case"GGG":return n.era(r,{width:"abbreviated"});case"GGGGG":return n.era(r,{width:"narrow"});case"GGGG":default:return n.era(r,{width:"wide"})}},y:function(t,e,n){if(e==="yo"){const r=t.getFullYear(),i=r>0?r:1-r;return n.ordinalNumber(i,{unit:"year"})}return Wr.y(t,e)},Y:function(t,e,n,r){const i=gA(t,r),s=i>0?i:1-i;if(e==="YY"){const o=s%100;return ye(o,2)}return e==="Yo"?n.ordinalNumber(s,{unit:"year"}):ye(s,e.length)},R:function(t,e){const n=fA(t);return ye(n,e.length)},u:function(t,e){const n=t.getFullYear();return ye(n,e.length)},Q:function(t,e,n){const r=Math.ceil((t.getMonth()+1)/3);switch(e){case"Q":return String(r);case"QQ":return ye(r,2);case"Qo":return n.ordinalNumber(r,{unit:"quarter"});case"QQQ":return n.quarter(r,{width:"abbreviated",context:"formatting"});case"QQQQQ":return n.quarter(r,{width:"narrow",context:"formatting"});case"QQQQ":default:return n.quarter(r,{width:"wide",context:"formatting"})}},q:function(t,e,n){const r=Math.ceil((t.getMonth()+1)/3);switch(e){case"q":return String(r);case"qq":return ye(r,2);case"qo":return n.ordinalNumber(r,{unit:"quarter"});case"qqq":return n.quarter(r,{width:"abbreviated",context:"standalone"});case"qqqqq":return n.quarter(r,{width:"narrow",context:"standalone"});case"qqqq":default:return n.quarter(r,{width:"wide",context:"standalone"})}},M:function(t,e,n){const r=t.getMonth();switch(e){case"M":case"MM":return Wr.M(t,e);case"Mo":return n.ordinalNumber(r+1,{unit:"month"});case"MMM":return n.month(r,{width:"abbreviated",context:"formatting"});case"MMMMM":return n.month(r,{width:"narrow",context:"formatting"});case"MMMM":default:return n.month(r,{width:"wide",context:"formatting"})}},L:function(t,e,n){const r=t.getMonth();switch(e){case"L":return String(r+1);case"LL":return ye(r+1,2);case"Lo":return n.ordinalNumber(r+1,{unit:"month"});case"LLL":return n.month(r,{width:"abbreviated",context:"standalone"});case"LLLLL":return n.month(r,{width:"narrow",context:"standalone"});case"LLLL":default:return n.month(r,{width:"wide",context:"standalone"})}},w:function(t,e,n,r){const i=_z(t,r);return e==="wo"?n.ordinalNumber(i,{unit:"week"}):ye(i,e.length)},I:function(t,e,n){const r=gz(t);return e==="Io"?n.ordinalNumber(r,{unit:"week"}):ye(r,e.length)},d:function(t,e,n){return e==="do"?n.ordinalNumber(t.getDate(),{unit:"date"}):Wr.d(t,e)},D:function(t,e,n){const r=mz(t);return e==="Do"?n.ordinalNumber(r,{unit:"dayOfYear"}):ye(r,e.length)},E:function(t,e,n){const r=t.getDay();switch(e){case"E":case"EE":case"EEE":return n.day(r,{width:"abbreviated",context:"formatting"});case"EEEEE":return n.day(r,{width:"narrow",context:"formatting"});case"EEEEEE":return n.day(r,{width:"short",context:"formatting"});case"EEEE":default:return n.day(r,{width:"wide",context:"formatting"})}},e:function(t,e,n,r){const i=t.getDay(),s=(i-r.weekStartsOn+8)%7||7;switch(e){case"e":return String(s);case"ee":return ye(s,2);case"eo":return n.ordinalNumber(s,{unit:"day"});case"eee":return n.day(i,{width:"abbreviated",context:"formatting"});case"eeeee":return n.day(i,{width:"narrow",context:"formatting"});case"eeeeee":return n.day(i,{width:"short",context:"formatting"});case"eeee":default:return n.day(i,{width:"wide",context:"formatting"})}},c:function(t,e,n,r){const i=t.getDay(),s=(i-r.weekStartsOn+8)%7||7;switch(e){case"c":return String(s);case"cc":return ye(s,e.length);case"co":return n.ordinalNumber(s,{unit:"day"});case"ccc":return n.day(i,{width:"abbreviated",context:"standalone"});case"ccccc":return n.day(i,{width:"narrow",context:"standalone"});case"cccccc":return n.day(i,{width:"short",context:"standalone"});case"cccc":default:return n.day(i,{width:"wide",context:"standalone"})}},i:function(t,e,n){const r=t.getDay(),i=r===0?7:r;switch(e){case"i":return String(i);case"ii":return ye(i,e.length);case"io":return n.ordinalNumber(i,{unit:"day"});case"iii":return n.day(r,{width:"abbreviated",context:"formatting"});case"iiiii":return n.day(r,{width:"narrow",context:"formatting"});case"iiiiii":return n.day(r,{width:"short",context:"formatting"});case"iiii":default:return n.day(r,{width:"wide",context:"formatting"})}},a:function(t,e,n){const i=t.getHours()/12>=1?"pm":"am";switch(e){case"a":case"aa":return n.dayPeriod(i,{width:"abbreviated",context:"formatting"});case"aaa":return n.dayPeriod(i,{width:"abbreviated",context:"formatting"}).toLowerCase();case"aaaaa":return n.dayPeriod(i,{width:"narrow",context:"formatting"});case"aaaa":default:return n.dayPeriod(i,{width:"wide",context:"formatting"})}},b:function(t,e,n){const r=t.getHours();let i;switch(r===12?i=js.noon:r===0?i=js.midnight:i=r/12>=1?"pm":"am",e){case"b":case"bb":return n.dayPeriod(i,{width:"abbreviated",context:"formatting"});case"bbb":return n.dayPeriod(i,{width:"abbreviated",context:"formatting"}).toLowerCase();case"bbbbb":return n.dayPeriod(i,{width:"narrow",context:"formatting"});case"bbbb":default:return n.dayPeriod(i,{width:"wide",context:"formatting"})}},B:function(t,e,n){const r=t.getHours();let i;switch(r>=17?i=js.evening:r>=12?i=js.afternoon:r>=4?i=js.morning:i=js.night,e){case"B":case"BB":case"BBB":return n.dayPeriod(i,{width:"abbreviated",context:"formatting"});case"BBBBB":return n.dayPeriod(i,{width:"narrow",context:"formatting"});case"BBBB":default:return n.dayPeriod(i,{width:"wide",context:"formatting"})}},h:function(t,e,n){if(e==="ho"){let r=t.getHours()%12;return r===0&&(r=12),n.ordinalNumber(r,{unit:"hour"})}return Wr.h(t,e)},H:function(t,e,n){return e==="Ho"?n.ordinalNumber(t.getHours(),{unit:"hour"}):Wr.H(t,e)},K:function(t,e,n){const r=t.getHours()%12;return e==="Ko"?n.ordinalNumber(r,{unit:"hour"}):ye(r,e.length)},k:function(t,e,n){let r=t.getHours();return r===0&&(r=24),e==="ko"?n.ordinalNumber(r,{unit:"hour"}):ye(r,e.length)},m:function(t,e,n){return e==="mo"?n.ordinalNumber(t.getMinutes(),{unit:"minute"}):Wr.m(t,e)},s:function(t,e,n){return e==="so"?n.ordinalNumber(t.getSeconds(),{unit:"second"}):Wr.s(t,e)},S:function(t,e){return Wr.S(t,e)},X:function(t,e,n){const r=t.getTimezoneOffset();if(r===0)return"Z";switch(e){case"X":return hT(r);case"XXXX":case"XX":return Hi(r);case"XXXXX":case"XXX":default:return Hi(r,":")}},x:function(t,e,n){const r=t.getTimezoneOffset();switch(e){case"x":return hT(r);case"xxxx":case"xx":return Hi(r);case"xxxxx":case"xxx":default:return Hi(r,":")}},O:function(t,e,n){const r=t.getTimezoneOffset();switch(e){case"O":case"OO":case"OOO":return"GMT"+dT(r,":");case"OOOO":default:return"GMT"+Hi(r,":")}},z:function(t,e,n){const r=t.getTimezoneOffset();switch(e){case"z":case"zz":case"zzz":return"GMT"+dT(r,":");case"zzzz":default:return"GMT"+Hi(r,":")}},t:function(t,e,n){const r=Math.trunc(t.getTime()/1e3);return ye(r,e.length)},T:function(t,e,n){const r=t.getTime();return ye(r,e.length)}};function dT(t,e=""){const n=t>0?"-":"+",r=Math.abs(t),i=Math.trunc(r/60),s=r%60;return s===0?n+String(i):n+String(i)+e+ye(s,2)}function hT(t,e){return t%60===0?(t>0?"-":"+")+ye(Math.abs(t)/60,2):Hi(t,e)}function Hi(t,e=""){const n=t>0?"-":"+",r=Math.abs(t),i=ye(Math.trunc(r/60),2),s=ye(r%60,2);return n+i+e+s}const fT=(t,e)=>{switch(t){case"P":return e.date({width:"short"});case"PP":return e.date({width:"medium"});case"PPP":return e.date({width:"long"});case"PPPP":default:return e.date({width:"full"})}},yA=(t,e)=>{switch(t){case"p":return e.time({width:"short"});case"pp":return e.time({width:"medium"});case"ppp":return e.time({width:"long"});case"pppp":default:return e.time({width:"full"})}},vz=(t,e)=>{const n=t.match(/(P+)(p+)?/)||[],r=n[1],i=n[2];if(!i)return fT(t,e);let s;switch(r){case"P":s=e.dateTime({width:"short"});break;case"PP":s=e.dateTime({width:"medium"});break;case"PPP":s=e.dateTime({width:"long"});break;case"PPPP":default:s=e.dateTime({width:"full"});break}return s.replace("{{date}}",fT(r,e)).replace("{{time}}",yA(i,e))},wz={p:yA,P:vz},Ez=/^D+$/,Tz=/^Y+$/,Sz=["D","DD","YY","YYYY"];function Iz(t){return Ez.test(t)}function Cz(t){return Tz.test(t)}function xz(t,e,n){const r=kz(t,e,n);if(console.warn(r),Sz.includes(t))throw new RangeError(r)}function kz(t,e,n){const r=t[0]==="Y"?"years":"days of the month";return`Use \`${t.toLowerCase()}\` instead of \`${t}\` (in \`${e}\`) for formatting ${r} to the input \`${n}\`; see: https://github.com/date-fns/date-fns/blob/master/docs/unicodeTokens.md`}const Az=/[yYQqMLwIdDecihHKkms]o|(\w)\1*|''|'(''|[^'])+('|$)|./g,Rz=/P+p+|P+|p+|''|'(''|[^'])+('|$)|./g,bz=/^'([^]*?)'?$/,Pz=/''/g,Nz=/[a-zA-Z]/;function ft(t,e,n){var h,p,m,y;const r=Wh(),i=r.locale??pz,s=r.firstWeekContainsDate??((p=(h=r.locale)==null?void 0:h.options)==null?void 0:p.firstWeekContainsDate)??1,o=r.weekStartsOn??((y=(m=r.locale)==null?void 0:m.options)==null?void 0:y.weekStartsOn)??0,a=En(t);if(!OB(a))throw new RangeError("Invalid time value");let u=e.match(Rz).map(T=>{const A=T[0];if(A==="p"||A==="P"){const b=wz[A];return b(T,i.formatLong)}return T}).join("").match(Az).map(T=>{if(T==="''")return{isToken:!1,value:"'"};const A=T[0];if(A==="'")return{isToken:!1,value:Dz(T)};if(cT[A])return{isToken:!0,value:T};if(A.match(Nz))throw new RangeError("Format string contains an unescaped latin alphabet character `"+A+"`");return{isToken:!1,value:T}});i.localize.preprocessor&&(u=i.localize.preprocessor(a,u));const c={firstWeekContainsDate:s,weekStartsOn:o,locale:i};return u.map(T=>{if(!T.isToken)return T.value;const A=T.value;(Cz(A)||Iz(A))&&xz(A,e,String(t));const b=cT[A[0]];return b(a,A,i.localize,c)}).join("")}function Dz(t){const e=t.match(bz);return e?e[1].replace(Pz,"'"):t}function Oz(t){return mA(t,pA(t))}function _A(t,e){return uA(t,-1)}function Mz(t){return mA(t,_A(pA(t)))}function vA(t,e){const r=Vz(t);let i;if(r.date){const u=Uz(r.date,2);i=Bz(u.restDateString,u.year)}if(!i||isNaN(i.getTime()))return new Date(NaN);const s=i.getTime();let o=0,a;if(r.time&&(o=zz(r.time),isNaN(o)))return new Date(NaN);if(r.timezone){if(a=Wz(r.timezone),isNaN(a))return new Date(NaN)}else{const u=new Date(s+o),c=new Date(0);return c.setFullYear(u.getUTCFullYear(),u.getUTCMonth(),u.getUTCDate()),c.setHours(u.getUTCHours(),u.getUTCMinutes(),u.getUTCSeconds(),u.getUTCMilliseconds()),c}return new Date(s+o+a)}const tc={dateTimeDelimiter:/[T ]/,timeZoneDelimiter:/[Z ]/i,timezone:/([Z+-].*)$/},Lz=/^-?(?:(\d{3})|(\d{2})(?:-?(\d{2}))?|W(\d{2})(?:-?(\d{1}))?|)$/,jz=/^(\d{2}(?:[.,]\d*)?)(?::?(\d{2}(?:[.,]\d*)?))?(?::?(\d{2}(?:[.,]\d*)?))?$/,Fz=/^([+-])(\d{2})(?::?(\d{2}))?$/;function Vz(t){const e={},n=t.split(tc.dateTimeDelimiter);let r;if(n.length>2)return e;if(/:/.test(n[0])?r=n[0]:(e.date=n[0],r=n[1],tc.timeZoneDelimiter.test(e.date)&&(e.date=t.split(tc.timeZoneDelimiter)[0],r=t.substr(e.date.length,t.length))),r){const i=tc.timezone.exec(r);i?(e.time=r.replace(i[1],""),e.timezone=i[1]):e.time=r}return e}function Uz(t,e){const n=new RegExp("^(?:(\\d{4}|[+-]\\d{"+(4+e)+"})|(\\d{2}|[+-]\\d{"+(2+e)+"})$)"),r=t.match(n);if(!r)return{year:NaN,restDateString:""};const i=r[1]?parseInt(r[1]):null,s=r[2]?parseInt(r[2]):null;return{year:s===null?i:s*100,restDateString:t.slice((r[1]||r[2]).length)}}function Bz(t,e){if(e===null)return new Date(NaN);const n=t.match(Lz);if(!n)return new Date(NaN);const r=!!n[4],i=Sa(n[1]),s=Sa(n[2])-1,o=Sa(n[3]),a=Sa(n[4]),u=Sa(n[5])-1;if(r)return Kz(e,a,u)?$z(e,a,u):new Date(NaN);{const c=new Date(0);return!qz(e,s,o)||!Gz(e,i)?new Date(NaN):(c.setUTCFullYear(e,s,Math.max(i,o)),c)}}function Sa(t){return t?parseInt(t):1}function zz(t){const e=t.match(jz);if(!e)return NaN;const n=hp(e[1]),r=hp(e[2]),i=hp(e[3]);return Qz(n,r,i)?n*hA+r*dA+i*1e3:NaN}function hp(t){return t&&parseFloat(t.replace(",","."))||0}function Wz(t){if(t==="Z")return 0;const e=t.match(Fz);if(!e)return 0;const n=e[1]==="+"?-1:1,r=parseInt(e[2]),i=e[3]&&parseInt(e[3])||0;return Yz(r,i)?n*(r*hA+i*dA):NaN}function $z(t,e,n){const r=new Date(0);r.setUTCFullYear(t,0,4);const i=r.getUTCDay()||7,s=(e-1)*7+n+1-i;return r.setUTCDate(r.getUTCDate()+s),r}const Hz=[31,null,31,30,31,30,31,31,30,31,30,31];function wA(t){return t%400===0||t%4===0&&t%100!==0}function qz(t,e,n){return e>=0&&e<=11&&n>=1&&n<=(Hz[e]||(wA(t)?29:28))}function Gz(t,e){return e>=1&&e<=(wA(t)?366:365)}function Kz(t,e,n){return e>=1&&e<=53&&n>=0&&n<=6}function Qz(t,e,n){return t===24?e===0&&n===0:n>=0&&n<60&&e>=0&&e<60&&t>=0&&t<25}function Yz(t,e){return e>=0&&e<=59}const Zi=()=>ft(new Date,"yyyy-MM-dd");function Xn(t){if(!t||t<=0)return"—";const e=Math.floor(t/60),n=t%60;return e>0?`${e}h ${n}m`:`${n}m`}function du(t){var a,u;const e=t.sessions??[],n=t.statusHistory??[],r=new Date;let i=0;if(e.length>0)for(const c of e){if(!c.checkInTime)continue;const h=new Date(c.checkInTime),p=c.checkOutTime?new Date(c.checkOutTime):t.checkOutTime?null:r;if(!p)continue;const m=Math.floor((p-h)/6e4);m>0&&(i+=m)}else if(t.checkInTimeMs||t.checkInTime){const c=t.checkInTimeMs||((a=t.checkInTime)!=null&&a.toDate?t.checkInTime.toDate().getTime():new Date(t.checkInTime).getTime()),h=t.checkOutTimeMs||((u=t.checkOutTime)!=null&&u.toDate?t.checkOutTime.toDate().getTime():t.checkOutTime?new Date(t.checkOutTime).getTime():null),p=h||r.getTime();i=Math.max(0,Math.floor((p-c)/6e4))}let s=0;if(n.length>1){const c=[...n].sort((h,p)=>new Date(h.timestamp)-new Date(p.timestamp));for(let h=0;h<c.length;h++)if(c[h].status==="on_break"){const p=new Date(c[h].timestamp),m=c[h+1]?new Date(c[h+1].timestamp):r,y=Math.floor((m-p)/6e4);y>0&&(s+=y)}}s=Math.max(0,Math.min(s,i));const o=Math.max(0,i-s);return{totalMins:i,breakMins:s,workMins:o}}function N_(t){var c,h;const e=[],n=t.status==="late",r=!!(t.checkOutTimeMs||t.checkOutTime),{totalMins:i}=du(t),s=i>0?Xn(i):null,o=p=>p?(p!=null&&p.toDate?p.toDate():new Date(p)).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):null,a=t.checkInTimeMs?new Date(t.checkInTimeMs):(c=t.checkInTime)!=null&&c.toDate?t.checkInTime.toDate():t.checkInTime?new Date(t.checkInTime):null,u=t.checkOutTimeMs?new Date(t.checkOutTimeMs):(h=t.checkOutTime)!=null&&h.toDate?t.checkOutTime.toDate():t.checkOutTime?new Date(t.checkOutTime):null;if(t.sessions&&t.sessions.length>1)t.sessions.forEach((p,m)=>{e.push({key:`si_${m}`,time:p.checkInTime?o(p.checkInTime):null,label:m===0?n?"Checked In · Late":"Checked In":`Re-checked In (Session ${m+1})`,color:m===0?n?"#D97706":"#059669":"#2563EB",filled:!0}),p.checkOutTime?e.push({key:`so_${m}`,time:o(p.checkOutTime),label:m<t.sessions.length-1?`Checked Out (Session ${m+1})`:s?`Checked Out · ${s}`:"Checked Out",color:"#2563EB",filled:!0}):e.push({key:`sa_${m}`,time:null,label:"Still Working",color:"#94A3B8",filled:!1})});else{if(a&&e.push({key:"checkin",time:o(a),label:n?"Checked In · Late":"Checked In",color:n?"#D97706":"#059669",filled:!0}),t.statusHistory&&Array.isArray(t.statusHistory)&&t.statusHistory.length>0){const p=[...t.statusHistory].sort((y,T)=>new Date(y.timestamp)-new Date(T.timestamp));let m=!1;p.forEach(y=>{if(y.status!=="offline"){if(y.status==="working"&&!m){m=!0;return}e.push({key:`sh_${y.timestamp}`,time:o(new Date(y.timestamp)),label:y.status==="working"?"Resumed Working":mT(y.status),color:pT(y.status),filled:y.status==="working"})}})}else!r&&t.workStatus&&t.workStatus!=="working"&&t.workStatus!=="offline"&&e.push({key:"wstatus",time:null,label:mT(t.workStatus),color:pT(t.workStatus),filled:!1});if(r)e.push({key:"checkout",time:o(u),label:s?`Checked Out · ${s}`:"Checked Out",color:"#2563EB",filled:!0});else if(a){const p=t.workStatus??"working",m=e.some(y=>y.key==="wstatus");e.push({key:"stillin",time:null,label:p==="overtime"?"Overtime (Still In)":m?"Still In":"Still Working",color:p==="overtime"?"#7C3AED":"#94A3B8",filled:!1})}}return e}function pT(t){return{working:"#059669",on_break:"#D97706",overtime:"#7C3AED",client_visit:"#DC2626",on_leave:"#2563EB",offline:"#64748B"}[t]??"#64748B"}function mT(t){return{working:"Working",on_break:"On Break",overtime:"Overtime",client_visit:"Client Visit",on_leave:"On Leave",offline:"Offline"}[t]??"Active"}class Xz{async checkIn(e,n,r={startHour:9,startMinute:0,gracePeriod:15}){const i=Zi(),s=new Date;if(await this.getTodayRecord(e))throw new Error("Already checked in today.");const a=new Date;a.setHours(r.startHour,r.startMinute+(r.gracePeriod||15),0,0);const u=s>a?aT.LATE:aT.PRESENT,c={userId:e,employeeId:e,userName:n,date:i,checkInTime:gn(),checkInTimeMs:s.getTime(),status:u,workStatus:oi.WORKING,checkOutTime:null,checkOutTimeMs:null,totalHours:null,platform:"web"};return{id:(await Ed(Te(Z,Ve.ATTENDANCE),c)).id,...c}}async checkOut(e){const n=await this.getTodayRecord(e);if(!n)throw new Error("No check-in found for today.");if(n.checkOutTime)throw new Error("Already checked out today.");const r=new Date,i=new Date(n.checkInTimeMs),s=r.getTime()-i.getTime(),o=parseFloat((s/(1e3*60*60)).toFixed(2));return await Yn(Xe(Z,Ve.ATTENDANCE,n.id),{checkOutTime:gn(),checkOutTimeMs:r.getTime(),totalHours:o,workStatus:oi.OFFLINE}),{...n,checkOutTimeMs:r.getTime(),totalHours:o}}async updateWorkStatus(e,n){await Yn(Xe(Z,Ve.ATTENDANCE,e),{workStatus:n})}async getTodayRecord(e){const n=Zi(),r=He(Te(Z,Ve.ATTENDANCE),De("userId","==",e),De("date","==",n),ma(1)),i=await pn(r);if(i.empty)return null;const s=i.docs[0];return{id:s.id,...s.data()}}subscribeToTodayRecord(e,n){const r=Zi(),i=He(Te(Z,Ve.ATTENDANCE),De("userId","==",e),De("date","==",r),ma(1));return en(i,s=>{if(s.empty){n(null);return}const o=s.docs[0];n({id:o.id,...o.data()})})}subscribeTodayRecord(e,n){return this.subscribeToTodayRecord(e,n)}async getHistory(e,n=30){const r=He(Te(Z,Ve.ATTENDANCE),De("userId","==",e),si("date","desc"),ma(n));return(await pn(r)).docs.map(s=>({id:s.id,...s.data()}))}async getEmployeeHistory(e,n=60){const r=He(Te(Z,Ve.ATTENDANCE),De("userId","==",e),si("date","desc"),ma(n)),i=await pn(r);if(!i.empty)return i.docs.map(a=>({id:a.id,...a.data()}));const s=He(Te(Z,Ve.ATTENDANCE),De("employeeId","==",e),si("date","desc"),ma(n));return(await pn(s)).docs.map(a=>({id:a.id,...a.data()}))}subscribeToTodayAll(e){const n=Zi(),r=He(Te(Z,Ve.ATTENDANCE),De("date","==",n),si("checkInTimeMs","asc"));return en(r,i=>{e(i.docs.map(s=>({id:s.id,...s.data()})))})}subscribeToDate(e,n){const r=He(Te(Z,Ve.ATTENDANCE),De("date","==",e));return en(r,i=>{n(i.docs.map(s=>({id:s.id,...s.data()})))})}async getDateRecords(e){const n=He(Te(Z,Ve.ATTENDANCE),De("date","==",e));return(await pn(n)).docs.map(i=>({id:i.id,...i.data()}))}async getOfficeSettings(){try{const e=await Rh(Xe(Z,"config","officeSettings"));if(e.exists())return e.data()}catch{}return{startHour:9,startMinute:0,endHour:18,endMinute:0,lateGraceMinutes:15,minWorkHours:8}}async saveOfficeSettings(e){await bh(Xe(Z,"config","officeSettings"),e)}async getOpenCheckoutRecords(e){const n=He(Te(Z,Ve.ATTENDANCE),De("date","==",e),De("checkOutTime","==",null));return(await pn(n)).docs.map(i=>({id:i.id,...i.data()}))}async forceCheckoutEmployees(e){const n=new Date,r=e.map(i=>Yn(Xe(Z,Ve.ATTENDANCE,i),{checkOutTime:gn(),checkOutTimeMs:n.getTime(),workStatus:oi.OFFLINE,closeReason:"admin_force_checkout",totalHours:null}));await Promise.all(r)}getDuration(e,n){if(!e)return null;const r=new Date(e),i=n?new Date(n):new Date,s=Math.floor((i-r)/6e4);return Xn(s)}}const zt=new Xz,gT={working:{bg:"#ECFDF5",color:"#059669",dot:"#059669"},overtime:{bg:"#F5F3FF",color:"#7C3AED",dot:"#7C3AED"},on_break:{bg:"#FFFBEB",color:"#D97706",dot:"#D97706"},client_visit:{bg:"#FEF2F2",color:"#DC2626",dot:"#DC2626"},on_leave:{bg:"#F0F9FF",color:"#0284C7",dot:"#0284C7"},offline:{bg:"#F1F5F9",color:"#64748B",dot:"#94A3B8"}},Jz=[{key:oi.WORKING,label:"Working",emoji:"💼"},{key:oi.ON_BREAK,label:"On Break",emoji:"☕"},{key:oi.CLIENT_VISIT,label:"Client Visit",emoji:"🏢"},{key:oi.OVERTIME,label:"Overtime",emoji:"🌙"}],Zz=[{key:"annual",label:"Annual Leave"},{key:"sick",label:"Sick Leave"},{key:"emergency",label:"Emergency Leave"},{key:"unpaid",label:"Unpaid Leave"}];function bc(t){return String(t).padStart(2,"0")}function fp(t,e){const n=t>=12?"PM":"AM";return`${t%12||12}:${bc(e)} ${n}`}function e3(){var $;const{profile:t}=cn(),[e,n]=N.useState(null),[r,i]=N.useState(!0),[s,o]=N.useState(!1),[a,u]=N.useState(new Date),[c,h]=N.useState({startHour:9,startMinute:0,endHour:18,endMinute:0,lateGraceMinutes:15}),[p,m]=N.useState(null),[y,T]=N.useState(!1),[A,b]=N.useState(""),[I,S]=N.useState("annual"),[k,M]=N.useState(!1);N.useEffect(()=>{const W=setInterval(()=>u(new Date),1e3);return()=>clearInterval(W)},[]),N.useEffect(()=>{zt.getOfficeSettings().then(h).catch(()=>{})},[]),N.useEffect(()=>t!=null&&t.id?zt.subscribeToTodayRecord(t.id,X=>{n(X),i(!1)}):void 0,[t==null?void 0:t.id]),N.useEffect(()=>t!=null&&t.id?tn.subscribeEmployeeDateRequest(t.id,Zi(),m):void 0,[t==null?void 0:t.id]);const P=async()=>{o(!0);try{await zt.checkIn(t.id,t.name,{startHour:c.startHour,startMinute:c.startMinute,gracePeriod:c.lateGraceMinutes}),ne.success(`Welcome ${t.name}! Attendance marked.`)}catch(W){ne.error(W.message)}finally{o(!1)}},L=async()=>{o(!0);try{const W=await zt.checkOut(t.id);ne.success(`Goodbye ${t.name}! Worked ${W.totalHours} hrs today.`)}catch(W){ne.error(W.message)}finally{o(!1)}},E=async W=>{if(e)try{await zt.updateWorkStatus(e.id,W)}catch{ne.error("Failed to update status.")}},_=async W=>{if(W.preventDefault(),!A.trim()){ne.error("Please enter a reason.");return}M(!0);try{await tn.submitRequest(t.id,t.name,{date:Zi(),reason:A.trim(),type:I}),ne.success("Leave request submitted."),T(!1),b("")}catch(X){ne.error(X.message||"Failed to submit leave request.")}finally{M(!1)}},v=!!(e!=null&&e.checkInTimeMs),C=!!(e!=null&&e.checkOutTimeMs),x=(e==null?void 0:e.workStatus)||oi.OFFLINE,D=gT[x]||gT.offline;let R="";if(v&&!C){const W=a.getTime()-e.checkInTimeMs,X=Math.floor(W/36e5),Ce=Math.floor(W%36e5/6e4),me=Math.floor(W%6e4/1e3);R=`${bc(X)}:${bc(Ce)}:${bc(me)}`}const tt=c.startHour,Vn=c.startMinute+(c.lateGraceMinutes||15),Mi=tt+Math.floor(Vn/60),Tn=Vn%60;return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:ke.header,children:[d.jsxs("div",{children:[d.jsxs("div",{style:ke.greeting,children:["Good ",t3(),", 👋"]}),d.jsx("div",{style:ke.name,children:t==null?void 0:t.name})]}),d.jsxs("div",{style:{textAlign:"right"},children:[d.jsx("div",{style:ke.date,children:ft(a,"EEE, d MMM")}),d.jsx("div",{style:ke.time,children:ft(a,"HH:mm")})]})]}),d.jsxs("div",{className:"page-scroll",style:{padding:"16px 16px 0"},children:[d.jsxs("div",{style:ke.officeCard,children:[d.jsx("span",{style:{fontSize:14},children:"🏢"}),d.jsxs("div",{style:{flex:1},children:[d.jsxs("div",{style:{fontSize:13,fontWeight:600,color:"var(--text)"},children:["Office Hours: ",fp(c.startHour,c.startMinute)," — ",fp(c.endHour,c.endMinute)]}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:["Late after ",fp(Mi,Tn)," · Min ",c.minWorkHours||8,"h work"]})]})]}),p&&d.jsxs("div",{style:{...ke.leaveBanner,background:p.status==="approved"?"var(--success-light)":p.status==="rejected"?"var(--error-light)":"var(--warning-light)"},children:[d.jsx("span",{style:{fontSize:16},children:p.status==="approved"?"✅":p.status==="rejected"?"❌":"⏳"}),d.jsxs("div",{style:{flex:1},children:[d.jsxs("div",{style:{fontSize:13,fontWeight:700,color:p.status==="approved"?"var(--success)":p.status==="rejected"?"var(--error)":"var(--warning)"},children:["Leave ",p.status==="approved"?"Approved":p.status==="rejected"?"Not Approved":"Pending Approval"]}),p.adminRemark&&d.jsxs("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:['Admin: "',p.adminRemark,'"']})]})]}),d.jsx("div",{className:"card",style:{padding:20,marginBottom:16},children:r?d.jsx("div",{style:{textAlign:"center",padding:24},children:d.jsx("span",{className:"spinner spinner-dark"})}):d.jsxs(d.Fragment,{children:[d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:10,marginBottom:16},children:[d.jsx("div",{style:{...ke.statusDot,background:D.dot}}),d.jsx("span",{style:{fontWeight:600,color:D.color},children:n3(x)}),(e==null?void 0:e.status)&&d.jsx("span",{className:`badge ${e.status==="late"?"badge-warning":"badge-success"}`,style:{marginLeft:"auto"},children:e.status==="late"?"Late":"On Time"})]}),v&&d.jsxs("div",{style:ke.timeRow,children:[d.jsxs("div",{style:ke.timeCol,children:[d.jsx("div",{style:ke.timeLabel,children:"Checked In"}),d.jsx("div",{style:ke.timeValue,children:ft(new Date(e.checkInTimeMs),"HH:mm")})]}),C?d.jsxs("div",{style:ke.timeCol,children:[d.jsx("div",{style:ke.timeLabel,children:"Checked Out"}),d.jsx("div",{style:ke.timeValue,children:ft(new Date(e.checkOutTimeMs),"HH:mm")})]}):d.jsxs("div",{style:ke.timeCol,children:[d.jsx("div",{style:ke.timeLabel,children:"Duration"}),d.jsx("div",{style:{...ke.timeValue,fontVariantNumeric:"tabular-nums",fontSize:18},children:R})]}),C&&d.jsxs("div",{style:ke.timeCol,children:[d.jsx("div",{style:ke.timeLabel,children:"Total Hours"}),d.jsxs("div",{style:ke.timeValue,children:[e.totalHours,"h"]})]})]}),v?C?d.jsxs("div",{style:ke.doneBox,children:[d.jsx("span",{style:{fontSize:20},children:"🎉"}),d.jsx("span",{children:"Day complete! See you tomorrow."})]}):d.jsx("button",{className:"btn btn-error btn-lg btn-full",onClick:L,disabled:s,style:{marginTop:16},children:s?d.jsx("span",{className:"spinner"}):"🏁 Check Out"}):d.jsx("button",{className:"btn btn-success btn-lg btn-full",onClick:P,disabled:s,style:{marginTop:16},children:s?d.jsx("span",{className:"spinner"}):"✅ Check In"})]})}),v&&!C&&d.jsxs("div",{className:"card",style:{padding:"16px 20px",marginBottom:16},children:[d.jsx("div",{style:{fontSize:13,fontWeight:600,color:"var(--text-secondary)",marginBottom:12},children:"Update Status"}),d.jsx("div",{style:ke.statusGrid,children:Jz.map(W=>d.jsxs("button",{onClick:()=>E(W.key),style:{...ke.statusBtn,...x===W.key?ke.statusBtnActive:{}},children:[d.jsx("span",{children:W.emoji}),d.jsx("span",{style:{fontSize:12,fontWeight:600},children:W.label})]},W.key))})]}),!p&&d.jsx("div",{className:"card",style:{padding:16,marginBottom:16},children:d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center"},children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontWeight:700,fontSize:15},children:"🌴 Request Leave"}),d.jsx("div",{style:{fontSize:13,color:"var(--text-secondary)"},children:"For today or upcoming dates"})]}),d.jsx("button",{onClick:()=>T(!0),style:{background:"var(--primary-light)",color:"var(--primary)",border:"none",borderRadius:8,padding:"8px 14px",fontWeight:700,fontSize:13,cursor:"pointer"},children:"Request"})]})}),d.jsxs("div",{className:"card",style:{padding:16,marginBottom:16},children:[d.jsx("div",{style:{fontSize:12,color:"var(--text-muted)",marginBottom:10,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"},children:"Employee Details"}),d.jsx(nc,{label:"Employee ID",value:(t==null?void 0:t.employeeId)||(($=t==null?void 0:t.id)==null?void 0:$.slice(0,8).toUpperCase())||"—"}),d.jsx(nc,{label:"Department",value:(t==null?void 0:t.department)||"—"}),d.jsx(nc,{label:"Job Title",value:(t==null?void 0:t.jobTitle)||"—"}),(t==null?void 0:t.phone)&&d.jsx(nc,{label:"Phone",value:t.phone})]})]}),y&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>T(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:W=>W.stopPropagation(),children:[d.jsxs("div",{style:{textAlign:"center",marginBottom:16},children:[d.jsx("div",{style:{width:56,height:56,borderRadius:"50%",background:"var(--success-light)",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:26,marginBottom:8},children:"🌴"}),d.jsx("h3",{style:{fontSize:18,fontWeight:800},children:"Request Leave"}),d.jsx("p",{style:{fontSize:13,color:"var(--text-secondary)",marginTop:4},children:"Submit a leave request for approval"})]}),d.jsxs("form",{onSubmit:_,children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Leave Type"}),d.jsx("select",{className:"input",value:I,onChange:W=>S(W.target.value),children:Zz.map(W=>d.jsx("option",{value:W.key,children:W.label},W.key))})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Reason *"}),d.jsx("textarea",{className:"input",value:A,onChange:W=>b(W.target.value),placeholder:"Briefly describe the reason for your leave...",rows:3,style:{resize:"none"}})]}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:k,children:k?d.jsx("span",{className:"spinner"}):"Submit Request"}),d.jsx("button",{type:"button",className:"btn btn-ghost btn-full",style:{marginTop:10},onClick:()=>T(!1),children:"Cancel"})]})]})})]})}function nc({label:t,value:e}){return d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid var(--border)"},children:[d.jsx("span",{style:{fontSize:13,color:"var(--text-secondary)"},children:t}),d.jsx("span",{style:{fontSize:13,fontWeight:600},children:e})]})}function t3(){const t=new Date().getHours();return t<12?"Morning":t<17?"Afternoon":"Evening"}function n3(t){return{working:"Working",on_break:"On Break",overtime:"Overtime",client_visit:"Client Visit",on_leave:"On Leave",offline:"Not Checked In"}[t]||t}const ke={header:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"20px 16px 14px",background:"var(--primary)",color:"#fff"},greeting:{fontSize:14,opacity:.85},name:{fontSize:22,fontWeight:800,marginTop:2},date:{fontSize:13,opacity:.85},time:{fontSize:22,fontWeight:700},officeCard:{display:"flex",gap:10,alignItems:"flex-start",background:"var(--info-light)",borderRadius:12,padding:"12px 14px",marginBottom:12},leaveBanner:{display:"flex",gap:10,alignItems:"flex-start",borderRadius:12,padding:"12px 14px",marginBottom:12},statusDot:{width:10,height:10,borderRadius:"50%"},timeRow:{display:"flex",gap:16,flexWrap:"wrap"},timeCol:{flex:1,minWidth:80},timeLabel:{fontSize:12,color:"var(--text-muted)",marginBottom:2},timeValue:{fontSize:20,fontWeight:700},statusGrid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8},statusBtn:{display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"12px 8px",background:"var(--bg)",border:"1.5px solid var(--border)",borderRadius:12,cursor:"pointer",fontSize:18,WebkitTapHighlightColor:"transparent"},statusBtnActive:{background:"var(--primary-light)",borderColor:"var(--primary)"},doneBox:{display:"flex",gap:10,alignItems:"center",justifyContent:"center",background:"var(--success-light)",borderRadius:12,padding:"14px 16px",marginTop:16,fontWeight:600,color:"var(--success)"}},r3={present:{bg:"#ECFDF5",color:"#059669"},late:{bg:"#FFFBEB",color:"#D97706"},absent:{bg:"#FEF2F2",color:"#DC2626"}};function i3(){const{profile:t}=cn(),[e,n]=N.useState([]),[r,i]=N.useState(!0),[s,o]=N.useState(null);N.useEffect(()=>{t!=null&&t.id&&zt.getHistory(t.id,90).then(u=>{n(u),i(!1)}).catch(()=>i(!1))},[t==null?void 0:t.id]);const a=N.useMemo(()=>{const u=e.filter(T=>T.checkInTimeMs||T.checkInTime),c=e.filter(T=>T.status==="present").length,h=e.filter(T=>T.status==="late").length,p=e.filter(T=>T.status==="on_leave").length,m=u.length,y=m>0?Math.round((c+h)/m*100):0;return{present:c,late:h,onLeave:p,rate:y,total:m}},[e]);return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"20px 16px 16px"},children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Attendance"}),d.jsx("div",{style:{fontSize:22,fontWeight:800},children:"History"})]}),d.jsxs("div",{className:"page-scroll",children:[!r&&e.length>0&&d.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:8,padding:"14px 16px 0"},children:[d.jsx(ic,{value:a.present,label:"Present",color:"#059669"}),d.jsx(ic,{value:a.late,label:"Late",color:"#D97706"}),d.jsx(ic,{value:a.onLeave,label:"Leave",color:"#2563EB"}),d.jsx(ic,{value:`${a.rate}%`,label:"Rate",color:a.rate>=80?"#059669":"#D97706"})]}),r?d.jsx("div",{style:{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:40},children:d.jsx("span",{className:"spinner spinner-dark"})}):e.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"📅"}),d.jsx("div",{className:"title",children:"No attendance records"}),d.jsx("div",{className:"sub",children:"Your attendance history will appear here."})]}):d.jsx("div",{style:{padding:"12px 16px 0"},children:e.map(u=>d.jsx(s3,{record:u,expanded:s===u.id,onToggle:()=>o(s===u.id?null:u.id)},u.id))})]})]})}function s3({record:t,expanded:e,onToggle:n}){var p,m;const r=t.checkInTimeMs?new Date(t.checkInTimeMs):(p=t.checkInTime)!=null&&p.toDate?t.checkInTime.toDate():t.checkInTime?new Date(t.checkInTime):null,i=t.checkOutTimeMs?new Date(t.checkOutTimeMs):(m=t.checkOutTime)!=null&&m.toDate?t.checkOutTime.toDate():t.checkOutTime?new Date(t.checkOutTime):null;let s=t.date;try{s=ft(vA(t.date),"EEEE, d MMMM yyyy")}catch{}const{workMins:o,breakMins:a}=du(t),u=N_(t),c=r3[t.status]||{bg:"#F1F5F9",color:"#94A3B8"},h=t.status?t.status.charAt(0).toUpperCase()+t.status.slice(1):"Unknown";return d.jsxs("div",{className:"card",style:{marginBottom:10,overflow:"hidden"},children:[d.jsxs("div",{onClick:n,style:{padding:"14px 16px",cursor:"pointer"},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:s}),d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8},children:[d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:99,background:c.bg,color:c.color},children:h}),d.jsx("span",{style:{fontSize:14,color:"var(--text-muted)"},children:e?"▲":"▼"})]})]}),d.jsxs("div",{style:{display:"flex",gap:16,flexWrap:"wrap"},children:[d.jsx(rc,{label:"Check In",value:r?r.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}),d.jsx(rc,{label:"Check Out",value:i?i.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}),d.jsx(rc,{label:"Work",value:Xn(o)}),a>0&&d.jsx(rc,{label:"Break",value:Xn(a)})]})]}),e&&d.jsxs("div",{style:{borderTop:"1px solid var(--border)",padding:"14px 16px"},children:[d.jsx("div",{style:{fontSize:12,fontWeight:700,color:"var(--text-muted)",letterSpacing:1,marginBottom:12,textTransform:"uppercase"},children:"Timeline"}),u.length===0?d.jsx("div",{style:{fontSize:13,color:"var(--text-secondary)"},children:"No timeline data available."}):u.map((y,T)=>d.jsxs("div",{style:{display:"flex",gap:12},children:[d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center"},children:[d.jsx("div",{style:{width:12,height:12,borderRadius:"50%",background:y.filled?y.color:"transparent",border:`2px solid ${y.color}`,marginTop:3,flexShrink:0}}),T<u.length-1&&d.jsx("div",{style:{width:2,flex:1,background:"var(--border)",minHeight:18}})]}),d.jsxs("div",{style:{paddingBottom:12},children:[y.time&&d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",fontWeight:600},children:y.time}),d.jsx("div",{style:{fontSize:13,fontWeight:600,color:y.color},children:y.label})]})]},y.key)),(t.missedCheckoutStatus==="pending"||t.missedCheckoutStatus==="pending_admin")&&d.jsx("div",{style:{marginTop:8,padding:"8px 12px",background:"#FFFBEB",borderRadius:8,fontSize:13,color:"#D97706",fontWeight:600},children:"⚠️ Missed checkout — pending admin verification"}),t.missedCheckoutStatus==="approved"&&d.jsxs("div",{style:{marginTop:8,padding:"8px 12px",background:"#ECFDF5",borderRadius:8,fontSize:13,color:"#059669",fontWeight:600},children:["✅ Checkout verified by admin",t.adminRemark?` · "${t.adminRemark}"`:""]}),t.closeReason==="missed_checkout"&&!t.missedCheckoutStatus&&d.jsx("div",{style:{marginTop:8,padding:"8px 12px",background:"#FEF2F2",borderRadius:8,fontSize:13,color:"#DC2626",fontWeight:600},children:"⚠️ Checkout not recorded — auto-closed"})]})]})}function rc({label:t,value:e}){return d.jsxs("div",{style:{minWidth:70},children:[d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",marginBottom:2,fontWeight:600},children:t}),d.jsx("div",{style:{fontSize:15,fontWeight:700},children:e})]})}function ic({value:t,label:e,color:n}){return d.jsxs("div",{className:"card",style:{padding:"10px 6px",textAlign:"center"},children:[d.jsx("div",{style:{fontSize:18,fontWeight:800,color:n},children:t}),d.jsx("div",{style:{fontSize:10,color:"var(--text-secondary)",fontWeight:600,marginTop:2},children:e})]})}const o3={pending:"badge-warning",approved:"badge-success",rejected:"badge-error"};function a3(){const{profile:t}=cn(),[e,n]=N.useState([]),[r,i]=N.useState(!0),[s,o]=N.useState(!1),[a,u]=N.useState({startDate:"",endDate:"",type:"annual",reason:""}),[c,h]=N.useState(!1);N.useEffect(()=>t!=null&&t.id?tn.subscribeToMyRequests(t.id,y=>{n(y),i(!1)}):void 0,[t==null?void 0:t.id]);const p=async m=>{if(m.preventDefault(),!a.startDate||!a.endDate||!a.reason.trim()){ne.error("Please fill in all required fields.");return}h(!0);try{await tn.submitRequest(t.id,t.name,a),ne.success("Leave request submitted successfully."),o(!1),u({startDate:"",endDate:"",type:"annual",reason:""})}catch(y){ne.error(y.message||"Failed to submit request.")}finally{h(!1)}};return d.jsxs("div",{className:"page",children:[d.jsxs("div",{className:"page-header",children:[d.jsx("h1",{children:"Leave Requests"}),d.jsx("button",{className:"btn btn-primary",onClick:()=>o(!0),style:{padding:"8px 16px",fontSize:14},children:"+ New"})]}),d.jsx("div",{className:"page-scroll",children:r?d.jsx("div",{style:{padding:40,textAlign:"center"},children:d.jsx("span",{className:"spinner spinner-dark"})}):e.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"🌴"}),d.jsx("div",{className:"title",children:"No leave requests"}),d.jsx("div",{className:"sub",children:'Tap "New" to submit your first request.'})]}):d.jsx("div",{style:{padding:"16px 16px 0"},children:e.map(m=>d.jsx(l3,{request:m},m.id))})}),s&&d.jsx("div",{className:"modal-overlay",onClick:()=>o(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:m=>m.stopPropagation(),children:[d.jsx("h3",{style:{fontSize:18,fontWeight:800,marginBottom:20},children:"New Leave Request"}),d.jsxs("form",{onSubmit:p,children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Leave Type"}),d.jsxs("select",{className:"input",value:a.type,onChange:m=>u({...a,type:m.target.value}),children:[d.jsx("option",{value:"annual",children:"Annual Leave"}),d.jsx("option",{value:"sick",children:"Sick Leave"}),d.jsx("option",{value:"emergency",children:"Emergency Leave"}),d.jsx("option",{value:"unpaid",children:"Unpaid Leave"})]})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Start Date *"}),d.jsx("input",{className:"input",type:"date",value:a.startDate,onChange:m=>u({...a,startDate:m.target.value}),required:!0})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"End Date *"}),d.jsx("input",{className:"input",type:"date",value:a.endDate,onChange:m=>u({...a,endDate:m.target.value}),required:!0})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Reason *"}),d.jsx("textarea",{className:"input",value:a.reason,onChange:m=>u({...a,reason:m.target.value}),placeholder:"Describe your reason...",required:!0})]}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:c,children:c?d.jsx("span",{className:"spinner"}):"Submit Request"}),d.jsx("button",{type:"button",className:"btn btn-ghost btn-full",style:{marginTop:10},onClick:()=>o(!1),children:"Cancel"})]})]})})]})}function l3({request:t}){return d.jsxs("div",{className:"card",style:{padding:16,marginBottom:12},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8},children:[d.jsx("div",{style:{fontWeight:700,textTransform:"capitalize"},children:t.type||"Leave"}),d.jsx("span",{className:`badge ${o3[t.status]||"badge-neutral"}`,children:t.status})]}),d.jsxs("div",{style:{fontSize:13,color:"var(--text-secondary)"},children:[t.startDate," → ",t.endDate]}),t.reason&&d.jsx("div",{style:{fontSize:13,color:"var(--text-secondary)",marginTop:6},children:t.reason}),t.adminRemark&&d.jsxs("div",{style:{marginTop:8,background:"var(--bg)",borderRadius:8,padding:"8px 12px",fontSize:13},children:[d.jsx("strong",{children:"Admin:"})," ",t.adminRemark]})]})}const yT={working:{label:"Working",color:"#059669",bg:"#ECFDF5",dot:"#059669"},on_break:{label:"On Break",color:"#D97706",bg:"#FFFBEB",dot:"#D97706"},overtime:{label:"Overtime",color:"#7C3AED",bg:"#F5F3FF",dot:"#7C3AED"},client_visit:{label:"Client Visit",color:"#DC2626",bg:"#FEF2F2",dot:"#DC2626"},on_leave:{label:"On Leave",color:"#0284C7",bg:"#F0F9FF",dot:"#0284C7"},offline:{label:"Left",color:"#64748B",bg:"#F1F5F9",dot:"#94A3B8"}},u3=[{key:"all",label:"All"},{key:"working",label:"Working"},{key:"on_break",label:"On Break"},{key:"client_visit",label:"Client Visit"},{key:"on_leave",label:"On Leave"},{key:"overtime",label:"Overtime"},{key:"offline",label:"Left"}];function c3(){const{profile:t,logout:e}=cn(),n=Zn(),[r,i]=N.useState([]),[s,o]=N.useState({}),[a,u]=N.useState(0),[c,h]=N.useState(!0),[p,m]=N.useState("all"),[y,T]=N.useState(new Date),[A,b]=N.useState(0);N.useEffect(()=>{const E=setInterval(()=>T(new Date),6e4);return()=>clearInterval(E)},[]),N.useEffect(()=>{let E=0,_=0;const v=()=>b(E+_),C=tn.subscribePendingCount(D=>{E=D,v()}),x=tn.subscribeUnreadAlertsCount(D=>{_=D,v()});return()=>{C(),x()}},[]),N.useEffect(()=>{const E=Te(Z,Ve.USERS);return pn(E).then(v=>{const C={};v.forEach(x=>{C[x.id]=x.data()}),o(C)}),en(He(Te(Z,Ve.USERS),De("role","==","employee")),v=>u(v.size))},[]),N.useEffect(()=>zt.subscribeToTodayAll(_=>{i(_),h(!1)}),[]);const I=p==="all"?r:r.filter(E=>E.workStatus===p),S=r.filter(E=>E.status!=="absent").length,k=r.filter(E=>E.status==="late").length,M=r.filter(E=>E.checkOutTimeMs).length,P=a>0?Math.round(S/a*100):0,L=E=>{const _=s[E.userId]||s[E.employeeId]||{};n("/employee-detail",{state:{employee:{id:E.userId||E.employeeId,name:E.userName||_.name||"—",email:_.email||"",phone:_.phone||"",jobTitle:_.jobTitle||"",department:_.department||"",role:_.role||"employee"}}})};return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:h3.header,children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Admin Dashboard"}),d.jsx("div",{style:{fontSize:20,fontWeight:800},children:t==null?void 0:t.name})]}),d.jsxs("div",{style:{display:"flex",alignItems:"flex-start",gap:10},children:[d.jsxs("div",{style:{textAlign:"right"},children:[d.jsx("div",{style:{fontSize:13,opacity:.85},children:ft(y,"EEE, d MMM")}),d.jsx("button",{onClick:e,style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:8,color:"#fff",fontSize:12,fontWeight:600,padding:"4px 10px",cursor:"pointer",marginTop:4},children:"Sign Out"})]}),d.jsxs("div",{style:{position:"relative"},onClick:()=>n("/requests"),children:[d.jsx("button",{style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:10,color:"#fff",fontSize:20,width:38,height:38,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"},children:"🔔"}),A>0&&d.jsx("div",{style:{position:"absolute",top:-4,right:-4,background:"#DC2626",color:"#fff",borderRadius:"50%",width:18,height:18,fontSize:10,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",border:"2px solid var(--primary)"},children:A>9?"9+":A})]})]})]}),d.jsxs("div",{className:"page-scroll",children:[d.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,padding:"16px 16px 0"},children:[d.jsx(sc,{value:`${S}/${a}`,label:"Present Today",color:"#059669"}),d.jsx(sc,{value:`${P}%`,label:"Attendance Rate",color:"#2563EB"}),d.jsx(sc,{value:k,label:"Late Arrivals",color:"#D97706"}),d.jsx(sc,{value:M,label:"Checked Out",color:"#7C3AED"})]}),d.jsxs("div",{className:"card",style:{margin:"12px 16px 0",padding:"14px 16px"},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",marginBottom:8},children:[d.jsx("span",{style:{fontSize:13,fontWeight:600},children:"Today's Attendance"}),d.jsxs("span",{style:{fontSize:13,fontWeight:700,color:"var(--primary)"},children:[P,"%"]})]}),d.jsx("div",{style:{height:8,background:"var(--bg)",borderRadius:99,overflow:"hidden"},children:d.jsx("div",{style:{height:"100%",width:`${P}%`,background:"var(--primary)",borderRadius:99,transition:"width .6s ease"}})})]}),d.jsx("div",{style:{display:"flex",gap:8,padding:"14px 16px 0",overflowX:"auto",WebkitOverflowScrolling:"touch"},children:u3.map(E=>d.jsx("button",{onClick:()=>m(E.key),style:{padding:"6px 14px",borderRadius:20,border:"none",fontWeight:600,fontSize:13,background:p===E.key?"var(--primary)":"var(--surface)",color:p===E.key?"#fff":"var(--text-secondary)",boxShadow:"var(--shadow-sm)",cursor:"pointer",whiteSpace:"nowrap"},children:E.label},E.key))}),d.jsx("div",{style:{padding:"12px 16px 0"},children:c?d.jsx("div",{style:{textAlign:"center",padding:32},children:d.jsx("span",{className:"spinner spinner-dark"})}):I.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"📋"}),d.jsx("div",{className:"title",children:"No records"}),d.jsx("div",{className:"sub",children:p!=="all"?"Try a different filter.":"No attendance records for today."})]}):I.map(E=>d.jsx(d3,{record:E,empData:s[E.userId]||s[E.employeeId]||{},onClick:()=>L(E)},E.id))})]})]})}function d3({record:t,empData:e,onClick:n}){const r=yT[t.workStatus]||yT.offline,i=t.checkInTimeMs?ft(new Date(t.checkInTimeMs),"HH:mm"):"—",s=t.checkOutTimeMs?ft(new Date(t.checkOutTimeMs),"HH:mm"):t.checkInTimeMs?"Active":"—",o=t.userName||(e==null?void 0:e.name)||"—",a=o.split(" ").map(u=>u[0]).join("").toUpperCase().slice(0,2);return d.jsxs("div",{className:"card",onClick:n,style:{padding:14,marginBottom:10,display:"flex",alignItems:"center",gap:12,cursor:"pointer"},children:[d.jsx("div",{className:"avatar",children:a}),d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},children:o}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-muted)",marginTop:1},children:[e!=null&&e.jobTitle?`${e.jobTitle} · `:"",(e==null?void 0:e.department)||""]}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-muted)",marginTop:1},children:["In: ",i," · Out: ",s]})]}),d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4},children:[d.jsx("span",{style:{fontSize:11,fontWeight:600,color:r.color,background:r.bg,borderRadius:99,padding:"2px 8px"},children:r.label}),t.status==="late"&&d.jsx("span",{className:"badge badge-warning",style:{fontSize:10,padding:"2px 6px"},children:"Late"}),d.jsx("span",{style:{fontSize:14,color:"var(--text-muted)"},children:"›"})]})]})}function sc({value:t,label:e,color:n}){return d.jsxs("div",{className:"stat-card",children:[d.jsx("div",{className:"stat-value",style:{color:n},children:t}),d.jsx("div",{className:"stat-label",children:e})]})}const h3={header:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"20px 16px 14px",background:"var(--primary)",color:"#fff"}},_T=["#2563EB","#7C3AED","#059669","#D97706","#DC2626","#0284C7","#DB2777","#65A30D"],f3=(t="")=>_T[(t.charCodeAt(0)||0)%_T.length];function p3(){const[t,e]=N.useState([]),[n,r]=N.useState(!0),[i,s]=N.useState(""),o=Zn();N.useEffect(()=>{const c=He(Te(Z,Ve.USERS),De("role","==",mB.EMPLOYEE));pn(c).then(h=>{e(h.docs.map(p=>({id:p.id,...p.data()}))),r(!1)})},[]);const a=t.filter(c=>{var p,m,y,T;const h=i.toLowerCase();return!h||((p=c.name)==null?void 0:p.toLowerCase().includes(h))||((m=c.employeeId)==null?void 0:m.toLowerCase().includes(h))||((y=c.department)==null?void 0:y.toLowerCase().includes(h))||((T=c.jobTitle)==null?void 0:T.toLowerCase().includes(h))}),u=c=>{o("/employee-detail",{state:{employee:c}})};return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"20px 16px 16px",display:"flex",justifyContent:"space-between",alignItems:"flex-end"},children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Admin"}),d.jsxs("div",{style:{fontSize:20,fontWeight:800},children:["Team · ",t.length]})]}),d.jsx("button",{onClick:()=>o("/settings"),style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:10,color:"#fff",fontSize:20,width:38,height:38,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"},title:"System Settings",children:"⚙️"})]}),d.jsx("div",{style:{padding:"12px 16px 0"},children:d.jsx("input",{className:"input",placeholder:"🔍  Search by name, ID, department…",value:i,onChange:c=>s(c.target.value)})}),d.jsx("div",{className:"page-scroll",style:{paddingTop:12},children:n?d.jsx("div",{style:{textAlign:"center",padding:40},children:d.jsx("span",{className:"spinner spinner-dark"})}):a.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"👥"}),d.jsx("div",{className:"title",children:"No employees found"}),d.jsx("div",{className:"sub",children:i?"Try a different search.":"No employees registered yet."})]}):d.jsx("div",{style:{padding:"0 16px"},children:a.map(c=>d.jsx(m3,{employee:c,onClick:()=>u(c)},c.id))})})]})}function m3({employee:t,onClick:e}){const n=(t.name||"?").split(" ").map(i=>i[0]).join("").toUpperCase().slice(0,2),r=f3(t.name||"");return d.jsxs("div",{className:"card",style:{padding:"12px 14px",marginBottom:8,display:"flex",alignItems:"center",gap:12,cursor:"pointer"},onClick:e,children:[d.jsx("div",{style:{width:44,height:44,borderRadius:"50%",background:r,color:"#fff",fontSize:16,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:n}),d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:t.name}),d.jsx("div",{style:{fontSize:12,color:"var(--text-secondary)",marginTop:1},children:[t.jobTitle,t.department].filter(Boolean).join(" · ")||t.email||"—"}),t.employeeId&&d.jsxs("div",{style:{fontSize:11,color:"var(--text-muted)",marginTop:1},children:["ID: ",t.employeeId]})]}),d.jsx("span",{style:{color:"var(--text-muted)",fontSize:18},children:"›"})]})}const g3=[{key:"pending",label:"Pending"},{key:"approved",label:"Approved"},{key:"rejected",label:"Rejected"},{key:"all",label:"All"}],y3={check_in:"✅",check_out:"🏁",leave_request:"📋",checkout_reminder:"⏰",late_arrival:"🕐",early_checkout:"🚪",client_visit:"🏢",absent:"❌",missed_checkout_reason:"⚠️"},_3={check_in:"#ECFDF5",check_out:"#EFF6FF",leave_request:"#EFF6FF",checkout_reminder:"#FFFBEB",late_arrival:"#FFFBEB",early_checkout:"#FFFBEB",client_visit:"#F0F9FF",absent:"#FEF2F2",missed_checkout_reason:"#FFFBEB"},v3={check_in:"Employee Checked In",check_out:"Employee Checked Out",leave_request:"New Leave Request",checkout_reminder:"Overtime — No Checkout",late_arrival:"Late Arrival",early_checkout:"Early Checkout",client_visit:"Employee on Client Visit",absent:"Employee Absent",missed_checkout_reason:"Missed Checkout Reason Submitted"};function w3(t){if(!t)return"—";try{const e=t!=null&&t.toDate?t.toDate():new Date(t!=null&&t.seconds?t.seconds*1e3:t);return e.toLocaleDateString([],{month:"short",day:"numeric"})+" "+e.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}catch{return"—"}}function pp(t){if(!t)return"—";try{return new Date(t).toLocaleDateString([],{weekday:"short",month:"short",day:"numeric"})}catch{return t}}const E3={pending:"#D97706",approved:"#059669",rejected:"#DC2626"},T3={pending:"#FFFBEB",approved:"#ECFDF5",rejected:"#FEF2F2"};function S3(){const t=Zn(),[e,n]=N.useState("alerts"),[r,i]=N.useState([]),[s,o]=N.useState([]),[a,u]=N.useState(!0),[c,h]=N.useState("pending"),[p,m]=N.useState(null),[y,T]=N.useState({}),[A,b]=N.useState(null),[I,S]=N.useState(null);N.useEffect(()=>{const v=tn.subscribeAllRequests(x=>{i(x),u(!1)}),C=tn.subscribeUnreadAlerts(x=>o(x));return()=>{v(),C()}},[]);const k=r.filter(v=>c==="all"?!0:v.status===c),M=r.filter(v=>v.status==="pending").length,P=async(v,C)=>{const x=y[v]??"";b(v+C);try{await tn.resolveRequest(v,C,x),m(null),ne.success(`Request ${C}.`)}catch(D){ne.error((D==null?void 0:D.message)||"Could not update request.")}finally{b(null)}},L=async v=>{S(v);try{await tn.dismissAlert(v)}catch{ne.error("Failed to dismiss.")}finally{S(null)}},E=async()=>{if(window.confirm("Mark all alerts as read?"))try{await tn.dismissAllAlerts(),ne.success("All alerts dismissed.")}catch{ne.error("Failed to dismiss all.")}},_=v=>{t("/employee-detail",{state:{employee:{id:v.employeeId||v.userId,name:v.employeeName||v.userName||"—"}}})};return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"20px 16px 0"},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14},children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Admin"}),d.jsx("div",{style:{fontSize:20,fontWeight:800},children:"Requests & Alerts"})]}),e==="alerts"&&s.length>0&&d.jsx("button",{onClick:E,style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:8,color:"#fff",fontSize:12,fontWeight:600,padding:"6px 12px",cursor:"pointer"},children:"Dismiss All"})]}),d.jsx("div",{style:{display:"flex",background:"rgba(255,255,255,.15)",borderRadius:10,padding:3},children:[{key:"alerts",label:`Alerts${s.length>0?` (${s.length})`:""}`},{key:"requests",label:`Leave Requests${M>0?` (${M})`:""}`}].map(v=>d.jsx("button",{onClick:()=>n(v.key),style:{flex:1,padding:"8px 0",border:"none",borderRadius:8,cursor:"pointer",background:e===v.key?"#fff":"transparent",color:e===v.key?"var(--primary)":"rgba(255,255,255,.85)",fontWeight:700,fontSize:13},children:v.label},v.key))})]}),d.jsxs("div",{className:"page-scroll",children:[e==="alerts"&&d.jsx("div",{style:{padding:"14px 16px 0"},children:s.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"🔔"}),d.jsx("div",{className:"title",children:"No unread alerts"}),d.jsx("div",{className:"sub",children:"All clear! Alerts will appear here."})]}):s.map(v=>d.jsx(I3,{alert:v,dismissing:I===v.id,onDismiss:()=>L(v.id)},v.id))}),e==="requests"&&d.jsxs(d.Fragment,{children:[d.jsx("div",{style:{display:"flex",gap:8,padding:"12px 16px 0",overflowX:"auto"},children:g3.map(v=>{const C=v.key==="all"?r.length:r.filter(x=>x.status===v.key).length;return d.jsxs("button",{onClick:()=>h(v.key),style:{padding:"6px 14px",borderRadius:20,border:"none",fontWeight:600,fontSize:13,background:c===v.key?"var(--primary)":"var(--surface)",color:c===v.key?"#fff":"var(--text-secondary)",boxShadow:"var(--shadow-sm)",cursor:"pointer",whiteSpace:"nowrap"},children:[v.label," ",C>0&&d.jsxs("span",{style:{opacity:.7},children:["(",C,")"]})]},v.key)})}),d.jsx("div",{style:{padding:"12px 16px 0"},children:a?d.jsx("div",{style:{textAlign:"center",padding:32},children:d.jsx("span",{className:"spinner spinner-dark"})}):k.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"📋"}),d.jsxs("div",{className:"title",children:["No ",c," requests"]}),d.jsx("div",{className:"sub",children:"No leave requests match this filter."})]}):k.map(v=>d.jsx(C3,{req:v,expanded:p===v.id,remark:y[v.id]??"",onRemark:C=>T(x=>({...x,[v.id]:C})),onToggle:()=>m(p===v.id?null:v.id),onApprove:()=>P(v.id,"approved"),onReject:()=>P(v.id,"rejected"),resolving:A,onViewEmployee:()=>_(v)},v.id))})]})]})]})}function I3({alert:t,onDismiss:e,dismissing:n}){const r=y3[t.type]??"🔔",i=_3[t.type]??"#FFFBEB",s=v3[t.type]??"Alert";return d.jsxs("div",{className:"card",style:{padding:"14px 16px",marginBottom:10,display:"flex",alignItems:"flex-start",gap:12},children:[d.jsx("div",{style:{width:40,height:40,borderRadius:12,background:i,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0},children:r}),d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:s}),d.jsx("div",{style:{fontSize:13,color:"var(--text-secondary)",marginTop:2},children:t.message||t.employeeName}),d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",marginTop:4},children:w3(t.createdAt)})]}),d.jsx("button",{onClick:e,disabled:n,style:{background:"none",border:"none",fontSize:18,cursor:"pointer",color:"var(--text-muted)",padding:"2px 4px",flexShrink:0},children:n?d.jsx("span",{className:"spinner",style:{width:14,height:14}}):"✕"})]})}function C3({req:t,expanded:e,remark:n,onRemark:r,onToggle:i,onApprove:s,onReject:o,resolving:a,onViewEmployee:u}){const c=t.status==="pending",h=E3[t.status]??"#94A3B8",p=T3[t.status]??"#F1F5F9",m=t.date?pp(t.date):t.startDate?`${pp(t.startDate)}${t.endDate&&t.endDate!==t.startDate?` — ${pp(t.endDate)}`:""}`:"—";return d.jsx("div",{className:"card",style:{marginBottom:10,overflow:"hidden",borderLeft:`4px solid ${h}`},children:d.jsxs("div",{style:{padding:"14px 16px"},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8},children:[d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("button",{onClick:u,style:{background:"none",border:"none",color:"var(--primary)",fontWeight:700,fontSize:15,cursor:"pointer",padding:0,textAlign:"left"},children:t.employeeName||t.userName||"—"}),d.jsxs("div",{style:{fontSize:13,color:"var(--text-secondary)",marginTop:2},children:[m,t.type&&d.jsx("span",{style:{marginLeft:6,fontSize:11,fontWeight:600,background:"#EFF6FF",color:"#2563EB",borderRadius:6,padding:"1px 6px"},children:t.type})]})]}),d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"3px 10px",borderRadius:99,background:p,color:h,whiteSpace:"nowrap"},children:t.status?t.status.charAt(0).toUpperCase()+t.status.slice(1):"—"})]}),t.reason&&d.jsxs("div",{style:{fontSize:13,color:"var(--text)",background:"var(--bg)",borderRadius:8,padding:"8px 10px",marginBottom:c?12:0},children:['"',t.reason,'"']}),!c&&t.adminRemark&&d.jsxs("div",{style:{fontSize:12,color:"var(--text-secondary)",marginTop:4},children:["Admin note: ",d.jsxs("em",{children:['"',t.adminRemark,'"']})]}),c&&d.jsxs(d.Fragment,{children:[e?d.jsxs("div",{style:{marginBottom:10},children:[d.jsx("textarea",{className:"input",value:n,onChange:y=>r(y.target.value),placeholder:"Admin remark (optional)...",rows:2,style:{resize:"none",fontSize:13},onClick:y=>y.stopPropagation()}),d.jsx("button",{onClick:i,style:{background:"none",border:"none",color:"var(--text-muted)",fontSize:12,fontWeight:600,cursor:"pointer",padding:"4px 0"},children:"Hide remark"})]}):d.jsx("button",{onClick:i,style:{background:"none",border:"none",color:"var(--text-muted)",fontSize:12,fontWeight:600,cursor:"pointer",padding:0,marginBottom:10},children:"+ Add remark (optional)"}),d.jsxs("div",{style:{display:"flex",gap:10},children:[d.jsx("button",{onClick:o,disabled:!!a,style:{flex:1,padding:"10px 0",background:"#FEF2F2",color:"#DC2626",border:"none",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer"},children:a===t.id+"rejected"?d.jsx("span",{className:"spinner",style:{width:14,height:14}}):"✕ Reject"}),d.jsx("button",{onClick:s,disabled:!!a,style:{flex:1,padding:"10px 0",background:"#059669",color:"#fff",border:"none",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer"},children:a===t.id+"approved"?d.jsx("span",{className:"spinner"}):"✓ Approve"})]})]})]})})}const x3=[{key:"all",label:"All"},{key:"present",label:"Present"},{key:"late",label:"Late"}];function k3(t){return{present:"#059669",late:"#D97706",absent:"#DC2626"}[t]??"#94A3B8"}function A3(t){return{present:"#ECFDF5",late:"#FFFBEB",absent:"#FEF2F2"}[t]??"#F1F5F9"}function R3({onBack:t}){const[e,n]=N.useState(new Date),[r,i]=N.useState([]),[s,o]=N.useState({}),[a,u]=N.useState(!1),[c,h]=N.useState("all"),[p,m]=N.useState(null);N.useEffect(()=>{pn(Te(Z,Ve.USERS)).then(P=>{const L={};P.forEach(E=>{L[E.id]=E.data()}),o(L)}).catch(()=>{})},[]),N.useEffect(()=>{const P=ft(e,"yyyy-MM-dd");u(!0),m(null),zt.getDateRecords(P).then(i).catch(()=>i([])).finally(()=>u(!1))},[e]);const y=N.useMemo(()=>r.map(P=>{const L=s[P.userId]||s[P.employeeId]||{};return{...P,empData:L}}),[r,s]),T=c==="all"?y:y.filter(P=>P.status===c),A=y.length,b=y.filter(P=>P.status==="present").length,I=y.filter(P=>P.status==="late").length,S=N.useMemo(()=>{const P=y.filter(E=>E.checkOutTimeMs||E.checkOutTime);if(P.length===0)return 0;const L=P.reduce((E,_)=>{const{totalMins:v}=du(_);return E+v},0);return Math.round(L/P.length)},[y]),k=ft(e,"EEEE, d MMMM yyyy"),M=ft(e,"yyyy-MM-dd")===ft(new Date,"yyyy-MM-dd");return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"16px 16px 16px"},children:[d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:12,marginBottom:14},children:[t&&d.jsx("button",{onClick:t,style:{background:"none",border:"none",color:"#fff",fontSize:22,cursor:"pointer",padding:0},children:"←"}),d.jsx("div",{style:{fontSize:18,fontWeight:700},children:"Reports"})]}),d.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",background:"rgba(255,255,255,.15)",borderRadius:12,padding:"8px 14px"},children:[d.jsx("button",{onClick:()=>n(_A(e)),style:{background:"none",border:"none",color:"#fff",fontSize:20,cursor:"pointer",padding:"0 6px"},children:"‹"}),d.jsxs("div",{style:{textAlign:"center"},children:[d.jsx("div",{style:{fontSize:15,fontWeight:700},children:k}),M&&d.jsx("div",{style:{fontSize:11,opacity:.8,marginTop:2},children:"Today"})]}),d.jsx("button",{onClick:()=>n(uA(e,1)),style:{background:"none",border:"none",color:"#fff",fontSize:20,padding:"0 6px",opacity:M?.3:1,cursor:M?"default":"pointer"},disabled:M,children:"›"})]})]}),d.jsxs("div",{className:"page-scroll",children:[d.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:8,padding:"14px 16px 0"},children:[d.jsx(oc,{value:A,label:"Total",color:"#2563EB"}),d.jsx(oc,{value:b,label:"Present",color:"#059669"}),d.jsx(oc,{value:I,label:"Late",color:"#D97706"}),d.jsx(oc,{value:Xn(S),label:"Avg Time",color:"#7C3AED"})]}),d.jsx("div",{style:{display:"flex",gap:8,padding:"12px 16px 0",overflowX:"auto"},children:x3.map(P=>d.jsx("button",{onClick:()=>h(P.key),style:{padding:"6px 16px",borderRadius:20,border:"none",fontWeight:600,fontSize:13,background:c===P.key?"var(--primary)":"var(--surface)",color:c===P.key?"#fff":"var(--text-secondary)",boxShadow:"var(--shadow-sm)",cursor:"pointer",whiteSpace:"nowrap"},children:P.label},P.key))}),d.jsx("div",{style:{padding:"10px 16px 0"},children:a?d.jsx("div",{style:{textAlign:"center",padding:40},children:d.jsx("span",{className:"spinner spinner-dark"})}):T.length===0?d.jsxs("div",{style:{textAlign:"center",padding:40,color:"var(--text-secondary)"},children:[d.jsx("div",{style:{fontSize:36,marginBottom:8},children:"📅"}),d.jsxs("div",{style:{fontWeight:600},children:["No records ",c!=="all"?`for "${c}"`:"for this date"]})]}):T.map(P=>d.jsx(b3,{record:P,expanded:p===P.id,onToggle:()=>m(p===P.id?null:P.id)},P.id))})]})]})}function b3({record:t,expanded:e,onToggle:n}){var m,y,T,A,b,I;const{workMins:r,breakMins:i}=du(t),s=N_(t),o=t.checkInTimeMs?new Date(t.checkInTimeMs):(m=t.checkInTime)!=null&&m.toDate?t.checkInTime.toDate():t.checkInTime?new Date(t.checkInTime):null,a=t.checkOutTimeMs?new Date(t.checkOutTimeMs):(y=t.checkOutTime)!=null&&y.toDate?t.checkOutTime.toDate():t.checkOutTime?new Date(t.checkOutTime):null,u=((T=t.empData)==null?void 0:T.name)||t.userName||"—",c=((A=t.empData)==null?void 0:A.phone)||"",h=((b=t.empData)==null?void 0:b.department)||"",p=((I=t.empData)==null?void 0:I.jobTitle)||"";return d.jsxs("div",{className:"card",style:{marginBottom:10,overflow:"hidden"},children:[d.jsxs("div",{onClick:n,style:{padding:"14px 16px",cursor:"pointer"},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8},children:[d.jsxs("div",{style:{flex:1},children:[d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8,marginBottom:4},children:[d.jsx("span",{style:{fontWeight:700,fontSize:15},children:u}),d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:99,background:A3(t.status),color:k3(t.status)},children:t.status?t.status.charAt(0).toUpperCase()+t.status.slice(1):"—"})]}),(h||p)&&d.jsx("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:[p,h].filter(Boolean).join(" · ")})]}),d.jsx("span",{style:{fontSize:14,color:"var(--text-muted)"},children:e?"▲":"▼"})]}),d.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8},children:[d.jsx(mp,{label:"Check In",value:o?o.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}),d.jsx(mp,{label:"Check Out",value:a?a.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}),d.jsx(mp,{label:"Work Time",value:Xn(r)})]}),i>0&&d.jsxs("div",{style:{marginTop:6,fontSize:12,color:"var(--text-muted)"},children:["Break: ",Xn(i)," · Total: ",Xn(r+i)]})]}),e&&d.jsxs("div",{style:{borderTop:"1px solid var(--border)",padding:"14px 16px"},children:[c&&d.jsxs("div",{style:{fontSize:13,color:"var(--text-secondary)",marginBottom:12},children:["📞 ",c]}),s.map((S,k)=>d.jsxs("div",{style:{display:"flex",gap:12},children:[d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center"},children:[d.jsx("div",{style:{width:12,height:12,borderRadius:"50%",background:S.filled?S.color:"transparent",border:`2px solid ${S.color}`,marginTop:3,flexShrink:0}}),k<s.length-1&&d.jsx("div",{style:{width:2,flex:1,background:"var(--border)",minHeight:18}})]}),d.jsxs("div",{style:{paddingBottom:12},children:[S.time&&d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",fontWeight:600},children:S.time}),d.jsx("div",{style:{fontSize:13,fontWeight:600,color:S.color},children:S.label})]})]},S.key))]})]})}function oc({value:t,label:e,color:n}){return d.jsxs("div",{className:"card",style:{padding:"10px 6px",textAlign:"center"},children:[d.jsx("div",{style:{fontSize:17,fontWeight:800,color:n},children:t}),d.jsx("div",{style:{fontSize:10,color:"var(--text-secondary)",fontWeight:600,marginTop:2},children:e})]})}function mp({label:t,value:e}){return d.jsxs("div",{style:{background:"var(--bg)",borderRadius:8,padding:"6px 8px"},children:[d.jsx("div",{style:{fontSize:10,color:"var(--text-muted)",fontWeight:600,marginBottom:2},children:t}),d.jsx("div",{style:{fontSize:14,fontWeight:700,color:"var(--text)"},children:e})]})}const gp={startHour:9,startMinute:0,endHour:18,endMinute:0,lateGraceMinutes:15,minWorkHours:8},P3=[0,5,10,15,20,30],N3=[4,5,6,7,8,9,10];function D3(t){return String(t).padStart(2,"0")}function vT(t,e){const n=t>=12?"PM":"AM";return`${t%12||12}:${D3(e)} ${n}`}function O3({onBack:t}){const{profile:e}=cn(),[n,r]=N.useState(gp),[i,s]=N.useState(gp),[o,a]=N.useState(!0),[u,c]=N.useState(!1),[h,p]=N.useState(!1),[m,y]=N.useState(!1),[T,A]=N.useState(!1),[b,I]=N.useState([]),[S,k]=N.useState(new Set),[M,P]=N.useState(!1);N.useEffect(()=>{(async()=>{try{const x=await Rh(Xe(Z,"config","officeSettings"));if(x.exists()){const D={...gp,...x.data()};r(D),s(D)}}catch{}a(!1)})()},[]);const L=async()=>{if(i.endHour*60+i.endMinute<=i.startHour*60+i.startMinute){ne.error("Work end time must be after start time.");return}c(!0);try{const x={startHour:+i.startHour,startMinute:+i.startMinute,endHour:+i.endHour,endMinute:+i.endMinute,lateGraceMinutes:+i.lateGraceMinutes,minWorkHours:+i.minWorkHours};await bh(Xe(Z,"config","officeSettings"),x),r(x),p(!1),ne.success("Office configuration saved.")}catch(x){ne.error(x.message||"Could not save settings.")}finally{c(!1)}},E=()=>{s({...n}),p(!1)},_=(x,D)=>s(R=>({...R,[x]:D})),v=async()=>{y(!0);try{const x=await zt.getOpenCheckoutRecords(Zi());I(x),k(new Set(x.map(D=>D.id))),A(!0)}catch{ne.error("Could not load records.")}finally{y(!1)}},C=async()=>{if(S.size!==0&&window.confirm(`Force checkout ${S.size} employee(s)? This cannot be undone.`)){P(!0);try{await zt.forceCheckoutEmployees([...S]),ne.success(`${S.size} employee(s) checked out.`),A(!1)}catch{ne.error("Force checkout failed.")}finally{P(!1)}}};return o?d.jsxs("div",{className:"page",children:[d.jsx(wT,{onBack:t}),d.jsx("div",{style:{flex:1,display:"flex",alignItems:"center",justifyContent:"center"},children:d.jsx("span",{className:"spinner spinner-dark"})})]}):d.jsxs("div",{className:"page",children:[d.jsx(wT,{onBack:t}),d.jsx("div",{className:"page-scroll",children:d.jsxs("div",{style:{padding:16},children:[d.jsxs("div",{className:"card",style:ge.section,children:[d.jsxs("div",{style:ge.sectionHead,children:[d.jsxs("div",{children:[d.jsx("div",{style:ge.sectionTitle,children:"OFFICE HOURS"}),d.jsx("div",{style:ge.sectionDesc,children:"Operational timings for employee attendance."})]}),d.jsxs("div",{style:{display:"flex",gap:8},children:[h&&d.jsx("button",{onClick:E,style:ge.cancelBtn,children:"Cancel"}),d.jsx("button",{onClick:h?L:()=>{s({...n}),p(!0)},style:{...ge.editBtn,...h?ge.saveBtn:{}},disabled:u,children:u?d.jsx("span",{className:"spinner",style:{width:14,height:14}}):h?"Save":"Edit Rule"})]})]}),d.jsxs("div",{style:ge.timeRow,children:[d.jsx(ET,{label:"Starts At",hour:i.startHour,minute:i.startMinute,onHour:x=>_("startHour",x),onMin:x=>_("startMinute",x),disabled:!h}),d.jsx(ET,{label:"Ends At",hour:i.endHour,minute:i.endMinute,onHour:x=>_("endHour",x),onMin:x=>_("endMinute",x),disabled:!h})]}),!h&&d.jsxs("div",{style:ge.timeDisplay,children:["🕘 ",vT(n.startHour,n.startMinute)," — ",vT(n.endHour,n.endMinute)]}),d.jsxs("div",{style:{marginTop:16},children:[d.jsx("div",{style:ge.fieldLabel,children:"Late Grace Period (minutes)"}),d.jsx("div",{style:ge.pillRow,children:P3.map(x=>d.jsxs("button",{onClick:()=>h&&_("lateGraceMinutes",x),style:{...ge.pill,...i.lateGraceMinutes===x?ge.pillActive:{},cursor:h?"pointer":"default"},children:[x," min"]},x))})]}),d.jsxs("div",{style:{marginTop:16},children:[d.jsx("div",{style:ge.fieldLabel,children:"Minimum Work Hours"}),d.jsx("div",{style:ge.pillRow,children:N3.map(x=>d.jsxs("button",{onClick:()=>h&&_("minWorkHours",x),style:{...ge.pill,...i.minWorkHours===x?ge.pillActive:{},cursor:h?"pointer":"default"},children:[x,"h"]},x))})]})]}),d.jsxs("div",{className:"card",style:ge.section,children:[d.jsx("div",{style:ge.sectionTitle,children:"MANUAL CHECKOUT"}),d.jsx("div",{style:ge.sectionDesc,children:"Force checkout employees who are still checked in, or revert an auto-system checkout."}),d.jsx("button",{onClick:v,disabled:m,style:{...ge.editBtn,marginTop:16,width:"100%",justifyContent:"center"},children:m?d.jsx("span",{className:"spinner",style:{width:14,height:14}}):"Manage Checkouts"})]})]})}),T&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>!M&&A(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:x=>x.stopPropagation(),style:{maxHeight:"80vh",overflowY:"auto"},children:[d.jsx("h3",{style:{fontSize:17,fontWeight:800,marginBottom:4},children:"Manage Checkouts"}),d.jsxs("p",{style:{fontSize:13,color:"var(--text-secondary)",marginBottom:16},children:[b.length," employee(s) still checked in today."]}),b.length===0?d.jsxs("div",{style:{textAlign:"center",padding:24,color:"var(--text-secondary)"},children:[d.jsx("div",{style:{fontSize:32,marginBottom:8},children:"✅"}),"All employees have been checked out."]}):d.jsxs(d.Fragment,{children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",marginBottom:8},children:[d.jsxs("span",{style:{fontSize:13,color:"var(--text-secondary)"},children:[S.size," selected"]}),d.jsx("button",{onClick:()=>k(S.size===b.length?new Set:new Set(b.map(x=>x.id))),style:{background:"none",border:"none",color:"var(--primary)",fontSize:13,fontWeight:600,cursor:"pointer"},children:S.size===b.length?"Deselect All":"Select All"})]}),b.map(x=>{const D=S.has(x.id);return d.jsxs("div",{onClick:()=>k(R=>{const tt=new Set(R);return D?tt.delete(x.id):tt.add(x.id),tt}),style:{...ge.empRow,...D?ge.empRowSel:{}},children:[d.jsx("div",{style:{...ge.checkbox,...D?ge.checkboxSel:{}},children:D&&d.jsx("span",{style:{color:"#fff",fontSize:12},children:"✓"})}),d.jsxs("div",{style:{flex:1},children:[d.jsx("div",{style:{fontWeight:600,fontSize:14},children:x.userName||x.employeeName||"—"}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:["Checked in ",x.checkInTimeMs?new Date(x.checkInTimeMs).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"]})]})]},x.id)}),d.jsxs("div",{style:{display:"flex",gap:10,marginTop:20},children:[d.jsx("button",{onClick:()=>A(!1),style:{...ge.cancelBtn,flex:1,padding:"11px 0"},children:"Cancel"}),d.jsx("button",{onClick:C,disabled:M||S.size===0,style:{flex:2,background:"var(--error)",color:"#fff",border:"none",borderRadius:10,padding:"11px 0",fontWeight:700,fontSize:14,cursor:"pointer",opacity:S.size===0?.5:1},children:M?d.jsx("span",{className:"spinner"}):`Force Checkout (${S.size})`})]})]})]})})]})}function wT({onBack:t}){return d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"16px 16px 16px",display:"flex",alignItems:"center",gap:12},children:[d.jsx("button",{onClick:t,style:{background:"none",border:"none",color:"#fff",fontSize:22,cursor:"pointer",padding:0},children:"←"}),d.jsx("div",{style:{fontSize:18,fontWeight:700},children:"System Settings"})]})}function ET({label:t,hour:e,minute:n,onHour:r,onMin:i,disabled:s}){return d.jsxs("div",{style:{flex:1},children:[d.jsx("div",{style:ge.fieldLabel,children:t}),d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:4},children:[d.jsx("input",{type:"number",min:0,max:23,value:e,onChange:o=>r(+o.target.value),disabled:s,style:{...ge.timeInput,opacity:s?.6:1}}),d.jsx("span",{style:{fontWeight:700,fontSize:18},children:":"}),d.jsx("input",{type:"number",min:0,max:59,value:String(n).padStart(2,"0"),onChange:o=>i(+o.target.value),disabled:s,style:{...ge.timeInput,opacity:s?.6:1}})]})]})}const ge={section:{padding:20,marginBottom:14},sectionHead:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16},sectionTitle:{fontSize:12,fontWeight:800,color:"var(--text-muted)",letterSpacing:1.2,marginBottom:4},sectionDesc:{fontSize:13,color:"var(--text-secondary)"},timeRow:{display:"flex",gap:16},timeDisplay:{marginTop:12,fontSize:15,fontWeight:600,color:"var(--text)",background:"var(--bg)",borderRadius:10,padding:"10px 14px",textAlign:"center"},fieldLabel:{fontSize:12,fontWeight:600,color:"var(--text-secondary)",marginBottom:6},timeInput:{width:56,border:"1.5px solid var(--border)",borderRadius:8,padding:"8px 10px",fontSize:16,fontWeight:700,textAlign:"center",background:"var(--bg)"},pillRow:{display:"flex",flexWrap:"wrap",gap:8},pill:{padding:"6px 14px",borderRadius:20,border:"1.5px solid var(--border)",background:"var(--bg)",fontSize:13,fontWeight:600,color:"var(--text-secondary)",cursor:"pointer"},pillActive:{background:"var(--primary)",borderColor:"var(--primary)",color:"#fff"},editBtn:{display:"inline-flex",alignItems:"center",justifyContent:"center",padding:"8px 16px",background:"var(--primary-light)",color:"var(--primary)",border:"none",borderRadius:8,fontWeight:700,fontSize:13,cursor:"pointer"},saveBtn:{background:"var(--primary)",color:"#fff"},cancelBtn:{padding:"8px 14px",background:"var(--bg)",color:"var(--text-secondary)",border:"1.5px solid var(--border)",borderRadius:8,fontWeight:600,fontSize:13,cursor:"pointer"},empRow:{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",borderRadius:10,border:"1.5px solid var(--border)",marginBottom:8,cursor:"pointer"},empRowSel:{borderColor:"var(--primary)",background:"var(--primary-light)"},checkbox:{width:22,height:22,borderRadius:6,border:"2px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"center"},checkboxSel:{background:"var(--primary)",borderColor:"var(--primary)"}},TT=["#2563EB","#7C3AED","#059669","#D97706","#DC2626","#0284C7","#DB2777","#65A30D"],M3=(t="")=>TT[(t.charCodeAt(0)||0)%TT.length];function L3(t){return{present:"#059669",late:"#D97706",absent:"#DC2626"}[t]??"#94A3B8"}function j3(t){return{present:"#ECFDF5",late:"#FFFBEB",absent:"#FEF2F2"}[t]??"#F1F5F9"}function F3(t){return t?t.charAt(0).toUpperCase()+t.slice(1):"Unknown"}function V3({employee:t,onBack:e}){const{profile:n}=cn(),[r,i]=N.useState([]),[s,o]=N.useState(!0),[a,u]=N.useState(null),[c,h]=N.useState({startHour:9,startMinute:0,endHour:18,endMinute:0,lateGraceMinutes:15,minWorkHours:8}),[p,m]=N.useState(null),[y,T]=N.useState(""),[A,b]=N.useState(!1);N.useEffect(()=>{zt.getOfficeSettings().then(h).catch(()=>{})},[]),N.useEffect(()=>{t!=null&&t.id&&zt.getEmployeeHistory(t.id,90).then(P=>{i(P),o(!1)}).catch(()=>o(!1))},[t==null?void 0:t.id]);const I=N.useMemo(()=>{const P=r.filter(C=>C.status==="present").length,L=r.filter(C=>C.status==="late").length,E=r.filter(C=>C.status==="on_leave").length,_=r.filter(C=>C.checkInTimeMs||C.checkInTime).length,v=_>0?Math.round((P+L)/_*100):0;return{present:P,late:L,onLeave:E,rate:v}},[r]),S=async P=>{if(p){b(!0);try{const L=Xe(Z,"attendance",p.id);await Yn(L,{missedCheckoutStatus:P==="approve"?"approved":"corrected",missedCheckoutAction:P,adminRemark:y||null,verifiedAt:gn(),verifiedBy:n==null?void 0:n.id}),ne.success(P==="approve"?"Checkout time approved.":"Checkout time corrected."),m(null),T(""),zt.getEmployeeHistory(t.id,90).then(i).catch(()=>{})}catch(L){ne.error(L.message||"Verification failed.")}finally{b(!1)}}},k=((t==null?void 0:t.name)||"?").split(" ").map(P=>P[0]).join("").toUpperCase().slice(0,2),M=M3((t==null?void 0:t.name)||"");return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"16px 16px 20px"},children:[d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:12,marginBottom:16},children:[d.jsx("button",{onClick:e,style:{background:"none",border:"none",color:"#fff",fontSize:22,cursor:"pointer",padding:0},children:"←"}),d.jsx("div",{style:{fontSize:17,fontWeight:700},children:"Employee Details"})]}),d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:14},children:[d.jsx("div",{style:{width:56,height:56,borderRadius:"50%",background:M,border:"3px solid rgba(255,255,255,.4)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:800,color:"#fff",flexShrink:0},children:k}),d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:18,fontWeight:700},children:t==null?void 0:t.name}),d.jsx("div",{style:{fontSize:13,opacity:.85},children:(t==null?void 0:t.jobTitle)||(t==null?void 0:t.department)||(t==null?void 0:t.email)}),(t==null?void 0:t.department)&&(t==null?void 0:t.jobTitle)&&d.jsx("div",{style:{fontSize:12,opacity:.7},children:t.department})]})]})]}),d.jsxs("div",{className:"page-scroll",children:[d.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:8,padding:"14px 16px 0"},children:[d.jsx(ac,{value:I.present,label:"Present",color:"#059669"}),d.jsx(ac,{value:I.late,label:"Late",color:"#D97706"}),d.jsx(ac,{value:I.onLeave,label:"Leave",color:"#2563EB"}),d.jsx(ac,{value:`${I.rate}%`,label:"Rate",color:I.rate>=80?"#059669":"#D97706"})]}),((t==null?void 0:t.phone)||(t==null?void 0:t.email))&&d.jsxs("div",{className:"card",style:{margin:"14px 16px 0",padding:16,display:"flex",flexWrap:"wrap",gap:12},children:[(t==null?void 0:t.email)&&d.jsx(yp,{label:"Email",value:t.email}),(t==null?void 0:t.phone)&&d.jsx(yp,{label:"Phone",value:t.phone}),(t==null?void 0:t.department)&&d.jsx(yp,{label:"Dept",value:t.department})]}),d.jsx("div",{style:{padding:"14px 16px 0"},children:s?d.jsx("div",{style:{textAlign:"center",padding:32},children:d.jsx("span",{className:"spinner spinner-dark"})}):r.length===0?d.jsxs("div",{style:{textAlign:"center",padding:40,color:"var(--text-secondary)"},children:[d.jsx("div",{style:{fontSize:36,marginBottom:8},children:"📅"}),"No attendance records found."]}):r.map(P=>d.jsx(U3,{record:P,expanded:a===P.id,onToggle:()=>u(a===P.id?null:P.id),onVerify:()=>{m(P),T("")}},P.id))})]}),p&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>!A&&m(null),children:d.jsxs("div",{className:"modal-sheet",onClick:P=>P.stopPropagation(),children:[d.jsx("h3",{style:{fontSize:17,fontWeight:800,marginBottom:8},children:"Verify Missed Checkout"}),d.jsxs("p",{style:{fontSize:13,color:"var(--text-secondary)",marginBottom:4},children:["Employee: ",d.jsx("strong",{children:t==null?void 0:t.name})]}),d.jsxs("p",{style:{fontSize:13,color:"var(--text-secondary)",marginBottom:16},children:["Claimed checkout: ",d.jsx("strong",{children:p.claimedCheckoutTime?new Date(p.claimedCheckoutTime).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}),p.missedCheckoutReason&&d.jsxs("span",{children:[" · Reason: ",d.jsx("em",{children:p.missedCheckoutReason})]})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Admin Remark (optional)"}),d.jsx("textarea",{className:"input",value:y,onChange:P=>T(P.target.value),placeholder:"Add a note...",rows:3,style:{resize:"none"}})]}),d.jsxs("div",{style:{display:"flex",gap:10,marginTop:16},children:[d.jsx("button",{onClick:()=>S("reject"),disabled:A,style:{flex:1,padding:"11px 0",background:"var(--error-light)",color:"var(--error)",border:"none",borderRadius:10,fontWeight:700,cursor:"pointer"},children:"Correct Time"}),d.jsx("button",{onClick:()=>S("approve"),disabled:A,style:{flex:1,padding:"11px 0",background:"var(--success)",color:"#fff",border:"none",borderRadius:10,fontWeight:700,cursor:"pointer"},children:A?d.jsx("span",{className:"spinner"}):"Approve"})]})]})})]})}function U3({record:t,expanded:e,onToggle:n,onVerify:r}){var p,m;const i=t.checkInTimeMs?new Date(t.checkInTimeMs):(p=t.checkInTime)!=null&&p.toDate?t.checkInTime.toDate():t.checkInTime?new Date(t.checkInTime):null,s=t.checkOutTimeMs?new Date(t.checkOutTimeMs):(m=t.checkOutTime)!=null&&m.toDate?t.checkOutTime.toDate():t.checkOutTime?new Date(t.checkOutTime):null;let o=t.date;try{o=ft(vA(t.date),"EEE, d MMM yyyy")}catch{}const{workMins:a,breakMins:u}=du(t),c=N_(t),h=t.missedCheckoutStatus==="pending_admin"||t.missedCheckoutStatus==="pending";return d.jsxs("div",{className:"card",style:{marginBottom:10,overflow:"hidden"},children:[d.jsxs("div",{onClick:n,style:{padding:"14px 16px",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"flex-start"},children:[d.jsxs("div",{style:{flex:1},children:[d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8,marginBottom:6},children:[d.jsx("span",{style:{fontWeight:700,fontSize:14},children:o}),d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:99,background:j3(t.status),color:L3(t.status)},children:F3(t.status)}),h&&d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:99,background:"#FFFBEB",color:"#D97706"},children:"⚠️ Missed"})]}),d.jsxs("div",{style:{display:"flex",gap:16,fontSize:13,color:"var(--text-secondary)"},children:[d.jsxs("span",{children:["In: ",i?i.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"]}),d.jsxs("span",{children:["Out: ",s?s.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"]})]}),(a>0||u>0)&&d.jsxs("div",{style:{fontSize:12,color:"var(--text-muted)",marginTop:4},children:["Working: ",Xn(a),u>0?` · Break: ${Xn(u)}`:""]})]}),d.jsx("span",{style:{fontSize:16,color:"var(--text-muted)",marginLeft:8,marginTop:2},children:e?"▲":"▼"})]}),e&&d.jsxs("div",{style:{borderTop:"1px solid var(--border)",padding:"14px 16px"},children:[c.map((y,T)=>d.jsxs("div",{style:{display:"flex",gap:12,marginBottom:(T<c.length-1,0)},children:[d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center"},children:[d.jsx("div",{style:{width:12,height:12,borderRadius:"50%",background:y.filled?y.color:"transparent",border:`2px solid ${y.color}`,marginTop:3,flexShrink:0}}),T<c.length-1&&d.jsx("div",{style:{width:2,flex:1,background:"var(--border)",minHeight:20}})]}),d.jsxs("div",{style:{paddingBottom:12},children:[y.time&&d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",fontWeight:600},children:y.time}),d.jsx("div",{style:{fontSize:13,fontWeight:600,color:y.color},children:y.label})]})]},y.key)),h&&d.jsx("button",{onClick:r,style:{marginTop:8,width:"100%",padding:"10px 0",background:"#FFFBEB",color:"#D97706",border:"1.5px solid #FDE68A",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer"},children:"⚠️ Verify Missed Checkout"}),t.missedCheckoutStatus==="approved"&&d.jsxs("div",{style:{marginTop:8,padding:"8px 12px",background:"#ECFDF5",borderRadius:8,fontSize:13,color:"#059669",fontWeight:600},children:["✅ Checkout time verified by admin",t.adminRemark?` · "${t.adminRemark}"`:""]}),t.missedCheckoutStatus==="corrected"&&d.jsxs("div",{style:{marginTop:8,padding:"8px 12px",background:"#FEF2F2",borderRadius:8,fontSize:13,color:"#DC2626",fontWeight:600},children:["🔄 Checkout time corrected by admin",t.adminRemark?` · "${t.adminRemark}"`:""]})]})]})}function ac({value:t,label:e,color:n}){return d.jsxs("div",{className:"card",style:{padding:"10px 8px",textAlign:"center"},children:[d.jsx("div",{style:{fontSize:18,fontWeight:800,color:n},children:t}),d.jsx("div",{style:{fontSize:11,color:"var(--text-secondary)",fontWeight:600},children:e})]})}function yp({label:t,value:e}){return d.jsxs("div",{style:{minWidth:0},children:[d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",fontWeight:600},children:t}),d.jsx("div",{style:{fontSize:13,fontWeight:600,color:"var(--text)",wordBreak:"break-all"},children:e})]})}const Fs="conversations",ST="messages",Ia="broadcast_announcements";class B3{async getOrCreateConversation(e,n,r,i){const s=He(Te(Z,Fs),De("participantIds","array-contains",e)),o=await pn(s);for(const u of o.docs){const c=u.data();if(c.participantIds.includes(r))return{id:u.id,...c}}return{id:(await Ed(Te(Z,Fs),{participantIds:[e,r],participantNames:{[e]:n,[r]:i},lastMessage:"",lastMessageAt:gn(),unread:{[e]:0,[r]:0}})).id,participantIds:[e,r]}}subscribeToConversations(e,n){const r=He(Te(Z,Fs),De("participantIds","array-contains",e),si("lastMessageAt","desc"));return en(r,i=>{n(i.docs.map(s=>({id:s.id,...s.data()})))})}subscribeToMessages(e,n){const r=k6(X0(oT,`${ST}/${e}`),x6("timestamp"),I6(100)),i=s=>{const o=[];s.forEach(a=>{o.push({id:a.key,...a.val()})}),n(o)};return E6(r,i),()=>T6(r,"value",i)}async getOrCreateBroadcastChannel(e,n){const r=Xe(Z,Fs,Ia),i=await Rh(r);return i.exists()||await bh(r,{id:Ia,isBroadcast:!0,adminId:e,adminName:n,participantIds:[e],lastMessage:"",lastMessageAt:gn(),createdAt:gn()}),{id:Ia,isBroadcast:!0,...i.data()}}getBroadcastChannelId(){return Ia}subscribeToBroadcastChannel(e){const n=Xe(Z,Fs,Ia);return en(n,r=>{r.exists()?e({id:r.id,...r.data()}):e(null)})}async sendMessage(e,n,r,i){await _6(X0(oT,`${ST}/${e}`),{senderId:n,senderName:r,text:i,timestamp:V6()}),await Yn(Xe(Z,Fs,e),{lastMessage:i.length>80?i.slice(0,77)+"...":i,lastMessageAt:gn()})}}const Gr=new B3,IT=["#2563EB","#7C3AED","#059669","#D97706","#DC2626","#0284C7","#DB2777","#65A30D"],EA=(t="")=>IT[(t.charCodeAt(0)||0)%IT.length];function TA(t){if(!t)return"";try{const e=t!=null&&t.toDate?t.toDate():new Date(t!=null&&t.seconds?t.seconds*1e3:t),r=new Date-e;return r<6e4?"now":r<36e5?`${Math.floor(r/6e4)}m`:r<864e5?e.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):e.toLocaleDateString([],{month:"short",day:"numeric"})}catch{return""}}function z3(){const{profile:t}=cn(),e=Zn(),n=(t==null?void 0:t.role)==="admin",[r,i]=N.useState([]),[s,o]=N.useState(null),[a,u]=N.useState(!0),[c,h]=N.useState([]),[p,m]=N.useState(!1),[y,T]=N.useState(!1),[A,b]=N.useState("");N.useEffect(()=>t!=null&&t.id?Gr.subscribeToConversations(t.id,L=>{i(L.filter(E=>E.id!==Gr.getBroadcastChannelId())),u(!1)}):void 0,[t==null?void 0:t.id]),N.useEffect(()=>Gr.subscribeToBroadcastChannel(L=>o(L)),[]);const I=async()=>{const P=await pn(Te(Z,Ve.USERS));h(P.docs.map(L=>({id:L.id,...L.data()})).filter(L=>L.id!==(t==null?void 0:t.id))),m(!0)},S=async P=>{T(!0);try{const L=await Gr.getOrCreateConversation(t.id,t.name,P.id,P.name);e(`/chat/${L.id}`)}catch{ne.error("Failed to open chat.")}finally{T(!1),m(!1)}},k=async()=>{n&&!s&&await Gr.getOrCreateBroadcastChannel(t.id,t.name),e(`/chat/${Gr.getBroadcastChannelId()}`)},M=c.filter(P=>{var E,_;const L=A.toLowerCase();return!L||((E=P.name)==null?void 0:E.toLowerCase().includes(L))||((_=P.role)==null?void 0:_.toLowerCase().includes(L))});return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"20px 16px 16px",display:"flex",justifyContent:"space-between",alignItems:"flex-end"},children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Team"}),d.jsx("div",{style:{fontSize:20,fontWeight:800},children:"Messages"})]}),d.jsx("button",{onClick:I,style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:8,color:"#fff",fontSize:13,fontWeight:700,padding:"7px 14px",cursor:"pointer"},children:"+ New Chat"})]}),d.jsxs("div",{className:"page-scroll",children:[(n||s)&&d.jsx("div",{style:{padding:"12px 16px 0"},children:d.jsx(W3,{conv:s,isAdmin:n,onClick:k})}),a?d.jsx("div",{style:{textAlign:"center",padding:40},children:d.jsx("span",{className:"spinner spinner-dark"})}):r.length===0?d.jsxs("div",{className:"empty-state",style:{paddingTop:32},children:[d.jsx("div",{className:"icon",children:"💬"}),d.jsx("div",{className:"title",children:"No direct messages"}),d.jsx("div",{className:"sub",children:"Start a conversation with a teammate."})]}):d.jsx("div",{style:{padding:"8px 16px 0"},children:r.map(P=>{var _,v,C;const L=(_=P.participantIds)==null?void 0:_.find(x=>x!==(t==null?void 0:t.id)),E=((v=P.participantNames)==null?void 0:v[L])||"Unknown";return d.jsx($3,{name:E,lastMessage:P.lastMessage,lastMessageAt:P.lastMessageAt,unreadCount:((C=P.unread)==null?void 0:C[t==null?void 0:t.id])||0,onClick:()=>e(`/chat/${P.id}`)},P.id)})})]}),p&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>m(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:P=>P.stopPropagation(),style:{maxHeight:"80vh",overflowY:"auto"},children:[d.jsx("h3",{style:{fontSize:18,fontWeight:800,marginBottom:14},children:"New Message"}),d.jsx("input",{className:"input",placeholder:"Search people...",value:A,onChange:P=>b(P.target.value),style:{marginBottom:12}}),n&&d.jsxs("div",{onClick:()=>{m(!1),k()},style:{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",borderRadius:10,background:"#EFF6FF",marginBottom:10,cursor:"pointer"},children:[d.jsx("div",{style:{width:40,height:40,borderRadius:12,background:"#2563EB",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18},children:"📢"}),d.jsxs("div",{children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:"Announcements"}),d.jsx("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:"Broadcast to all employees"})]})]}),M.map(P=>{const L=(P.name||"?").split(" ").map(E=>E[0]).join("").toUpperCase().slice(0,2);return d.jsxs("div",{onClick:()=>!y&&S(P),style:{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",borderRadius:10,marginBottom:6,border:"1px solid var(--border)",cursor:"pointer"},children:[d.jsx("div",{style:{width:40,height:40,borderRadius:"50%",background:EA(P.name),color:"#fff",fontSize:14,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:L}),d.jsxs("div",{children:[d.jsx("div",{style:{fontWeight:600,fontSize:14},children:P.name}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-muted)"},children:[P.role==="admin"?"Administrator":"Employee"," ",P.department?`· ${P.department}`:""]})]})]},P.id)})]})})]})}function W3({conv:t,isAdmin:e,onClick:n}){return d.jsxs("div",{onClick:n,style:{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:14,background:"#EFF6FF",border:"1.5px solid #BFDBFE",marginBottom:4,cursor:"pointer"},children:[d.jsx("div",{style:{width:46,height:46,borderRadius:14,background:"#2563EB",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0},children:"📢"}),d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("div",{style:{fontWeight:800,fontSize:15},children:"Announcements"}),d.jsx("div",{style:{fontSize:12,color:"#2563EB",fontWeight:600},children:e?"Broadcast channel · Admin only":"Read-only announcements"}),(t==null?void 0:t.lastMessage)&&d.jsx("div",{style:{fontSize:13,color:"var(--text-secondary)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",marginTop:2},children:t.lastMessage})]}),(t==null?void 0:t.lastMessageAt)&&d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",flexShrink:0},children:TA(t.lastMessageAt)})]})}function $3({name:t,lastMessage:e,lastMessageAt:n,unreadCount:r,onClick:i}){const s=(t||"?").split(" ").map(a=>a[0]).join("").toUpperCase().slice(0,2),o=EA(t);return d.jsxs("div",{onClick:i,style:{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:12,background:"var(--surface)",border:"1px solid var(--border)",marginBottom:6,cursor:"pointer"},children:[d.jsx("div",{style:{width:44,height:44,borderRadius:"50%",background:o,color:"#fff",fontSize:15,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:s}),d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:t}),d.jsx("div",{style:{fontSize:13,color:"var(--text-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:e||"No messages yet"})]}),d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4},children:[n&&d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)"},children:TA(n)}),r>0&&d.jsx("div",{style:{background:"var(--primary)",color:"#fff",borderRadius:"50%",width:18,height:18,fontSize:10,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center"},children:r>9?"9+":r})]})]})}const H3="broadcast_announcements";function q3(t){if(!t)return null;const e=new Date(t);return Oz(e)?"Today":Mz(e)?"Yesterday":ft(e,"EEEE, d MMMM yyyy")}function G3(t){const e=[];let n=null;return t.forEach(r=>{const i=r.timestamp;if(!i){e.push(r);return}const s=new Date(i),o=ft(s,"yyyy-MM-dd");o!==n&&(n=o,e.push({id:`div_${o}`,isDivider:!0,label:q3(i)})),e.push(r)}),e}function K3(){var k,M;const{conversationId:t}=oN(),{profile:e}=cn(),n=Zn(),r=(e==null?void 0:e.role)==="admin",i=t===H3,[s,o]=N.useState([]),[a,u]=N.useState(""),[c,h]=N.useState(!1),[p,m]=N.useState(null),y=N.useRef(null);N.useEffect(()=>{Rh(Xe(Z,"conversations",t)).then(P=>{P.exists()&&m({id:P.id,...P.data()})}).catch(()=>{})},[t]),N.useEffect(()=>Gr.subscribeToMessages(t,o),[t]),N.useEffect(()=>{var P;(P=y.current)==null||P.scrollIntoView({behavior:"smooth"})},[s]);const T=N.useMemo(()=>G3(s),[s]);let A="Chat",b="";if(i)A="Announcements",b=r?"Broadcast channel · Admin only":"Read-only announcements";else if(p){const P=(k=p.participantIds)==null?void 0:k.find(L=>L!==(e==null?void 0:e.id));A=((M=p.participantNames)==null?void 0:M[P])||"Chat"}const I=i?r:!0,S=async P=>{if(P.preventDefault(),!a.trim()||!I)return;h(!0);const L=a.trim();u("");try{await Gr.sendMessage(t,e.id,e.name,L)}catch{ne.error("Failed to send message."),u(L)}finally{h(!1)}};return d.jsxs("div",{style:{display:"flex",flexDirection:"column",height:"100vh"},children:[d.jsxs("div",{style:Ca.header,children:[d.jsx("button",{onClick:()=>n(-1),style:Ca.backBtn,children:"‹"}),i&&d.jsx("div",{style:{width:38,height:38,borderRadius:10,background:"#2563EB",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18},children:"📢"}),d.jsxs("div",{style:{flex:1},children:[d.jsx("div",{style:{fontWeight:700,fontSize:16},children:A}),b&&d.jsx("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:b})]})]}),d.jsxs("div",{style:Ca.messages,children:[T.length===0&&d.jsxs("div",{style:{textAlign:"center",padding:40,color:"var(--text-muted)"},children:[d.jsx("div",{style:{fontSize:32,marginBottom:8},children:i?"📢":"💬"}),d.jsx("div",{style:{fontSize:14},children:i?r?"Send an announcement to all employees.":"No announcements yet.":"No messages yet. Say hello!"})]}),T.map(P=>{if(P.isDivider)return d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:10,margin:"12px 0"},children:[d.jsx("div",{style:{flex:1,height:1,background:"var(--border)"}}),d.jsx("div",{style:{fontSize:11,fontWeight:600,color:"var(--text-muted)",background:"var(--bg)",padding:"3px 10px",borderRadius:99,border:"1px solid var(--border)"},children:P.label}),d.jsx("div",{style:{flex:1,height:1,background:"var(--border)"}})]},P.id);const L=P.senderId===(e==null?void 0:e.id),E=P.timestamp?ft(new Date(P.timestamp),"HH:mm"):"";return d.jsx("div",{style:{display:"flex",justifyContent:L?"flex-end":"flex-start",marginBottom:8},children:d.jsxs("div",{style:{maxWidth:"72%"},children:[!L&&d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",marginBottom:2,marginLeft:4},children:P.senderName}),d.jsx("div",{style:{background:L?"var(--primary)":"var(--surface)",color:L?"#fff":"var(--text)",borderRadius:L?"18px 18px 4px 18px":"18px 18px 18px 4px",padding:"10px 14px",fontSize:14,border:L?"none":"1px solid var(--border)",boxShadow:"var(--shadow-sm)"},children:P.text}),d.jsx("div",{style:{fontSize:10,color:"var(--text-muted)",marginTop:3,textAlign:L?"right":"left",marginLeft:4,marginRight:4},children:E})]})},P.id)}),d.jsx("div",{ref:y})]}),I?d.jsxs("form",{onSubmit:S,style:Ca.inputBar,children:[d.jsx("input",{className:"input",style:{flex:1,marginBottom:0},placeholder:i?"Write an announcement…":"Type a message…",value:a,onChange:P=>u(P.target.value),autoComplete:"off"}),d.jsx("button",{type:"submit",className:"btn btn-primary",disabled:!a.trim()||c,style:{borderRadius:12,padding:"12px 16px"},children:c?d.jsx("span",{className:"spinner",style:{width:16,height:16}}):"➤"})]}):d.jsx("div",{style:{...Ca.inputBar,justifyContent:"center",background:"var(--bg)",color:"var(--text-muted)",fontSize:13,fontWeight:600},children:"📢 Read-only · Admin announcements only"})]})}const Ca={header:{display:"flex",alignItems:"center",gap:10,padding:"14px 16px",background:"var(--surface)",borderBottom:"1px solid var(--border)",position:"sticky",top:0,zIndex:100},backBtn:{background:"none",border:"none",fontSize:28,cursor:"pointer",color:"var(--primary)",lineHeight:1,padding:"0 4px"},messages:{flex:1,overflowY:"auto",padding:"16px",background:"var(--bg)",WebkitOverflowScrolling:"touch",paddingBottom:80},inputBar:{display:"flex",gap:8,padding:"12px 16px",background:"var(--surface)",borderTop:"1px solid var(--border)",position:"fixed",bottom:0,left:0,right:0,paddingBottom:"max(12px, env(safe-area-inset-bottom))"}},CT=["#2563EB","#7C3AED","#059669","#D97706","#DC2626","#0284C7","#DB2777","#65A30D"],Q3=(t="")=>CT[(t.charCodeAt(0)||0)%CT.length];function Y3(t){return String(t).padStart(2,"0")}function xT(t,e){const n=t>=12?"PM":"AM";return`${t%12||12}:${Y3(e)} ${n}`}function X3(){var E;const{profile:t,logout:e}=cn(),[n,r]=N.useState(!1),[i,s]=N.useState({name:(t==null?void 0:t.name)||"",phone:(t==null?void 0:t.phone)||"",department:(t==null?void 0:t.department)||"",jobTitle:(t==null?void 0:t.jobTitle)||""}),[o,a]=N.useState(!1),[u,c]=N.useState(!1),[h,p]=N.useState(""),[m,y]=N.useState(""),[T,A]=N.useState(!1),[b,I]=N.useState(null);N.useEffect(()=>{zt.getOfficeSettings().then(I).catch(()=>{})},[]);const S=async _=>{if(_.preventDefault(),!i.name.trim()){ne.error("Name is required.");return}a(!0);try{await Yn(Xe(Z,Ve.USERS,t.id),{name:i.name.trim(),phone:i.phone.trim(),department:i.department.trim(),jobTitle:i.jobTitle.trim()}),ne.success("Profile updated."),r(!1)}catch(v){ne.error(v.message)}finally{a(!1)}},k=async _=>{if(_.preventDefault(),!h||!m){ne.error("Fill in both fields.");return}if(m.length<6){ne.error("New password must be at least 6 characters.");return}A(!0);try{const v=xs.credential(ei.currentUser.email,h);await ZO(ei.currentUser,v),await rM(ei.currentUser,m),ne.success("Password changed successfully."),c(!1),p(""),y("")}catch(v){ne.error(v.message)}finally{A(!1)}},M=((t==null?void 0:t.name)||"?").split(" ").map(_=>_[0]).join("").toUpperCase().slice(0,2),P=Q3((t==null?void 0:t.name)||""),L=(t==null?void 0:t.role)==="admin";return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"20px 16px 16px",display:"flex",justifyContent:"space-between",alignItems:"flex-start"},children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Account"}),d.jsx("div",{style:{fontSize:20,fontWeight:800},children:"Profile"})]}),!n&&d.jsx("button",{onClick:()=>{s({name:(t==null?void 0:t.name)||"",phone:(t==null?void 0:t.phone)||"",department:(t==null?void 0:t.department)||"",jobTitle:(t==null?void 0:t.jobTitle)||""}),r(!0)},style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:8,color:"#fff",fontSize:13,fontWeight:600,padding:"6px 14px",cursor:"pointer"},children:"Edit"})]}),d.jsxs("div",{className:"page-scroll",children:[d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center",padding:"28px 0 20px"},children:[d.jsx("div",{style:{width:84,height:84,borderRadius:"50%",background:P,border:"4px solid var(--border)",color:"#fff",fontSize:30,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:12},children:M}),d.jsx("div",{style:{fontSize:20,fontWeight:800},children:t==null?void 0:t.name}),d.jsx("div",{style:{fontSize:14,color:"var(--text-secondary)",marginTop:4},children:t==null?void 0:t.email}),d.jsx("span",{style:{marginTop:8,fontSize:12,fontWeight:700,padding:"4px 14px",borderRadius:99,background:L?"var(--primary-light)":"var(--success-light)",color:L?"var(--primary)":"var(--success)"},children:L?"Administrator":"Employee"})]}),d.jsxs("div",{style:{padding:"0 16px"},children:[n?d.jsxs("form",{className:"card",style:{padding:20,marginBottom:16},onSubmit:S,children:[d.jsx("h3",{style:{fontSize:16,fontWeight:700,marginBottom:16},children:"Edit Profile"}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Full Name *"}),d.jsx("input",{className:"input",value:i.name,onChange:_=>s({...i,name:_.target.value}),required:!0})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Phone"}),d.jsx("input",{className:"input",type:"tel",value:i.phone,onChange:_=>s({...i,phone:_.target.value})})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Department"}),d.jsx("input",{className:"input",value:i.department,onChange:_=>s({...i,department:_.target.value})})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Job Title"}),d.jsx("input",{className:"input",value:i.jobTitle,onChange:_=>s({...i,jobTitle:_.target.value})})]}),d.jsxs("div",{style:{display:"flex",gap:10},children:[d.jsx("button",{type:"button",className:"btn btn-outline btn-full",onClick:()=>r(!1),children:"Cancel"}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-full",disabled:o,children:o?d.jsx("span",{className:"spinner"}):"Save Changes"})]})]}):d.jsxs("div",{className:"card",style:{padding:0,overflow:"hidden",marginBottom:16},children:[d.jsx($r,{label:"Employee ID",value:(t==null?void 0:t.employeeId)||((E=t==null?void 0:t.id)==null?void 0:E.slice(0,8).toUpperCase())||"—"}),d.jsx($r,{label:"Phone",value:(t==null?void 0:t.phone)||"—"}),d.jsx($r,{label:"Department",value:(t==null?void 0:t.department)||"—"}),d.jsx($r,{label:"Job Title",value:(t==null?void 0:t.jobTitle)||"—"})]}),!L&&b&&d.jsxs("div",{className:"card",style:{padding:0,overflow:"hidden",marginBottom:16},children:[d.jsxs("div",{style:{padding:"12px 16px",borderBottom:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center"},children:[d.jsx("span",{style:{fontSize:13,fontWeight:700,color:"var(--text)"},children:"🕘 Work Schedule"}),d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:99,background:"#EFF6FF",color:"#2563EB"},children:t!=null&&t.customSchedule?"Custom":"Global"})]}),d.jsx($r,{label:"Office Start",value:xT(b.startHour,b.startMinute)}),d.jsx($r,{label:"Office End",value:xT(b.endHour,b.endMinute)}),d.jsx($r,{label:"Grace Period",value:`${b.lateGraceMinutes} min`}),d.jsx($r,{label:"Min Work Hours",value:`${b.minWorkHours}h`})]}),d.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:10,marginBottom:16},children:[d.jsx("button",{className:"btn btn-outline btn-full",onClick:()=>c(!0),children:"🔑 Change Password"}),d.jsx("button",{className:"btn btn-error btn-full",onClick:e,children:"Sign Out"})]})]})]}),u&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>c(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:_=>_.stopPropagation(),children:[d.jsxs("div",{style:{textAlign:"center",marginBottom:16},children:[d.jsx("div",{style:{width:56,height:56,borderRadius:"50%",background:"var(--primary-light)",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:26,marginBottom:8},children:"🔑"}),d.jsx("h3",{style:{fontSize:18,fontWeight:800},children:"Change Password"})]}),d.jsxs("form",{onSubmit:k,children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Current Password"}),d.jsx("input",{className:"input",type:"password",value:h,onChange:_=>p(_.target.value),required:!0})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"New Password"}),d.jsx("input",{className:"input",type:"password",value:m,onChange:_=>y(_.target.value),required:!0,minLength:6})]}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:T,children:T?d.jsx("span",{className:"spinner"}):"Update Password"}),d.jsx("button",{type:"button",className:"btn btn-ghost btn-full",style:{marginTop:10},onClick:()=>c(!1),children:"Cancel"})]})]})})]})}function $r({label:t,value:e}){return d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 16px",borderBottom:"1px solid var(--border)"},children:[d.jsx("span",{style:{fontSize:14,color:"var(--text-secondary)"},children:t}),d.jsx("span",{style:{fontSize:14,fontWeight:600},children:e})]})}function J3(){var r;const t=Zn(),n=(r=jo().state)==null?void 0:r.employee;return n?d.jsx(V3,{employee:n,onBack:()=>t(-1)}):d.jsx(dm,{to:"/employees",replace:!0})}function Z3(){const t=Zn();return d.jsx(O3,{onBack:()=>t(-1)})}function eW(){const t=Zn();return d.jsx(R3,{onBack:()=>t(-1)})}function tW(){const{user:t,profile:e,loading:n}=cn(),r=jo();if(N.useEffect(()=>{var a;const o=u=>{var c;((c=u.data)==null?void 0:c.type)==="NAVIGATE"&&u.data.url&&(window.location.href=u.data.url)};return(a=navigator.serviceWorker)==null||a.addEventListener("message",o),()=>{var u;return(u=navigator.serviceWorker)==null?void 0:u.removeEventListener("message",o)}},[]),n)return d.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",flexDirection:"column",gap:16},children:[d.jsx("div",{style:{width:56,height:56,borderRadius:16,background:"var(--primary)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,color:"#fff",fontWeight:800},children:"A"}),d.jsx("span",{className:"spinner spinner-dark",style:{width:28,height:28}})]});if(!t||!e)return d.jsx(Kw,{children:d.jsx(It,{path:"*",element:d.jsx(AB,{})})});const i=e.role==="admin",s=r.pathname.startsWith("/chat/");return d.jsxs(d.Fragment,{children:[d.jsxs(Kw,{children:[!i&&d.jsxs(d.Fragment,{children:[d.jsx(It,{path:"/dashboard",element:d.jsx(e3,{})}),d.jsx(It,{path:"/history",element:d.jsx(i3,{})}),d.jsx(It,{path:"/leave",element:d.jsx(a3,{})})]}),i&&d.jsxs(d.Fragment,{children:[d.jsx(It,{path:"/admin",element:d.jsx(c3,{})}),d.jsx(It,{path:"/employees",element:d.jsx(p3,{})}),d.jsx(It,{path:"/requests",element:d.jsx(S3,{})}),d.jsx(It,{path:"/reports",element:d.jsx(eW,{})}),d.jsx(It,{path:"/settings",element:d.jsx(Z3,{})}),d.jsx(It,{path:"/employee-detail",element:d.jsx(J3,{})})]}),d.jsx(It,{path:"/conversations",element:d.jsx(z3,{})}),d.jsx(It,{path:"/chat/:conversationId",element:d.jsx(K3,{})}),d.jsx(It,{path:"/profile",element:d.jsx(X3,{})}),d.jsx(It,{path:"/",element:d.jsx(dm,{to:i?"/admin":"/dashboard",replace:!0})}),d.jsx(It,{path:"*",element:d.jsx(dm,{to:i?"/admin":"/dashboard",replace:!0})})]}),!s&&d.jsx(IB,{}),d.jsx(xB,{})]})}function nW(){return d.jsx(IN,{children:d.jsxs(vB,{children:[d.jsx(wB,{}),d.jsx(rW,{})]})})}function rW(){return d.jsx(tW,{})}UI(document.getElementById("root")).render(d.jsx(jT.StrictMode,{children:d.jsx(nW,{})}));
