var rR=Object.defineProperty;var iR=(t,e,n)=>e in t?rR(t,e,{enumerable:!0,configurable:!0,writable:!0,value:n}):t[e]=n;var pf=(t,e,n)=>iR(t,typeof e!="symbol"?e+"":e,n);function sR(t,e){for(var n=0;n<e.length;n++){const r=e[n];if(typeof r!="string"&&!Array.isArray(r)){for(const i in r)if(i!=="default"&&!(i in t)){const s=Object.getOwnPropertyDescriptor(r,i);s&&Object.defineProperty(t,i,s.get?s:{enumerable:!0,get:()=>r[i]})}}}return Object.freeze(Object.defineProperty(t,Symbol.toStringTag,{value:"Module"}))}(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))r(i);new MutationObserver(i=>{for(const s of i)if(s.type==="childList")for(const o of s.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&r(o)}).observe(document,{childList:!0,subtree:!0});function n(i){const s={};return i.integrity&&(s.integrity=i.integrity),i.referrerPolicy&&(s.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?s.credentials="include":i.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function r(i){if(i.ep)return;i.ep=!0;const s=n(i);fetch(i.href,s)}})();function oR(t){return t&&t.__esModule&&Object.prototype.hasOwnProperty.call(t,"default")?t.default:t}var AT={exports:{}},Bd={},RT={exports:{}},oe={};/**
 * @license React
 * react.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Wl=Symbol.for("react.element"),aR=Symbol.for("react.portal"),lR=Symbol.for("react.fragment"),uR=Symbol.for("react.strict_mode"),cR=Symbol.for("react.profiler"),dR=Symbol.for("react.provider"),hR=Symbol.for("react.context"),fR=Symbol.for("react.forward_ref"),pR=Symbol.for("react.suspense"),mR=Symbol.for("react.memo"),gR=Symbol.for("react.lazy"),Ov=Symbol.iterator;function yR(t){return t===null||typeof t!="object"?null:(t=Ov&&t[Ov]||t["@@iterator"],typeof t=="function"?t:null)}var bT={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},PT=Object.assign,NT={};function Oo(t,e,n){this.props=t,this.context=e,this.refs=NT,this.updater=n||bT}Oo.prototype.isReactComponent={};Oo.prototype.setState=function(t,e){if(typeof t!="object"&&typeof t!="function"&&t!=null)throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,t,e,"setState")};Oo.prototype.forceUpdate=function(t){this.updater.enqueueForceUpdate(this,t,"forceUpdate")};function DT(){}DT.prototype=Oo.prototype;function Jm(t,e,n){this.props=t,this.context=e,this.refs=NT,this.updater=n||bT}var Zm=Jm.prototype=new DT;Zm.constructor=Jm;PT(Zm,Oo.prototype);Zm.isPureReactComponent=!0;var Mv=Array.isArray,OT=Object.prototype.hasOwnProperty,eg={current:null},MT={key:!0,ref:!0,__self:!0,__source:!0};function LT(t,e,n){var r,i={},s=null,o=null;if(e!=null)for(r in e.ref!==void 0&&(o=e.ref),e.key!==void 0&&(s=""+e.key),e)OT.call(e,r)&&!MT.hasOwnProperty(r)&&(i[r]=e[r]);var a=arguments.length-2;if(a===1)i.children=n;else if(1<a){for(var l=Array(a),c=0;c<a;c++)l[c]=arguments[c+2];i.children=l}if(t&&t.defaultProps)for(r in a=t.defaultProps,a)i[r]===void 0&&(i[r]=a[r]);return{$$typeof:Wl,type:t,key:s,ref:o,props:i,_owner:eg.current}}function _R(t,e){return{$$typeof:Wl,type:t.type,key:e,ref:t.ref,props:t.props,_owner:t._owner}}function tg(t){return typeof t=="object"&&t!==null&&t.$$typeof===Wl}function vR(t){var e={"=":"=0",":":"=2"};return"$"+t.replace(/[=:]/g,function(n){return e[n]})}var Lv=/\/+/g;function mf(t,e){return typeof t=="object"&&t!==null&&t.key!=null?vR(""+t.key):e.toString(36)}function hc(t,e,n,r,i){var s=typeof t;(s==="undefined"||s==="boolean")&&(t=null);var o=!1;if(t===null)o=!0;else switch(s){case"string":case"number":o=!0;break;case"object":switch(t.$$typeof){case Wl:case aR:o=!0}}if(o)return o=t,i=i(o),t=r===""?"."+mf(o,0):r,Mv(i)?(n="",t!=null&&(n=t.replace(Lv,"$&/")+"/"),hc(i,e,n,"",function(c){return c})):i!=null&&(tg(i)&&(i=_R(i,n+(!i.key||o&&o.key===i.key?"":(""+i.key).replace(Lv,"$&/")+"/")+t)),e.push(i)),1;if(o=0,r=r===""?".":r+":",Mv(t))for(var a=0;a<t.length;a++){s=t[a];var l=r+mf(s,a);o+=hc(s,e,n,l,i)}else if(l=yR(t),typeof l=="function")for(t=l.call(t),a=0;!(s=t.next()).done;)s=s.value,l=r+mf(s,a++),o+=hc(s,e,n,l,i);else if(s==="object")throw e=String(t),Error("Objects are not valid as a React child (found: "+(e==="[object Object]"?"object with keys {"+Object.keys(t).join(", ")+"}":e)+"). If you meant to render a collection of children, use an array instead.");return o}function Ou(t,e,n){if(t==null)return t;var r=[],i=0;return hc(t,r,"","",function(s){return e.call(n,s,i++)}),r}function wR(t){if(t._status===-1){var e=t._result;e=e(),e.then(function(n){(t._status===0||t._status===-1)&&(t._status=1,t._result=n)},function(n){(t._status===0||t._status===-1)&&(t._status=2,t._result=n)}),t._status===-1&&(t._status=0,t._result=e)}if(t._status===1)return t._result.default;throw t._result}var jt={current:null},fc={transition:null},ER={ReactCurrentDispatcher:jt,ReactCurrentBatchConfig:fc,ReactCurrentOwner:eg};function jT(){throw Error("act(...) is not supported in production builds of React.")}oe.Children={map:Ou,forEach:function(t,e,n){Ou(t,function(){e.apply(this,arguments)},n)},count:function(t){var e=0;return Ou(t,function(){e++}),e},toArray:function(t){return Ou(t,function(e){return e})||[]},only:function(t){if(!tg(t))throw Error("React.Children.only expected to receive a single React element child.");return t}};oe.Component=Oo;oe.Fragment=lR;oe.Profiler=cR;oe.PureComponent=Jm;oe.StrictMode=uR;oe.Suspense=pR;oe.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=ER;oe.act=jT;oe.cloneElement=function(t,e,n){if(t==null)throw Error("React.cloneElement(...): The argument must be a React element, but you passed "+t+".");var r=PT({},t.props),i=t.key,s=t.ref,o=t._owner;if(e!=null){if(e.ref!==void 0&&(s=e.ref,o=eg.current),e.key!==void 0&&(i=""+e.key),t.type&&t.type.defaultProps)var a=t.type.defaultProps;for(l in e)OT.call(e,l)&&!MT.hasOwnProperty(l)&&(r[l]=e[l]===void 0&&a!==void 0?a[l]:e[l])}var l=arguments.length-2;if(l===1)r.children=n;else if(1<l){a=Array(l);for(var c=0;c<l;c++)a[c]=arguments[c+2];r.children=a}return{$$typeof:Wl,type:t.type,key:i,ref:s,props:r,_owner:o}};oe.createContext=function(t){return t={$$typeof:hR,_currentValue:t,_currentValue2:t,_threadCount:0,Provider:null,Consumer:null,_defaultValue:null,_globalName:null},t.Provider={$$typeof:dR,_context:t},t.Consumer=t};oe.createElement=LT;oe.createFactory=function(t){var e=LT.bind(null,t);return e.type=t,e};oe.createRef=function(){return{current:null}};oe.forwardRef=function(t){return{$$typeof:fR,render:t}};oe.isValidElement=tg;oe.lazy=function(t){return{$$typeof:gR,_payload:{_status:-1,_result:t},_init:wR}};oe.memo=function(t,e){return{$$typeof:mR,type:t,compare:e===void 0?null:e}};oe.startTransition=function(t){var e=fc.transition;fc.transition={};try{t()}finally{fc.transition=e}};oe.unstable_act=jT;oe.useCallback=function(t,e){return jt.current.useCallback(t,e)};oe.useContext=function(t){return jt.current.useContext(t)};oe.useDebugValue=function(){};oe.useDeferredValue=function(t){return jt.current.useDeferredValue(t)};oe.useEffect=function(t,e){return jt.current.useEffect(t,e)};oe.useId=function(){return jt.current.useId()};oe.useImperativeHandle=function(t,e,n){return jt.current.useImperativeHandle(t,e,n)};oe.useInsertionEffect=function(t,e){return jt.current.useInsertionEffect(t,e)};oe.useLayoutEffect=function(t,e){return jt.current.useLayoutEffect(t,e)};oe.useMemo=function(t,e){return jt.current.useMemo(t,e)};oe.useReducer=function(t,e,n){return jt.current.useReducer(t,e,n)};oe.useRef=function(t){return jt.current.useRef(t)};oe.useState=function(t){return jt.current.useState(t)};oe.useSyncExternalStore=function(t,e,n){return jt.current.useSyncExternalStore(t,e,n)};oe.useTransition=function(){return jt.current.useTransition()};oe.version="18.3.1";RT.exports=oe;var P=RT.exports;const FT=oR(P),TR=sR({__proto__:null,default:FT},[P]);/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var SR=P,IR=Symbol.for("react.element"),xR=Symbol.for("react.fragment"),CR=Object.prototype.hasOwnProperty,kR=SR.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,AR={key:!0,ref:!0,__self:!0,__source:!0};function VT(t,e,n){var r,i={},s=null,o=null;n!==void 0&&(s=""+n),e.key!==void 0&&(s=""+e.key),e.ref!==void 0&&(o=e.ref);for(r in e)CR.call(e,r)&&!AR.hasOwnProperty(r)&&(i[r]=e[r]);if(t&&t.defaultProps)for(r in e=t.defaultProps,e)i[r]===void 0&&(i[r]=e[r]);return{$$typeof:IR,type:t,key:s,ref:o,props:i,_owner:kR.current}}Bd.Fragment=xR;Bd.jsx=VT;Bd.jsxs=VT;AT.exports=Bd;var d=AT.exports,UT={exports:{}},un={},BT={exports:{}},zT={};/**
 * @license React
 * scheduler.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */(function(t){function e($,W){var J=$.length;$.push(W);e:for(;0<J;){var xe=J-1>>>1,me=$[xe];if(0<i(me,W))$[xe]=W,$[J]=me,J=xe;else break e}}function n($){return $.length===0?null:$[0]}function r($){if($.length===0)return null;var W=$[0],J=$.pop();if(J!==W){$[0]=J;e:for(var xe=0,me=$.length,ze=me>>>1;xe<ze;){var sr=2*(xe+1)-1,or=$[sr],ar=sr+1,lr=$[ar];if(0>i(or,J))ar<me&&0>i(lr,or)?($[xe]=lr,$[ar]=J,xe=ar):($[xe]=or,$[sr]=J,xe=sr);else if(ar<me&&0>i(lr,J))$[xe]=lr,$[ar]=J,xe=ar;else break e}}return W}function i($,W){var J=$.sortIndex-W.sortIndex;return J!==0?J:$.id-W.id}if(typeof performance=="object"&&typeof performance.now=="function"){var s=performance;t.unstable_now=function(){return s.now()}}else{var o=Date,a=o.now();t.unstable_now=function(){return o.now()-a}}var l=[],c=[],h=1,f=null,m=3,y=!1,T=!1,A=!1,b=typeof setTimeout=="function"?setTimeout:null,C=typeof clearTimeout=="function"?clearTimeout:null,S=typeof setImmediate<"u"?setImmediate:null;typeof navigator<"u"&&navigator.scheduling!==void 0&&navigator.scheduling.isInputPending!==void 0&&navigator.scheduling.isInputPending.bind(navigator.scheduling);function k($){for(var W=n(c);W!==null;){if(W.callback===null)r(c);else if(W.startTime<=$)r(c),W.sortIndex=W.expirationTime,e(l,W);else break;W=n(c)}}function M($){if(A=!1,k($),!T)if(n(l)!==null)T=!0,ji(N);else{var W=n(c);W!==null&&In(M,W.startTime-$)}}function N($,W){T=!1,A&&(A=!1,C(_),_=-1),y=!0;var J=m;try{for(k(W),f=n(l);f!==null&&(!(f.expirationTime>W)||$&&!x());){var xe=f.callback;if(typeof xe=="function"){f.callback=null,m=f.priorityLevel;var me=xe(f.expirationTime<=W);W=t.unstable_now(),typeof me=="function"?f.callback=me:f===n(l)&&r(l),k(W)}else r(l);f=n(l)}if(f!==null)var ze=!0;else{var sr=n(c);sr!==null&&In(M,sr.startTime-W),ze=!1}return ze}finally{f=null,m=J,y=!1}}var L=!1,E=null,_=-1,v=5,I=-1;function x(){return!(t.unstable_now()-I<v)}function D(){if(E!==null){var $=t.unstable_now();I=$;var W=!0;try{W=E(!0,$)}finally{W?R():(L=!1,E=null)}}else L=!1}var R;if(typeof S=="function")R=function(){S(D)};else if(typeof MessageChannel<"u"){var nt=new MessageChannel,Bn=nt.port2;nt.port1.onmessage=D,R=function(){Bn.postMessage(null)}}else R=function(){b(D,0)};function ji($){E=$,L||(L=!0,R())}function In($,W){_=b(function(){$(t.unstable_now())},W)}t.unstable_IdlePriority=5,t.unstable_ImmediatePriority=1,t.unstable_LowPriority=4,t.unstable_NormalPriority=3,t.unstable_Profiling=null,t.unstable_UserBlockingPriority=2,t.unstable_cancelCallback=function($){$.callback=null},t.unstable_continueExecution=function(){T||y||(T=!0,ji(N))},t.unstable_forceFrameRate=function($){0>$||125<$?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):v=0<$?Math.floor(1e3/$):5},t.unstable_getCurrentPriorityLevel=function(){return m},t.unstable_getFirstCallbackNode=function(){return n(l)},t.unstable_next=function($){switch(m){case 1:case 2:case 3:var W=3;break;default:W=m}var J=m;m=W;try{return $()}finally{m=J}},t.unstable_pauseExecution=function(){},t.unstable_requestPaint=function(){},t.unstable_runWithPriority=function($,W){switch($){case 1:case 2:case 3:case 4:case 5:break;default:$=3}var J=m;m=$;try{return W()}finally{m=J}},t.unstable_scheduleCallback=function($,W,J){var xe=t.unstable_now();switch(typeof J=="object"&&J!==null?(J=J.delay,J=typeof J=="number"&&0<J?xe+J:xe):J=xe,$){case 1:var me=-1;break;case 2:me=250;break;case 5:me=1073741823;break;case 4:me=1e4;break;default:me=5e3}return me=J+me,$={id:h++,callback:W,priorityLevel:$,startTime:J,expirationTime:me,sortIndex:-1},J>xe?($.sortIndex=J,e(c,$),n(l)===null&&$===n(c)&&(A?(C(_),_=-1):A=!0,In(M,J-xe))):($.sortIndex=me,e(l,$),T||y||(T=!0,ji(N))),$},t.unstable_shouldYield=x,t.unstable_wrapCallback=function($){var W=m;return function(){var J=m;m=W;try{return $.apply(this,arguments)}finally{m=J}}}})(zT);BT.exports=zT;var RR=BT.exports;/**
 * @license React
 * react-dom.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var bR=P,ln=RR;function U(t){for(var e="https://reactjs.org/docs/error-decoder.html?invariant="+t,n=1;n<arguments.length;n++)e+="&args[]="+encodeURIComponent(arguments[n]);return"Minified React error #"+t+"; visit "+e+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}var WT=new Set,tl={};function Ts(t,e){go(t,e),go(t+"Capture",e)}function go(t,e){for(tl[t]=e,t=0;t<e.length;t++)WT.add(e[t])}var Cr=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),vp=Object.prototype.hasOwnProperty,PR=/^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/,jv={},Fv={};function NR(t){return vp.call(Fv,t)?!0:vp.call(jv,t)?!1:PR.test(t)?Fv[t]=!0:(jv[t]=!0,!1)}function DR(t,e,n,r){if(n!==null&&n.type===0)return!1;switch(typeof e){case"function":case"symbol":return!0;case"boolean":return r?!1:n!==null?!n.acceptsBooleans:(t=t.toLowerCase().slice(0,5),t!=="data-"&&t!=="aria-");default:return!1}}function OR(t,e,n,r){if(e===null||typeof e>"u"||DR(t,e,n,r))return!0;if(r)return!1;if(n!==null)switch(n.type){case 3:return!e;case 4:return e===!1;case 5:return isNaN(e);case 6:return isNaN(e)||1>e}return!1}function Ft(t,e,n,r,i,s,o){this.acceptsBooleans=e===2||e===3||e===4,this.attributeName=r,this.attributeNamespace=i,this.mustUseProperty=n,this.propertyName=t,this.type=e,this.sanitizeURL=s,this.removeEmptyString=o}var gt={};"children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(t){gt[t]=new Ft(t,0,!1,t,null,!1,!1)});[["acceptCharset","accept-charset"],["className","class"],["htmlFor","for"],["httpEquiv","http-equiv"]].forEach(function(t){var e=t[0];gt[e]=new Ft(e,1,!1,t[1],null,!1,!1)});["contentEditable","draggable","spellCheck","value"].forEach(function(t){gt[t]=new Ft(t,2,!1,t.toLowerCase(),null,!1,!1)});["autoReverse","externalResourcesRequired","focusable","preserveAlpha"].forEach(function(t){gt[t]=new Ft(t,2,!1,t,null,!1,!1)});"allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(t){gt[t]=new Ft(t,3,!1,t.toLowerCase(),null,!1,!1)});["checked","multiple","muted","selected"].forEach(function(t){gt[t]=new Ft(t,3,!0,t,null,!1,!1)});["capture","download"].forEach(function(t){gt[t]=new Ft(t,4,!1,t,null,!1,!1)});["cols","rows","size","span"].forEach(function(t){gt[t]=new Ft(t,6,!1,t,null,!1,!1)});["rowSpan","start"].forEach(function(t){gt[t]=new Ft(t,5,!1,t.toLowerCase(),null,!1,!1)});var ng=/[\-:]([a-z])/g;function rg(t){return t[1].toUpperCase()}"accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(t){var e=t.replace(ng,rg);gt[e]=new Ft(e,1,!1,t,null,!1,!1)});"xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(t){var e=t.replace(ng,rg);gt[e]=new Ft(e,1,!1,t,"http://www.w3.org/1999/xlink",!1,!1)});["xml:base","xml:lang","xml:space"].forEach(function(t){var e=t.replace(ng,rg);gt[e]=new Ft(e,1,!1,t,"http://www.w3.org/XML/1998/namespace",!1,!1)});["tabIndex","crossOrigin"].forEach(function(t){gt[t]=new Ft(t,1,!1,t.toLowerCase(),null,!1,!1)});gt.xlinkHref=new Ft("xlinkHref",1,!1,"xlink:href","http://www.w3.org/1999/xlink",!0,!1);["src","href","action","formAction"].forEach(function(t){gt[t]=new Ft(t,1,!1,t.toLowerCase(),null,!0,!0)});function ig(t,e,n,r){var i=gt.hasOwnProperty(e)?gt[e]:null;(i!==null?i.type!==0:r||!(2<e.length)||e[0]!=="o"&&e[0]!=="O"||e[1]!=="n"&&e[1]!=="N")&&(OR(e,n,i,r)&&(n=null),r||i===null?NR(e)&&(n===null?t.removeAttribute(e):t.setAttribute(e,""+n)):i.mustUseProperty?t[i.propertyName]=n===null?i.type===3?!1:"":n:(e=i.attributeName,r=i.attributeNamespace,n===null?t.removeAttribute(e):(i=i.type,n=i===3||i===4&&n===!0?"":""+n,r?t.setAttributeNS(r,e,n):t.setAttribute(e,n))))}var jr=bR.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED,Mu=Symbol.for("react.element"),Ws=Symbol.for("react.portal"),$s=Symbol.for("react.fragment"),sg=Symbol.for("react.strict_mode"),wp=Symbol.for("react.profiler"),$T=Symbol.for("react.provider"),HT=Symbol.for("react.context"),og=Symbol.for("react.forward_ref"),Ep=Symbol.for("react.suspense"),Tp=Symbol.for("react.suspense_list"),ag=Symbol.for("react.memo"),Kr=Symbol.for("react.lazy"),qT=Symbol.for("react.offscreen"),Vv=Symbol.iterator;function aa(t){return t===null||typeof t!="object"?null:(t=Vv&&t[Vv]||t["@@iterator"],typeof t=="function"?t:null)}var Ve=Object.assign,gf;function Ca(t){if(gf===void 0)try{throw Error()}catch(n){var e=n.stack.trim().match(/\n( *(at )?)/);gf=e&&e[1]||""}return`
`+gf+t}var yf=!1;function _f(t,e){if(!t||yf)return"";yf=!0;var n=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{if(e)if(e=function(){throw Error()},Object.defineProperty(e.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(e,[])}catch(c){var r=c}Reflect.construct(t,[],e)}else{try{e.call()}catch(c){r=c}t.call(e.prototype)}else{try{throw Error()}catch(c){r=c}t()}}catch(c){if(c&&r&&typeof c.stack=="string"){for(var i=c.stack.split(`
`),s=r.stack.split(`
`),o=i.length-1,a=s.length-1;1<=o&&0<=a&&i[o]!==s[a];)a--;for(;1<=o&&0<=a;o--,a--)if(i[o]!==s[a]){if(o!==1||a!==1)do if(o--,a--,0>a||i[o]!==s[a]){var l=`
`+i[o].replace(" at new "," at ");return t.displayName&&l.includes("<anonymous>")&&(l=l.replace("<anonymous>",t.displayName)),l}while(1<=o&&0<=a);break}}}finally{yf=!1,Error.prepareStackTrace=n}return(t=t?t.displayName||t.name:"")?Ca(t):""}function MR(t){switch(t.tag){case 5:return Ca(t.type);case 16:return Ca("Lazy");case 13:return Ca("Suspense");case 19:return Ca("SuspenseList");case 0:case 2:case 15:return t=_f(t.type,!1),t;case 11:return t=_f(t.type.render,!1),t;case 1:return t=_f(t.type,!0),t;default:return""}}function Sp(t){if(t==null)return null;if(typeof t=="function")return t.displayName||t.name||null;if(typeof t=="string")return t;switch(t){case $s:return"Fragment";case Ws:return"Portal";case wp:return"Profiler";case sg:return"StrictMode";case Ep:return"Suspense";case Tp:return"SuspenseList"}if(typeof t=="object")switch(t.$$typeof){case HT:return(t.displayName||"Context")+".Consumer";case $T:return(t._context.displayName||"Context")+".Provider";case og:var e=t.render;return t=t.displayName,t||(t=e.displayName||e.name||"",t=t!==""?"ForwardRef("+t+")":"ForwardRef"),t;case ag:return e=t.displayName||null,e!==null?e:Sp(t.type)||"Memo";case Kr:e=t._payload,t=t._init;try{return Sp(t(e))}catch{}}return null}function LR(t){var e=t.type;switch(t.tag){case 24:return"Cache";case 9:return(e.displayName||"Context")+".Consumer";case 10:return(e._context.displayName||"Context")+".Provider";case 18:return"DehydratedFragment";case 11:return t=e.render,t=t.displayName||t.name||"",e.displayName||(t!==""?"ForwardRef("+t+")":"ForwardRef");case 7:return"Fragment";case 5:return e;case 4:return"Portal";case 3:return"Root";case 6:return"Text";case 16:return Sp(e);case 8:return e===sg?"StrictMode":"Mode";case 22:return"Offscreen";case 12:return"Profiler";case 21:return"Scope";case 13:return"Suspense";case 19:return"SuspenseList";case 25:return"TracingMarker";case 1:case 0:case 17:case 2:case 14:case 15:if(typeof e=="function")return e.displayName||e.name||null;if(typeof e=="string")return e}return null}function Ei(t){switch(typeof t){case"boolean":case"number":case"string":case"undefined":return t;case"object":return t;default:return""}}function GT(t){var e=t.type;return(t=t.nodeName)&&t.toLowerCase()==="input"&&(e==="checkbox"||e==="radio")}function jR(t){var e=GT(t)?"checked":"value",n=Object.getOwnPropertyDescriptor(t.constructor.prototype,e),r=""+t[e];if(!t.hasOwnProperty(e)&&typeof n<"u"&&typeof n.get=="function"&&typeof n.set=="function"){var i=n.get,s=n.set;return Object.defineProperty(t,e,{configurable:!0,get:function(){return i.call(this)},set:function(o){r=""+o,s.call(this,o)}}),Object.defineProperty(t,e,{enumerable:n.enumerable}),{getValue:function(){return r},setValue:function(o){r=""+o},stopTracking:function(){t._valueTracker=null,delete t[e]}}}}function Lu(t){t._valueTracker||(t._valueTracker=jR(t))}function KT(t){if(!t)return!1;var e=t._valueTracker;if(!e)return!0;var n=e.getValue(),r="";return t&&(r=GT(t)?t.checked?"true":"false":t.value),t=r,t!==n?(e.setValue(t),!0):!1}function Mc(t){if(t=t||(typeof document<"u"?document:void 0),typeof t>"u")return null;try{return t.activeElement||t.body}catch{return t.body}}function Ip(t,e){var n=e.checked;return Ve({},e,{defaultChecked:void 0,defaultValue:void 0,value:void 0,checked:n??t._wrapperState.initialChecked})}function Uv(t,e){var n=e.defaultValue==null?"":e.defaultValue,r=e.checked!=null?e.checked:e.defaultChecked;n=Ei(e.value!=null?e.value:n),t._wrapperState={initialChecked:r,initialValue:n,controlled:e.type==="checkbox"||e.type==="radio"?e.checked!=null:e.value!=null}}function QT(t,e){e=e.checked,e!=null&&ig(t,"checked",e,!1)}function xp(t,e){QT(t,e);var n=Ei(e.value),r=e.type;if(n!=null)r==="number"?(n===0&&t.value===""||t.value!=n)&&(t.value=""+n):t.value!==""+n&&(t.value=""+n);else if(r==="submit"||r==="reset"){t.removeAttribute("value");return}e.hasOwnProperty("value")?Cp(t,e.type,n):e.hasOwnProperty("defaultValue")&&Cp(t,e.type,Ei(e.defaultValue)),e.checked==null&&e.defaultChecked!=null&&(t.defaultChecked=!!e.defaultChecked)}function Bv(t,e,n){if(e.hasOwnProperty("value")||e.hasOwnProperty("defaultValue")){var r=e.type;if(!(r!=="submit"&&r!=="reset"||e.value!==void 0&&e.value!==null))return;e=""+t._wrapperState.initialValue,n||e===t.value||(t.value=e),t.defaultValue=e}n=t.name,n!==""&&(t.name=""),t.defaultChecked=!!t._wrapperState.initialChecked,n!==""&&(t.name=n)}function Cp(t,e,n){(e!=="number"||Mc(t.ownerDocument)!==t)&&(n==null?t.defaultValue=""+t._wrapperState.initialValue:t.defaultValue!==""+n&&(t.defaultValue=""+n))}var ka=Array.isArray;function ro(t,e,n,r){if(t=t.options,e){e={};for(var i=0;i<n.length;i++)e["$"+n[i]]=!0;for(n=0;n<t.length;n++)i=e.hasOwnProperty("$"+t[n].value),t[n].selected!==i&&(t[n].selected=i),i&&r&&(t[n].defaultSelected=!0)}else{for(n=""+Ei(n),e=null,i=0;i<t.length;i++){if(t[i].value===n){t[i].selected=!0,r&&(t[i].defaultSelected=!0);return}e!==null||t[i].disabled||(e=t[i])}e!==null&&(e.selected=!0)}}function kp(t,e){if(e.dangerouslySetInnerHTML!=null)throw Error(U(91));return Ve({},e,{value:void 0,defaultValue:void 0,children:""+t._wrapperState.initialValue})}function zv(t,e){var n=e.value;if(n==null){if(n=e.children,e=e.defaultValue,n!=null){if(e!=null)throw Error(U(92));if(ka(n)){if(1<n.length)throw Error(U(93));n=n[0]}e=n}e==null&&(e=""),n=e}t._wrapperState={initialValue:Ei(n)}}function YT(t,e){var n=Ei(e.value),r=Ei(e.defaultValue);n!=null&&(n=""+n,n!==t.value&&(t.value=n),e.defaultValue==null&&t.defaultValue!==n&&(t.defaultValue=n)),r!=null&&(t.defaultValue=""+r)}function Wv(t){var e=t.textContent;e===t._wrapperState.initialValue&&e!==""&&e!==null&&(t.value=e)}function XT(t){switch(t){case"svg":return"http://www.w3.org/2000/svg";case"math":return"http://www.w3.org/1998/Math/MathML";default:return"http://www.w3.org/1999/xhtml"}}function Ap(t,e){return t==null||t==="http://www.w3.org/1999/xhtml"?XT(e):t==="http://www.w3.org/2000/svg"&&e==="foreignObject"?"http://www.w3.org/1999/xhtml":t}var ju,JT=function(t){return typeof MSApp<"u"&&MSApp.execUnsafeLocalFunction?function(e,n,r,i){MSApp.execUnsafeLocalFunction(function(){return t(e,n,r,i)})}:t}(function(t,e){if(t.namespaceURI!=="http://www.w3.org/2000/svg"||"innerHTML"in t)t.innerHTML=e;else{for(ju=ju||document.createElement("div"),ju.innerHTML="<svg>"+e.valueOf().toString()+"</svg>",e=ju.firstChild;t.firstChild;)t.removeChild(t.firstChild);for(;e.firstChild;)t.appendChild(e.firstChild)}});function nl(t,e){if(e){var n=t.firstChild;if(n&&n===t.lastChild&&n.nodeType===3){n.nodeValue=e;return}}t.textContent=e}var La={animationIterationCount:!0,aspectRatio:!0,borderImageOutset:!0,borderImageSlice:!0,borderImageWidth:!0,boxFlex:!0,boxFlexGroup:!0,boxOrdinalGroup:!0,columnCount:!0,columns:!0,flex:!0,flexGrow:!0,flexPositive:!0,flexShrink:!0,flexNegative:!0,flexOrder:!0,gridArea:!0,gridRow:!0,gridRowEnd:!0,gridRowSpan:!0,gridRowStart:!0,gridColumn:!0,gridColumnEnd:!0,gridColumnSpan:!0,gridColumnStart:!0,fontWeight:!0,lineClamp:!0,lineHeight:!0,opacity:!0,order:!0,orphans:!0,tabSize:!0,widows:!0,zIndex:!0,zoom:!0,fillOpacity:!0,floodOpacity:!0,stopOpacity:!0,strokeDasharray:!0,strokeDashoffset:!0,strokeMiterlimit:!0,strokeOpacity:!0,strokeWidth:!0},FR=["Webkit","ms","Moz","O"];Object.keys(La).forEach(function(t){FR.forEach(function(e){e=e+t.charAt(0).toUpperCase()+t.substring(1),La[e]=La[t]})});function ZT(t,e,n){return e==null||typeof e=="boolean"||e===""?"":n||typeof e!="number"||e===0||La.hasOwnProperty(t)&&La[t]?(""+e).trim():e+"px"}function eS(t,e){t=t.style;for(var n in e)if(e.hasOwnProperty(n)){var r=n.indexOf("--")===0,i=ZT(n,e[n],r);n==="float"&&(n="cssFloat"),r?t.setProperty(n,i):t[n]=i}}var VR=Ve({menuitem:!0},{area:!0,base:!0,br:!0,col:!0,embed:!0,hr:!0,img:!0,input:!0,keygen:!0,link:!0,meta:!0,param:!0,source:!0,track:!0,wbr:!0});function Rp(t,e){if(e){if(VR[t]&&(e.children!=null||e.dangerouslySetInnerHTML!=null))throw Error(U(137,t));if(e.dangerouslySetInnerHTML!=null){if(e.children!=null)throw Error(U(60));if(typeof e.dangerouslySetInnerHTML!="object"||!("__html"in e.dangerouslySetInnerHTML))throw Error(U(61))}if(e.style!=null&&typeof e.style!="object")throw Error(U(62))}}function bp(t,e){if(t.indexOf("-")===-1)return typeof e.is=="string";switch(t){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var Pp=null;function lg(t){return t=t.target||t.srcElement||window,t.correspondingUseElement&&(t=t.correspondingUseElement),t.nodeType===3?t.parentNode:t}var Np=null,io=null,so=null;function $v(t){if(t=ql(t)){if(typeof Np!="function")throw Error(U(280));var e=t.stateNode;e&&(e=qd(e),Np(t.stateNode,t.type,e))}}function tS(t){io?so?so.push(t):so=[t]:io=t}function nS(){if(io){var t=io,e=so;if(so=io=null,$v(t),e)for(t=0;t<e.length;t++)$v(e[t])}}function rS(t,e){return t(e)}function iS(){}var vf=!1;function sS(t,e,n){if(vf)return t(e,n);vf=!0;try{return rS(t,e,n)}finally{vf=!1,(io!==null||so!==null)&&(iS(),nS())}}function rl(t,e){var n=t.stateNode;if(n===null)return null;var r=qd(n);if(r===null)return null;n=r[e];e:switch(e){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(r=!r.disabled)||(t=t.type,r=!(t==="button"||t==="input"||t==="select"||t==="textarea")),t=!r;break e;default:t=!1}if(t)return null;if(n&&typeof n!="function")throw Error(U(231,e,typeof n));return n}var Dp=!1;if(Cr)try{var la={};Object.defineProperty(la,"passive",{get:function(){Dp=!0}}),window.addEventListener("test",la,la),window.removeEventListener("test",la,la)}catch{Dp=!1}function UR(t,e,n,r,i,s,o,a,l){var c=Array.prototype.slice.call(arguments,3);try{e.apply(n,c)}catch(h){this.onError(h)}}var ja=!1,Lc=null,jc=!1,Op=null,BR={onError:function(t){ja=!0,Lc=t}};function zR(t,e,n,r,i,s,o,a,l){ja=!1,Lc=null,UR.apply(BR,arguments)}function WR(t,e,n,r,i,s,o,a,l){if(zR.apply(this,arguments),ja){if(ja){var c=Lc;ja=!1,Lc=null}else throw Error(U(198));jc||(jc=!0,Op=c)}}function Ss(t){var e=t,n=t;if(t.alternate)for(;e.return;)e=e.return;else{t=e;do e=t,e.flags&4098&&(n=e.return),t=e.return;while(t)}return e.tag===3?n:null}function oS(t){if(t.tag===13){var e=t.memoizedState;if(e===null&&(t=t.alternate,t!==null&&(e=t.memoizedState)),e!==null)return e.dehydrated}return null}function Hv(t){if(Ss(t)!==t)throw Error(U(188))}function $R(t){var e=t.alternate;if(!e){if(e=Ss(t),e===null)throw Error(U(188));return e!==t?null:t}for(var n=t,r=e;;){var i=n.return;if(i===null)break;var s=i.alternate;if(s===null){if(r=i.return,r!==null){n=r;continue}break}if(i.child===s.child){for(s=i.child;s;){if(s===n)return Hv(i),t;if(s===r)return Hv(i),e;s=s.sibling}throw Error(U(188))}if(n.return!==r.return)n=i,r=s;else{for(var o=!1,a=i.child;a;){if(a===n){o=!0,n=i,r=s;break}if(a===r){o=!0,r=i,n=s;break}a=a.sibling}if(!o){for(a=s.child;a;){if(a===n){o=!0,n=s,r=i;break}if(a===r){o=!0,r=s,n=i;break}a=a.sibling}if(!o)throw Error(U(189))}}if(n.alternate!==r)throw Error(U(190))}if(n.tag!==3)throw Error(U(188));return n.stateNode.current===n?t:e}function aS(t){return t=$R(t),t!==null?lS(t):null}function lS(t){if(t.tag===5||t.tag===6)return t;for(t=t.child;t!==null;){var e=lS(t);if(e!==null)return e;t=t.sibling}return null}var uS=ln.unstable_scheduleCallback,qv=ln.unstable_cancelCallback,HR=ln.unstable_shouldYield,qR=ln.unstable_requestPaint,He=ln.unstable_now,GR=ln.unstable_getCurrentPriorityLevel,ug=ln.unstable_ImmediatePriority,cS=ln.unstable_UserBlockingPriority,Fc=ln.unstable_NormalPriority,KR=ln.unstable_LowPriority,dS=ln.unstable_IdlePriority,zd=null,Gn=null;function QR(t){if(Gn&&typeof Gn.onCommitFiberRoot=="function")try{Gn.onCommitFiberRoot(zd,t,void 0,(t.current.flags&128)===128)}catch{}}var Dn=Math.clz32?Math.clz32:JR,YR=Math.log,XR=Math.LN2;function JR(t){return t>>>=0,t===0?32:31-(YR(t)/XR|0)|0}var Fu=64,Vu=4194304;function Aa(t){switch(t&-t){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return t&4194240;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return t&130023424;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 1073741824;default:return t}}function Vc(t,e){var n=t.pendingLanes;if(n===0)return 0;var r=0,i=t.suspendedLanes,s=t.pingedLanes,o=n&268435455;if(o!==0){var a=o&~i;a!==0?r=Aa(a):(s&=o,s!==0&&(r=Aa(s)))}else o=n&~i,o!==0?r=Aa(o):s!==0&&(r=Aa(s));if(r===0)return 0;if(e!==0&&e!==r&&!(e&i)&&(i=r&-r,s=e&-e,i>=s||i===16&&(s&4194240)!==0))return e;if(r&4&&(r|=n&16),e=t.entangledLanes,e!==0)for(t=t.entanglements,e&=r;0<e;)n=31-Dn(e),i=1<<n,r|=t[n],e&=~i;return r}function ZR(t,e){switch(t){case 1:case 2:case 4:return e+250;case 8:case 16:case 32:case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return e+5e3;case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:return-1;case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function eb(t,e){for(var n=t.suspendedLanes,r=t.pingedLanes,i=t.expirationTimes,s=t.pendingLanes;0<s;){var o=31-Dn(s),a=1<<o,l=i[o];l===-1?(!(a&n)||a&r)&&(i[o]=ZR(a,e)):l<=e&&(t.expiredLanes|=a),s&=~a}}function Mp(t){return t=t.pendingLanes&-1073741825,t!==0?t:t&1073741824?1073741824:0}function hS(){var t=Fu;return Fu<<=1,!(Fu&4194240)&&(Fu=64),t}function wf(t){for(var e=[],n=0;31>n;n++)e.push(t);return e}function $l(t,e,n){t.pendingLanes|=e,e!==536870912&&(t.suspendedLanes=0,t.pingedLanes=0),t=t.eventTimes,e=31-Dn(e),t[e]=n}function tb(t,e){var n=t.pendingLanes&~e;t.pendingLanes=e,t.suspendedLanes=0,t.pingedLanes=0,t.expiredLanes&=e,t.mutableReadLanes&=e,t.entangledLanes&=e,e=t.entanglements;var r=t.eventTimes;for(t=t.expirationTimes;0<n;){var i=31-Dn(n),s=1<<i;e[i]=0,r[i]=-1,t[i]=-1,n&=~s}}function cg(t,e){var n=t.entangledLanes|=e;for(t=t.entanglements;n;){var r=31-Dn(n),i=1<<r;i&e|t[r]&e&&(t[r]|=e),n&=~i}}var ve=0;function fS(t){return t&=-t,1<t?4<t?t&268435455?16:536870912:4:1}var pS,dg,mS,gS,yS,Lp=!1,Uu=[],ui=null,ci=null,di=null,il=new Map,sl=new Map,Yr=[],nb="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(" ");function Gv(t,e){switch(t){case"focusin":case"focusout":ui=null;break;case"dragenter":case"dragleave":ci=null;break;case"mouseover":case"mouseout":di=null;break;case"pointerover":case"pointerout":il.delete(e.pointerId);break;case"gotpointercapture":case"lostpointercapture":sl.delete(e.pointerId)}}function ua(t,e,n,r,i,s){return t===null||t.nativeEvent!==s?(t={blockedOn:e,domEventName:n,eventSystemFlags:r,nativeEvent:s,targetContainers:[i]},e!==null&&(e=ql(e),e!==null&&dg(e)),t):(t.eventSystemFlags|=r,e=t.targetContainers,i!==null&&e.indexOf(i)===-1&&e.push(i),t)}function rb(t,e,n,r,i){switch(e){case"focusin":return ui=ua(ui,t,e,n,r,i),!0;case"dragenter":return ci=ua(ci,t,e,n,r,i),!0;case"mouseover":return di=ua(di,t,e,n,r,i),!0;case"pointerover":var s=i.pointerId;return il.set(s,ua(il.get(s)||null,t,e,n,r,i)),!0;case"gotpointercapture":return s=i.pointerId,sl.set(s,ua(sl.get(s)||null,t,e,n,r,i)),!0}return!1}function _S(t){var e=Gi(t.target);if(e!==null){var n=Ss(e);if(n!==null){if(e=n.tag,e===13){if(e=oS(n),e!==null){t.blockedOn=e,yS(t.priority,function(){mS(n)});return}}else if(e===3&&n.stateNode.current.memoizedState.isDehydrated){t.blockedOn=n.tag===3?n.stateNode.containerInfo:null;return}}}t.blockedOn=null}function pc(t){if(t.blockedOn!==null)return!1;for(var e=t.targetContainers;0<e.length;){var n=jp(t.domEventName,t.eventSystemFlags,e[0],t.nativeEvent);if(n===null){n=t.nativeEvent;var r=new n.constructor(n.type,n);Pp=r,n.target.dispatchEvent(r),Pp=null}else return e=ql(n),e!==null&&dg(e),t.blockedOn=n,!1;e.shift()}return!0}function Kv(t,e,n){pc(t)&&n.delete(e)}function ib(){Lp=!1,ui!==null&&pc(ui)&&(ui=null),ci!==null&&pc(ci)&&(ci=null),di!==null&&pc(di)&&(di=null),il.forEach(Kv),sl.forEach(Kv)}function ca(t,e){t.blockedOn===e&&(t.blockedOn=null,Lp||(Lp=!0,ln.unstable_scheduleCallback(ln.unstable_NormalPriority,ib)))}function ol(t){function e(i){return ca(i,t)}if(0<Uu.length){ca(Uu[0],t);for(var n=1;n<Uu.length;n++){var r=Uu[n];r.blockedOn===t&&(r.blockedOn=null)}}for(ui!==null&&ca(ui,t),ci!==null&&ca(ci,t),di!==null&&ca(di,t),il.forEach(e),sl.forEach(e),n=0;n<Yr.length;n++)r=Yr[n],r.blockedOn===t&&(r.blockedOn=null);for(;0<Yr.length&&(n=Yr[0],n.blockedOn===null);)_S(n),n.blockedOn===null&&Yr.shift()}var oo=jr.ReactCurrentBatchConfig,Uc=!0;function sb(t,e,n,r){var i=ve,s=oo.transition;oo.transition=null;try{ve=1,hg(t,e,n,r)}finally{ve=i,oo.transition=s}}function ob(t,e,n,r){var i=ve,s=oo.transition;oo.transition=null;try{ve=4,hg(t,e,n,r)}finally{ve=i,oo.transition=s}}function hg(t,e,n,r){if(Uc){var i=jp(t,e,n,r);if(i===null)bf(t,e,r,Bc,n),Gv(t,r);else if(rb(i,t,e,n,r))r.stopPropagation();else if(Gv(t,r),e&4&&-1<nb.indexOf(t)){for(;i!==null;){var s=ql(i);if(s!==null&&pS(s),s=jp(t,e,n,r),s===null&&bf(t,e,r,Bc,n),s===i)break;i=s}i!==null&&r.stopPropagation()}else bf(t,e,r,null,n)}}var Bc=null;function jp(t,e,n,r){if(Bc=null,t=lg(r),t=Gi(t),t!==null)if(e=Ss(t),e===null)t=null;else if(n=e.tag,n===13){if(t=oS(e),t!==null)return t;t=null}else if(n===3){if(e.stateNode.current.memoizedState.isDehydrated)return e.tag===3?e.stateNode.containerInfo:null;t=null}else e!==t&&(t=null);return Bc=t,null}function vS(t){switch(t){case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"resize":case"seeked":case"submit":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 1;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"scroll":case"toggle":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 4;case"message":switch(GR()){case ug:return 1;case cS:return 4;case Fc:case KR:return 16;case dS:return 536870912;default:return 16}default:return 16}}var ri=null,fg=null,mc=null;function wS(){if(mc)return mc;var t,e=fg,n=e.length,r,i="value"in ri?ri.value:ri.textContent,s=i.length;for(t=0;t<n&&e[t]===i[t];t++);var o=n-t;for(r=1;r<=o&&e[n-r]===i[s-r];r++);return mc=i.slice(t,1<r?1-r:void 0)}function gc(t){var e=t.keyCode;return"charCode"in t?(t=t.charCode,t===0&&e===13&&(t=13)):t=e,t===10&&(t=13),32<=t||t===13?t:0}function Bu(){return!0}function Qv(){return!1}function cn(t){function e(n,r,i,s,o){this._reactName=n,this._targetInst=i,this.type=r,this.nativeEvent=s,this.target=o,this.currentTarget=null;for(var a in t)t.hasOwnProperty(a)&&(n=t[a],this[a]=n?n(s):s[a]);return this.isDefaultPrevented=(s.defaultPrevented!=null?s.defaultPrevented:s.returnValue===!1)?Bu:Qv,this.isPropagationStopped=Qv,this}return Ve(e.prototype,{preventDefault:function(){this.defaultPrevented=!0;var n=this.nativeEvent;n&&(n.preventDefault?n.preventDefault():typeof n.returnValue!="unknown"&&(n.returnValue=!1),this.isDefaultPrevented=Bu)},stopPropagation:function(){var n=this.nativeEvent;n&&(n.stopPropagation?n.stopPropagation():typeof n.cancelBubble!="unknown"&&(n.cancelBubble=!0),this.isPropagationStopped=Bu)},persist:function(){},isPersistent:Bu}),e}var Mo={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(t){return t.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},pg=cn(Mo),Hl=Ve({},Mo,{view:0,detail:0}),ab=cn(Hl),Ef,Tf,da,Wd=Ve({},Hl,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:mg,button:0,buttons:0,relatedTarget:function(t){return t.relatedTarget===void 0?t.fromElement===t.srcElement?t.toElement:t.fromElement:t.relatedTarget},movementX:function(t){return"movementX"in t?t.movementX:(t!==da&&(da&&t.type==="mousemove"?(Ef=t.screenX-da.screenX,Tf=t.screenY-da.screenY):Tf=Ef=0,da=t),Ef)},movementY:function(t){return"movementY"in t?t.movementY:Tf}}),Yv=cn(Wd),lb=Ve({},Wd,{dataTransfer:0}),ub=cn(lb),cb=Ve({},Hl,{relatedTarget:0}),Sf=cn(cb),db=Ve({},Mo,{animationName:0,elapsedTime:0,pseudoElement:0}),hb=cn(db),fb=Ve({},Mo,{clipboardData:function(t){return"clipboardData"in t?t.clipboardData:window.clipboardData}}),pb=cn(fb),mb=Ve({},Mo,{data:0}),Xv=cn(mb),gb={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},yb={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},_b={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function vb(t){var e=this.nativeEvent;return e.getModifierState?e.getModifierState(t):(t=_b[t])?!!e[t]:!1}function mg(){return vb}var wb=Ve({},Hl,{key:function(t){if(t.key){var e=gb[t.key]||t.key;if(e!=="Unidentified")return e}return t.type==="keypress"?(t=gc(t),t===13?"Enter":String.fromCharCode(t)):t.type==="keydown"||t.type==="keyup"?yb[t.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:mg,charCode:function(t){return t.type==="keypress"?gc(t):0},keyCode:function(t){return t.type==="keydown"||t.type==="keyup"?t.keyCode:0},which:function(t){return t.type==="keypress"?gc(t):t.type==="keydown"||t.type==="keyup"?t.keyCode:0}}),Eb=cn(wb),Tb=Ve({},Wd,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),Jv=cn(Tb),Sb=Ve({},Hl,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:mg}),Ib=cn(Sb),xb=Ve({},Mo,{propertyName:0,elapsedTime:0,pseudoElement:0}),Cb=cn(xb),kb=Ve({},Wd,{deltaX:function(t){return"deltaX"in t?t.deltaX:"wheelDeltaX"in t?-t.wheelDeltaX:0},deltaY:function(t){return"deltaY"in t?t.deltaY:"wheelDeltaY"in t?-t.wheelDeltaY:"wheelDelta"in t?-t.wheelDelta:0},deltaZ:0,deltaMode:0}),Ab=cn(kb),Rb=[9,13,27,32],gg=Cr&&"CompositionEvent"in window,Fa=null;Cr&&"documentMode"in document&&(Fa=document.documentMode);var bb=Cr&&"TextEvent"in window&&!Fa,ES=Cr&&(!gg||Fa&&8<Fa&&11>=Fa),Zv=" ",ew=!1;function TS(t,e){switch(t){case"keyup":return Rb.indexOf(e.keyCode)!==-1;case"keydown":return e.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function SS(t){return t=t.detail,typeof t=="object"&&"data"in t?t.data:null}var Hs=!1;function Pb(t,e){switch(t){case"compositionend":return SS(e);case"keypress":return e.which!==32?null:(ew=!0,Zv);case"textInput":return t=e.data,t===Zv&&ew?null:t;default:return null}}function Nb(t,e){if(Hs)return t==="compositionend"||!gg&&TS(t,e)?(t=wS(),mc=fg=ri=null,Hs=!1,t):null;switch(t){case"paste":return null;case"keypress":if(!(e.ctrlKey||e.altKey||e.metaKey)||e.ctrlKey&&e.altKey){if(e.char&&1<e.char.length)return e.char;if(e.which)return String.fromCharCode(e.which)}return null;case"compositionend":return ES&&e.locale!=="ko"?null:e.data;default:return null}}var Db={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function tw(t){var e=t&&t.nodeName&&t.nodeName.toLowerCase();return e==="input"?!!Db[t.type]:e==="textarea"}function IS(t,e,n,r){tS(r),e=zc(e,"onChange"),0<e.length&&(n=new pg("onChange","change",null,n,r),t.push({event:n,listeners:e}))}var Va=null,al=null;function Ob(t){MS(t,0)}function $d(t){var e=Ks(t);if(KT(e))return t}function Mb(t,e){if(t==="change")return e}var xS=!1;if(Cr){var If;if(Cr){var xf="oninput"in document;if(!xf){var nw=document.createElement("div");nw.setAttribute("oninput","return;"),xf=typeof nw.oninput=="function"}If=xf}else If=!1;xS=If&&(!document.documentMode||9<document.documentMode)}function rw(){Va&&(Va.detachEvent("onpropertychange",CS),al=Va=null)}function CS(t){if(t.propertyName==="value"&&$d(al)){var e=[];IS(e,al,t,lg(t)),sS(Ob,e)}}function Lb(t,e,n){t==="focusin"?(rw(),Va=e,al=n,Va.attachEvent("onpropertychange",CS)):t==="focusout"&&rw()}function jb(t){if(t==="selectionchange"||t==="keyup"||t==="keydown")return $d(al)}function Fb(t,e){if(t==="click")return $d(e)}function Vb(t,e){if(t==="input"||t==="change")return $d(e)}function Ub(t,e){return t===e&&(t!==0||1/t===1/e)||t!==t&&e!==e}var jn=typeof Object.is=="function"?Object.is:Ub;function ll(t,e){if(jn(t,e))return!0;if(typeof t!="object"||t===null||typeof e!="object"||e===null)return!1;var n=Object.keys(t),r=Object.keys(e);if(n.length!==r.length)return!1;for(r=0;r<n.length;r++){var i=n[r];if(!vp.call(e,i)||!jn(t[i],e[i]))return!1}return!0}function iw(t){for(;t&&t.firstChild;)t=t.firstChild;return t}function sw(t,e){var n=iw(t);t=0;for(var r;n;){if(n.nodeType===3){if(r=t+n.textContent.length,t<=e&&r>=e)return{node:n,offset:e-t};t=r}e:{for(;n;){if(n.nextSibling){n=n.nextSibling;break e}n=n.parentNode}n=void 0}n=iw(n)}}function kS(t,e){return t&&e?t===e?!0:t&&t.nodeType===3?!1:e&&e.nodeType===3?kS(t,e.parentNode):"contains"in t?t.contains(e):t.compareDocumentPosition?!!(t.compareDocumentPosition(e)&16):!1:!1}function AS(){for(var t=window,e=Mc();e instanceof t.HTMLIFrameElement;){try{var n=typeof e.contentWindow.location.href=="string"}catch{n=!1}if(n)t=e.contentWindow;else break;e=Mc(t.document)}return e}function yg(t){var e=t&&t.nodeName&&t.nodeName.toLowerCase();return e&&(e==="input"&&(t.type==="text"||t.type==="search"||t.type==="tel"||t.type==="url"||t.type==="password")||e==="textarea"||t.contentEditable==="true")}function Bb(t){var e=AS(),n=t.focusedElem,r=t.selectionRange;if(e!==n&&n&&n.ownerDocument&&kS(n.ownerDocument.documentElement,n)){if(r!==null&&yg(n)){if(e=r.start,t=r.end,t===void 0&&(t=e),"selectionStart"in n)n.selectionStart=e,n.selectionEnd=Math.min(t,n.value.length);else if(t=(e=n.ownerDocument||document)&&e.defaultView||window,t.getSelection){t=t.getSelection();var i=n.textContent.length,s=Math.min(r.start,i);r=r.end===void 0?s:Math.min(r.end,i),!t.extend&&s>r&&(i=r,r=s,s=i),i=sw(n,s);var o=sw(n,r);i&&o&&(t.rangeCount!==1||t.anchorNode!==i.node||t.anchorOffset!==i.offset||t.focusNode!==o.node||t.focusOffset!==o.offset)&&(e=e.createRange(),e.setStart(i.node,i.offset),t.removeAllRanges(),s>r?(t.addRange(e),t.extend(o.node,o.offset)):(e.setEnd(o.node,o.offset),t.addRange(e)))}}for(e=[],t=n;t=t.parentNode;)t.nodeType===1&&e.push({element:t,left:t.scrollLeft,top:t.scrollTop});for(typeof n.focus=="function"&&n.focus(),n=0;n<e.length;n++)t=e[n],t.element.scrollLeft=t.left,t.element.scrollTop=t.top}}var zb=Cr&&"documentMode"in document&&11>=document.documentMode,qs=null,Fp=null,Ua=null,Vp=!1;function ow(t,e,n){var r=n.window===n?n.document:n.nodeType===9?n:n.ownerDocument;Vp||qs==null||qs!==Mc(r)||(r=qs,"selectionStart"in r&&yg(r)?r={start:r.selectionStart,end:r.selectionEnd}:(r=(r.ownerDocument&&r.ownerDocument.defaultView||window).getSelection(),r={anchorNode:r.anchorNode,anchorOffset:r.anchorOffset,focusNode:r.focusNode,focusOffset:r.focusOffset}),Ua&&ll(Ua,r)||(Ua=r,r=zc(Fp,"onSelect"),0<r.length&&(e=new pg("onSelect","select",null,e,n),t.push({event:e,listeners:r}),e.target=qs)))}function zu(t,e){var n={};return n[t.toLowerCase()]=e.toLowerCase(),n["Webkit"+t]="webkit"+e,n["Moz"+t]="moz"+e,n}var Gs={animationend:zu("Animation","AnimationEnd"),animationiteration:zu("Animation","AnimationIteration"),animationstart:zu("Animation","AnimationStart"),transitionend:zu("Transition","TransitionEnd")},Cf={},RS={};Cr&&(RS=document.createElement("div").style,"AnimationEvent"in window||(delete Gs.animationend.animation,delete Gs.animationiteration.animation,delete Gs.animationstart.animation),"TransitionEvent"in window||delete Gs.transitionend.transition);function Hd(t){if(Cf[t])return Cf[t];if(!Gs[t])return t;var e=Gs[t],n;for(n in e)if(e.hasOwnProperty(n)&&n in RS)return Cf[t]=e[n];return t}var bS=Hd("animationend"),PS=Hd("animationiteration"),NS=Hd("animationstart"),DS=Hd("transitionend"),OS=new Map,aw="abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");function bi(t,e){OS.set(t,e),Ts(e,[t])}for(var kf=0;kf<aw.length;kf++){var Af=aw[kf],Wb=Af.toLowerCase(),$b=Af[0].toUpperCase()+Af.slice(1);bi(Wb,"on"+$b)}bi(bS,"onAnimationEnd");bi(PS,"onAnimationIteration");bi(NS,"onAnimationStart");bi("dblclick","onDoubleClick");bi("focusin","onFocus");bi("focusout","onBlur");bi(DS,"onTransitionEnd");go("onMouseEnter",["mouseout","mouseover"]);go("onMouseLeave",["mouseout","mouseover"]);go("onPointerEnter",["pointerout","pointerover"]);go("onPointerLeave",["pointerout","pointerover"]);Ts("onChange","change click focusin focusout input keydown keyup selectionchange".split(" "));Ts("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));Ts("onBeforeInput",["compositionend","keypress","textInput","paste"]);Ts("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" "));Ts("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" "));Ts("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var Ra="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),Hb=new Set("cancel close invalid load scroll toggle".split(" ").concat(Ra));function lw(t,e,n){var r=t.type||"unknown-event";t.currentTarget=n,WR(r,e,void 0,t),t.currentTarget=null}function MS(t,e){e=(e&4)!==0;for(var n=0;n<t.length;n++){var r=t[n],i=r.event;r=r.listeners;e:{var s=void 0;if(e)for(var o=r.length-1;0<=o;o--){var a=r[o],l=a.instance,c=a.currentTarget;if(a=a.listener,l!==s&&i.isPropagationStopped())break e;lw(i,a,c),s=l}else for(o=0;o<r.length;o++){if(a=r[o],l=a.instance,c=a.currentTarget,a=a.listener,l!==s&&i.isPropagationStopped())break e;lw(i,a,c),s=l}}}if(jc)throw t=Op,jc=!1,Op=null,t}function Ae(t,e){var n=e[$p];n===void 0&&(n=e[$p]=new Set);var r=t+"__bubble";n.has(r)||(LS(e,t,2,!1),n.add(r))}function Rf(t,e,n){var r=0;e&&(r|=4),LS(n,t,r,e)}var Wu="_reactListening"+Math.random().toString(36).slice(2);function ul(t){if(!t[Wu]){t[Wu]=!0,WT.forEach(function(n){n!=="selectionchange"&&(Hb.has(n)||Rf(n,!1,t),Rf(n,!0,t))});var e=t.nodeType===9?t:t.ownerDocument;e===null||e[Wu]||(e[Wu]=!0,Rf("selectionchange",!1,e))}}function LS(t,e,n,r){switch(vS(e)){case 1:var i=sb;break;case 4:i=ob;break;default:i=hg}n=i.bind(null,e,n,t),i=void 0,!Dp||e!=="touchstart"&&e!=="touchmove"&&e!=="wheel"||(i=!0),r?i!==void 0?t.addEventListener(e,n,{capture:!0,passive:i}):t.addEventListener(e,n,!0):i!==void 0?t.addEventListener(e,n,{passive:i}):t.addEventListener(e,n,!1)}function bf(t,e,n,r,i){var s=r;if(!(e&1)&&!(e&2)&&r!==null)e:for(;;){if(r===null)return;var o=r.tag;if(o===3||o===4){var a=r.stateNode.containerInfo;if(a===i||a.nodeType===8&&a.parentNode===i)break;if(o===4)for(o=r.return;o!==null;){var l=o.tag;if((l===3||l===4)&&(l=o.stateNode.containerInfo,l===i||l.nodeType===8&&l.parentNode===i))return;o=o.return}for(;a!==null;){if(o=Gi(a),o===null)return;if(l=o.tag,l===5||l===6){r=s=o;continue e}a=a.parentNode}}r=r.return}sS(function(){var c=s,h=lg(n),f=[];e:{var m=OS.get(t);if(m!==void 0){var y=pg,T=t;switch(t){case"keypress":if(gc(n)===0)break e;case"keydown":case"keyup":y=Eb;break;case"focusin":T="focus",y=Sf;break;case"focusout":T="blur",y=Sf;break;case"beforeblur":case"afterblur":y=Sf;break;case"click":if(n.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":y=Yv;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":y=ub;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":y=Ib;break;case bS:case PS:case NS:y=hb;break;case DS:y=Cb;break;case"scroll":y=ab;break;case"wheel":y=Ab;break;case"copy":case"cut":case"paste":y=pb;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":y=Jv}var A=(e&4)!==0,b=!A&&t==="scroll",C=A?m!==null?m+"Capture":null:m;A=[];for(var S=c,k;S!==null;){k=S;var M=k.stateNode;if(k.tag===5&&M!==null&&(k=M,C!==null&&(M=rl(S,C),M!=null&&A.push(cl(S,M,k)))),b)break;S=S.return}0<A.length&&(m=new y(m,T,null,n,h),f.push({event:m,listeners:A}))}}if(!(e&7)){e:{if(m=t==="mouseover"||t==="pointerover",y=t==="mouseout"||t==="pointerout",m&&n!==Pp&&(T=n.relatedTarget||n.fromElement)&&(Gi(T)||T[kr]))break e;if((y||m)&&(m=h.window===h?h:(m=h.ownerDocument)?m.defaultView||m.parentWindow:window,y?(T=n.relatedTarget||n.toElement,y=c,T=T?Gi(T):null,T!==null&&(b=Ss(T),T!==b||T.tag!==5&&T.tag!==6)&&(T=null)):(y=null,T=c),y!==T)){if(A=Yv,M="onMouseLeave",C="onMouseEnter",S="mouse",(t==="pointerout"||t==="pointerover")&&(A=Jv,M="onPointerLeave",C="onPointerEnter",S="pointer"),b=y==null?m:Ks(y),k=T==null?m:Ks(T),m=new A(M,S+"leave",y,n,h),m.target=b,m.relatedTarget=k,M=null,Gi(h)===c&&(A=new A(C,S+"enter",T,n,h),A.target=k,A.relatedTarget=b,M=A),b=M,y&&T)t:{for(A=y,C=T,S=0,k=A;k;k=Ms(k))S++;for(k=0,M=C;M;M=Ms(M))k++;for(;0<S-k;)A=Ms(A),S--;for(;0<k-S;)C=Ms(C),k--;for(;S--;){if(A===C||C!==null&&A===C.alternate)break t;A=Ms(A),C=Ms(C)}A=null}else A=null;y!==null&&uw(f,m,y,A,!1),T!==null&&b!==null&&uw(f,b,T,A,!0)}}e:{if(m=c?Ks(c):window,y=m.nodeName&&m.nodeName.toLowerCase(),y==="select"||y==="input"&&m.type==="file")var N=Mb;else if(tw(m))if(xS)N=Vb;else{N=jb;var L=Lb}else(y=m.nodeName)&&y.toLowerCase()==="input"&&(m.type==="checkbox"||m.type==="radio")&&(N=Fb);if(N&&(N=N(t,c))){IS(f,N,n,h);break e}L&&L(t,m,c),t==="focusout"&&(L=m._wrapperState)&&L.controlled&&m.type==="number"&&Cp(m,"number",m.value)}switch(L=c?Ks(c):window,t){case"focusin":(tw(L)||L.contentEditable==="true")&&(qs=L,Fp=c,Ua=null);break;case"focusout":Ua=Fp=qs=null;break;case"mousedown":Vp=!0;break;case"contextmenu":case"mouseup":case"dragend":Vp=!1,ow(f,n,h);break;case"selectionchange":if(zb)break;case"keydown":case"keyup":ow(f,n,h)}var E;if(gg)e:{switch(t){case"compositionstart":var _="onCompositionStart";break e;case"compositionend":_="onCompositionEnd";break e;case"compositionupdate":_="onCompositionUpdate";break e}_=void 0}else Hs?TS(t,n)&&(_="onCompositionEnd"):t==="keydown"&&n.keyCode===229&&(_="onCompositionStart");_&&(ES&&n.locale!=="ko"&&(Hs||_!=="onCompositionStart"?_==="onCompositionEnd"&&Hs&&(E=wS()):(ri=h,fg="value"in ri?ri.value:ri.textContent,Hs=!0)),L=zc(c,_),0<L.length&&(_=new Xv(_,t,null,n,h),f.push({event:_,listeners:L}),E?_.data=E:(E=SS(n),E!==null&&(_.data=E)))),(E=bb?Pb(t,n):Nb(t,n))&&(c=zc(c,"onBeforeInput"),0<c.length&&(h=new Xv("onBeforeInput","beforeinput",null,n,h),f.push({event:h,listeners:c}),h.data=E))}MS(f,e)})}function cl(t,e,n){return{instance:t,listener:e,currentTarget:n}}function zc(t,e){for(var n=e+"Capture",r=[];t!==null;){var i=t,s=i.stateNode;i.tag===5&&s!==null&&(i=s,s=rl(t,n),s!=null&&r.unshift(cl(t,s,i)),s=rl(t,e),s!=null&&r.push(cl(t,s,i))),t=t.return}return r}function Ms(t){if(t===null)return null;do t=t.return;while(t&&t.tag!==5);return t||null}function uw(t,e,n,r,i){for(var s=e._reactName,o=[];n!==null&&n!==r;){var a=n,l=a.alternate,c=a.stateNode;if(l!==null&&l===r)break;a.tag===5&&c!==null&&(a=c,i?(l=rl(n,s),l!=null&&o.unshift(cl(n,l,a))):i||(l=rl(n,s),l!=null&&o.push(cl(n,l,a)))),n=n.return}o.length!==0&&t.push({event:e,listeners:o})}var qb=/\r\n?/g,Gb=/\u0000|\uFFFD/g;function cw(t){return(typeof t=="string"?t:""+t).replace(qb,`
`).replace(Gb,"")}function $u(t,e,n){if(e=cw(e),cw(t)!==e&&n)throw Error(U(425))}function Wc(){}var Up=null,Bp=null;function zp(t,e){return t==="textarea"||t==="noscript"||typeof e.children=="string"||typeof e.children=="number"||typeof e.dangerouslySetInnerHTML=="object"&&e.dangerouslySetInnerHTML!==null&&e.dangerouslySetInnerHTML.__html!=null}var Wp=typeof setTimeout=="function"?setTimeout:void 0,Kb=typeof clearTimeout=="function"?clearTimeout:void 0,dw=typeof Promise=="function"?Promise:void 0,Qb=typeof queueMicrotask=="function"?queueMicrotask:typeof dw<"u"?function(t){return dw.resolve(null).then(t).catch(Yb)}:Wp;function Yb(t){setTimeout(function(){throw t})}function Pf(t,e){var n=e,r=0;do{var i=n.nextSibling;if(t.removeChild(n),i&&i.nodeType===8)if(n=i.data,n==="/$"){if(r===0){t.removeChild(i),ol(e);return}r--}else n!=="$"&&n!=="$?"&&n!=="$!"||r++;n=i}while(n);ol(e)}function hi(t){for(;t!=null;t=t.nextSibling){var e=t.nodeType;if(e===1||e===3)break;if(e===8){if(e=t.data,e==="$"||e==="$!"||e==="$?")break;if(e==="/$")return null}}return t}function hw(t){t=t.previousSibling;for(var e=0;t;){if(t.nodeType===8){var n=t.data;if(n==="$"||n==="$!"||n==="$?"){if(e===0)return t;e--}else n==="/$"&&e++}t=t.previousSibling}return null}var Lo=Math.random().toString(36).slice(2),Hn="__reactFiber$"+Lo,dl="__reactProps$"+Lo,kr="__reactContainer$"+Lo,$p="__reactEvents$"+Lo,Xb="__reactListeners$"+Lo,Jb="__reactHandles$"+Lo;function Gi(t){var e=t[Hn];if(e)return e;for(var n=t.parentNode;n;){if(e=n[kr]||n[Hn]){if(n=e.alternate,e.child!==null||n!==null&&n.child!==null)for(t=hw(t);t!==null;){if(n=t[Hn])return n;t=hw(t)}return e}t=n,n=t.parentNode}return null}function ql(t){return t=t[Hn]||t[kr],!t||t.tag!==5&&t.tag!==6&&t.tag!==13&&t.tag!==3?null:t}function Ks(t){if(t.tag===5||t.tag===6)return t.stateNode;throw Error(U(33))}function qd(t){return t[dl]||null}var Hp=[],Qs=-1;function Pi(t){return{current:t}}function Pe(t){0>Qs||(t.current=Hp[Qs],Hp[Qs]=null,Qs--)}function Ie(t,e){Qs++,Hp[Qs]=t.current,t.current=e}var Ti={},Pt=Pi(Ti),Kt=Pi(!1),os=Ti;function yo(t,e){var n=t.type.contextTypes;if(!n)return Ti;var r=t.stateNode;if(r&&r.__reactInternalMemoizedUnmaskedChildContext===e)return r.__reactInternalMemoizedMaskedChildContext;var i={},s;for(s in n)i[s]=e[s];return r&&(t=t.stateNode,t.__reactInternalMemoizedUnmaskedChildContext=e,t.__reactInternalMemoizedMaskedChildContext=i),i}function Qt(t){return t=t.childContextTypes,t!=null}function $c(){Pe(Kt),Pe(Pt)}function fw(t,e,n){if(Pt.current!==Ti)throw Error(U(168));Ie(Pt,e),Ie(Kt,n)}function jS(t,e,n){var r=t.stateNode;if(e=e.childContextTypes,typeof r.getChildContext!="function")return n;r=r.getChildContext();for(var i in r)if(!(i in e))throw Error(U(108,LR(t)||"Unknown",i));return Ve({},n,r)}function Hc(t){return t=(t=t.stateNode)&&t.__reactInternalMemoizedMergedChildContext||Ti,os=Pt.current,Ie(Pt,t),Ie(Kt,Kt.current),!0}function pw(t,e,n){var r=t.stateNode;if(!r)throw Error(U(169));n?(t=jS(t,e,os),r.__reactInternalMemoizedMergedChildContext=t,Pe(Kt),Pe(Pt),Ie(Pt,t)):Pe(Kt),Ie(Kt,n)}var pr=null,Gd=!1,Nf=!1;function FS(t){pr===null?pr=[t]:pr.push(t)}function Zb(t){Gd=!0,FS(t)}function Ni(){if(!Nf&&pr!==null){Nf=!0;var t=0,e=ve;try{var n=pr;for(ve=1;t<n.length;t++){var r=n[t];do r=r(!0);while(r!==null)}pr=null,Gd=!1}catch(i){throw pr!==null&&(pr=pr.slice(t+1)),uS(ug,Ni),i}finally{ve=e,Nf=!1}}return null}var Ys=[],Xs=0,qc=null,Gc=0,fn=[],pn=0,as=null,mr=1,gr="";function zi(t,e){Ys[Xs++]=Gc,Ys[Xs++]=qc,qc=t,Gc=e}function VS(t,e,n){fn[pn++]=mr,fn[pn++]=gr,fn[pn++]=as,as=t;var r=mr;t=gr;var i=32-Dn(r)-1;r&=~(1<<i),n+=1;var s=32-Dn(e)+i;if(30<s){var o=i-i%5;s=(r&(1<<o)-1).toString(32),r>>=o,i-=o,mr=1<<32-Dn(e)+i|n<<i|r,gr=s+t}else mr=1<<s|n<<i|r,gr=t}function _g(t){t.return!==null&&(zi(t,1),VS(t,1,0))}function vg(t){for(;t===qc;)qc=Ys[--Xs],Ys[Xs]=null,Gc=Ys[--Xs],Ys[Xs]=null;for(;t===as;)as=fn[--pn],fn[pn]=null,gr=fn[--pn],fn[pn]=null,mr=fn[--pn],fn[pn]=null}var on=null,rn=null,De=!1,Rn=null;function US(t,e){var n=yn(5,null,null,0);n.elementType="DELETED",n.stateNode=e,n.return=t,e=t.deletions,e===null?(t.deletions=[n],t.flags|=16):e.push(n)}function mw(t,e){switch(t.tag){case 5:var n=t.type;return e=e.nodeType!==1||n.toLowerCase()!==e.nodeName.toLowerCase()?null:e,e!==null?(t.stateNode=e,on=t,rn=hi(e.firstChild),!0):!1;case 6:return e=t.pendingProps===""||e.nodeType!==3?null:e,e!==null?(t.stateNode=e,on=t,rn=null,!0):!1;case 13:return e=e.nodeType!==8?null:e,e!==null?(n=as!==null?{id:mr,overflow:gr}:null,t.memoizedState={dehydrated:e,treeContext:n,retryLane:1073741824},n=yn(18,null,null,0),n.stateNode=e,n.return=t,t.child=n,on=t,rn=null,!0):!1;default:return!1}}function qp(t){return(t.mode&1)!==0&&(t.flags&128)===0}function Gp(t){if(De){var e=rn;if(e){var n=e;if(!mw(t,e)){if(qp(t))throw Error(U(418));e=hi(n.nextSibling);var r=on;e&&mw(t,e)?US(r,n):(t.flags=t.flags&-4097|2,De=!1,on=t)}}else{if(qp(t))throw Error(U(418));t.flags=t.flags&-4097|2,De=!1,on=t}}}function gw(t){for(t=t.return;t!==null&&t.tag!==5&&t.tag!==3&&t.tag!==13;)t=t.return;on=t}function Hu(t){if(t!==on)return!1;if(!De)return gw(t),De=!0,!1;var e;if((e=t.tag!==3)&&!(e=t.tag!==5)&&(e=t.type,e=e!=="head"&&e!=="body"&&!zp(t.type,t.memoizedProps)),e&&(e=rn)){if(qp(t))throw BS(),Error(U(418));for(;e;)US(t,e),e=hi(e.nextSibling)}if(gw(t),t.tag===13){if(t=t.memoizedState,t=t!==null?t.dehydrated:null,!t)throw Error(U(317));e:{for(t=t.nextSibling,e=0;t;){if(t.nodeType===8){var n=t.data;if(n==="/$"){if(e===0){rn=hi(t.nextSibling);break e}e--}else n!=="$"&&n!=="$!"&&n!=="$?"||e++}t=t.nextSibling}rn=null}}else rn=on?hi(t.stateNode.nextSibling):null;return!0}function BS(){for(var t=rn;t;)t=hi(t.nextSibling)}function _o(){rn=on=null,De=!1}function wg(t){Rn===null?Rn=[t]:Rn.push(t)}var eP=jr.ReactCurrentBatchConfig;function ha(t,e,n){if(t=n.ref,t!==null&&typeof t!="function"&&typeof t!="object"){if(n._owner){if(n=n._owner,n){if(n.tag!==1)throw Error(U(309));var r=n.stateNode}if(!r)throw Error(U(147,t));var i=r,s=""+t;return e!==null&&e.ref!==null&&typeof e.ref=="function"&&e.ref._stringRef===s?e.ref:(e=function(o){var a=i.refs;o===null?delete a[s]:a[s]=o},e._stringRef=s,e)}if(typeof t!="string")throw Error(U(284));if(!n._owner)throw Error(U(290,t))}return t}function qu(t,e){throw t=Object.prototype.toString.call(e),Error(U(31,t==="[object Object]"?"object with keys {"+Object.keys(e).join(", ")+"}":t))}function yw(t){var e=t._init;return e(t._payload)}function zS(t){function e(C,S){if(t){var k=C.deletions;k===null?(C.deletions=[S],C.flags|=16):k.push(S)}}function n(C,S){if(!t)return null;for(;S!==null;)e(C,S),S=S.sibling;return null}function r(C,S){for(C=new Map;S!==null;)S.key!==null?C.set(S.key,S):C.set(S.index,S),S=S.sibling;return C}function i(C,S){return C=gi(C,S),C.index=0,C.sibling=null,C}function s(C,S,k){return C.index=k,t?(k=C.alternate,k!==null?(k=k.index,k<S?(C.flags|=2,S):k):(C.flags|=2,S)):(C.flags|=1048576,S)}function o(C){return t&&C.alternate===null&&(C.flags|=2),C}function a(C,S,k,M){return S===null||S.tag!==6?(S=Vf(k,C.mode,M),S.return=C,S):(S=i(S,k),S.return=C,S)}function l(C,S,k,M){var N=k.type;return N===$s?h(C,S,k.props.children,M,k.key):S!==null&&(S.elementType===N||typeof N=="object"&&N!==null&&N.$$typeof===Kr&&yw(N)===S.type)?(M=i(S,k.props),M.ref=ha(C,S,k),M.return=C,M):(M=Sc(k.type,k.key,k.props,null,C.mode,M),M.ref=ha(C,S,k),M.return=C,M)}function c(C,S,k,M){return S===null||S.tag!==4||S.stateNode.containerInfo!==k.containerInfo||S.stateNode.implementation!==k.implementation?(S=Uf(k,C.mode,M),S.return=C,S):(S=i(S,k.children||[]),S.return=C,S)}function h(C,S,k,M,N){return S===null||S.tag!==7?(S=ns(k,C.mode,M,N),S.return=C,S):(S=i(S,k),S.return=C,S)}function f(C,S,k){if(typeof S=="string"&&S!==""||typeof S=="number")return S=Vf(""+S,C.mode,k),S.return=C,S;if(typeof S=="object"&&S!==null){switch(S.$$typeof){case Mu:return k=Sc(S.type,S.key,S.props,null,C.mode,k),k.ref=ha(C,null,S),k.return=C,k;case Ws:return S=Uf(S,C.mode,k),S.return=C,S;case Kr:var M=S._init;return f(C,M(S._payload),k)}if(ka(S)||aa(S))return S=ns(S,C.mode,k,null),S.return=C,S;qu(C,S)}return null}function m(C,S,k,M){var N=S!==null?S.key:null;if(typeof k=="string"&&k!==""||typeof k=="number")return N!==null?null:a(C,S,""+k,M);if(typeof k=="object"&&k!==null){switch(k.$$typeof){case Mu:return k.key===N?l(C,S,k,M):null;case Ws:return k.key===N?c(C,S,k,M):null;case Kr:return N=k._init,m(C,S,N(k._payload),M)}if(ka(k)||aa(k))return N!==null?null:h(C,S,k,M,null);qu(C,k)}return null}function y(C,S,k,M,N){if(typeof M=="string"&&M!==""||typeof M=="number")return C=C.get(k)||null,a(S,C,""+M,N);if(typeof M=="object"&&M!==null){switch(M.$$typeof){case Mu:return C=C.get(M.key===null?k:M.key)||null,l(S,C,M,N);case Ws:return C=C.get(M.key===null?k:M.key)||null,c(S,C,M,N);case Kr:var L=M._init;return y(C,S,k,L(M._payload),N)}if(ka(M)||aa(M))return C=C.get(k)||null,h(S,C,M,N,null);qu(S,M)}return null}function T(C,S,k,M){for(var N=null,L=null,E=S,_=S=0,v=null;E!==null&&_<k.length;_++){E.index>_?(v=E,E=null):v=E.sibling;var I=m(C,E,k[_],M);if(I===null){E===null&&(E=v);break}t&&E&&I.alternate===null&&e(C,E),S=s(I,S,_),L===null?N=I:L.sibling=I,L=I,E=v}if(_===k.length)return n(C,E),De&&zi(C,_),N;if(E===null){for(;_<k.length;_++)E=f(C,k[_],M),E!==null&&(S=s(E,S,_),L===null?N=E:L.sibling=E,L=E);return De&&zi(C,_),N}for(E=r(C,E);_<k.length;_++)v=y(E,C,_,k[_],M),v!==null&&(t&&v.alternate!==null&&E.delete(v.key===null?_:v.key),S=s(v,S,_),L===null?N=v:L.sibling=v,L=v);return t&&E.forEach(function(x){return e(C,x)}),De&&zi(C,_),N}function A(C,S,k,M){var N=aa(k);if(typeof N!="function")throw Error(U(150));if(k=N.call(k),k==null)throw Error(U(151));for(var L=N=null,E=S,_=S=0,v=null,I=k.next();E!==null&&!I.done;_++,I=k.next()){E.index>_?(v=E,E=null):v=E.sibling;var x=m(C,E,I.value,M);if(x===null){E===null&&(E=v);break}t&&E&&x.alternate===null&&e(C,E),S=s(x,S,_),L===null?N=x:L.sibling=x,L=x,E=v}if(I.done)return n(C,E),De&&zi(C,_),N;if(E===null){for(;!I.done;_++,I=k.next())I=f(C,I.value,M),I!==null&&(S=s(I,S,_),L===null?N=I:L.sibling=I,L=I);return De&&zi(C,_),N}for(E=r(C,E);!I.done;_++,I=k.next())I=y(E,C,_,I.value,M),I!==null&&(t&&I.alternate!==null&&E.delete(I.key===null?_:I.key),S=s(I,S,_),L===null?N=I:L.sibling=I,L=I);return t&&E.forEach(function(D){return e(C,D)}),De&&zi(C,_),N}function b(C,S,k,M){if(typeof k=="object"&&k!==null&&k.type===$s&&k.key===null&&(k=k.props.children),typeof k=="object"&&k!==null){switch(k.$$typeof){case Mu:e:{for(var N=k.key,L=S;L!==null;){if(L.key===N){if(N=k.type,N===$s){if(L.tag===7){n(C,L.sibling),S=i(L,k.props.children),S.return=C,C=S;break e}}else if(L.elementType===N||typeof N=="object"&&N!==null&&N.$$typeof===Kr&&yw(N)===L.type){n(C,L.sibling),S=i(L,k.props),S.ref=ha(C,L,k),S.return=C,C=S;break e}n(C,L);break}else e(C,L);L=L.sibling}k.type===$s?(S=ns(k.props.children,C.mode,M,k.key),S.return=C,C=S):(M=Sc(k.type,k.key,k.props,null,C.mode,M),M.ref=ha(C,S,k),M.return=C,C=M)}return o(C);case Ws:e:{for(L=k.key;S!==null;){if(S.key===L)if(S.tag===4&&S.stateNode.containerInfo===k.containerInfo&&S.stateNode.implementation===k.implementation){n(C,S.sibling),S=i(S,k.children||[]),S.return=C,C=S;break e}else{n(C,S);break}else e(C,S);S=S.sibling}S=Uf(k,C.mode,M),S.return=C,C=S}return o(C);case Kr:return L=k._init,b(C,S,L(k._payload),M)}if(ka(k))return T(C,S,k,M);if(aa(k))return A(C,S,k,M);qu(C,k)}return typeof k=="string"&&k!==""||typeof k=="number"?(k=""+k,S!==null&&S.tag===6?(n(C,S.sibling),S=i(S,k),S.return=C,C=S):(n(C,S),S=Vf(k,C.mode,M),S.return=C,C=S),o(C)):n(C,S)}return b}var vo=zS(!0),WS=zS(!1),Kc=Pi(null),Qc=null,Js=null,Eg=null;function Tg(){Eg=Js=Qc=null}function Sg(t){var e=Kc.current;Pe(Kc),t._currentValue=e}function Kp(t,e,n){for(;t!==null;){var r=t.alternate;if((t.childLanes&e)!==e?(t.childLanes|=e,r!==null&&(r.childLanes|=e)):r!==null&&(r.childLanes&e)!==e&&(r.childLanes|=e),t===n)break;t=t.return}}function ao(t,e){Qc=t,Eg=Js=null,t=t.dependencies,t!==null&&t.firstContext!==null&&(t.lanes&e&&(Ht=!0),t.firstContext=null)}function wn(t){var e=t._currentValue;if(Eg!==t)if(t={context:t,memoizedValue:e,next:null},Js===null){if(Qc===null)throw Error(U(308));Js=t,Qc.dependencies={lanes:0,firstContext:t}}else Js=Js.next=t;return e}var Ki=null;function Ig(t){Ki===null?Ki=[t]:Ki.push(t)}function $S(t,e,n,r){var i=e.interleaved;return i===null?(n.next=n,Ig(e)):(n.next=i.next,i.next=n),e.interleaved=n,Ar(t,r)}function Ar(t,e){t.lanes|=e;var n=t.alternate;for(n!==null&&(n.lanes|=e),n=t,t=t.return;t!==null;)t.childLanes|=e,n=t.alternate,n!==null&&(n.childLanes|=e),n=t,t=t.return;return n.tag===3?n.stateNode:null}var Qr=!1;function xg(t){t.updateQueue={baseState:t.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,interleaved:null,lanes:0},effects:null}}function HS(t,e){t=t.updateQueue,e.updateQueue===t&&(e.updateQueue={baseState:t.baseState,firstBaseUpdate:t.firstBaseUpdate,lastBaseUpdate:t.lastBaseUpdate,shared:t.shared,effects:t.effects})}function Er(t,e){return{eventTime:t,lane:e,tag:0,payload:null,callback:null,next:null}}function fi(t,e,n){var r=t.updateQueue;if(r===null)return null;if(r=r.shared,ce&2){var i=r.pending;return i===null?e.next=e:(e.next=i.next,i.next=e),r.pending=e,Ar(t,n)}return i=r.interleaved,i===null?(e.next=e,Ig(r)):(e.next=i.next,i.next=e),r.interleaved=e,Ar(t,n)}function yc(t,e,n){if(e=e.updateQueue,e!==null&&(e=e.shared,(n&4194240)!==0)){var r=e.lanes;r&=t.pendingLanes,n|=r,e.lanes=n,cg(t,n)}}function _w(t,e){var n=t.updateQueue,r=t.alternate;if(r!==null&&(r=r.updateQueue,n===r)){var i=null,s=null;if(n=n.firstBaseUpdate,n!==null){do{var o={eventTime:n.eventTime,lane:n.lane,tag:n.tag,payload:n.payload,callback:n.callback,next:null};s===null?i=s=o:s=s.next=o,n=n.next}while(n!==null);s===null?i=s=e:s=s.next=e}else i=s=e;n={baseState:r.baseState,firstBaseUpdate:i,lastBaseUpdate:s,shared:r.shared,effects:r.effects},t.updateQueue=n;return}t=n.lastBaseUpdate,t===null?n.firstBaseUpdate=e:t.next=e,n.lastBaseUpdate=e}function Yc(t,e,n,r){var i=t.updateQueue;Qr=!1;var s=i.firstBaseUpdate,o=i.lastBaseUpdate,a=i.shared.pending;if(a!==null){i.shared.pending=null;var l=a,c=l.next;l.next=null,o===null?s=c:o.next=c,o=l;var h=t.alternate;h!==null&&(h=h.updateQueue,a=h.lastBaseUpdate,a!==o&&(a===null?h.firstBaseUpdate=c:a.next=c,h.lastBaseUpdate=l))}if(s!==null){var f=i.baseState;o=0,h=c=l=null,a=s;do{var m=a.lane,y=a.eventTime;if((r&m)===m){h!==null&&(h=h.next={eventTime:y,lane:0,tag:a.tag,payload:a.payload,callback:a.callback,next:null});e:{var T=t,A=a;switch(m=e,y=n,A.tag){case 1:if(T=A.payload,typeof T=="function"){f=T.call(y,f,m);break e}f=T;break e;case 3:T.flags=T.flags&-65537|128;case 0:if(T=A.payload,m=typeof T=="function"?T.call(y,f,m):T,m==null)break e;f=Ve({},f,m);break e;case 2:Qr=!0}}a.callback!==null&&a.lane!==0&&(t.flags|=64,m=i.effects,m===null?i.effects=[a]:m.push(a))}else y={eventTime:y,lane:m,tag:a.tag,payload:a.payload,callback:a.callback,next:null},h===null?(c=h=y,l=f):h=h.next=y,o|=m;if(a=a.next,a===null){if(a=i.shared.pending,a===null)break;m=a,a=m.next,m.next=null,i.lastBaseUpdate=m,i.shared.pending=null}}while(!0);if(h===null&&(l=f),i.baseState=l,i.firstBaseUpdate=c,i.lastBaseUpdate=h,e=i.shared.interleaved,e!==null){i=e;do o|=i.lane,i=i.next;while(i!==e)}else s===null&&(i.shared.lanes=0);us|=o,t.lanes=o,t.memoizedState=f}}function vw(t,e,n){if(t=e.effects,e.effects=null,t!==null)for(e=0;e<t.length;e++){var r=t[e],i=r.callback;if(i!==null){if(r.callback=null,r=n,typeof i!="function")throw Error(U(191,i));i.call(r)}}}var Gl={},Kn=Pi(Gl),hl=Pi(Gl),fl=Pi(Gl);function Qi(t){if(t===Gl)throw Error(U(174));return t}function Cg(t,e){switch(Ie(fl,e),Ie(hl,t),Ie(Kn,Gl),t=e.nodeType,t){case 9:case 11:e=(e=e.documentElement)?e.namespaceURI:Ap(null,"");break;default:t=t===8?e.parentNode:e,e=t.namespaceURI||null,t=t.tagName,e=Ap(e,t)}Pe(Kn),Ie(Kn,e)}function wo(){Pe(Kn),Pe(hl),Pe(fl)}function qS(t){Qi(fl.current);var e=Qi(Kn.current),n=Ap(e,t.type);e!==n&&(Ie(hl,t),Ie(Kn,n))}function kg(t){hl.current===t&&(Pe(Kn),Pe(hl))}var Me=Pi(0);function Xc(t){for(var e=t;e!==null;){if(e.tag===13){var n=e.memoizedState;if(n!==null&&(n=n.dehydrated,n===null||n.data==="$?"||n.data==="$!"))return e}else if(e.tag===19&&e.memoizedProps.revealOrder!==void 0){if(e.flags&128)return e}else if(e.child!==null){e.child.return=e,e=e.child;continue}if(e===t)break;for(;e.sibling===null;){if(e.return===null||e.return===t)return null;e=e.return}e.sibling.return=e.return,e=e.sibling}return null}var Df=[];function Ag(){for(var t=0;t<Df.length;t++)Df[t]._workInProgressVersionPrimary=null;Df.length=0}var _c=jr.ReactCurrentDispatcher,Of=jr.ReactCurrentBatchConfig,ls=0,Fe=null,Xe=null,ot=null,Jc=!1,Ba=!1,pl=0,tP=0;function Et(){throw Error(U(321))}function Rg(t,e){if(e===null)return!1;for(var n=0;n<e.length&&n<t.length;n++)if(!jn(t[n],e[n]))return!1;return!0}function bg(t,e,n,r,i,s){if(ls=s,Fe=e,e.memoizedState=null,e.updateQueue=null,e.lanes=0,_c.current=t===null||t.memoizedState===null?sP:oP,t=n(r,i),Ba){s=0;do{if(Ba=!1,pl=0,25<=s)throw Error(U(301));s+=1,ot=Xe=null,e.updateQueue=null,_c.current=aP,t=n(r,i)}while(Ba)}if(_c.current=Zc,e=Xe!==null&&Xe.next!==null,ls=0,ot=Xe=Fe=null,Jc=!1,e)throw Error(U(300));return t}function Pg(){var t=pl!==0;return pl=0,t}function $n(){var t={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return ot===null?Fe.memoizedState=ot=t:ot=ot.next=t,ot}function En(){if(Xe===null){var t=Fe.alternate;t=t!==null?t.memoizedState:null}else t=Xe.next;var e=ot===null?Fe.memoizedState:ot.next;if(e!==null)ot=e,Xe=t;else{if(t===null)throw Error(U(310));Xe=t,t={memoizedState:Xe.memoizedState,baseState:Xe.baseState,baseQueue:Xe.baseQueue,queue:Xe.queue,next:null},ot===null?Fe.memoizedState=ot=t:ot=ot.next=t}return ot}function ml(t,e){return typeof e=="function"?e(t):e}function Mf(t){var e=En(),n=e.queue;if(n===null)throw Error(U(311));n.lastRenderedReducer=t;var r=Xe,i=r.baseQueue,s=n.pending;if(s!==null){if(i!==null){var o=i.next;i.next=s.next,s.next=o}r.baseQueue=i=s,n.pending=null}if(i!==null){s=i.next,r=r.baseState;var a=o=null,l=null,c=s;do{var h=c.lane;if((ls&h)===h)l!==null&&(l=l.next={lane:0,action:c.action,hasEagerState:c.hasEagerState,eagerState:c.eagerState,next:null}),r=c.hasEagerState?c.eagerState:t(r,c.action);else{var f={lane:h,action:c.action,hasEagerState:c.hasEagerState,eagerState:c.eagerState,next:null};l===null?(a=l=f,o=r):l=l.next=f,Fe.lanes|=h,us|=h}c=c.next}while(c!==null&&c!==s);l===null?o=r:l.next=a,jn(r,e.memoizedState)||(Ht=!0),e.memoizedState=r,e.baseState=o,e.baseQueue=l,n.lastRenderedState=r}if(t=n.interleaved,t!==null){i=t;do s=i.lane,Fe.lanes|=s,us|=s,i=i.next;while(i!==t)}else i===null&&(n.lanes=0);return[e.memoizedState,n.dispatch]}function Lf(t){var e=En(),n=e.queue;if(n===null)throw Error(U(311));n.lastRenderedReducer=t;var r=n.dispatch,i=n.pending,s=e.memoizedState;if(i!==null){n.pending=null;var o=i=i.next;do s=t(s,o.action),o=o.next;while(o!==i);jn(s,e.memoizedState)||(Ht=!0),e.memoizedState=s,e.baseQueue===null&&(e.baseState=s),n.lastRenderedState=s}return[s,r]}function GS(){}function KS(t,e){var n=Fe,r=En(),i=e(),s=!jn(r.memoizedState,i);if(s&&(r.memoizedState=i,Ht=!0),r=r.queue,Ng(XS.bind(null,n,r,t),[t]),r.getSnapshot!==e||s||ot!==null&&ot.memoizedState.tag&1){if(n.flags|=2048,gl(9,YS.bind(null,n,r,i,e),void 0,null),ut===null)throw Error(U(349));ls&30||QS(n,e,i)}return i}function QS(t,e,n){t.flags|=16384,t={getSnapshot:e,value:n},e=Fe.updateQueue,e===null?(e={lastEffect:null,stores:null},Fe.updateQueue=e,e.stores=[t]):(n=e.stores,n===null?e.stores=[t]:n.push(t))}function YS(t,e,n,r){e.value=n,e.getSnapshot=r,JS(e)&&ZS(t)}function XS(t,e,n){return n(function(){JS(e)&&ZS(t)})}function JS(t){var e=t.getSnapshot;t=t.value;try{var n=e();return!jn(t,n)}catch{return!0}}function ZS(t){var e=Ar(t,1);e!==null&&On(e,t,1,-1)}function ww(t){var e=$n();return typeof t=="function"&&(t=t()),e.memoizedState=e.baseState=t,t={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:ml,lastRenderedState:t},e.queue=t,t=t.dispatch=iP.bind(null,Fe,t),[e.memoizedState,t]}function gl(t,e,n,r){return t={tag:t,create:e,destroy:n,deps:r,next:null},e=Fe.updateQueue,e===null?(e={lastEffect:null,stores:null},Fe.updateQueue=e,e.lastEffect=t.next=t):(n=e.lastEffect,n===null?e.lastEffect=t.next=t:(r=n.next,n.next=t,t.next=r,e.lastEffect=t)),t}function eI(){return En().memoizedState}function vc(t,e,n,r){var i=$n();Fe.flags|=t,i.memoizedState=gl(1|e,n,void 0,r===void 0?null:r)}function Kd(t,e,n,r){var i=En();r=r===void 0?null:r;var s=void 0;if(Xe!==null){var o=Xe.memoizedState;if(s=o.destroy,r!==null&&Rg(r,o.deps)){i.memoizedState=gl(e,n,s,r);return}}Fe.flags|=t,i.memoizedState=gl(1|e,n,s,r)}function Ew(t,e){return vc(8390656,8,t,e)}function Ng(t,e){return Kd(2048,8,t,e)}function tI(t,e){return Kd(4,2,t,e)}function nI(t,e){return Kd(4,4,t,e)}function rI(t,e){if(typeof e=="function")return t=t(),e(t),function(){e(null)};if(e!=null)return t=t(),e.current=t,function(){e.current=null}}function iI(t,e,n){return n=n!=null?n.concat([t]):null,Kd(4,4,rI.bind(null,e,t),n)}function Dg(){}function sI(t,e){var n=En();e=e===void 0?null:e;var r=n.memoizedState;return r!==null&&e!==null&&Rg(e,r[1])?r[0]:(n.memoizedState=[t,e],t)}function oI(t,e){var n=En();e=e===void 0?null:e;var r=n.memoizedState;return r!==null&&e!==null&&Rg(e,r[1])?r[0]:(t=t(),n.memoizedState=[t,e],t)}function aI(t,e,n){return ls&21?(jn(n,e)||(n=hS(),Fe.lanes|=n,us|=n,t.baseState=!0),e):(t.baseState&&(t.baseState=!1,Ht=!0),t.memoizedState=n)}function nP(t,e){var n=ve;ve=n!==0&&4>n?n:4,t(!0);var r=Of.transition;Of.transition={};try{t(!1),e()}finally{ve=n,Of.transition=r}}function lI(){return En().memoizedState}function rP(t,e,n){var r=mi(t);if(n={lane:r,action:n,hasEagerState:!1,eagerState:null,next:null},uI(t))cI(e,n);else if(n=$S(t,e,n,r),n!==null){var i=Lt();On(n,t,r,i),dI(n,e,r)}}function iP(t,e,n){var r=mi(t),i={lane:r,action:n,hasEagerState:!1,eagerState:null,next:null};if(uI(t))cI(e,i);else{var s=t.alternate;if(t.lanes===0&&(s===null||s.lanes===0)&&(s=e.lastRenderedReducer,s!==null))try{var o=e.lastRenderedState,a=s(o,n);if(i.hasEagerState=!0,i.eagerState=a,jn(a,o)){var l=e.interleaved;l===null?(i.next=i,Ig(e)):(i.next=l.next,l.next=i),e.interleaved=i;return}}catch{}finally{}n=$S(t,e,i,r),n!==null&&(i=Lt(),On(n,t,r,i),dI(n,e,r))}}function uI(t){var e=t.alternate;return t===Fe||e!==null&&e===Fe}function cI(t,e){Ba=Jc=!0;var n=t.pending;n===null?e.next=e:(e.next=n.next,n.next=e),t.pending=e}function dI(t,e,n){if(n&4194240){var r=e.lanes;r&=t.pendingLanes,n|=r,e.lanes=n,cg(t,n)}}var Zc={readContext:wn,useCallback:Et,useContext:Et,useEffect:Et,useImperativeHandle:Et,useInsertionEffect:Et,useLayoutEffect:Et,useMemo:Et,useReducer:Et,useRef:Et,useState:Et,useDebugValue:Et,useDeferredValue:Et,useTransition:Et,useMutableSource:Et,useSyncExternalStore:Et,useId:Et,unstable_isNewReconciler:!1},sP={readContext:wn,useCallback:function(t,e){return $n().memoizedState=[t,e===void 0?null:e],t},useContext:wn,useEffect:Ew,useImperativeHandle:function(t,e,n){return n=n!=null?n.concat([t]):null,vc(4194308,4,rI.bind(null,e,t),n)},useLayoutEffect:function(t,e){return vc(4194308,4,t,e)},useInsertionEffect:function(t,e){return vc(4,2,t,e)},useMemo:function(t,e){var n=$n();return e=e===void 0?null:e,t=t(),n.memoizedState=[t,e],t},useReducer:function(t,e,n){var r=$n();return e=n!==void 0?n(e):e,r.memoizedState=r.baseState=e,t={pending:null,interleaved:null,lanes:0,dispatch:null,lastRenderedReducer:t,lastRenderedState:e},r.queue=t,t=t.dispatch=rP.bind(null,Fe,t),[r.memoizedState,t]},useRef:function(t){var e=$n();return t={current:t},e.memoizedState=t},useState:ww,useDebugValue:Dg,useDeferredValue:function(t){return $n().memoizedState=t},useTransition:function(){var t=ww(!1),e=t[0];return t=nP.bind(null,t[1]),$n().memoizedState=t,[e,t]},useMutableSource:function(){},useSyncExternalStore:function(t,e,n){var r=Fe,i=$n();if(De){if(n===void 0)throw Error(U(407));n=n()}else{if(n=e(),ut===null)throw Error(U(349));ls&30||QS(r,e,n)}i.memoizedState=n;var s={value:n,getSnapshot:e};return i.queue=s,Ew(XS.bind(null,r,s,t),[t]),r.flags|=2048,gl(9,YS.bind(null,r,s,n,e),void 0,null),n},useId:function(){var t=$n(),e=ut.identifierPrefix;if(De){var n=gr,r=mr;n=(r&~(1<<32-Dn(r)-1)).toString(32)+n,e=":"+e+"R"+n,n=pl++,0<n&&(e+="H"+n.toString(32)),e+=":"}else n=tP++,e=":"+e+"r"+n.toString(32)+":";return t.memoizedState=e},unstable_isNewReconciler:!1},oP={readContext:wn,useCallback:sI,useContext:wn,useEffect:Ng,useImperativeHandle:iI,useInsertionEffect:tI,useLayoutEffect:nI,useMemo:oI,useReducer:Mf,useRef:eI,useState:function(){return Mf(ml)},useDebugValue:Dg,useDeferredValue:function(t){var e=En();return aI(e,Xe.memoizedState,t)},useTransition:function(){var t=Mf(ml)[0],e=En().memoizedState;return[t,e]},useMutableSource:GS,useSyncExternalStore:KS,useId:lI,unstable_isNewReconciler:!1},aP={readContext:wn,useCallback:sI,useContext:wn,useEffect:Ng,useImperativeHandle:iI,useInsertionEffect:tI,useLayoutEffect:nI,useMemo:oI,useReducer:Lf,useRef:eI,useState:function(){return Lf(ml)},useDebugValue:Dg,useDeferredValue:function(t){var e=En();return Xe===null?e.memoizedState=t:aI(e,Xe.memoizedState,t)},useTransition:function(){var t=Lf(ml)[0],e=En().memoizedState;return[t,e]},useMutableSource:GS,useSyncExternalStore:KS,useId:lI,unstable_isNewReconciler:!1};function kn(t,e){if(t&&t.defaultProps){e=Ve({},e),t=t.defaultProps;for(var n in t)e[n]===void 0&&(e[n]=t[n]);return e}return e}function Qp(t,e,n,r){e=t.memoizedState,n=n(r,e),n=n==null?e:Ve({},e,n),t.memoizedState=n,t.lanes===0&&(t.updateQueue.baseState=n)}var Qd={isMounted:function(t){return(t=t._reactInternals)?Ss(t)===t:!1},enqueueSetState:function(t,e,n){t=t._reactInternals;var r=Lt(),i=mi(t),s=Er(r,i);s.payload=e,n!=null&&(s.callback=n),e=fi(t,s,i),e!==null&&(On(e,t,i,r),yc(e,t,i))},enqueueReplaceState:function(t,e,n){t=t._reactInternals;var r=Lt(),i=mi(t),s=Er(r,i);s.tag=1,s.payload=e,n!=null&&(s.callback=n),e=fi(t,s,i),e!==null&&(On(e,t,i,r),yc(e,t,i))},enqueueForceUpdate:function(t,e){t=t._reactInternals;var n=Lt(),r=mi(t),i=Er(n,r);i.tag=2,e!=null&&(i.callback=e),e=fi(t,i,r),e!==null&&(On(e,t,r,n),yc(e,t,r))}};function Tw(t,e,n,r,i,s,o){return t=t.stateNode,typeof t.shouldComponentUpdate=="function"?t.shouldComponentUpdate(r,s,o):e.prototype&&e.prototype.isPureReactComponent?!ll(n,r)||!ll(i,s):!0}function hI(t,e,n){var r=!1,i=Ti,s=e.contextType;return typeof s=="object"&&s!==null?s=wn(s):(i=Qt(e)?os:Pt.current,r=e.contextTypes,s=(r=r!=null)?yo(t,i):Ti),e=new e(n,s),t.memoizedState=e.state!==null&&e.state!==void 0?e.state:null,e.updater=Qd,t.stateNode=e,e._reactInternals=t,r&&(t=t.stateNode,t.__reactInternalMemoizedUnmaskedChildContext=i,t.__reactInternalMemoizedMaskedChildContext=s),e}function Sw(t,e,n,r){t=e.state,typeof e.componentWillReceiveProps=="function"&&e.componentWillReceiveProps(n,r),typeof e.UNSAFE_componentWillReceiveProps=="function"&&e.UNSAFE_componentWillReceiveProps(n,r),e.state!==t&&Qd.enqueueReplaceState(e,e.state,null)}function Yp(t,e,n,r){var i=t.stateNode;i.props=n,i.state=t.memoizedState,i.refs={},xg(t);var s=e.contextType;typeof s=="object"&&s!==null?i.context=wn(s):(s=Qt(e)?os:Pt.current,i.context=yo(t,s)),i.state=t.memoizedState,s=e.getDerivedStateFromProps,typeof s=="function"&&(Qp(t,e,s,n),i.state=t.memoizedState),typeof e.getDerivedStateFromProps=="function"||typeof i.getSnapshotBeforeUpdate=="function"||typeof i.UNSAFE_componentWillMount!="function"&&typeof i.componentWillMount!="function"||(e=i.state,typeof i.componentWillMount=="function"&&i.componentWillMount(),typeof i.UNSAFE_componentWillMount=="function"&&i.UNSAFE_componentWillMount(),e!==i.state&&Qd.enqueueReplaceState(i,i.state,null),Yc(t,n,i,r),i.state=t.memoizedState),typeof i.componentDidMount=="function"&&(t.flags|=4194308)}function Eo(t,e){try{var n="",r=e;do n+=MR(r),r=r.return;while(r);var i=n}catch(s){i=`
Error generating stack: `+s.message+`
`+s.stack}return{value:t,source:e,stack:i,digest:null}}function jf(t,e,n){return{value:t,source:null,stack:n??null,digest:e??null}}function Xp(t,e){try{console.error(e.value)}catch(n){setTimeout(function(){throw n})}}var lP=typeof WeakMap=="function"?WeakMap:Map;function fI(t,e,n){n=Er(-1,n),n.tag=3,n.payload={element:null};var r=e.value;return n.callback=function(){td||(td=!0,am=r),Xp(t,e)},n}function pI(t,e,n){n=Er(-1,n),n.tag=3;var r=t.type.getDerivedStateFromError;if(typeof r=="function"){var i=e.value;n.payload=function(){return r(i)},n.callback=function(){Xp(t,e)}}var s=t.stateNode;return s!==null&&typeof s.componentDidCatch=="function"&&(n.callback=function(){Xp(t,e),typeof r!="function"&&(pi===null?pi=new Set([this]):pi.add(this));var o=e.stack;this.componentDidCatch(e.value,{componentStack:o!==null?o:""})}),n}function Iw(t,e,n){var r=t.pingCache;if(r===null){r=t.pingCache=new lP;var i=new Set;r.set(e,i)}else i=r.get(e),i===void 0&&(i=new Set,r.set(e,i));i.has(n)||(i.add(n),t=TP.bind(null,t,e,n),e.then(t,t))}function xw(t){do{var e;if((e=t.tag===13)&&(e=t.memoizedState,e=e!==null?e.dehydrated!==null:!0),e)return t;t=t.return}while(t!==null);return null}function Cw(t,e,n,r,i){return t.mode&1?(t.flags|=65536,t.lanes=i,t):(t===e?t.flags|=65536:(t.flags|=128,n.flags|=131072,n.flags&=-52805,n.tag===1&&(n.alternate===null?n.tag=17:(e=Er(-1,1),e.tag=2,fi(n,e,1))),n.lanes|=1),t)}var uP=jr.ReactCurrentOwner,Ht=!1;function Mt(t,e,n,r){e.child=t===null?WS(e,null,n,r):vo(e,t.child,n,r)}function kw(t,e,n,r,i){n=n.render;var s=e.ref;return ao(e,i),r=bg(t,e,n,r,s,i),n=Pg(),t!==null&&!Ht?(e.updateQueue=t.updateQueue,e.flags&=-2053,t.lanes&=~i,Rr(t,e,i)):(De&&n&&_g(e),e.flags|=1,Mt(t,e,r,i),e.child)}function Aw(t,e,n,r,i){if(t===null){var s=n.type;return typeof s=="function"&&!Bg(s)&&s.defaultProps===void 0&&n.compare===null&&n.defaultProps===void 0?(e.tag=15,e.type=s,mI(t,e,s,r,i)):(t=Sc(n.type,null,r,e,e.mode,i),t.ref=e.ref,t.return=e,e.child=t)}if(s=t.child,!(t.lanes&i)){var o=s.memoizedProps;if(n=n.compare,n=n!==null?n:ll,n(o,r)&&t.ref===e.ref)return Rr(t,e,i)}return e.flags|=1,t=gi(s,r),t.ref=e.ref,t.return=e,e.child=t}function mI(t,e,n,r,i){if(t!==null){var s=t.memoizedProps;if(ll(s,r)&&t.ref===e.ref)if(Ht=!1,e.pendingProps=r=s,(t.lanes&i)!==0)t.flags&131072&&(Ht=!0);else return e.lanes=t.lanes,Rr(t,e,i)}return Jp(t,e,n,r,i)}function gI(t,e,n){var r=e.pendingProps,i=r.children,s=t!==null?t.memoizedState:null;if(r.mode==="hidden")if(!(e.mode&1))e.memoizedState={baseLanes:0,cachePool:null,transitions:null},Ie(eo,tn),tn|=n;else{if(!(n&1073741824))return t=s!==null?s.baseLanes|n:n,e.lanes=e.childLanes=1073741824,e.memoizedState={baseLanes:t,cachePool:null,transitions:null},e.updateQueue=null,Ie(eo,tn),tn|=t,null;e.memoizedState={baseLanes:0,cachePool:null,transitions:null},r=s!==null?s.baseLanes:n,Ie(eo,tn),tn|=r}else s!==null?(r=s.baseLanes|n,e.memoizedState=null):r=n,Ie(eo,tn),tn|=r;return Mt(t,e,i,n),e.child}function yI(t,e){var n=e.ref;(t===null&&n!==null||t!==null&&t.ref!==n)&&(e.flags|=512,e.flags|=2097152)}function Jp(t,e,n,r,i){var s=Qt(n)?os:Pt.current;return s=yo(e,s),ao(e,i),n=bg(t,e,n,r,s,i),r=Pg(),t!==null&&!Ht?(e.updateQueue=t.updateQueue,e.flags&=-2053,t.lanes&=~i,Rr(t,e,i)):(De&&r&&_g(e),e.flags|=1,Mt(t,e,n,i),e.child)}function Rw(t,e,n,r,i){if(Qt(n)){var s=!0;Hc(e)}else s=!1;if(ao(e,i),e.stateNode===null)wc(t,e),hI(e,n,r),Yp(e,n,r,i),r=!0;else if(t===null){var o=e.stateNode,a=e.memoizedProps;o.props=a;var l=o.context,c=n.contextType;typeof c=="object"&&c!==null?c=wn(c):(c=Qt(n)?os:Pt.current,c=yo(e,c));var h=n.getDerivedStateFromProps,f=typeof h=="function"||typeof o.getSnapshotBeforeUpdate=="function";f||typeof o.UNSAFE_componentWillReceiveProps!="function"&&typeof o.componentWillReceiveProps!="function"||(a!==r||l!==c)&&Sw(e,o,r,c),Qr=!1;var m=e.memoizedState;o.state=m,Yc(e,r,o,i),l=e.memoizedState,a!==r||m!==l||Kt.current||Qr?(typeof h=="function"&&(Qp(e,n,h,r),l=e.memoizedState),(a=Qr||Tw(e,n,a,r,m,l,c))?(f||typeof o.UNSAFE_componentWillMount!="function"&&typeof o.componentWillMount!="function"||(typeof o.componentWillMount=="function"&&o.componentWillMount(),typeof o.UNSAFE_componentWillMount=="function"&&o.UNSAFE_componentWillMount()),typeof o.componentDidMount=="function"&&(e.flags|=4194308)):(typeof o.componentDidMount=="function"&&(e.flags|=4194308),e.memoizedProps=r,e.memoizedState=l),o.props=r,o.state=l,o.context=c,r=a):(typeof o.componentDidMount=="function"&&(e.flags|=4194308),r=!1)}else{o=e.stateNode,HS(t,e),a=e.memoizedProps,c=e.type===e.elementType?a:kn(e.type,a),o.props=c,f=e.pendingProps,m=o.context,l=n.contextType,typeof l=="object"&&l!==null?l=wn(l):(l=Qt(n)?os:Pt.current,l=yo(e,l));var y=n.getDerivedStateFromProps;(h=typeof y=="function"||typeof o.getSnapshotBeforeUpdate=="function")||typeof o.UNSAFE_componentWillReceiveProps!="function"&&typeof o.componentWillReceiveProps!="function"||(a!==f||m!==l)&&Sw(e,o,r,l),Qr=!1,m=e.memoizedState,o.state=m,Yc(e,r,o,i);var T=e.memoizedState;a!==f||m!==T||Kt.current||Qr?(typeof y=="function"&&(Qp(e,n,y,r),T=e.memoizedState),(c=Qr||Tw(e,n,c,r,m,T,l)||!1)?(h||typeof o.UNSAFE_componentWillUpdate!="function"&&typeof o.componentWillUpdate!="function"||(typeof o.componentWillUpdate=="function"&&o.componentWillUpdate(r,T,l),typeof o.UNSAFE_componentWillUpdate=="function"&&o.UNSAFE_componentWillUpdate(r,T,l)),typeof o.componentDidUpdate=="function"&&(e.flags|=4),typeof o.getSnapshotBeforeUpdate=="function"&&(e.flags|=1024)):(typeof o.componentDidUpdate!="function"||a===t.memoizedProps&&m===t.memoizedState||(e.flags|=4),typeof o.getSnapshotBeforeUpdate!="function"||a===t.memoizedProps&&m===t.memoizedState||(e.flags|=1024),e.memoizedProps=r,e.memoizedState=T),o.props=r,o.state=T,o.context=l,r=c):(typeof o.componentDidUpdate!="function"||a===t.memoizedProps&&m===t.memoizedState||(e.flags|=4),typeof o.getSnapshotBeforeUpdate!="function"||a===t.memoizedProps&&m===t.memoizedState||(e.flags|=1024),r=!1)}return Zp(t,e,n,r,s,i)}function Zp(t,e,n,r,i,s){yI(t,e);var o=(e.flags&128)!==0;if(!r&&!o)return i&&pw(e,n,!1),Rr(t,e,s);r=e.stateNode,uP.current=e;var a=o&&typeof n.getDerivedStateFromError!="function"?null:r.render();return e.flags|=1,t!==null&&o?(e.child=vo(e,t.child,null,s),e.child=vo(e,null,a,s)):Mt(t,e,a,s),e.memoizedState=r.state,i&&pw(e,n,!0),e.child}function _I(t){var e=t.stateNode;e.pendingContext?fw(t,e.pendingContext,e.pendingContext!==e.context):e.context&&fw(t,e.context,!1),Cg(t,e.containerInfo)}function bw(t,e,n,r,i){return _o(),wg(i),e.flags|=256,Mt(t,e,n,r),e.child}var em={dehydrated:null,treeContext:null,retryLane:0};function tm(t){return{baseLanes:t,cachePool:null,transitions:null}}function vI(t,e,n){var r=e.pendingProps,i=Me.current,s=!1,o=(e.flags&128)!==0,a;if((a=o)||(a=t!==null&&t.memoizedState===null?!1:(i&2)!==0),a?(s=!0,e.flags&=-129):(t===null||t.memoizedState!==null)&&(i|=1),Ie(Me,i&1),t===null)return Gp(e),t=e.memoizedState,t!==null&&(t=t.dehydrated,t!==null)?(e.mode&1?t.data==="$!"?e.lanes=8:e.lanes=1073741824:e.lanes=1,null):(o=r.children,t=r.fallback,s?(r=e.mode,s=e.child,o={mode:"hidden",children:o},!(r&1)&&s!==null?(s.childLanes=0,s.pendingProps=o):s=Jd(o,r,0,null),t=ns(t,r,n,null),s.return=e,t.return=e,s.sibling=t,e.child=s,e.child.memoizedState=tm(n),e.memoizedState=em,t):Og(e,o));if(i=t.memoizedState,i!==null&&(a=i.dehydrated,a!==null))return cP(t,e,o,r,a,i,n);if(s){s=r.fallback,o=e.mode,i=t.child,a=i.sibling;var l={mode:"hidden",children:r.children};return!(o&1)&&e.child!==i?(r=e.child,r.childLanes=0,r.pendingProps=l,e.deletions=null):(r=gi(i,l),r.subtreeFlags=i.subtreeFlags&14680064),a!==null?s=gi(a,s):(s=ns(s,o,n,null),s.flags|=2),s.return=e,r.return=e,r.sibling=s,e.child=r,r=s,s=e.child,o=t.child.memoizedState,o=o===null?tm(n):{baseLanes:o.baseLanes|n,cachePool:null,transitions:o.transitions},s.memoizedState=o,s.childLanes=t.childLanes&~n,e.memoizedState=em,r}return s=t.child,t=s.sibling,r=gi(s,{mode:"visible",children:r.children}),!(e.mode&1)&&(r.lanes=n),r.return=e,r.sibling=null,t!==null&&(n=e.deletions,n===null?(e.deletions=[t],e.flags|=16):n.push(t)),e.child=r,e.memoizedState=null,r}function Og(t,e){return e=Jd({mode:"visible",children:e},t.mode,0,null),e.return=t,t.child=e}function Gu(t,e,n,r){return r!==null&&wg(r),vo(e,t.child,null,n),t=Og(e,e.pendingProps.children),t.flags|=2,e.memoizedState=null,t}function cP(t,e,n,r,i,s,o){if(n)return e.flags&256?(e.flags&=-257,r=jf(Error(U(422))),Gu(t,e,o,r)):e.memoizedState!==null?(e.child=t.child,e.flags|=128,null):(s=r.fallback,i=e.mode,r=Jd({mode:"visible",children:r.children},i,0,null),s=ns(s,i,o,null),s.flags|=2,r.return=e,s.return=e,r.sibling=s,e.child=r,e.mode&1&&vo(e,t.child,null,o),e.child.memoizedState=tm(o),e.memoizedState=em,s);if(!(e.mode&1))return Gu(t,e,o,null);if(i.data==="$!"){if(r=i.nextSibling&&i.nextSibling.dataset,r)var a=r.dgst;return r=a,s=Error(U(419)),r=jf(s,r,void 0),Gu(t,e,o,r)}if(a=(o&t.childLanes)!==0,Ht||a){if(r=ut,r!==null){switch(o&-o){case 4:i=2;break;case 16:i=8;break;case 64:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:case 67108864:i=32;break;case 536870912:i=268435456;break;default:i=0}i=i&(r.suspendedLanes|o)?0:i,i!==0&&i!==s.retryLane&&(s.retryLane=i,Ar(t,i),On(r,t,i,-1))}return Ug(),r=jf(Error(U(421))),Gu(t,e,o,r)}return i.data==="$?"?(e.flags|=128,e.child=t.child,e=SP.bind(null,t),i._reactRetry=e,null):(t=s.treeContext,rn=hi(i.nextSibling),on=e,De=!0,Rn=null,t!==null&&(fn[pn++]=mr,fn[pn++]=gr,fn[pn++]=as,mr=t.id,gr=t.overflow,as=e),e=Og(e,r.children),e.flags|=4096,e)}function Pw(t,e,n){t.lanes|=e;var r=t.alternate;r!==null&&(r.lanes|=e),Kp(t.return,e,n)}function Ff(t,e,n,r,i){var s=t.memoizedState;s===null?t.memoizedState={isBackwards:e,rendering:null,renderingStartTime:0,last:r,tail:n,tailMode:i}:(s.isBackwards=e,s.rendering=null,s.renderingStartTime=0,s.last=r,s.tail=n,s.tailMode=i)}function wI(t,e,n){var r=e.pendingProps,i=r.revealOrder,s=r.tail;if(Mt(t,e,r.children,n),r=Me.current,r&2)r=r&1|2,e.flags|=128;else{if(t!==null&&t.flags&128)e:for(t=e.child;t!==null;){if(t.tag===13)t.memoizedState!==null&&Pw(t,n,e);else if(t.tag===19)Pw(t,n,e);else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===e)break e;for(;t.sibling===null;){if(t.return===null||t.return===e)break e;t=t.return}t.sibling.return=t.return,t=t.sibling}r&=1}if(Ie(Me,r),!(e.mode&1))e.memoizedState=null;else switch(i){case"forwards":for(n=e.child,i=null;n!==null;)t=n.alternate,t!==null&&Xc(t)===null&&(i=n),n=n.sibling;n=i,n===null?(i=e.child,e.child=null):(i=n.sibling,n.sibling=null),Ff(e,!1,i,n,s);break;case"backwards":for(n=null,i=e.child,e.child=null;i!==null;){if(t=i.alternate,t!==null&&Xc(t)===null){e.child=i;break}t=i.sibling,i.sibling=n,n=i,i=t}Ff(e,!0,n,null,s);break;case"together":Ff(e,!1,null,null,void 0);break;default:e.memoizedState=null}return e.child}function wc(t,e){!(e.mode&1)&&t!==null&&(t.alternate=null,e.alternate=null,e.flags|=2)}function Rr(t,e,n){if(t!==null&&(e.dependencies=t.dependencies),us|=e.lanes,!(n&e.childLanes))return null;if(t!==null&&e.child!==t.child)throw Error(U(153));if(e.child!==null){for(t=e.child,n=gi(t,t.pendingProps),e.child=n,n.return=e;t.sibling!==null;)t=t.sibling,n=n.sibling=gi(t,t.pendingProps),n.return=e;n.sibling=null}return e.child}function dP(t,e,n){switch(e.tag){case 3:_I(e),_o();break;case 5:qS(e);break;case 1:Qt(e.type)&&Hc(e);break;case 4:Cg(e,e.stateNode.containerInfo);break;case 10:var r=e.type._context,i=e.memoizedProps.value;Ie(Kc,r._currentValue),r._currentValue=i;break;case 13:if(r=e.memoizedState,r!==null)return r.dehydrated!==null?(Ie(Me,Me.current&1),e.flags|=128,null):n&e.child.childLanes?vI(t,e,n):(Ie(Me,Me.current&1),t=Rr(t,e,n),t!==null?t.sibling:null);Ie(Me,Me.current&1);break;case 19:if(r=(n&e.childLanes)!==0,t.flags&128){if(r)return wI(t,e,n);e.flags|=128}if(i=e.memoizedState,i!==null&&(i.rendering=null,i.tail=null,i.lastEffect=null),Ie(Me,Me.current),r)break;return null;case 22:case 23:return e.lanes=0,gI(t,e,n)}return Rr(t,e,n)}var EI,nm,TI,SI;EI=function(t,e){for(var n=e.child;n!==null;){if(n.tag===5||n.tag===6)t.appendChild(n.stateNode);else if(n.tag!==4&&n.child!==null){n.child.return=n,n=n.child;continue}if(n===e)break;for(;n.sibling===null;){if(n.return===null||n.return===e)return;n=n.return}n.sibling.return=n.return,n=n.sibling}};nm=function(){};TI=function(t,e,n,r){var i=t.memoizedProps;if(i!==r){t=e.stateNode,Qi(Kn.current);var s=null;switch(n){case"input":i=Ip(t,i),r=Ip(t,r),s=[];break;case"select":i=Ve({},i,{value:void 0}),r=Ve({},r,{value:void 0}),s=[];break;case"textarea":i=kp(t,i),r=kp(t,r),s=[];break;default:typeof i.onClick!="function"&&typeof r.onClick=="function"&&(t.onclick=Wc)}Rp(n,r);var o;n=null;for(c in i)if(!r.hasOwnProperty(c)&&i.hasOwnProperty(c)&&i[c]!=null)if(c==="style"){var a=i[c];for(o in a)a.hasOwnProperty(o)&&(n||(n={}),n[o]="")}else c!=="dangerouslySetInnerHTML"&&c!=="children"&&c!=="suppressContentEditableWarning"&&c!=="suppressHydrationWarning"&&c!=="autoFocus"&&(tl.hasOwnProperty(c)?s||(s=[]):(s=s||[]).push(c,null));for(c in r){var l=r[c];if(a=i!=null?i[c]:void 0,r.hasOwnProperty(c)&&l!==a&&(l!=null||a!=null))if(c==="style")if(a){for(o in a)!a.hasOwnProperty(o)||l&&l.hasOwnProperty(o)||(n||(n={}),n[o]="");for(o in l)l.hasOwnProperty(o)&&a[o]!==l[o]&&(n||(n={}),n[o]=l[o])}else n||(s||(s=[]),s.push(c,n)),n=l;else c==="dangerouslySetInnerHTML"?(l=l?l.__html:void 0,a=a?a.__html:void 0,l!=null&&a!==l&&(s=s||[]).push(c,l)):c==="children"?typeof l!="string"&&typeof l!="number"||(s=s||[]).push(c,""+l):c!=="suppressContentEditableWarning"&&c!=="suppressHydrationWarning"&&(tl.hasOwnProperty(c)?(l!=null&&c==="onScroll"&&Ae("scroll",t),s||a===l||(s=[])):(s=s||[]).push(c,l))}n&&(s=s||[]).push("style",n);var c=s;(e.updateQueue=c)&&(e.flags|=4)}};SI=function(t,e,n,r){n!==r&&(e.flags|=4)};function fa(t,e){if(!De)switch(t.tailMode){case"hidden":e=t.tail;for(var n=null;e!==null;)e.alternate!==null&&(n=e),e=e.sibling;n===null?t.tail=null:n.sibling=null;break;case"collapsed":n=t.tail;for(var r=null;n!==null;)n.alternate!==null&&(r=n),n=n.sibling;r===null?e||t.tail===null?t.tail=null:t.tail.sibling=null:r.sibling=null}}function Tt(t){var e=t.alternate!==null&&t.alternate.child===t.child,n=0,r=0;if(e)for(var i=t.child;i!==null;)n|=i.lanes|i.childLanes,r|=i.subtreeFlags&14680064,r|=i.flags&14680064,i.return=t,i=i.sibling;else for(i=t.child;i!==null;)n|=i.lanes|i.childLanes,r|=i.subtreeFlags,r|=i.flags,i.return=t,i=i.sibling;return t.subtreeFlags|=r,t.childLanes=n,e}function hP(t,e,n){var r=e.pendingProps;switch(vg(e),e.tag){case 2:case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return Tt(e),null;case 1:return Qt(e.type)&&$c(),Tt(e),null;case 3:return r=e.stateNode,wo(),Pe(Kt),Pe(Pt),Ag(),r.pendingContext&&(r.context=r.pendingContext,r.pendingContext=null),(t===null||t.child===null)&&(Hu(e)?e.flags|=4:t===null||t.memoizedState.isDehydrated&&!(e.flags&256)||(e.flags|=1024,Rn!==null&&(cm(Rn),Rn=null))),nm(t,e),Tt(e),null;case 5:kg(e);var i=Qi(fl.current);if(n=e.type,t!==null&&e.stateNode!=null)TI(t,e,n,r,i),t.ref!==e.ref&&(e.flags|=512,e.flags|=2097152);else{if(!r){if(e.stateNode===null)throw Error(U(166));return Tt(e),null}if(t=Qi(Kn.current),Hu(e)){r=e.stateNode,n=e.type;var s=e.memoizedProps;switch(r[Hn]=e,r[dl]=s,t=(e.mode&1)!==0,n){case"dialog":Ae("cancel",r),Ae("close",r);break;case"iframe":case"object":case"embed":Ae("load",r);break;case"video":case"audio":for(i=0;i<Ra.length;i++)Ae(Ra[i],r);break;case"source":Ae("error",r);break;case"img":case"image":case"link":Ae("error",r),Ae("load",r);break;case"details":Ae("toggle",r);break;case"input":Uv(r,s),Ae("invalid",r);break;case"select":r._wrapperState={wasMultiple:!!s.multiple},Ae("invalid",r);break;case"textarea":zv(r,s),Ae("invalid",r)}Rp(n,s),i=null;for(var o in s)if(s.hasOwnProperty(o)){var a=s[o];o==="children"?typeof a=="string"?r.textContent!==a&&(s.suppressHydrationWarning!==!0&&$u(r.textContent,a,t),i=["children",a]):typeof a=="number"&&r.textContent!==""+a&&(s.suppressHydrationWarning!==!0&&$u(r.textContent,a,t),i=["children",""+a]):tl.hasOwnProperty(o)&&a!=null&&o==="onScroll"&&Ae("scroll",r)}switch(n){case"input":Lu(r),Bv(r,s,!0);break;case"textarea":Lu(r),Wv(r);break;case"select":case"option":break;default:typeof s.onClick=="function"&&(r.onclick=Wc)}r=i,e.updateQueue=r,r!==null&&(e.flags|=4)}else{o=i.nodeType===9?i:i.ownerDocument,t==="http://www.w3.org/1999/xhtml"&&(t=XT(n)),t==="http://www.w3.org/1999/xhtml"?n==="script"?(t=o.createElement("div"),t.innerHTML="<script><\/script>",t=t.removeChild(t.firstChild)):typeof r.is=="string"?t=o.createElement(n,{is:r.is}):(t=o.createElement(n),n==="select"&&(o=t,r.multiple?o.multiple=!0:r.size&&(o.size=r.size))):t=o.createElementNS(t,n),t[Hn]=e,t[dl]=r,EI(t,e,!1,!1),e.stateNode=t;e:{switch(o=bp(n,r),n){case"dialog":Ae("cancel",t),Ae("close",t),i=r;break;case"iframe":case"object":case"embed":Ae("load",t),i=r;break;case"video":case"audio":for(i=0;i<Ra.length;i++)Ae(Ra[i],t);i=r;break;case"source":Ae("error",t),i=r;break;case"img":case"image":case"link":Ae("error",t),Ae("load",t),i=r;break;case"details":Ae("toggle",t),i=r;break;case"input":Uv(t,r),i=Ip(t,r),Ae("invalid",t);break;case"option":i=r;break;case"select":t._wrapperState={wasMultiple:!!r.multiple},i=Ve({},r,{value:void 0}),Ae("invalid",t);break;case"textarea":zv(t,r),i=kp(t,r),Ae("invalid",t);break;default:i=r}Rp(n,i),a=i;for(s in a)if(a.hasOwnProperty(s)){var l=a[s];s==="style"?eS(t,l):s==="dangerouslySetInnerHTML"?(l=l?l.__html:void 0,l!=null&&JT(t,l)):s==="children"?typeof l=="string"?(n!=="textarea"||l!=="")&&nl(t,l):typeof l=="number"&&nl(t,""+l):s!=="suppressContentEditableWarning"&&s!=="suppressHydrationWarning"&&s!=="autoFocus"&&(tl.hasOwnProperty(s)?l!=null&&s==="onScroll"&&Ae("scroll",t):l!=null&&ig(t,s,l,o))}switch(n){case"input":Lu(t),Bv(t,r,!1);break;case"textarea":Lu(t),Wv(t);break;case"option":r.value!=null&&t.setAttribute("value",""+Ei(r.value));break;case"select":t.multiple=!!r.multiple,s=r.value,s!=null?ro(t,!!r.multiple,s,!1):r.defaultValue!=null&&ro(t,!!r.multiple,r.defaultValue,!0);break;default:typeof i.onClick=="function"&&(t.onclick=Wc)}switch(n){case"button":case"input":case"select":case"textarea":r=!!r.autoFocus;break e;case"img":r=!0;break e;default:r=!1}}r&&(e.flags|=4)}e.ref!==null&&(e.flags|=512,e.flags|=2097152)}return Tt(e),null;case 6:if(t&&e.stateNode!=null)SI(t,e,t.memoizedProps,r);else{if(typeof r!="string"&&e.stateNode===null)throw Error(U(166));if(n=Qi(fl.current),Qi(Kn.current),Hu(e)){if(r=e.stateNode,n=e.memoizedProps,r[Hn]=e,(s=r.nodeValue!==n)&&(t=on,t!==null))switch(t.tag){case 3:$u(r.nodeValue,n,(t.mode&1)!==0);break;case 5:t.memoizedProps.suppressHydrationWarning!==!0&&$u(r.nodeValue,n,(t.mode&1)!==0)}s&&(e.flags|=4)}else r=(n.nodeType===9?n:n.ownerDocument).createTextNode(r),r[Hn]=e,e.stateNode=r}return Tt(e),null;case 13:if(Pe(Me),r=e.memoizedState,t===null||t.memoizedState!==null&&t.memoizedState.dehydrated!==null){if(De&&rn!==null&&e.mode&1&&!(e.flags&128))BS(),_o(),e.flags|=98560,s=!1;else if(s=Hu(e),r!==null&&r.dehydrated!==null){if(t===null){if(!s)throw Error(U(318));if(s=e.memoizedState,s=s!==null?s.dehydrated:null,!s)throw Error(U(317));s[Hn]=e}else _o(),!(e.flags&128)&&(e.memoizedState=null),e.flags|=4;Tt(e),s=!1}else Rn!==null&&(cm(Rn),Rn=null),s=!0;if(!s)return e.flags&65536?e:null}return e.flags&128?(e.lanes=n,e):(r=r!==null,r!==(t!==null&&t.memoizedState!==null)&&r&&(e.child.flags|=8192,e.mode&1&&(t===null||Me.current&1?Ze===0&&(Ze=3):Ug())),e.updateQueue!==null&&(e.flags|=4),Tt(e),null);case 4:return wo(),nm(t,e),t===null&&ul(e.stateNode.containerInfo),Tt(e),null;case 10:return Sg(e.type._context),Tt(e),null;case 17:return Qt(e.type)&&$c(),Tt(e),null;case 19:if(Pe(Me),s=e.memoizedState,s===null)return Tt(e),null;if(r=(e.flags&128)!==0,o=s.rendering,o===null)if(r)fa(s,!1);else{if(Ze!==0||t!==null&&t.flags&128)for(t=e.child;t!==null;){if(o=Xc(t),o!==null){for(e.flags|=128,fa(s,!1),r=o.updateQueue,r!==null&&(e.updateQueue=r,e.flags|=4),e.subtreeFlags=0,r=n,n=e.child;n!==null;)s=n,t=r,s.flags&=14680066,o=s.alternate,o===null?(s.childLanes=0,s.lanes=t,s.child=null,s.subtreeFlags=0,s.memoizedProps=null,s.memoizedState=null,s.updateQueue=null,s.dependencies=null,s.stateNode=null):(s.childLanes=o.childLanes,s.lanes=o.lanes,s.child=o.child,s.subtreeFlags=0,s.deletions=null,s.memoizedProps=o.memoizedProps,s.memoizedState=o.memoizedState,s.updateQueue=o.updateQueue,s.type=o.type,t=o.dependencies,s.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext}),n=n.sibling;return Ie(Me,Me.current&1|2),e.child}t=t.sibling}s.tail!==null&&He()>To&&(e.flags|=128,r=!0,fa(s,!1),e.lanes=4194304)}else{if(!r)if(t=Xc(o),t!==null){if(e.flags|=128,r=!0,n=t.updateQueue,n!==null&&(e.updateQueue=n,e.flags|=4),fa(s,!0),s.tail===null&&s.tailMode==="hidden"&&!o.alternate&&!De)return Tt(e),null}else 2*He()-s.renderingStartTime>To&&n!==1073741824&&(e.flags|=128,r=!0,fa(s,!1),e.lanes=4194304);s.isBackwards?(o.sibling=e.child,e.child=o):(n=s.last,n!==null?n.sibling=o:e.child=o,s.last=o)}return s.tail!==null?(e=s.tail,s.rendering=e,s.tail=e.sibling,s.renderingStartTime=He(),e.sibling=null,n=Me.current,Ie(Me,r?n&1|2:n&1),e):(Tt(e),null);case 22:case 23:return Vg(),r=e.memoizedState!==null,t!==null&&t.memoizedState!==null!==r&&(e.flags|=8192),r&&e.mode&1?tn&1073741824&&(Tt(e),e.subtreeFlags&6&&(e.flags|=8192)):Tt(e),null;case 24:return null;case 25:return null}throw Error(U(156,e.tag))}function fP(t,e){switch(vg(e),e.tag){case 1:return Qt(e.type)&&$c(),t=e.flags,t&65536?(e.flags=t&-65537|128,e):null;case 3:return wo(),Pe(Kt),Pe(Pt),Ag(),t=e.flags,t&65536&&!(t&128)?(e.flags=t&-65537|128,e):null;case 5:return kg(e),null;case 13:if(Pe(Me),t=e.memoizedState,t!==null&&t.dehydrated!==null){if(e.alternate===null)throw Error(U(340));_o()}return t=e.flags,t&65536?(e.flags=t&-65537|128,e):null;case 19:return Pe(Me),null;case 4:return wo(),null;case 10:return Sg(e.type._context),null;case 22:case 23:return Vg(),null;case 24:return null;default:return null}}var Ku=!1,Ct=!1,pP=typeof WeakSet=="function"?WeakSet:Set,q=null;function Zs(t,e){var n=t.ref;if(n!==null)if(typeof n=="function")try{n(null)}catch(r){Be(t,e,r)}else n.current=null}function rm(t,e,n){try{n()}catch(r){Be(t,e,r)}}var Nw=!1;function mP(t,e){if(Up=Uc,t=AS(),yg(t)){if("selectionStart"in t)var n={start:t.selectionStart,end:t.selectionEnd};else e:{n=(n=t.ownerDocument)&&n.defaultView||window;var r=n.getSelection&&n.getSelection();if(r&&r.rangeCount!==0){n=r.anchorNode;var i=r.anchorOffset,s=r.focusNode;r=r.focusOffset;try{n.nodeType,s.nodeType}catch{n=null;break e}var o=0,a=-1,l=-1,c=0,h=0,f=t,m=null;t:for(;;){for(var y;f!==n||i!==0&&f.nodeType!==3||(a=o+i),f!==s||r!==0&&f.nodeType!==3||(l=o+r),f.nodeType===3&&(o+=f.nodeValue.length),(y=f.firstChild)!==null;)m=f,f=y;for(;;){if(f===t)break t;if(m===n&&++c===i&&(a=o),m===s&&++h===r&&(l=o),(y=f.nextSibling)!==null)break;f=m,m=f.parentNode}f=y}n=a===-1||l===-1?null:{start:a,end:l}}else n=null}n=n||{start:0,end:0}}else n=null;for(Bp={focusedElem:t,selectionRange:n},Uc=!1,q=e;q!==null;)if(e=q,t=e.child,(e.subtreeFlags&1028)!==0&&t!==null)t.return=e,q=t;else for(;q!==null;){e=q;try{var T=e.alternate;if(e.flags&1024)switch(e.tag){case 0:case 11:case 15:break;case 1:if(T!==null){var A=T.memoizedProps,b=T.memoizedState,C=e.stateNode,S=C.getSnapshotBeforeUpdate(e.elementType===e.type?A:kn(e.type,A),b);C.__reactInternalSnapshotBeforeUpdate=S}break;case 3:var k=e.stateNode.containerInfo;k.nodeType===1?k.textContent="":k.nodeType===9&&k.documentElement&&k.removeChild(k.documentElement);break;case 5:case 6:case 4:case 17:break;default:throw Error(U(163))}}catch(M){Be(e,e.return,M)}if(t=e.sibling,t!==null){t.return=e.return,q=t;break}q=e.return}return T=Nw,Nw=!1,T}function za(t,e,n){var r=e.updateQueue;if(r=r!==null?r.lastEffect:null,r!==null){var i=r=r.next;do{if((i.tag&t)===t){var s=i.destroy;i.destroy=void 0,s!==void 0&&rm(e,n,s)}i=i.next}while(i!==r)}}function Yd(t,e){if(e=e.updateQueue,e=e!==null?e.lastEffect:null,e!==null){var n=e=e.next;do{if((n.tag&t)===t){var r=n.create;n.destroy=r()}n=n.next}while(n!==e)}}function im(t){var e=t.ref;if(e!==null){var n=t.stateNode;switch(t.tag){case 5:t=n;break;default:t=n}typeof e=="function"?e(t):e.current=t}}function II(t){var e=t.alternate;e!==null&&(t.alternate=null,II(e)),t.child=null,t.deletions=null,t.sibling=null,t.tag===5&&(e=t.stateNode,e!==null&&(delete e[Hn],delete e[dl],delete e[$p],delete e[Xb],delete e[Jb])),t.stateNode=null,t.return=null,t.dependencies=null,t.memoizedProps=null,t.memoizedState=null,t.pendingProps=null,t.stateNode=null,t.updateQueue=null}function xI(t){return t.tag===5||t.tag===3||t.tag===4}function Dw(t){e:for(;;){for(;t.sibling===null;){if(t.return===null||xI(t.return))return null;t=t.return}for(t.sibling.return=t.return,t=t.sibling;t.tag!==5&&t.tag!==6&&t.tag!==18;){if(t.flags&2||t.child===null||t.tag===4)continue e;t.child.return=t,t=t.child}if(!(t.flags&2))return t.stateNode}}function sm(t,e,n){var r=t.tag;if(r===5||r===6)t=t.stateNode,e?n.nodeType===8?n.parentNode.insertBefore(t,e):n.insertBefore(t,e):(n.nodeType===8?(e=n.parentNode,e.insertBefore(t,n)):(e=n,e.appendChild(t)),n=n._reactRootContainer,n!=null||e.onclick!==null||(e.onclick=Wc));else if(r!==4&&(t=t.child,t!==null))for(sm(t,e,n),t=t.sibling;t!==null;)sm(t,e,n),t=t.sibling}function om(t,e,n){var r=t.tag;if(r===5||r===6)t=t.stateNode,e?n.insertBefore(t,e):n.appendChild(t);else if(r!==4&&(t=t.child,t!==null))for(om(t,e,n),t=t.sibling;t!==null;)om(t,e,n),t=t.sibling}var dt=null,An=!1;function Wr(t,e,n){for(n=n.child;n!==null;)CI(t,e,n),n=n.sibling}function CI(t,e,n){if(Gn&&typeof Gn.onCommitFiberUnmount=="function")try{Gn.onCommitFiberUnmount(zd,n)}catch{}switch(n.tag){case 5:Ct||Zs(n,e);case 6:var r=dt,i=An;dt=null,Wr(t,e,n),dt=r,An=i,dt!==null&&(An?(t=dt,n=n.stateNode,t.nodeType===8?t.parentNode.removeChild(n):t.removeChild(n)):dt.removeChild(n.stateNode));break;case 18:dt!==null&&(An?(t=dt,n=n.stateNode,t.nodeType===8?Pf(t.parentNode,n):t.nodeType===1&&Pf(t,n),ol(t)):Pf(dt,n.stateNode));break;case 4:r=dt,i=An,dt=n.stateNode.containerInfo,An=!0,Wr(t,e,n),dt=r,An=i;break;case 0:case 11:case 14:case 15:if(!Ct&&(r=n.updateQueue,r!==null&&(r=r.lastEffect,r!==null))){i=r=r.next;do{var s=i,o=s.destroy;s=s.tag,o!==void 0&&(s&2||s&4)&&rm(n,e,o),i=i.next}while(i!==r)}Wr(t,e,n);break;case 1:if(!Ct&&(Zs(n,e),r=n.stateNode,typeof r.componentWillUnmount=="function"))try{r.props=n.memoizedProps,r.state=n.memoizedState,r.componentWillUnmount()}catch(a){Be(n,e,a)}Wr(t,e,n);break;case 21:Wr(t,e,n);break;case 22:n.mode&1?(Ct=(r=Ct)||n.memoizedState!==null,Wr(t,e,n),Ct=r):Wr(t,e,n);break;default:Wr(t,e,n)}}function Ow(t){var e=t.updateQueue;if(e!==null){t.updateQueue=null;var n=t.stateNode;n===null&&(n=t.stateNode=new pP),e.forEach(function(r){var i=IP.bind(null,t,r);n.has(r)||(n.add(r),r.then(i,i))})}}function Cn(t,e){var n=e.deletions;if(n!==null)for(var r=0;r<n.length;r++){var i=n[r];try{var s=t,o=e,a=o;e:for(;a!==null;){switch(a.tag){case 5:dt=a.stateNode,An=!1;break e;case 3:dt=a.stateNode.containerInfo,An=!0;break e;case 4:dt=a.stateNode.containerInfo,An=!0;break e}a=a.return}if(dt===null)throw Error(U(160));CI(s,o,i),dt=null,An=!1;var l=i.alternate;l!==null&&(l.return=null),i.return=null}catch(c){Be(i,e,c)}}if(e.subtreeFlags&12854)for(e=e.child;e!==null;)kI(e,t),e=e.sibling}function kI(t,e){var n=t.alternate,r=t.flags;switch(t.tag){case 0:case 11:case 14:case 15:if(Cn(e,t),zn(t),r&4){try{za(3,t,t.return),Yd(3,t)}catch(A){Be(t,t.return,A)}try{za(5,t,t.return)}catch(A){Be(t,t.return,A)}}break;case 1:Cn(e,t),zn(t),r&512&&n!==null&&Zs(n,n.return);break;case 5:if(Cn(e,t),zn(t),r&512&&n!==null&&Zs(n,n.return),t.flags&32){var i=t.stateNode;try{nl(i,"")}catch(A){Be(t,t.return,A)}}if(r&4&&(i=t.stateNode,i!=null)){var s=t.memoizedProps,o=n!==null?n.memoizedProps:s,a=t.type,l=t.updateQueue;if(t.updateQueue=null,l!==null)try{a==="input"&&s.type==="radio"&&s.name!=null&&QT(i,s),bp(a,o);var c=bp(a,s);for(o=0;o<l.length;o+=2){var h=l[o],f=l[o+1];h==="style"?eS(i,f):h==="dangerouslySetInnerHTML"?JT(i,f):h==="children"?nl(i,f):ig(i,h,f,c)}switch(a){case"input":xp(i,s);break;case"textarea":YT(i,s);break;case"select":var m=i._wrapperState.wasMultiple;i._wrapperState.wasMultiple=!!s.multiple;var y=s.value;y!=null?ro(i,!!s.multiple,y,!1):m!==!!s.multiple&&(s.defaultValue!=null?ro(i,!!s.multiple,s.defaultValue,!0):ro(i,!!s.multiple,s.multiple?[]:"",!1))}i[dl]=s}catch(A){Be(t,t.return,A)}}break;case 6:if(Cn(e,t),zn(t),r&4){if(t.stateNode===null)throw Error(U(162));i=t.stateNode,s=t.memoizedProps;try{i.nodeValue=s}catch(A){Be(t,t.return,A)}}break;case 3:if(Cn(e,t),zn(t),r&4&&n!==null&&n.memoizedState.isDehydrated)try{ol(e.containerInfo)}catch(A){Be(t,t.return,A)}break;case 4:Cn(e,t),zn(t);break;case 13:Cn(e,t),zn(t),i=t.child,i.flags&8192&&(s=i.memoizedState!==null,i.stateNode.isHidden=s,!s||i.alternate!==null&&i.alternate.memoizedState!==null||(jg=He())),r&4&&Ow(t);break;case 22:if(h=n!==null&&n.memoizedState!==null,t.mode&1?(Ct=(c=Ct)||h,Cn(e,t),Ct=c):Cn(e,t),zn(t),r&8192){if(c=t.memoizedState!==null,(t.stateNode.isHidden=c)&&!h&&t.mode&1)for(q=t,h=t.child;h!==null;){for(f=q=h;q!==null;){switch(m=q,y=m.child,m.tag){case 0:case 11:case 14:case 15:za(4,m,m.return);break;case 1:Zs(m,m.return);var T=m.stateNode;if(typeof T.componentWillUnmount=="function"){r=m,n=m.return;try{e=r,T.props=e.memoizedProps,T.state=e.memoizedState,T.componentWillUnmount()}catch(A){Be(r,n,A)}}break;case 5:Zs(m,m.return);break;case 22:if(m.memoizedState!==null){Lw(f);continue}}y!==null?(y.return=m,q=y):Lw(f)}h=h.sibling}e:for(h=null,f=t;;){if(f.tag===5){if(h===null){h=f;try{i=f.stateNode,c?(s=i.style,typeof s.setProperty=="function"?s.setProperty("display","none","important"):s.display="none"):(a=f.stateNode,l=f.memoizedProps.style,o=l!=null&&l.hasOwnProperty("display")?l.display:null,a.style.display=ZT("display",o))}catch(A){Be(t,t.return,A)}}}else if(f.tag===6){if(h===null)try{f.stateNode.nodeValue=c?"":f.memoizedProps}catch(A){Be(t,t.return,A)}}else if((f.tag!==22&&f.tag!==23||f.memoizedState===null||f===t)&&f.child!==null){f.child.return=f,f=f.child;continue}if(f===t)break e;for(;f.sibling===null;){if(f.return===null||f.return===t)break e;h===f&&(h=null),f=f.return}h===f&&(h=null),f.sibling.return=f.return,f=f.sibling}}break;case 19:Cn(e,t),zn(t),r&4&&Ow(t);break;case 21:break;default:Cn(e,t),zn(t)}}function zn(t){var e=t.flags;if(e&2){try{e:{for(var n=t.return;n!==null;){if(xI(n)){var r=n;break e}n=n.return}throw Error(U(160))}switch(r.tag){case 5:var i=r.stateNode;r.flags&32&&(nl(i,""),r.flags&=-33);var s=Dw(t);om(t,s,i);break;case 3:case 4:var o=r.stateNode.containerInfo,a=Dw(t);sm(t,a,o);break;default:throw Error(U(161))}}catch(l){Be(t,t.return,l)}t.flags&=-3}e&4096&&(t.flags&=-4097)}function gP(t,e,n){q=t,AI(t)}function AI(t,e,n){for(var r=(t.mode&1)!==0;q!==null;){var i=q,s=i.child;if(i.tag===22&&r){var o=i.memoizedState!==null||Ku;if(!o){var a=i.alternate,l=a!==null&&a.memoizedState!==null||Ct;a=Ku;var c=Ct;if(Ku=o,(Ct=l)&&!c)for(q=i;q!==null;)o=q,l=o.child,o.tag===22&&o.memoizedState!==null?jw(i):l!==null?(l.return=o,q=l):jw(i);for(;s!==null;)q=s,AI(s),s=s.sibling;q=i,Ku=a,Ct=c}Mw(t)}else i.subtreeFlags&8772&&s!==null?(s.return=i,q=s):Mw(t)}}function Mw(t){for(;q!==null;){var e=q;if(e.flags&8772){var n=e.alternate;try{if(e.flags&8772)switch(e.tag){case 0:case 11:case 15:Ct||Yd(5,e);break;case 1:var r=e.stateNode;if(e.flags&4&&!Ct)if(n===null)r.componentDidMount();else{var i=e.elementType===e.type?n.memoizedProps:kn(e.type,n.memoizedProps);r.componentDidUpdate(i,n.memoizedState,r.__reactInternalSnapshotBeforeUpdate)}var s=e.updateQueue;s!==null&&vw(e,s,r);break;case 3:var o=e.updateQueue;if(o!==null){if(n=null,e.child!==null)switch(e.child.tag){case 5:n=e.child.stateNode;break;case 1:n=e.child.stateNode}vw(e,o,n)}break;case 5:var a=e.stateNode;if(n===null&&e.flags&4){n=a;var l=e.memoizedProps;switch(e.type){case"button":case"input":case"select":case"textarea":l.autoFocus&&n.focus();break;case"img":l.src&&(n.src=l.src)}}break;case 6:break;case 4:break;case 12:break;case 13:if(e.memoizedState===null){var c=e.alternate;if(c!==null){var h=c.memoizedState;if(h!==null){var f=h.dehydrated;f!==null&&ol(f)}}}break;case 19:case 17:case 21:case 22:case 23:case 25:break;default:throw Error(U(163))}Ct||e.flags&512&&im(e)}catch(m){Be(e,e.return,m)}}if(e===t){q=null;break}if(n=e.sibling,n!==null){n.return=e.return,q=n;break}q=e.return}}function Lw(t){for(;q!==null;){var e=q;if(e===t){q=null;break}var n=e.sibling;if(n!==null){n.return=e.return,q=n;break}q=e.return}}function jw(t){for(;q!==null;){var e=q;try{switch(e.tag){case 0:case 11:case 15:var n=e.return;try{Yd(4,e)}catch(l){Be(e,n,l)}break;case 1:var r=e.stateNode;if(typeof r.componentDidMount=="function"){var i=e.return;try{r.componentDidMount()}catch(l){Be(e,i,l)}}var s=e.return;try{im(e)}catch(l){Be(e,s,l)}break;case 5:var o=e.return;try{im(e)}catch(l){Be(e,o,l)}}}catch(l){Be(e,e.return,l)}if(e===t){q=null;break}var a=e.sibling;if(a!==null){a.return=e.return,q=a;break}q=e.return}}var yP=Math.ceil,ed=jr.ReactCurrentDispatcher,Mg=jr.ReactCurrentOwner,_n=jr.ReactCurrentBatchConfig,ce=0,ut=null,Ge=null,pt=0,tn=0,eo=Pi(0),Ze=0,yl=null,us=0,Xd=0,Lg=0,Wa=null,Ut=null,jg=0,To=1/0,hr=null,td=!1,am=null,pi=null,Qu=!1,ii=null,nd=0,$a=0,lm=null,Ec=-1,Tc=0;function Lt(){return ce&6?He():Ec!==-1?Ec:Ec=He()}function mi(t){return t.mode&1?ce&2&&pt!==0?pt&-pt:eP.transition!==null?(Tc===0&&(Tc=hS()),Tc):(t=ve,t!==0||(t=window.event,t=t===void 0?16:vS(t.type)),t):1}function On(t,e,n,r){if(50<$a)throw $a=0,lm=null,Error(U(185));$l(t,n,r),(!(ce&2)||t!==ut)&&(t===ut&&(!(ce&2)&&(Xd|=n),Ze===4&&Xr(t,pt)),Yt(t,r),n===1&&ce===0&&!(e.mode&1)&&(To=He()+500,Gd&&Ni()))}function Yt(t,e){var n=t.callbackNode;eb(t,e);var r=Vc(t,t===ut?pt:0);if(r===0)n!==null&&qv(n),t.callbackNode=null,t.callbackPriority=0;else if(e=r&-r,t.callbackPriority!==e){if(n!=null&&qv(n),e===1)t.tag===0?Zb(Fw.bind(null,t)):FS(Fw.bind(null,t)),Qb(function(){!(ce&6)&&Ni()}),n=null;else{switch(fS(r)){case 1:n=ug;break;case 4:n=cS;break;case 16:n=Fc;break;case 536870912:n=dS;break;default:n=Fc}n=LI(n,RI.bind(null,t))}t.callbackPriority=e,t.callbackNode=n}}function RI(t,e){if(Ec=-1,Tc=0,ce&6)throw Error(U(327));var n=t.callbackNode;if(lo()&&t.callbackNode!==n)return null;var r=Vc(t,t===ut?pt:0);if(r===0)return null;if(r&30||r&t.expiredLanes||e)e=rd(t,r);else{e=r;var i=ce;ce|=2;var s=PI();(ut!==t||pt!==e)&&(hr=null,To=He()+500,ts(t,e));do try{wP();break}catch(a){bI(t,a)}while(!0);Tg(),ed.current=s,ce=i,Ge!==null?e=0:(ut=null,pt=0,e=Ze)}if(e!==0){if(e===2&&(i=Mp(t),i!==0&&(r=i,e=um(t,i))),e===1)throw n=yl,ts(t,0),Xr(t,r),Yt(t,He()),n;if(e===6)Xr(t,r);else{if(i=t.current.alternate,!(r&30)&&!_P(i)&&(e=rd(t,r),e===2&&(s=Mp(t),s!==0&&(r=s,e=um(t,s))),e===1))throw n=yl,ts(t,0),Xr(t,r),Yt(t,He()),n;switch(t.finishedWork=i,t.finishedLanes=r,e){case 0:case 1:throw Error(U(345));case 2:Wi(t,Ut,hr);break;case 3:if(Xr(t,r),(r&130023424)===r&&(e=jg+500-He(),10<e)){if(Vc(t,0)!==0)break;if(i=t.suspendedLanes,(i&r)!==r){Lt(),t.pingedLanes|=t.suspendedLanes&i;break}t.timeoutHandle=Wp(Wi.bind(null,t,Ut,hr),e);break}Wi(t,Ut,hr);break;case 4:if(Xr(t,r),(r&4194240)===r)break;for(e=t.eventTimes,i=-1;0<r;){var o=31-Dn(r);s=1<<o,o=e[o],o>i&&(i=o),r&=~s}if(r=i,r=He()-r,r=(120>r?120:480>r?480:1080>r?1080:1920>r?1920:3e3>r?3e3:4320>r?4320:1960*yP(r/1960))-r,10<r){t.timeoutHandle=Wp(Wi.bind(null,t,Ut,hr),r);break}Wi(t,Ut,hr);break;case 5:Wi(t,Ut,hr);break;default:throw Error(U(329))}}}return Yt(t,He()),t.callbackNode===n?RI.bind(null,t):null}function um(t,e){var n=Wa;return t.current.memoizedState.isDehydrated&&(ts(t,e).flags|=256),t=rd(t,e),t!==2&&(e=Ut,Ut=n,e!==null&&cm(e)),t}function cm(t){Ut===null?Ut=t:Ut.push.apply(Ut,t)}function _P(t){for(var e=t;;){if(e.flags&16384){var n=e.updateQueue;if(n!==null&&(n=n.stores,n!==null))for(var r=0;r<n.length;r++){var i=n[r],s=i.getSnapshot;i=i.value;try{if(!jn(s(),i))return!1}catch{return!1}}}if(n=e.child,e.subtreeFlags&16384&&n!==null)n.return=e,e=n;else{if(e===t)break;for(;e.sibling===null;){if(e.return===null||e.return===t)return!0;e=e.return}e.sibling.return=e.return,e=e.sibling}}return!0}function Xr(t,e){for(e&=~Lg,e&=~Xd,t.suspendedLanes|=e,t.pingedLanes&=~e,t=t.expirationTimes;0<e;){var n=31-Dn(e),r=1<<n;t[n]=-1,e&=~r}}function Fw(t){if(ce&6)throw Error(U(327));lo();var e=Vc(t,0);if(!(e&1))return Yt(t,He()),null;var n=rd(t,e);if(t.tag!==0&&n===2){var r=Mp(t);r!==0&&(e=r,n=um(t,r))}if(n===1)throw n=yl,ts(t,0),Xr(t,e),Yt(t,He()),n;if(n===6)throw Error(U(345));return t.finishedWork=t.current.alternate,t.finishedLanes=e,Wi(t,Ut,hr),Yt(t,He()),null}function Fg(t,e){var n=ce;ce|=1;try{return t(e)}finally{ce=n,ce===0&&(To=He()+500,Gd&&Ni())}}function cs(t){ii!==null&&ii.tag===0&&!(ce&6)&&lo();var e=ce;ce|=1;var n=_n.transition,r=ve;try{if(_n.transition=null,ve=1,t)return t()}finally{ve=r,_n.transition=n,ce=e,!(ce&6)&&Ni()}}function Vg(){tn=eo.current,Pe(eo)}function ts(t,e){t.finishedWork=null,t.finishedLanes=0;var n=t.timeoutHandle;if(n!==-1&&(t.timeoutHandle=-1,Kb(n)),Ge!==null)for(n=Ge.return;n!==null;){var r=n;switch(vg(r),r.tag){case 1:r=r.type.childContextTypes,r!=null&&$c();break;case 3:wo(),Pe(Kt),Pe(Pt),Ag();break;case 5:kg(r);break;case 4:wo();break;case 13:Pe(Me);break;case 19:Pe(Me);break;case 10:Sg(r.type._context);break;case 22:case 23:Vg()}n=n.return}if(ut=t,Ge=t=gi(t.current,null),pt=tn=e,Ze=0,yl=null,Lg=Xd=us=0,Ut=Wa=null,Ki!==null){for(e=0;e<Ki.length;e++)if(n=Ki[e],r=n.interleaved,r!==null){n.interleaved=null;var i=r.next,s=n.pending;if(s!==null){var o=s.next;s.next=i,r.next=o}n.pending=r}Ki=null}return t}function bI(t,e){do{var n=Ge;try{if(Tg(),_c.current=Zc,Jc){for(var r=Fe.memoizedState;r!==null;){var i=r.queue;i!==null&&(i.pending=null),r=r.next}Jc=!1}if(ls=0,ot=Xe=Fe=null,Ba=!1,pl=0,Mg.current=null,n===null||n.return===null){Ze=1,yl=e,Ge=null;break}e:{var s=t,o=n.return,a=n,l=e;if(e=pt,a.flags|=32768,l!==null&&typeof l=="object"&&typeof l.then=="function"){var c=l,h=a,f=h.tag;if(!(h.mode&1)&&(f===0||f===11||f===15)){var m=h.alternate;m?(h.updateQueue=m.updateQueue,h.memoizedState=m.memoizedState,h.lanes=m.lanes):(h.updateQueue=null,h.memoizedState=null)}var y=xw(o);if(y!==null){y.flags&=-257,Cw(y,o,a,s,e),y.mode&1&&Iw(s,c,e),e=y,l=c;var T=e.updateQueue;if(T===null){var A=new Set;A.add(l),e.updateQueue=A}else T.add(l);break e}else{if(!(e&1)){Iw(s,c,e),Ug();break e}l=Error(U(426))}}else if(De&&a.mode&1){var b=xw(o);if(b!==null){!(b.flags&65536)&&(b.flags|=256),Cw(b,o,a,s,e),wg(Eo(l,a));break e}}s=l=Eo(l,a),Ze!==4&&(Ze=2),Wa===null?Wa=[s]:Wa.push(s),s=o;do{switch(s.tag){case 3:s.flags|=65536,e&=-e,s.lanes|=e;var C=fI(s,l,e);_w(s,C);break e;case 1:a=l;var S=s.type,k=s.stateNode;if(!(s.flags&128)&&(typeof S.getDerivedStateFromError=="function"||k!==null&&typeof k.componentDidCatch=="function"&&(pi===null||!pi.has(k)))){s.flags|=65536,e&=-e,s.lanes|=e;var M=pI(s,a,e);_w(s,M);break e}}s=s.return}while(s!==null)}DI(n)}catch(N){e=N,Ge===n&&n!==null&&(Ge=n=n.return);continue}break}while(!0)}function PI(){var t=ed.current;return ed.current=Zc,t===null?Zc:t}function Ug(){(Ze===0||Ze===3||Ze===2)&&(Ze=4),ut===null||!(us&268435455)&&!(Xd&268435455)||Xr(ut,pt)}function rd(t,e){var n=ce;ce|=2;var r=PI();(ut!==t||pt!==e)&&(hr=null,ts(t,e));do try{vP();break}catch(i){bI(t,i)}while(!0);if(Tg(),ce=n,ed.current=r,Ge!==null)throw Error(U(261));return ut=null,pt=0,Ze}function vP(){for(;Ge!==null;)NI(Ge)}function wP(){for(;Ge!==null&&!HR();)NI(Ge)}function NI(t){var e=MI(t.alternate,t,tn);t.memoizedProps=t.pendingProps,e===null?DI(t):Ge=e,Mg.current=null}function DI(t){var e=t;do{var n=e.alternate;if(t=e.return,e.flags&32768){if(n=fP(n,e),n!==null){n.flags&=32767,Ge=n;return}if(t!==null)t.flags|=32768,t.subtreeFlags=0,t.deletions=null;else{Ze=6,Ge=null;return}}else if(n=hP(n,e,tn),n!==null){Ge=n;return}if(e=e.sibling,e!==null){Ge=e;return}Ge=e=t}while(e!==null);Ze===0&&(Ze=5)}function Wi(t,e,n){var r=ve,i=_n.transition;try{_n.transition=null,ve=1,EP(t,e,n,r)}finally{_n.transition=i,ve=r}return null}function EP(t,e,n,r){do lo();while(ii!==null);if(ce&6)throw Error(U(327));n=t.finishedWork;var i=t.finishedLanes;if(n===null)return null;if(t.finishedWork=null,t.finishedLanes=0,n===t.current)throw Error(U(177));t.callbackNode=null,t.callbackPriority=0;var s=n.lanes|n.childLanes;if(tb(t,s),t===ut&&(Ge=ut=null,pt=0),!(n.subtreeFlags&2064)&&!(n.flags&2064)||Qu||(Qu=!0,LI(Fc,function(){return lo(),null})),s=(n.flags&15990)!==0,n.subtreeFlags&15990||s){s=_n.transition,_n.transition=null;var o=ve;ve=1;var a=ce;ce|=4,Mg.current=null,mP(t,n),kI(n,t),Bb(Bp),Uc=!!Up,Bp=Up=null,t.current=n,gP(n),qR(),ce=a,ve=o,_n.transition=s}else t.current=n;if(Qu&&(Qu=!1,ii=t,nd=i),s=t.pendingLanes,s===0&&(pi=null),QR(n.stateNode),Yt(t,He()),e!==null)for(r=t.onRecoverableError,n=0;n<e.length;n++)i=e[n],r(i.value,{componentStack:i.stack,digest:i.digest});if(td)throw td=!1,t=am,am=null,t;return nd&1&&t.tag!==0&&lo(),s=t.pendingLanes,s&1?t===lm?$a++:($a=0,lm=t):$a=0,Ni(),null}function lo(){if(ii!==null){var t=fS(nd),e=_n.transition,n=ve;try{if(_n.transition=null,ve=16>t?16:t,ii===null)var r=!1;else{if(t=ii,ii=null,nd=0,ce&6)throw Error(U(331));var i=ce;for(ce|=4,q=t.current;q!==null;){var s=q,o=s.child;if(q.flags&16){var a=s.deletions;if(a!==null){for(var l=0;l<a.length;l++){var c=a[l];for(q=c;q!==null;){var h=q;switch(h.tag){case 0:case 11:case 15:za(8,h,s)}var f=h.child;if(f!==null)f.return=h,q=f;else for(;q!==null;){h=q;var m=h.sibling,y=h.return;if(II(h),h===c){q=null;break}if(m!==null){m.return=y,q=m;break}q=y}}}var T=s.alternate;if(T!==null){var A=T.child;if(A!==null){T.child=null;do{var b=A.sibling;A.sibling=null,A=b}while(A!==null)}}q=s}}if(s.subtreeFlags&2064&&o!==null)o.return=s,q=o;else e:for(;q!==null;){if(s=q,s.flags&2048)switch(s.tag){case 0:case 11:case 15:za(9,s,s.return)}var C=s.sibling;if(C!==null){C.return=s.return,q=C;break e}q=s.return}}var S=t.current;for(q=S;q!==null;){o=q;var k=o.child;if(o.subtreeFlags&2064&&k!==null)k.return=o,q=k;else e:for(o=S;q!==null;){if(a=q,a.flags&2048)try{switch(a.tag){case 0:case 11:case 15:Yd(9,a)}}catch(N){Be(a,a.return,N)}if(a===o){q=null;break e}var M=a.sibling;if(M!==null){M.return=a.return,q=M;break e}q=a.return}}if(ce=i,Ni(),Gn&&typeof Gn.onPostCommitFiberRoot=="function")try{Gn.onPostCommitFiberRoot(zd,t)}catch{}r=!0}return r}finally{ve=n,_n.transition=e}}return!1}function Vw(t,e,n){e=Eo(n,e),e=fI(t,e,1),t=fi(t,e,1),e=Lt(),t!==null&&($l(t,1,e),Yt(t,e))}function Be(t,e,n){if(t.tag===3)Vw(t,t,n);else for(;e!==null;){if(e.tag===3){Vw(e,t,n);break}else if(e.tag===1){var r=e.stateNode;if(typeof e.type.getDerivedStateFromError=="function"||typeof r.componentDidCatch=="function"&&(pi===null||!pi.has(r))){t=Eo(n,t),t=pI(e,t,1),e=fi(e,t,1),t=Lt(),e!==null&&($l(e,1,t),Yt(e,t));break}}e=e.return}}function TP(t,e,n){var r=t.pingCache;r!==null&&r.delete(e),e=Lt(),t.pingedLanes|=t.suspendedLanes&n,ut===t&&(pt&n)===n&&(Ze===4||Ze===3&&(pt&130023424)===pt&&500>He()-jg?ts(t,0):Lg|=n),Yt(t,e)}function OI(t,e){e===0&&(t.mode&1?(e=Vu,Vu<<=1,!(Vu&130023424)&&(Vu=4194304)):e=1);var n=Lt();t=Ar(t,e),t!==null&&($l(t,e,n),Yt(t,n))}function SP(t){var e=t.memoizedState,n=0;e!==null&&(n=e.retryLane),OI(t,n)}function IP(t,e){var n=0;switch(t.tag){case 13:var r=t.stateNode,i=t.memoizedState;i!==null&&(n=i.retryLane);break;case 19:r=t.stateNode;break;default:throw Error(U(314))}r!==null&&r.delete(e),OI(t,n)}var MI;MI=function(t,e,n){if(t!==null)if(t.memoizedProps!==e.pendingProps||Kt.current)Ht=!0;else{if(!(t.lanes&n)&&!(e.flags&128))return Ht=!1,dP(t,e,n);Ht=!!(t.flags&131072)}else Ht=!1,De&&e.flags&1048576&&VS(e,Gc,e.index);switch(e.lanes=0,e.tag){case 2:var r=e.type;wc(t,e),t=e.pendingProps;var i=yo(e,Pt.current);ao(e,n),i=bg(null,e,r,t,i,n);var s=Pg();return e.flags|=1,typeof i=="object"&&i!==null&&typeof i.render=="function"&&i.$$typeof===void 0?(e.tag=1,e.memoizedState=null,e.updateQueue=null,Qt(r)?(s=!0,Hc(e)):s=!1,e.memoizedState=i.state!==null&&i.state!==void 0?i.state:null,xg(e),i.updater=Qd,e.stateNode=i,i._reactInternals=e,Yp(e,r,t,n),e=Zp(null,e,r,!0,s,n)):(e.tag=0,De&&s&&_g(e),Mt(null,e,i,n),e=e.child),e;case 16:r=e.elementType;e:{switch(wc(t,e),t=e.pendingProps,i=r._init,r=i(r._payload),e.type=r,i=e.tag=CP(r),t=kn(r,t),i){case 0:e=Jp(null,e,r,t,n);break e;case 1:e=Rw(null,e,r,t,n);break e;case 11:e=kw(null,e,r,t,n);break e;case 14:e=Aw(null,e,r,kn(r.type,t),n);break e}throw Error(U(306,r,""))}return e;case 0:return r=e.type,i=e.pendingProps,i=e.elementType===r?i:kn(r,i),Jp(t,e,r,i,n);case 1:return r=e.type,i=e.pendingProps,i=e.elementType===r?i:kn(r,i),Rw(t,e,r,i,n);case 3:e:{if(_I(e),t===null)throw Error(U(387));r=e.pendingProps,s=e.memoizedState,i=s.element,HS(t,e),Yc(e,r,null,n);var o=e.memoizedState;if(r=o.element,s.isDehydrated)if(s={element:r,isDehydrated:!1,cache:o.cache,pendingSuspenseBoundaries:o.pendingSuspenseBoundaries,transitions:o.transitions},e.updateQueue.baseState=s,e.memoizedState=s,e.flags&256){i=Eo(Error(U(423)),e),e=bw(t,e,r,n,i);break e}else if(r!==i){i=Eo(Error(U(424)),e),e=bw(t,e,r,n,i);break e}else for(rn=hi(e.stateNode.containerInfo.firstChild),on=e,De=!0,Rn=null,n=WS(e,null,r,n),e.child=n;n;)n.flags=n.flags&-3|4096,n=n.sibling;else{if(_o(),r===i){e=Rr(t,e,n);break e}Mt(t,e,r,n)}e=e.child}return e;case 5:return qS(e),t===null&&Gp(e),r=e.type,i=e.pendingProps,s=t!==null?t.memoizedProps:null,o=i.children,zp(r,i)?o=null:s!==null&&zp(r,s)&&(e.flags|=32),yI(t,e),Mt(t,e,o,n),e.child;case 6:return t===null&&Gp(e),null;case 13:return vI(t,e,n);case 4:return Cg(e,e.stateNode.containerInfo),r=e.pendingProps,t===null?e.child=vo(e,null,r,n):Mt(t,e,r,n),e.child;case 11:return r=e.type,i=e.pendingProps,i=e.elementType===r?i:kn(r,i),kw(t,e,r,i,n);case 7:return Mt(t,e,e.pendingProps,n),e.child;case 8:return Mt(t,e,e.pendingProps.children,n),e.child;case 12:return Mt(t,e,e.pendingProps.children,n),e.child;case 10:e:{if(r=e.type._context,i=e.pendingProps,s=e.memoizedProps,o=i.value,Ie(Kc,r._currentValue),r._currentValue=o,s!==null)if(jn(s.value,o)){if(s.children===i.children&&!Kt.current){e=Rr(t,e,n);break e}}else for(s=e.child,s!==null&&(s.return=e);s!==null;){var a=s.dependencies;if(a!==null){o=s.child;for(var l=a.firstContext;l!==null;){if(l.context===r){if(s.tag===1){l=Er(-1,n&-n),l.tag=2;var c=s.updateQueue;if(c!==null){c=c.shared;var h=c.pending;h===null?l.next=l:(l.next=h.next,h.next=l),c.pending=l}}s.lanes|=n,l=s.alternate,l!==null&&(l.lanes|=n),Kp(s.return,n,e),a.lanes|=n;break}l=l.next}}else if(s.tag===10)o=s.type===e.type?null:s.child;else if(s.tag===18){if(o=s.return,o===null)throw Error(U(341));o.lanes|=n,a=o.alternate,a!==null&&(a.lanes|=n),Kp(o,n,e),o=s.sibling}else o=s.child;if(o!==null)o.return=s;else for(o=s;o!==null;){if(o===e){o=null;break}if(s=o.sibling,s!==null){s.return=o.return,o=s;break}o=o.return}s=o}Mt(t,e,i.children,n),e=e.child}return e;case 9:return i=e.type,r=e.pendingProps.children,ao(e,n),i=wn(i),r=r(i),e.flags|=1,Mt(t,e,r,n),e.child;case 14:return r=e.type,i=kn(r,e.pendingProps),i=kn(r.type,i),Aw(t,e,r,i,n);case 15:return mI(t,e,e.type,e.pendingProps,n);case 17:return r=e.type,i=e.pendingProps,i=e.elementType===r?i:kn(r,i),wc(t,e),e.tag=1,Qt(r)?(t=!0,Hc(e)):t=!1,ao(e,n),hI(e,r,i),Yp(e,r,i,n),Zp(null,e,r,!0,t,n);case 19:return wI(t,e,n);case 22:return gI(t,e,n)}throw Error(U(156,e.tag))};function LI(t,e){return uS(t,e)}function xP(t,e,n,r){this.tag=t,this.key=n,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.ref=null,this.pendingProps=e,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=r,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function yn(t,e,n,r){return new xP(t,e,n,r)}function Bg(t){return t=t.prototype,!(!t||!t.isReactComponent)}function CP(t){if(typeof t=="function")return Bg(t)?1:0;if(t!=null){if(t=t.$$typeof,t===og)return 11;if(t===ag)return 14}return 2}function gi(t,e){var n=t.alternate;return n===null?(n=yn(t.tag,e,t.key,t.mode),n.elementType=t.elementType,n.type=t.type,n.stateNode=t.stateNode,n.alternate=t,t.alternate=n):(n.pendingProps=e,n.type=t.type,n.flags=0,n.subtreeFlags=0,n.deletions=null),n.flags=t.flags&14680064,n.childLanes=t.childLanes,n.lanes=t.lanes,n.child=t.child,n.memoizedProps=t.memoizedProps,n.memoizedState=t.memoizedState,n.updateQueue=t.updateQueue,e=t.dependencies,n.dependencies=e===null?null:{lanes:e.lanes,firstContext:e.firstContext},n.sibling=t.sibling,n.index=t.index,n.ref=t.ref,n}function Sc(t,e,n,r,i,s){var o=2;if(r=t,typeof t=="function")Bg(t)&&(o=1);else if(typeof t=="string")o=5;else e:switch(t){case $s:return ns(n.children,i,s,e);case sg:o=8,i|=8;break;case wp:return t=yn(12,n,e,i|2),t.elementType=wp,t.lanes=s,t;case Ep:return t=yn(13,n,e,i),t.elementType=Ep,t.lanes=s,t;case Tp:return t=yn(19,n,e,i),t.elementType=Tp,t.lanes=s,t;case qT:return Jd(n,i,s,e);default:if(typeof t=="object"&&t!==null)switch(t.$$typeof){case $T:o=10;break e;case HT:o=9;break e;case og:o=11;break e;case ag:o=14;break e;case Kr:o=16,r=null;break e}throw Error(U(130,t==null?t:typeof t,""))}return e=yn(o,n,e,i),e.elementType=t,e.type=r,e.lanes=s,e}function ns(t,e,n,r){return t=yn(7,t,r,e),t.lanes=n,t}function Jd(t,e,n,r){return t=yn(22,t,r,e),t.elementType=qT,t.lanes=n,t.stateNode={isHidden:!1},t}function Vf(t,e,n){return t=yn(6,t,null,e),t.lanes=n,t}function Uf(t,e,n){return e=yn(4,t.children!==null?t.children:[],t.key,e),e.lanes=n,e.stateNode={containerInfo:t.containerInfo,pendingChildren:null,implementation:t.implementation},e}function kP(t,e,n,r,i){this.tag=e,this.containerInfo=t,this.finishedWork=this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.pendingContext=this.context=null,this.callbackPriority=0,this.eventTimes=wf(0),this.expirationTimes=wf(-1),this.entangledLanes=this.finishedLanes=this.mutableReadLanes=this.expiredLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=wf(0),this.identifierPrefix=r,this.onRecoverableError=i,this.mutableSourceEagerHydrationData=null}function zg(t,e,n,r,i,s,o,a,l){return t=new kP(t,e,n,a,l),e===1?(e=1,s===!0&&(e|=8)):e=0,s=yn(3,null,null,e),t.current=s,s.stateNode=t,s.memoizedState={element:r,isDehydrated:n,cache:null,transitions:null,pendingSuspenseBoundaries:null},xg(s),t}function AP(t,e,n){var r=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:Ws,key:r==null?null:""+r,children:t,containerInfo:e,implementation:n}}function jI(t){if(!t)return Ti;t=t._reactInternals;e:{if(Ss(t)!==t||t.tag!==1)throw Error(U(170));var e=t;do{switch(e.tag){case 3:e=e.stateNode.context;break e;case 1:if(Qt(e.type)){e=e.stateNode.__reactInternalMemoizedMergedChildContext;break e}}e=e.return}while(e!==null);throw Error(U(171))}if(t.tag===1){var n=t.type;if(Qt(n))return jS(t,n,e)}return e}function FI(t,e,n,r,i,s,o,a,l){return t=zg(n,r,!0,t,i,s,o,a,l),t.context=jI(null),n=t.current,r=Lt(),i=mi(n),s=Er(r,i),s.callback=e??null,fi(n,s,i),t.current.lanes=i,$l(t,i,r),Yt(t,r),t}function Zd(t,e,n,r){var i=e.current,s=Lt(),o=mi(i);return n=jI(n),e.context===null?e.context=n:e.pendingContext=n,e=Er(s,o),e.payload={element:t},r=r===void 0?null:r,r!==null&&(e.callback=r),t=fi(i,e,o),t!==null&&(On(t,i,o,s),yc(t,i,o)),o}function id(t){if(t=t.current,!t.child)return null;switch(t.child.tag){case 5:return t.child.stateNode;default:return t.child.stateNode}}function Uw(t,e){if(t=t.memoizedState,t!==null&&t.dehydrated!==null){var n=t.retryLane;t.retryLane=n!==0&&n<e?n:e}}function Wg(t,e){Uw(t,e),(t=t.alternate)&&Uw(t,e)}function RP(){return null}var VI=typeof reportError=="function"?reportError:function(t){console.error(t)};function $g(t){this._internalRoot=t}eh.prototype.render=$g.prototype.render=function(t){var e=this._internalRoot;if(e===null)throw Error(U(409));Zd(t,e,null,null)};eh.prototype.unmount=$g.prototype.unmount=function(){var t=this._internalRoot;if(t!==null){this._internalRoot=null;var e=t.containerInfo;cs(function(){Zd(null,t,null,null)}),e[kr]=null}};function eh(t){this._internalRoot=t}eh.prototype.unstable_scheduleHydration=function(t){if(t){var e=gS();t={blockedOn:null,target:t,priority:e};for(var n=0;n<Yr.length&&e!==0&&e<Yr[n].priority;n++);Yr.splice(n,0,t),n===0&&_S(t)}};function Hg(t){return!(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11)}function th(t){return!(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11&&(t.nodeType!==8||t.nodeValue!==" react-mount-point-unstable "))}function Bw(){}function bP(t,e,n,r,i){if(i){if(typeof r=="function"){var s=r;r=function(){var c=id(o);s.call(c)}}var o=FI(e,r,t,0,null,!1,!1,"",Bw);return t._reactRootContainer=o,t[kr]=o.current,ul(t.nodeType===8?t.parentNode:t),cs(),o}for(;i=t.lastChild;)t.removeChild(i);if(typeof r=="function"){var a=r;r=function(){var c=id(l);a.call(c)}}var l=zg(t,0,!1,null,null,!1,!1,"",Bw);return t._reactRootContainer=l,t[kr]=l.current,ul(t.nodeType===8?t.parentNode:t),cs(function(){Zd(e,l,n,r)}),l}function nh(t,e,n,r,i){var s=n._reactRootContainer;if(s){var o=s;if(typeof i=="function"){var a=i;i=function(){var l=id(o);a.call(l)}}Zd(e,o,t,i)}else o=bP(n,e,t,i,r);return id(o)}pS=function(t){switch(t.tag){case 3:var e=t.stateNode;if(e.current.memoizedState.isDehydrated){var n=Aa(e.pendingLanes);n!==0&&(cg(e,n|1),Yt(e,He()),!(ce&6)&&(To=He()+500,Ni()))}break;case 13:cs(function(){var r=Ar(t,1);if(r!==null){var i=Lt();On(r,t,1,i)}}),Wg(t,1)}};dg=function(t){if(t.tag===13){var e=Ar(t,134217728);if(e!==null){var n=Lt();On(e,t,134217728,n)}Wg(t,134217728)}};mS=function(t){if(t.tag===13){var e=mi(t),n=Ar(t,e);if(n!==null){var r=Lt();On(n,t,e,r)}Wg(t,e)}};gS=function(){return ve};yS=function(t,e){var n=ve;try{return ve=t,e()}finally{ve=n}};Np=function(t,e,n){switch(e){case"input":if(xp(t,n),e=n.name,n.type==="radio"&&e!=null){for(n=t;n.parentNode;)n=n.parentNode;for(n=n.querySelectorAll("input[name="+JSON.stringify(""+e)+'][type="radio"]'),e=0;e<n.length;e++){var r=n[e];if(r!==t&&r.form===t.form){var i=qd(r);if(!i)throw Error(U(90));KT(r),xp(r,i)}}}break;case"textarea":YT(t,n);break;case"select":e=n.value,e!=null&&ro(t,!!n.multiple,e,!1)}};rS=Fg;iS=cs;var PP={usingClientEntryPoint:!1,Events:[ql,Ks,qd,tS,nS,Fg]},pa={findFiberByHostInstance:Gi,bundleType:0,version:"18.3.1",rendererPackageName:"react-dom"},NP={bundleType:pa.bundleType,version:pa.version,rendererPackageName:pa.rendererPackageName,rendererConfig:pa.rendererConfig,overrideHookState:null,overrideHookStateDeletePath:null,overrideHookStateRenamePath:null,overrideProps:null,overridePropsDeletePath:null,overridePropsRenamePath:null,setErrorHandler:null,setSuspenseHandler:null,scheduleUpdate:null,currentDispatcherRef:jr.ReactCurrentDispatcher,findHostInstanceByFiber:function(t){return t=aS(t),t===null?null:t.stateNode},findFiberByHostInstance:pa.findFiberByHostInstance||RP,findHostInstancesForRefresh:null,scheduleRefresh:null,scheduleRoot:null,setRefreshHandler:null,getCurrentFiber:null,reconcilerVersion:"18.3.1-next-f1338f8080-20240426"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"){var Yu=__REACT_DEVTOOLS_GLOBAL_HOOK__;if(!Yu.isDisabled&&Yu.supportsFiber)try{zd=Yu.inject(NP),Gn=Yu}catch{}}un.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED=PP;un.createPortal=function(t,e){var n=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!Hg(e))throw Error(U(200));return AP(t,e,null,n)};un.createRoot=function(t,e){if(!Hg(t))throw Error(U(299));var n=!1,r="",i=VI;return e!=null&&(e.unstable_strictMode===!0&&(n=!0),e.identifierPrefix!==void 0&&(r=e.identifierPrefix),e.onRecoverableError!==void 0&&(i=e.onRecoverableError)),e=zg(t,1,!1,null,null,n,!1,r,i),t[kr]=e.current,ul(t.nodeType===8?t.parentNode:t),new $g(e)};un.findDOMNode=function(t){if(t==null)return null;if(t.nodeType===1)return t;var e=t._reactInternals;if(e===void 0)throw typeof t.render=="function"?Error(U(188)):(t=Object.keys(t).join(","),Error(U(268,t)));return t=aS(e),t=t===null?null:t.stateNode,t};un.flushSync=function(t){return cs(t)};un.hydrate=function(t,e,n){if(!th(e))throw Error(U(200));return nh(null,t,e,!0,n)};un.hydrateRoot=function(t,e,n){if(!Hg(t))throw Error(U(405));var r=n!=null&&n.hydratedSources||null,i=!1,s="",o=VI;if(n!=null&&(n.unstable_strictMode===!0&&(i=!0),n.identifierPrefix!==void 0&&(s=n.identifierPrefix),n.onRecoverableError!==void 0&&(o=n.onRecoverableError)),e=FI(e,null,t,1,n??null,i,!1,s,o),t[kr]=e.current,ul(t),r)for(t=0;t<r.length;t++)n=r[t],i=n._getVersion,i=i(n._source),e.mutableSourceEagerHydrationData==null?e.mutableSourceEagerHydrationData=[n,i]:e.mutableSourceEagerHydrationData.push(n,i);return new eh(e)};un.render=function(t,e,n){if(!th(e))throw Error(U(200));return nh(null,t,e,!1,n)};un.unmountComponentAtNode=function(t){if(!th(t))throw Error(U(40));return t._reactRootContainer?(cs(function(){nh(null,null,t,!1,function(){t._reactRootContainer=null,t[kr]=null})}),!0):!1};un.unstable_batchedUpdates=Fg;un.unstable_renderSubtreeIntoContainer=function(t,e,n,r){if(!th(n))throw Error(U(200));if(t==null||t._reactInternals===void 0)throw Error(U(38));return nh(t,e,n,!1,r)};un.version="18.3.1-next-f1338f8080-20240426";function UI(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(UI)}catch(t){console.error(t)}}UI(),UT.exports=un;var DP=UT.exports,BI,zw=DP;BI=zw.createRoot,zw.hydrateRoot;/**
 * @remix-run/router v1.23.2
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function _l(){return _l=Object.assign?Object.assign.bind():function(t){for(var e=1;e<arguments.length;e++){var n=arguments[e];for(var r in n)Object.prototype.hasOwnProperty.call(n,r)&&(t[r]=n[r])}return t},_l.apply(this,arguments)}var si;(function(t){t.Pop="POP",t.Push="PUSH",t.Replace="REPLACE"})(si||(si={}));const Ww="popstate";function OP(t){t===void 0&&(t={});function e(r,i){let{pathname:s,search:o,hash:a}=r.location;return dm("",{pathname:s,search:o,hash:a},i.state&&i.state.usr||null,i.state&&i.state.key||"default")}function n(r,i){return typeof i=="string"?i:zI(i)}return LP(e,n,null,t)}function Qe(t,e){if(t===!1||t===null||typeof t>"u")throw new Error(e)}function qg(t,e){if(!t){typeof console<"u"&&console.warn(e);try{throw new Error(e)}catch{}}}function MP(){return Math.random().toString(36).substr(2,8)}function $w(t,e){return{usr:t.state,key:t.key,idx:e}}function dm(t,e,n,r){return n===void 0&&(n=null),_l({pathname:typeof t=="string"?t:t.pathname,search:"",hash:""},typeof e=="string"?jo(e):e,{state:n,key:e&&e.key||r||MP()})}function zI(t){let{pathname:e="/",search:n="",hash:r=""}=t;return n&&n!=="?"&&(e+=n.charAt(0)==="?"?n:"?"+n),r&&r!=="#"&&(e+=r.charAt(0)==="#"?r:"#"+r),e}function jo(t){let e={};if(t){let n=t.indexOf("#");n>=0&&(e.hash=t.substr(n),t=t.substr(0,n));let r=t.indexOf("?");r>=0&&(e.search=t.substr(r),t=t.substr(0,r)),t&&(e.pathname=t)}return e}function LP(t,e,n,r){r===void 0&&(r={});let{window:i=document.defaultView,v5Compat:s=!1}=r,o=i.history,a=si.Pop,l=null,c=h();c==null&&(c=0,o.replaceState(_l({},o.state,{idx:c}),""));function h(){return(o.state||{idx:null}).idx}function f(){a=si.Pop;let b=h(),C=b==null?null:b-c;c=b,l&&l({action:a,location:A.location,delta:C})}function m(b,C){a=si.Push;let S=dm(A.location,b,C);c=h()+1;let k=$w(S,c),M=A.createHref(S);try{o.pushState(k,"",M)}catch(N){if(N instanceof DOMException&&N.name==="DataCloneError")throw N;i.location.assign(M)}s&&l&&l({action:a,location:A.location,delta:1})}function y(b,C){a=si.Replace;let S=dm(A.location,b,C);c=h();let k=$w(S,c),M=A.createHref(S);o.replaceState(k,"",M),s&&l&&l({action:a,location:A.location,delta:0})}function T(b){let C=i.location.origin!=="null"?i.location.origin:i.location.href,S=typeof b=="string"?b:zI(b);return S=S.replace(/ $/,"%20"),Qe(C,"No window.location.(origin|href) available to create URL for href: "+S),new URL(S,C)}let A={get action(){return a},get location(){return t(i,o)},listen(b){if(l)throw new Error("A history only accepts one active listener");return i.addEventListener(Ww,f),l=b,()=>{i.removeEventListener(Ww,f),l=null}},createHref(b){return e(i,b)},createURL:T,encodeLocation(b){let C=T(b);return{pathname:C.pathname,search:C.search,hash:C.hash}},push:m,replace:y,go(b){return o.go(b)}};return A}var Hw;(function(t){t.data="data",t.deferred="deferred",t.redirect="redirect",t.error="error"})(Hw||(Hw={}));function jP(t,e,n){return n===void 0&&(n="/"),FP(t,e,n)}function FP(t,e,n,r){let i=typeof e=="string"?jo(e):e,s=HI(i.pathname||"/",n);if(s==null)return null;let o=WI(t);VP(o);let a=null;for(let l=0;a==null&&l<o.length;++l){let c=XP(s);a=KP(o[l],c)}return a}function WI(t,e,n,r){e===void 0&&(e=[]),n===void 0&&(n=[]),r===void 0&&(r="");let i=(s,o,a)=>{let l={relativePath:a===void 0?s.path||"":a,caseSensitive:s.caseSensitive===!0,childrenIndex:o,route:s};l.relativePath.startsWith("/")&&(Qe(l.relativePath.startsWith(r),'Absolute route path "'+l.relativePath+'" nested under path '+('"'+r+'" is not valid. An absolute child route path ')+"must start with the combined path of all its parent routes."),l.relativePath=l.relativePath.slice(r.length));let c=rs([r,l.relativePath]),h=n.concat(l);s.children&&s.children.length>0&&(Qe(s.index!==!0,"Index routes must not have child routes. Please remove "+('all child routes from route path "'+c+'".')),WI(s.children,e,h,c)),!(s.path==null&&!s.index)&&e.push({path:c,score:qP(c,s.index),routesMeta:h})};return t.forEach((s,o)=>{var a;if(s.path===""||!((a=s.path)!=null&&a.includes("?")))i(s,o);else for(let l of $I(s.path))i(s,o,l)}),e}function $I(t){let e=t.split("/");if(e.length===0)return[];let[n,...r]=e,i=n.endsWith("?"),s=n.replace(/\?$/,"");if(r.length===0)return i?[s,""]:[s];let o=$I(r.join("/")),a=[];return a.push(...o.map(l=>l===""?s:[s,l].join("/"))),i&&a.push(...o),a.map(l=>t.startsWith("/")&&l===""?"/":l)}function VP(t){t.sort((e,n)=>e.score!==n.score?n.score-e.score:GP(e.routesMeta.map(r=>r.childrenIndex),n.routesMeta.map(r=>r.childrenIndex)))}const UP=/^:[\w-]+$/,BP=3,zP=2,WP=1,$P=10,HP=-2,qw=t=>t==="*";function qP(t,e){let n=t.split("/"),r=n.length;return n.some(qw)&&(r+=HP),e&&(r+=zP),n.filter(i=>!qw(i)).reduce((i,s)=>i+(UP.test(s)?BP:s===""?WP:$P),r)}function GP(t,e){return t.length===e.length&&t.slice(0,-1).every((r,i)=>r===e[i])?t[t.length-1]-e[e.length-1]:0}function KP(t,e,n){let{routesMeta:r}=t,i={},s="/",o=[];for(let a=0;a<r.length;++a){let l=r[a],c=a===r.length-1,h=s==="/"?e:e.slice(s.length)||"/",f=QP({path:l.relativePath,caseSensitive:l.caseSensitive,end:c},h),m=l.route;if(!f)return null;Object.assign(i,f.params),o.push({params:i,pathname:rs([s,f.pathname]),pathnameBase:nN(rs([s,f.pathnameBase])),route:m}),f.pathnameBase!=="/"&&(s=rs([s,f.pathnameBase]))}return o}function QP(t,e){typeof t=="string"&&(t={path:t,caseSensitive:!1,end:!0});let[n,r]=YP(t.path,t.caseSensitive,t.end),i=e.match(n);if(!i)return null;let s=i[0],o=s.replace(/(.)\/+$/,"$1"),a=i.slice(1);return{params:r.reduce((c,h,f)=>{let{paramName:m,isOptional:y}=h;if(m==="*"){let A=a[f]||"";o=s.slice(0,s.length-A.length).replace(/(.)\/+$/,"$1")}const T=a[f];return y&&!T?c[m]=void 0:c[m]=(T||"").replace(/%2F/g,"/"),c},{}),pathname:s,pathnameBase:o,pattern:t}}function YP(t,e,n){e===void 0&&(e=!1),n===void 0&&(n=!0),qg(t==="*"||!t.endsWith("*")||t.endsWith("/*"),'Route path "'+t+'" will be treated as if it were '+('"'+t.replace(/\*$/,"/*")+'" because the `*` character must ')+"always follow a `/` in the pattern. To get rid of this warning, "+('please change the route path to "'+t.replace(/\*$/,"/*")+'".'));let r=[],i="^"+t.replace(/\/*\*?$/,"").replace(/^\/*/,"/").replace(/[\\.*+^${}|()[\]]/g,"\\$&").replace(/\/:([\w-]+)(\?)?/g,(o,a,l)=>(r.push({paramName:a,isOptional:l!=null}),l?"/?([^\\/]+)?":"/([^\\/]+)"));return t.endsWith("*")?(r.push({paramName:"*"}),i+=t==="*"||t==="/*"?"(.*)$":"(?:\\/(.+)|\\/*)$"):n?i+="\\/*$":t!==""&&t!=="/"&&(i+="(?:(?=\\/|$))"),[new RegExp(i,e?void 0:"i"),r]}function XP(t){try{return t.split("/").map(e=>decodeURIComponent(e).replace(/\//g,"%2F")).join("/")}catch(e){return qg(!1,'The URL path "'+t+'" could not be decoded because it is is a malformed URL segment. This is probably due to a bad percent '+("encoding ("+e+").")),t}}function HI(t,e){if(e==="/")return t;if(!t.toLowerCase().startsWith(e.toLowerCase()))return null;let n=e.endsWith("/")?e.length-1:e.length,r=t.charAt(n);return r&&r!=="/"?null:t.slice(n)||"/"}const JP=/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i,ZP=t=>JP.test(t);function eN(t,e){e===void 0&&(e="/");let{pathname:n,search:r="",hash:i=""}=typeof t=="string"?jo(t):t,s;if(n)if(ZP(n))s=n;else{if(n.includes("//")){let o=n;n=n.replace(/\/\/+/g,"/"),qg(!1,"Pathnames cannot have embedded double slashes - normalizing "+(o+" -> "+n))}n.startsWith("/")?s=Gw(n.substring(1),"/"):s=Gw(n,e)}else s=e;return{pathname:s,search:rN(r),hash:iN(i)}}function Gw(t,e){let n=e.replace(/\/+$/,"").split("/");return t.split("/").forEach(i=>{i===".."?n.length>1&&n.pop():i!=="."&&n.push(i)}),n.length>1?n.join("/"):"/"}function Bf(t,e,n,r){return"Cannot include a '"+t+"' character in a manually specified "+("`to."+e+"` field ["+JSON.stringify(r)+"].  Please separate it out to the ")+("`to."+n+"` field. Alternatively you may provide the full path as ")+'a string in <Link to="..."> and the router will parse it for you.'}function tN(t){return t.filter((e,n)=>n===0||e.route.path&&e.route.path.length>0)}function qI(t,e){let n=tN(t);return e?n.map((r,i)=>i===n.length-1?r.pathname:r.pathnameBase):n.map(r=>r.pathnameBase)}function GI(t,e,n,r){r===void 0&&(r=!1);let i;typeof t=="string"?i=jo(t):(i=_l({},t),Qe(!i.pathname||!i.pathname.includes("?"),Bf("?","pathname","search",i)),Qe(!i.pathname||!i.pathname.includes("#"),Bf("#","pathname","hash",i)),Qe(!i.search||!i.search.includes("#"),Bf("#","search","hash",i)));let s=t===""||i.pathname==="",o=s?"/":i.pathname,a;if(o==null)a=n;else{let f=e.length-1;if(!r&&o.startsWith("..")){let m=o.split("/");for(;m[0]==="..";)m.shift(),f-=1;i.pathname=m.join("/")}a=f>=0?e[f]:"/"}let l=eN(i,a),c=o&&o!=="/"&&o.endsWith("/"),h=(s||o===".")&&n.endsWith("/");return!l.pathname.endsWith("/")&&(c||h)&&(l.pathname+="/"),l}const rs=t=>t.join("/").replace(/\/\/+/g,"/"),nN=t=>t.replace(/\/+$/,"").replace(/^\/*/,"/"),rN=t=>!t||t==="?"?"":t.startsWith("?")?t:"?"+t,iN=t=>!t||t==="#"?"":t.startsWith("#")?t:"#"+t;function sN(t){return t!=null&&typeof t.status=="number"&&typeof t.statusText=="string"&&typeof t.internal=="boolean"&&"data"in t}const KI=["post","put","patch","delete"];new Set(KI);const oN=["get",...KI];new Set(oN);/**
 * React Router v6.30.3
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function vl(){return vl=Object.assign?Object.assign.bind():function(t){for(var e=1;e<arguments.length;e++){var n=arguments[e];for(var r in n)Object.prototype.hasOwnProperty.call(n,r)&&(t[r]=n[r])}return t},vl.apply(this,arguments)}const Gg=P.createContext(null),aN=P.createContext(null),Kl=P.createContext(null),rh=P.createContext(null),Di=P.createContext({outlet:null,matches:[],isDataRoute:!1}),QI=P.createContext(null);function Ql(){return P.useContext(rh)!=null}function Fo(){return Ql()||Qe(!1),P.useContext(rh).location}function YI(t){P.useContext(Kl).static||P.useLayoutEffect(t)}function tr(){let{isDataRoute:t}=P.useContext(Di);return t?EN():lN()}function lN(){Ql()||Qe(!1);let t=P.useContext(Gg),{basename:e,future:n,navigator:r}=P.useContext(Kl),{matches:i}=P.useContext(Di),{pathname:s}=Fo(),o=JSON.stringify(qI(i,n.v7_relativeSplatPath)),a=P.useRef(!1);return YI(()=>{a.current=!0}),P.useCallback(function(c,h){if(h===void 0&&(h={}),!a.current)return;if(typeof c=="number"){r.go(c);return}let f=GI(c,JSON.parse(o),s,h.relative==="path");t==null&&e!=="/"&&(f.pathname=f.pathname==="/"?e:rs([e,f.pathname])),(h.replace?r.replace:r.push)(f,h.state,h)},[e,r,o,s,t])}function uN(){let{matches:t}=P.useContext(Di),e=t[t.length-1];return e?e.params:{}}function cN(t,e){return dN(t,e)}function dN(t,e,n,r){Ql()||Qe(!1);let{navigator:i}=P.useContext(Kl),{matches:s}=P.useContext(Di),o=s[s.length-1],a=o?o.params:{};o&&o.pathname;let l=o?o.pathnameBase:"/";o&&o.route;let c=Fo(),h;if(e){var f;let b=typeof e=="string"?jo(e):e;l==="/"||(f=b.pathname)!=null&&f.startsWith(l)||Qe(!1),h=b}else h=c;let m=h.pathname||"/",y=m;if(l!=="/"){let b=l.replace(/^\//,"").split("/");y="/"+m.replace(/^\//,"").split("/").slice(b.length).join("/")}let T=jP(t,{pathname:y}),A=gN(T&&T.map(b=>Object.assign({},b,{params:Object.assign({},a,b.params),pathname:rs([l,i.encodeLocation?i.encodeLocation(b.pathname).pathname:b.pathname]),pathnameBase:b.pathnameBase==="/"?l:rs([l,i.encodeLocation?i.encodeLocation(b.pathnameBase).pathname:b.pathnameBase])})),s,n,r);return e&&A?P.createElement(rh.Provider,{value:{location:vl({pathname:"/",search:"",hash:"",state:null,key:"default"},h),navigationType:si.Pop}},A):A}function hN(){let t=wN(),e=sN(t)?t.status+" "+t.statusText:t instanceof Error?t.message:JSON.stringify(t),n=t instanceof Error?t.stack:null,i={padding:"0.5rem",backgroundColor:"rgba(200,200,200, 0.5)"};return P.createElement(P.Fragment,null,P.createElement("h2",null,"Unexpected Application Error!"),P.createElement("h3",{style:{fontStyle:"italic"}},e),n?P.createElement("pre",{style:i},n):null,null)}const fN=P.createElement(hN,null);class pN extends P.Component{constructor(e){super(e),this.state={location:e.location,revalidation:e.revalidation,error:e.error}}static getDerivedStateFromError(e){return{error:e}}static getDerivedStateFromProps(e,n){return n.location!==e.location||n.revalidation!=="idle"&&e.revalidation==="idle"?{error:e.error,location:e.location,revalidation:e.revalidation}:{error:e.error!==void 0?e.error:n.error,location:n.location,revalidation:e.revalidation||n.revalidation}}componentDidCatch(e,n){console.error("React Router caught the following error during render",e,n)}render(){return this.state.error!==void 0?P.createElement(Di.Provider,{value:this.props.routeContext},P.createElement(QI.Provider,{value:this.state.error,children:this.props.component})):this.props.children}}function mN(t){let{routeContext:e,match:n,children:r}=t,i=P.useContext(Gg);return i&&i.static&&i.staticContext&&(n.route.errorElement||n.route.ErrorBoundary)&&(i.staticContext._deepestRenderedBoundaryId=n.route.id),P.createElement(Di.Provider,{value:e},r)}function gN(t,e,n,r){var i;if(e===void 0&&(e=[]),n===void 0&&(n=null),r===void 0&&(r=null),t==null){var s;if(!n)return null;if(n.errors)t=n.matches;else if((s=r)!=null&&s.v7_partialHydration&&e.length===0&&!n.initialized&&n.matches.length>0)t=n.matches;else return null}let o=t,a=(i=n)==null?void 0:i.errors;if(a!=null){let h=o.findIndex(f=>f.route.id&&(a==null?void 0:a[f.route.id])!==void 0);h>=0||Qe(!1),o=o.slice(0,Math.min(o.length,h+1))}let l=!1,c=-1;if(n&&r&&r.v7_partialHydration)for(let h=0;h<o.length;h++){let f=o[h];if((f.route.HydrateFallback||f.route.hydrateFallbackElement)&&(c=h),f.route.id){let{loaderData:m,errors:y}=n,T=f.route.loader&&m[f.route.id]===void 0&&(!y||y[f.route.id]===void 0);if(f.route.lazy||T){l=!0,c>=0?o=o.slice(0,c+1):o=[o[0]];break}}}return o.reduceRight((h,f,m)=>{let y,T=!1,A=null,b=null;n&&(y=a&&f.route.id?a[f.route.id]:void 0,A=f.route.errorElement||fN,l&&(c<0&&m===0?(TN("route-fallback"),T=!0,b=null):c===m&&(T=!0,b=f.route.hydrateFallbackElement||null)));let C=e.concat(o.slice(0,m+1)),S=()=>{let k;return y?k=A:T?k=b:f.route.Component?k=P.createElement(f.route.Component,null):f.route.element?k=f.route.element:k=h,P.createElement(mN,{match:f,routeContext:{outlet:h,matches:C,isDataRoute:n!=null},children:k})};return n&&(f.route.ErrorBoundary||f.route.errorElement||m===0)?P.createElement(pN,{location:n.location,revalidation:n.revalidation,component:A,error:y,children:S(),routeContext:{outlet:null,matches:C,isDataRoute:!0}}):S()},null)}var XI=function(t){return t.UseBlocker="useBlocker",t.UseRevalidator="useRevalidator",t.UseNavigateStable="useNavigate",t}(XI||{}),JI=function(t){return t.UseBlocker="useBlocker",t.UseLoaderData="useLoaderData",t.UseActionData="useActionData",t.UseRouteError="useRouteError",t.UseNavigation="useNavigation",t.UseRouteLoaderData="useRouteLoaderData",t.UseMatches="useMatches",t.UseRevalidator="useRevalidator",t.UseNavigateStable="useNavigate",t.UseRouteId="useRouteId",t}(JI||{});function yN(t){let e=P.useContext(Gg);return e||Qe(!1),e}function _N(t){let e=P.useContext(aN);return e||Qe(!1),e}function vN(t){let e=P.useContext(Di);return e||Qe(!1),e}function ZI(t){let e=vN(),n=e.matches[e.matches.length-1];return n.route.id||Qe(!1),n.route.id}function wN(){var t;let e=P.useContext(QI),n=_N(),r=ZI();return e!==void 0?e:(t=n.errors)==null?void 0:t[r]}function EN(){let{router:t}=yN(XI.UseNavigateStable),e=ZI(JI.UseNavigateStable),n=P.useRef(!1);return YI(()=>{n.current=!0}),P.useCallback(function(i,s){s===void 0&&(s={}),n.current&&(typeof i=="number"?t.navigate(i):t.navigate(i,vl({fromRouteId:e},s)))},[t,e])}const Kw={};function TN(t,e,n){Kw[t]||(Kw[t]=!0)}function SN(t,e){t==null||t.v7_startTransition,t==null||t.v7_relativeSplatPath}function hm(t){let{to:e,replace:n,state:r,relative:i}=t;Ql()||Qe(!1);let{future:s,static:o}=P.useContext(Kl),{matches:a}=P.useContext(Di),{pathname:l}=Fo(),c=tr(),h=GI(e,qI(a,s.v7_relativeSplatPath),l,i==="path"),f=JSON.stringify(h);return P.useEffect(()=>c(JSON.parse(f),{replace:n,state:r,relative:i}),[c,f,i,n,r]),null}function It(t){Qe(!1)}function IN(t){let{basename:e="/",children:n=null,location:r,navigationType:i=si.Pop,navigator:s,static:o=!1,future:a}=t;Ql()&&Qe(!1);let l=e.replace(/^\/*/,"/"),c=P.useMemo(()=>({basename:l,navigator:s,static:o,future:vl({v7_relativeSplatPath:!1},a)}),[l,a,s,o]);typeof r=="string"&&(r=jo(r));let{pathname:h="/",search:f="",hash:m="",state:y=null,key:T="default"}=r,A=P.useMemo(()=>{let b=HI(h,l);return b==null?null:{location:{pathname:b,search:f,hash:m,state:y,key:T},navigationType:i}},[l,h,f,m,y,T,i]);return A==null?null:P.createElement(Kl.Provider,{value:c},P.createElement(rh.Provider,{children:n,value:A}))}function Qw(t){let{children:e,location:n}=t;return cN(fm(e),n)}new Promise(()=>{});function fm(t,e){e===void 0&&(e=[]);let n=[];return P.Children.forEach(t,(r,i)=>{if(!P.isValidElement(r))return;let s=[...e,i];if(r.type===P.Fragment){n.push.apply(n,fm(r.props.children,s));return}r.type!==It&&Qe(!1),!r.props.index||!r.props.children||Qe(!1);let o={id:r.props.id||s.join("-"),caseSensitive:r.props.caseSensitive,element:r.props.element,Component:r.props.Component,index:r.props.index,path:r.props.path,loader:r.props.loader,action:r.props.action,errorElement:r.props.errorElement,ErrorBoundary:r.props.ErrorBoundary,hasErrorBoundary:r.props.ErrorBoundary!=null||r.props.errorElement!=null,shouldRevalidate:r.props.shouldRevalidate,handle:r.props.handle,lazy:r.props.lazy};r.props.children&&(o.children=fm(r.props.children,s)),n.push(o)}),n}/**
 * React Router DOM v6.30.3
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */const xN="6";try{window.__reactRouterVersion=xN}catch{}const CN="startTransition",Yw=TR[CN];function kN(t){let{basename:e,children:n,future:r,window:i}=t,s=P.useRef();s.current==null&&(s.current=OP({window:i,v5Compat:!0}));let o=s.current,[a,l]=P.useState({action:o.action,location:o.location}),{v7_startTransition:c}=r||{},h=P.useCallback(f=>{c&&Yw?Yw(()=>l(f)):l(f)},[l,c]);return P.useLayoutEffect(()=>o.listen(h),[o,h]),P.useEffect(()=>SN(r),[r]),P.createElement(IN,{basename:e,children:n,location:a.location,navigationType:a.action,navigator:o,future:r})}var Xw;(function(t){t.UseScrollRestoration="useScrollRestoration",t.UseSubmit="useSubmit",t.UseSubmitFetcher="useSubmitFetcher",t.UseFetcher="useFetcher",t.useViewTransitionState="useViewTransitionState"})(Xw||(Xw={}));var Jw;(function(t){t.UseFetcher="useFetcher",t.UseFetchers="useFetchers",t.UseScrollRestoration="useScrollRestoration"})(Jw||(Jw={}));var Zw={};/**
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
 */const ex={NODE_ADMIN:!1,SDK_VERSION:"${JSCORE_VERSION}"};/**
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
 */const B=function(t,e){if(!t)throw Vo(e)},Vo=function(t){return new Error("Firebase Database ("+ex.SDK_VERSION+") INTERNAL ASSERT FAILED: "+t)};/**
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
 */const tx=function(t){const e=[];let n=0;for(let r=0;r<t.length;r++){let i=t.charCodeAt(r);i<128?e[n++]=i:i<2048?(e[n++]=i>>6|192,e[n++]=i&63|128):(i&64512)===55296&&r+1<t.length&&(t.charCodeAt(r+1)&64512)===56320?(i=65536+((i&1023)<<10)+(t.charCodeAt(++r)&1023),e[n++]=i>>18|240,e[n++]=i>>12&63|128,e[n++]=i>>6&63|128,e[n++]=i&63|128):(e[n++]=i>>12|224,e[n++]=i>>6&63|128,e[n++]=i&63|128)}return e},AN=function(t){const e=[];let n=0,r=0;for(;n<t.length;){const i=t[n++];if(i<128)e[r++]=String.fromCharCode(i);else if(i>191&&i<224){const s=t[n++];e[r++]=String.fromCharCode((i&31)<<6|s&63)}else if(i>239&&i<365){const s=t[n++],o=t[n++],a=t[n++],l=((i&7)<<18|(s&63)<<12|(o&63)<<6|a&63)-65536;e[r++]=String.fromCharCode(55296+(l>>10)),e[r++]=String.fromCharCode(56320+(l&1023))}else{const s=t[n++],o=t[n++];e[r++]=String.fromCharCode((i&15)<<12|(s&63)<<6|o&63)}}return e.join("")},Kg={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(t,e){if(!Array.isArray(t))throw Error("encodeByteArray takes an array as a parameter");this.init_();const n=e?this.byteToCharMapWebSafe_:this.byteToCharMap_,r=[];for(let i=0;i<t.length;i+=3){const s=t[i],o=i+1<t.length,a=o?t[i+1]:0,l=i+2<t.length,c=l?t[i+2]:0,h=s>>2,f=(s&3)<<4|a>>4;let m=(a&15)<<2|c>>6,y=c&63;l||(y=64,o||(m=64)),r.push(n[h],n[f],n[m],n[y])}return r.join("")},encodeString(t,e){return this.HAS_NATIVE_SUPPORT&&!e?btoa(t):this.encodeByteArray(tx(t),e)},decodeString(t,e){return this.HAS_NATIVE_SUPPORT&&!e?atob(t):AN(this.decodeStringToByteArray(t,e))},decodeStringToByteArray(t,e){this.init_();const n=e?this.charToByteMapWebSafe_:this.charToByteMap_,r=[];for(let i=0;i<t.length;){const s=n[t.charAt(i++)],a=i<t.length?n[t.charAt(i)]:0;++i;const c=i<t.length?n[t.charAt(i)]:64;++i;const f=i<t.length?n[t.charAt(i)]:64;if(++i,s==null||a==null||c==null||f==null)throw new RN;const m=s<<2|a>>4;if(r.push(m),c!==64){const y=a<<4&240|c>>2;if(r.push(y),f!==64){const T=c<<6&192|f;r.push(T)}}}return r},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let t=0;t<this.ENCODED_VALS.length;t++)this.byteToCharMap_[t]=this.ENCODED_VALS.charAt(t),this.charToByteMap_[this.byteToCharMap_[t]]=t,this.byteToCharMapWebSafe_[t]=this.ENCODED_VALS_WEBSAFE.charAt(t),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[t]]=t,t>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(t)]=t,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(t)]=t)}}};class RN extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}}const nx=function(t){const e=tx(t);return Kg.encodeByteArray(e,!0)},sd=function(t){return nx(t).replace(/\./g,"")},od=function(t){try{return Kg.decodeString(t,!0)}catch(e){console.error("base64Decode failed: ",e)}return null};/**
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
 */function bN(t){return rx(void 0,t)}function rx(t,e){if(!(e instanceof Object))return e;switch(e.constructor){case Date:const n=e;return new Date(n.getTime());case Object:t===void 0&&(t={});break;case Array:t=[];break;default:return e}for(const n in e)!e.hasOwnProperty(n)||!PN(n)||(t[n]=rx(t[n],e[n]));return t}function PN(t){return t!=="__proto__"}/**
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
 */function NN(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}/**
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
 */const DN=()=>NN().__FIREBASE_DEFAULTS__,ON=()=>{if(typeof process>"u"||typeof Zw>"u")return;const t=Zw.__FIREBASE_DEFAULTS__;if(t)return JSON.parse(t)},MN=()=>{if(typeof document>"u")return;let t;try{t=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}const e=t&&od(t[1]);return e&&JSON.parse(e)},ih=()=>{try{return DN()||ON()||MN()}catch(t){console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${t}`);return}},ix=t=>{var e,n;return(n=(e=ih())===null||e===void 0?void 0:e.emulatorHosts)===null||n===void 0?void 0:n[t]},sx=t=>{const e=ix(t);if(!e)return;const n=e.lastIndexOf(":");if(n<=0||n+1===e.length)throw new Error(`Invalid host ${e} with no separate hostname and port!`);const r=parseInt(e.substring(n+1),10);return e[0]==="["?[e.substring(1,n-1),r]:[e.substring(0,n),r]},ox=()=>{var t;return(t=ih())===null||t===void 0?void 0:t.config},ax=t=>{var e;return(e=ih())===null||e===void 0?void 0:e[`_${t}`]};/**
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
 */class sh{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((e,n)=>{this.resolve=e,this.reject=n})}wrapCallback(e){return(n,r)=>{n?this.reject(n):this.resolve(r),typeof e=="function"&&(this.promise.catch(()=>{}),e.length===1?e(n):e(n,r))}}}/**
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
 */function lx(t,e){if(t.uid)throw new Error('The "uid" field is no longer supported by mockUserToken. Please use "sub" instead for Firebase Auth User ID.');const n={alg:"none",type:"JWT"},r=e||"demo-project",i=t.iat||0,s=t.sub||t.user_id;if(!s)throw new Error("mockUserToken must contain 'sub' or 'user_id' field!");const o=Object.assign({iss:`https://securetoken.google.com/${r}`,aud:r,iat:i,exp:i+3600,auth_time:i,sub:s,user_id:s,firebase:{sign_in_provider:"custom",identities:{}}},t);return[sd(JSON.stringify(n)),sd(JSON.stringify(o)),""].join(".")}/**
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
 */function Nt(){return typeof navigator<"u"&&typeof navigator.userAgent=="string"?navigator.userAgent:""}function Qg(){return typeof window<"u"&&!!(window.cordova||window.phonegap||window.PhoneGap)&&/ios|iphone|ipod|ipad|android|blackberry|iemobile/i.test(Nt())}function LN(){var t;const e=(t=ih())===null||t===void 0?void 0:t.forceEnvironment;if(e==="node")return!0;if(e==="browser")return!1;try{return Object.prototype.toString.call(global.process)==="[object process]"}catch{return!1}}function jN(){return typeof navigator<"u"&&navigator.userAgent==="Cloudflare-Workers"}function FN(){const t=typeof chrome=="object"?chrome.runtime:typeof browser=="object"?browser.runtime:void 0;return typeof t=="object"&&t.id!==void 0}function ux(){return typeof navigator=="object"&&navigator.product==="ReactNative"}function VN(){const t=Nt();return t.indexOf("MSIE ")>=0||t.indexOf("Trident/")>=0}function UN(){return ex.NODE_ADMIN===!0}function BN(){return!LN()&&!!navigator.userAgent&&navigator.userAgent.includes("Safari")&&!navigator.userAgent.includes("Chrome")}function cx(){try{return typeof indexedDB=="object"}catch{return!1}}function dx(){return new Promise((t,e)=>{try{let n=!0;const r="validate-browser-context-for-indexeddb-analytics-module",i=self.indexedDB.open(r);i.onsuccess=()=>{i.result.close(),n||self.indexedDB.deleteDatabase(r),t(!0)},i.onupgradeneeded=()=>{n=!1},i.onerror=()=>{var s;e(((s=i.error)===null||s===void 0?void 0:s.message)||"")}}catch(n){e(n)}})}function zN(){return!(typeof navigator>"u"||!navigator.cookieEnabled)}/**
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
 */const WN="FirebaseError";class nr extends Error{constructor(e,n,r){super(n),this.code=e,this.customData=r,this.name=WN,Object.setPrototypeOf(this,nr.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,Is.prototype.create)}}class Is{constructor(e,n,r){this.service=e,this.serviceName=n,this.errors=r}create(e,...n){const r=n[0]||{},i=`${this.service}/${e}`,s=this.errors[e],o=s?$N(s,r):"Error",a=`${this.serviceName}: ${o} (${i}).`;return new nr(i,a,r)}}function $N(t,e){return t.replace(HN,(n,r)=>{const i=e[r];return i!=null?String(i):`<${r}?>`})}const HN=/\{\$([^}]+)}/g;/**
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
 */function wl(t){return JSON.parse(t)}function lt(t){return JSON.stringify(t)}/**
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
 */const hx=function(t){let e={},n={},r={},i="";try{const s=t.split(".");e=wl(od(s[0])||""),n=wl(od(s[1])||""),i=s[2],r=n.d||{},delete n.d}catch{}return{header:e,claims:n,data:r,signature:i}},qN=function(t){const e=hx(t),n=e.claims;return!!n&&typeof n=="object"&&n.hasOwnProperty("iat")},GN=function(t){const e=hx(t).claims;return typeof e=="object"&&e.admin===!0};/**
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
 */function rr(t,e){return Object.prototype.hasOwnProperty.call(t,e)}function So(t,e){if(Object.prototype.hasOwnProperty.call(t,e))return t[e]}function pm(t){for(const e in t)if(Object.prototype.hasOwnProperty.call(t,e))return!1;return!0}function ad(t,e,n){const r={};for(const i in t)Object.prototype.hasOwnProperty.call(t,i)&&(r[i]=e.call(n,t[i],i,t));return r}function ld(t,e){if(t===e)return!0;const n=Object.keys(t),r=Object.keys(e);for(const i of n){if(!r.includes(i))return!1;const s=t[i],o=e[i];if(eE(s)&&eE(o)){if(!ld(s,o))return!1}else if(s!==o)return!1}for(const i of r)if(!n.includes(i))return!1;return!0}function eE(t){return t!==null&&typeof t=="object"}/**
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
 */function Uo(t){const e=[];for(const[n,r]of Object.entries(t))Array.isArray(r)?r.forEach(i=>{e.push(encodeURIComponent(n)+"="+encodeURIComponent(i))}):e.push(encodeURIComponent(n)+"="+encodeURIComponent(r));return e.length?"&"+e.join("&"):""}function ba(t){const e={};return t.replace(/^\?/,"").split("&").forEach(r=>{if(r){const[i,s]=r.split("=");e[decodeURIComponent(i)]=decodeURIComponent(s)}}),e}function Pa(t){const e=t.indexOf("?");if(!e)return"";const n=t.indexOf("#",e);return t.substring(e,n>0?n:void 0)}/**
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
 */class KN{constructor(){this.chain_=[],this.buf_=[],this.W_=[],this.pad_=[],this.inbuf_=0,this.total_=0,this.blockSize=512/8,this.pad_[0]=128;for(let e=1;e<this.blockSize;++e)this.pad_[e]=0;this.reset()}reset(){this.chain_[0]=1732584193,this.chain_[1]=4023233417,this.chain_[2]=2562383102,this.chain_[3]=271733878,this.chain_[4]=3285377520,this.inbuf_=0,this.total_=0}compress_(e,n){n||(n=0);const r=this.W_;if(typeof e=="string")for(let f=0;f<16;f++)r[f]=e.charCodeAt(n)<<24|e.charCodeAt(n+1)<<16|e.charCodeAt(n+2)<<8|e.charCodeAt(n+3),n+=4;else for(let f=0;f<16;f++)r[f]=e[n]<<24|e[n+1]<<16|e[n+2]<<8|e[n+3],n+=4;for(let f=16;f<80;f++){const m=r[f-3]^r[f-8]^r[f-14]^r[f-16];r[f]=(m<<1|m>>>31)&4294967295}let i=this.chain_[0],s=this.chain_[1],o=this.chain_[2],a=this.chain_[3],l=this.chain_[4],c,h;for(let f=0;f<80;f++){f<40?f<20?(c=a^s&(o^a),h=1518500249):(c=s^o^a,h=1859775393):f<60?(c=s&o|a&(s|o),h=2400959708):(c=s^o^a,h=3395469782);const m=(i<<5|i>>>27)+c+l+h+r[f]&4294967295;l=a,a=o,o=(s<<30|s>>>2)&4294967295,s=i,i=m}this.chain_[0]=this.chain_[0]+i&4294967295,this.chain_[1]=this.chain_[1]+s&4294967295,this.chain_[2]=this.chain_[2]+o&4294967295,this.chain_[3]=this.chain_[3]+a&4294967295,this.chain_[4]=this.chain_[4]+l&4294967295}update(e,n){if(e==null)return;n===void 0&&(n=e.length);const r=n-this.blockSize;let i=0;const s=this.buf_;let o=this.inbuf_;for(;i<n;){if(o===0)for(;i<=r;)this.compress_(e,i),i+=this.blockSize;if(typeof e=="string"){for(;i<n;)if(s[o]=e.charCodeAt(i),++o,++i,o===this.blockSize){this.compress_(s),o=0;break}}else for(;i<n;)if(s[o]=e[i],++o,++i,o===this.blockSize){this.compress_(s),o=0;break}}this.inbuf_=o,this.total_+=n}digest(){const e=[];let n=this.total_*8;this.inbuf_<56?this.update(this.pad_,56-this.inbuf_):this.update(this.pad_,this.blockSize-(this.inbuf_-56));for(let i=this.blockSize-1;i>=56;i--)this.buf_[i]=n&255,n/=256;this.compress_(this.buf_);let r=0;for(let i=0;i<5;i++)for(let s=24;s>=0;s-=8)e[r]=this.chain_[i]>>s&255,++r;return e}}function QN(t,e){const n=new YN(t,e);return n.subscribe.bind(n)}class YN{constructor(e,n){this.observers=[],this.unsubscribes=[],this.observerCount=0,this.task=Promise.resolve(),this.finalized=!1,this.onNoObservers=n,this.task.then(()=>{e(this)}).catch(r=>{this.error(r)})}next(e){this.forEachObserver(n=>{n.next(e)})}error(e){this.forEachObserver(n=>{n.error(e)}),this.close(e)}complete(){this.forEachObserver(e=>{e.complete()}),this.close()}subscribe(e,n,r){let i;if(e===void 0&&n===void 0&&r===void 0)throw new Error("Missing Observer.");XN(e,["next","error","complete"])?i=e:i={next:e,error:n,complete:r},i.next===void 0&&(i.next=zf),i.error===void 0&&(i.error=zf),i.complete===void 0&&(i.complete=zf);const s=this.unsubscribeOne.bind(this,this.observers.length);return this.finalized&&this.task.then(()=>{try{this.finalError?i.error(this.finalError):i.complete()}catch{}}),this.observers.push(i),s}unsubscribeOne(e){this.observers===void 0||this.observers[e]===void 0||(delete this.observers[e],this.observerCount-=1,this.observerCount===0&&this.onNoObservers!==void 0&&this.onNoObservers(this))}forEachObserver(e){if(!this.finalized)for(let n=0;n<this.observers.length;n++)this.sendOne(n,e)}sendOne(e,n){this.task.then(()=>{if(this.observers!==void 0&&this.observers[e]!==void 0)try{n(this.observers[e])}catch(r){typeof console<"u"&&console.error&&console.error(r)}})}close(e){this.finalized||(this.finalized=!0,e!==void 0&&(this.finalError=e),this.task.then(()=>{this.observers=void 0,this.onNoObservers=void 0}))}}function XN(t,e){if(typeof t!="object"||t===null)return!1;for(const n of e)if(n in t&&typeof t[n]=="function")return!0;return!1}function zf(){}function Yg(t,e){return`${t} failed: ${e} argument `}/**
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
 */const JN=function(t){const e=[];let n=0;for(let r=0;r<t.length;r++){let i=t.charCodeAt(r);if(i>=55296&&i<=56319){const s=i-55296;r++,B(r<t.length,"Surrogate pair missing trail surrogate.");const o=t.charCodeAt(r)-56320;i=65536+(s<<10)+o}i<128?e[n++]=i:i<2048?(e[n++]=i>>6|192,e[n++]=i&63|128):i<65536?(e[n++]=i>>12|224,e[n++]=i>>6&63|128,e[n++]=i&63|128):(e[n++]=i>>18|240,e[n++]=i>>12&63|128,e[n++]=i>>6&63|128,e[n++]=i&63|128)}return e},oh=function(t){let e=0;for(let n=0;n<t.length;n++){const r=t.charCodeAt(n);r<128?e++:r<2048?e+=2:r>=55296&&r<=56319?(e+=4,n++):e+=3}return e};/**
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
 */function pe(t){return t&&t._delegate?t._delegate:t}class Tn{constructor(e,n,r){this.name=e,this.instanceFactory=n,this.type=r,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(e){return this.instantiationMode=e,this}setMultipleInstances(e){return this.multipleInstances=e,this}setServiceProps(e){return this.serviceProps=e,this}setInstanceCreatedCallback(e){return this.onInstanceCreated=e,this}}/**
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
 */const $i="[DEFAULT]";/**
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
 */class ZN{constructor(e,n){this.name=e,this.container=n,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(e){const n=this.normalizeInstanceIdentifier(e);if(!this.instancesDeferred.has(n)){const r=new sh;if(this.instancesDeferred.set(n,r),this.isInitialized(n)||this.shouldAutoInitialize())try{const i=this.getOrInitializeService({instanceIdentifier:n});i&&r.resolve(i)}catch{}}return this.instancesDeferred.get(n).promise}getImmediate(e){var n;const r=this.normalizeInstanceIdentifier(e==null?void 0:e.identifier),i=(n=e==null?void 0:e.optional)!==null&&n!==void 0?n:!1;if(this.isInitialized(r)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:r})}catch(s){if(i)return null;throw s}else{if(i)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(e){if(e.name!==this.name)throw Error(`Mismatching Component ${e.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=e,!!this.shouldAutoInitialize()){if(tD(e))try{this.getOrInitializeService({instanceIdentifier:$i})}catch{}for(const[n,r]of this.instancesDeferred.entries()){const i=this.normalizeInstanceIdentifier(n);try{const s=this.getOrInitializeService({instanceIdentifier:i});r.resolve(s)}catch{}}}}clearInstance(e=$i){this.instancesDeferred.delete(e),this.instancesOptions.delete(e),this.instances.delete(e)}async delete(){const e=Array.from(this.instances.values());await Promise.all([...e.filter(n=>"INTERNAL"in n).map(n=>n.INTERNAL.delete()),...e.filter(n=>"_delete"in n).map(n=>n._delete())])}isComponentSet(){return this.component!=null}isInitialized(e=$i){return this.instances.has(e)}getOptions(e=$i){return this.instancesOptions.get(e)||{}}initialize(e={}){const{options:n={}}=e,r=this.normalizeInstanceIdentifier(e.instanceIdentifier);if(this.isInitialized(r))throw Error(`${this.name}(${r}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);const i=this.getOrInitializeService({instanceIdentifier:r,options:n});for(const[s,o]of this.instancesDeferred.entries()){const a=this.normalizeInstanceIdentifier(s);r===a&&o.resolve(i)}return i}onInit(e,n){var r;const i=this.normalizeInstanceIdentifier(n),s=(r=this.onInitCallbacks.get(i))!==null&&r!==void 0?r:new Set;s.add(e),this.onInitCallbacks.set(i,s);const o=this.instances.get(i);return o&&e(o,i),()=>{s.delete(e)}}invokeOnInitCallbacks(e,n){const r=this.onInitCallbacks.get(n);if(r)for(const i of r)try{i(e,n)}catch{}}getOrInitializeService({instanceIdentifier:e,options:n={}}){let r=this.instances.get(e);if(!r&&this.component&&(r=this.component.instanceFactory(this.container,{instanceIdentifier:eD(e),options:n}),this.instances.set(e,r),this.instancesOptions.set(e,n),this.invokeOnInitCallbacks(r,e),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,e,r)}catch{}return r||null}normalizeInstanceIdentifier(e=$i){return this.component?this.component.multipleInstances?e:$i:e}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}}function eD(t){return t===$i?void 0:t}function tD(t){return t.instantiationMode==="EAGER"}/**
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
 */class nD{constructor(e){this.name=e,this.providers=new Map}addComponent(e){const n=this.getProvider(e.name);if(n.isComponentSet())throw new Error(`Component ${e.name} has already been registered with ${this.name}`);n.setComponent(e)}addOrOverwriteComponent(e){this.getProvider(e.name).isComponentSet()&&this.providers.delete(e.name),this.addComponent(e)}getProvider(e){if(this.providers.has(e))return this.providers.get(e);const n=new ZN(e,this);return this.providers.set(e,n),n}getProviders(){return Array.from(this.providers.values())}}/**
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
 */var ae;(function(t){t[t.DEBUG=0]="DEBUG",t[t.VERBOSE=1]="VERBOSE",t[t.INFO=2]="INFO",t[t.WARN=3]="WARN",t[t.ERROR=4]="ERROR",t[t.SILENT=5]="SILENT"})(ae||(ae={}));const rD={debug:ae.DEBUG,verbose:ae.VERBOSE,info:ae.INFO,warn:ae.WARN,error:ae.ERROR,silent:ae.SILENT},iD=ae.INFO,sD={[ae.DEBUG]:"log",[ae.VERBOSE]:"log",[ae.INFO]:"info",[ae.WARN]:"warn",[ae.ERROR]:"error"},oD=(t,e,...n)=>{if(e<t.logLevel)return;const r=new Date().toISOString(),i=sD[e];if(i)console[i](`[${r}]  ${t.name}:`,...n);else throw new Error(`Attempted to log a message with an invalid logType (value: ${e})`)};class ah{constructor(e){this.name=e,this._logLevel=iD,this._logHandler=oD,this._userLogHandler=null}get logLevel(){return this._logLevel}set logLevel(e){if(!(e in ae))throw new TypeError(`Invalid value "${e}" assigned to \`logLevel\``);this._logLevel=e}setLogLevel(e){this._logLevel=typeof e=="string"?rD[e]:e}get logHandler(){return this._logHandler}set logHandler(e){if(typeof e!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=e}get userLogHandler(){return this._userLogHandler}set userLogHandler(e){this._userLogHandler=e}debug(...e){this._userLogHandler&&this._userLogHandler(this,ae.DEBUG,...e),this._logHandler(this,ae.DEBUG,...e)}log(...e){this._userLogHandler&&this._userLogHandler(this,ae.VERBOSE,...e),this._logHandler(this,ae.VERBOSE,...e)}info(...e){this._userLogHandler&&this._userLogHandler(this,ae.INFO,...e),this._logHandler(this,ae.INFO,...e)}warn(...e){this._userLogHandler&&this._userLogHandler(this,ae.WARN,...e),this._logHandler(this,ae.WARN,...e)}error(...e){this._userLogHandler&&this._userLogHandler(this,ae.ERROR,...e),this._logHandler(this,ae.ERROR,...e)}}const aD=(t,e)=>e.some(n=>t instanceof n);let tE,nE;function lD(){return tE||(tE=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function uD(){return nE||(nE=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}const fx=new WeakMap,mm=new WeakMap,px=new WeakMap,Wf=new WeakMap,Xg=new WeakMap;function cD(t){const e=new Promise((n,r)=>{const i=()=>{t.removeEventListener("success",s),t.removeEventListener("error",o)},s=()=>{n(Tr(t.result)),i()},o=()=>{r(t.error),i()};t.addEventListener("success",s),t.addEventListener("error",o)});return e.then(n=>{n instanceof IDBCursor&&fx.set(n,t)}).catch(()=>{}),Xg.set(e,t),e}function dD(t){if(mm.has(t))return;const e=new Promise((n,r)=>{const i=()=>{t.removeEventListener("complete",s),t.removeEventListener("error",o),t.removeEventListener("abort",o)},s=()=>{n(),i()},o=()=>{r(t.error||new DOMException("AbortError","AbortError")),i()};t.addEventListener("complete",s),t.addEventListener("error",o),t.addEventListener("abort",o)});mm.set(t,e)}let gm={get(t,e,n){if(t instanceof IDBTransaction){if(e==="done")return mm.get(t);if(e==="objectStoreNames")return t.objectStoreNames||px.get(t);if(e==="store")return n.objectStoreNames[1]?void 0:n.objectStore(n.objectStoreNames[0])}return Tr(t[e])},set(t,e,n){return t[e]=n,!0},has(t,e){return t instanceof IDBTransaction&&(e==="done"||e==="store")?!0:e in t}};function hD(t){gm=t(gm)}function fD(t){return t===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(e,...n){const r=t.call($f(this),e,...n);return px.set(r,e.sort?e.sort():[e]),Tr(r)}:uD().includes(t)?function(...e){return t.apply($f(this),e),Tr(fx.get(this))}:function(...e){return Tr(t.apply($f(this),e))}}function pD(t){return typeof t=="function"?fD(t):(t instanceof IDBTransaction&&dD(t),aD(t,lD())?new Proxy(t,gm):t)}function Tr(t){if(t instanceof IDBRequest)return cD(t);if(Wf.has(t))return Wf.get(t);const e=pD(t);return e!==t&&(Wf.set(t,e),Xg.set(e,t)),e}const $f=t=>Xg.get(t);function lh(t,e,{blocked:n,upgrade:r,blocking:i,terminated:s}={}){const o=indexedDB.open(t,e),a=Tr(o);return r&&o.addEventListener("upgradeneeded",l=>{r(Tr(o.result),l.oldVersion,l.newVersion,Tr(o.transaction),l)}),n&&o.addEventListener("blocked",l=>n(l.oldVersion,l.newVersion,l)),a.then(l=>{s&&l.addEventListener("close",()=>s()),i&&l.addEventListener("versionchange",c=>i(c.oldVersion,c.newVersion,c))}).catch(()=>{}),a}function Hf(t,{blocked:e}={}){const n=indexedDB.deleteDatabase(t);return e&&n.addEventListener("blocked",r=>e(r.oldVersion,r)),Tr(n).then(()=>{})}const mD=["get","getKey","getAll","getAllKeys","count"],gD=["put","add","delete","clear"],qf=new Map;function rE(t,e){if(!(t instanceof IDBDatabase&&!(e in t)&&typeof e=="string"))return;if(qf.get(e))return qf.get(e);const n=e.replace(/FromIndex$/,""),r=e!==n,i=gD.includes(n);if(!(n in(r?IDBIndex:IDBObjectStore).prototype)||!(i||mD.includes(n)))return;const s=async function(o,...a){const l=this.transaction(o,i?"readwrite":"readonly");let c=l.store;return r&&(c=c.index(a.shift())),(await Promise.all([c[n](...a),i&&l.done]))[0]};return qf.set(e,s),s}hD(t=>({...t,get:(e,n,r)=>rE(e,n)||t.get(e,n,r),has:(e,n)=>!!rE(e,n)||t.has(e,n)}));/**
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
 */class yD{constructor(e){this.container=e}getPlatformInfoString(){return this.container.getProviders().map(n=>{if(_D(n)){const r=n.getImmediate();return`${r.library}/${r.version}`}else return null}).filter(n=>n).join(" ")}}function _D(t){const e=t.getComponent();return(e==null?void 0:e.type)==="VERSION"}const ym="@firebase/app",iE="0.10.13";/**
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
 */const br=new ah("@firebase/app"),vD="@firebase/app-compat",wD="@firebase/analytics-compat",ED="@firebase/analytics",TD="@firebase/app-check-compat",SD="@firebase/app-check",ID="@firebase/auth",xD="@firebase/auth-compat",CD="@firebase/database",kD="@firebase/data-connect",AD="@firebase/database-compat",RD="@firebase/functions",bD="@firebase/functions-compat",PD="@firebase/installations",ND="@firebase/installations-compat",DD="@firebase/messaging",OD="@firebase/messaging-compat",MD="@firebase/performance",LD="@firebase/performance-compat",jD="@firebase/remote-config",FD="@firebase/remote-config-compat",VD="@firebase/storage",UD="@firebase/storage-compat",BD="@firebase/firestore",zD="@firebase/vertexai-preview",WD="@firebase/firestore-compat",$D="firebase",HD="10.14.1";/**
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
 */const _m="[DEFAULT]",qD={[ym]:"fire-core",[vD]:"fire-core-compat",[ED]:"fire-analytics",[wD]:"fire-analytics-compat",[SD]:"fire-app-check",[TD]:"fire-app-check-compat",[ID]:"fire-auth",[xD]:"fire-auth-compat",[CD]:"fire-rtdb",[kD]:"fire-data-connect",[AD]:"fire-rtdb-compat",[RD]:"fire-fn",[bD]:"fire-fn-compat",[PD]:"fire-iid",[ND]:"fire-iid-compat",[DD]:"fire-fcm",[OD]:"fire-fcm-compat",[MD]:"fire-perf",[LD]:"fire-perf-compat",[jD]:"fire-rc",[FD]:"fire-rc-compat",[VD]:"fire-gcs",[UD]:"fire-gcs-compat",[BD]:"fire-fst",[WD]:"fire-fst-compat",[zD]:"fire-vertex","fire-js":"fire-js",[$D]:"fire-js-all"};/**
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
 */const ud=new Map,GD=new Map,vm=new Map;function sE(t,e){try{t.container.addComponent(e)}catch(n){br.debug(`Component ${e.name} failed to register with FirebaseApp ${t.name}`,n)}}function Fn(t){const e=t.name;if(vm.has(e))return br.debug(`There were multiple attempts to register component ${e}.`),!1;vm.set(e,t);for(const n of ud.values())sE(n,t);for(const n of GD.values())sE(n,t);return!0}function xs(t,e){const n=t.container.getProvider("heartbeat").getImmediate({optional:!0});return n&&n.triggerHeartbeat(),t.container.getProvider(e)}function qn(t){return t.settings!==void 0}/**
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
 */const KD={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different options or config","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},yi=new Is("app","Firebase",KD);/**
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
 */class QD{constructor(e,n,r){this._isDeleted=!1,this._options=Object.assign({},e),this._config=Object.assign({},n),this._name=n.name,this._automaticDataCollectionEnabled=n.automaticDataCollectionEnabled,this._container=r,this.container.addComponent(new Tn("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(e){this.checkDestroyed(),this._automaticDataCollectionEnabled=e}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(e){this._isDeleted=e}checkDestroyed(){if(this.isDeleted)throw yi.create("app-deleted",{appName:this._name})}}/**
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
 */const Cs=HD;function mx(t,e={}){let n=t;typeof e!="object"&&(e={name:e});const r=Object.assign({name:_m,automaticDataCollectionEnabled:!1},e),i=r.name;if(typeof i!="string"||!i)throw yi.create("bad-app-name",{appName:String(i)});if(n||(n=ox()),!n)throw yi.create("no-options");const s=ud.get(i);if(s){if(ld(n,s.options)&&ld(r,s.config))return s;throw yi.create("duplicate-app",{appName:i})}const o=new nD(i);for(const l of vm.values())o.addComponent(l);const a=new QD(n,r,o);return ud.set(i,a),a}function uh(t=_m){const e=ud.get(t);if(!e&&t===_m&&ox())return mx();if(!e)throw yi.create("no-app",{appName:t});return e}function Xt(t,e,n){var r;let i=(r=qD[t])!==null&&r!==void 0?r:t;n&&(i+=`-${n}`);const s=i.match(/\s|\//),o=e.match(/\s|\//);if(s||o){const a=[`Unable to register library "${i}" with version "${e}":`];s&&a.push(`library name "${i}" contains illegal characters (whitespace or "/")`),s&&o&&a.push("and"),o&&a.push(`version name "${e}" contains illegal characters (whitespace or "/")`),br.warn(a.join(" "));return}Fn(new Tn(`${i}-version`,()=>({library:i,version:e}),"VERSION"))}/**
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
 */const YD="firebase-heartbeat-database",XD=1,El="firebase-heartbeat-store";let Gf=null;function gx(){return Gf||(Gf=lh(YD,XD,{upgrade:(t,e)=>{switch(e){case 0:try{t.createObjectStore(El)}catch(n){console.warn(n)}}}}).catch(t=>{throw yi.create("idb-open",{originalErrorMessage:t.message})})),Gf}async function JD(t){try{const n=(await gx()).transaction(El),r=await n.objectStore(El).get(yx(t));return await n.done,r}catch(e){if(e instanceof nr)br.warn(e.message);else{const n=yi.create("idb-get",{originalErrorMessage:e==null?void 0:e.message});br.warn(n.message)}}}async function oE(t,e){try{const r=(await gx()).transaction(El,"readwrite");await r.objectStore(El).put(e,yx(t)),await r.done}catch(n){if(n instanceof nr)br.warn(n.message);else{const r=yi.create("idb-set",{originalErrorMessage:n==null?void 0:n.message});br.warn(r.message)}}}function yx(t){return`${t.name}!${t.options.appId}`}/**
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
 */const ZD=1024,eO=30*24*60*60*1e3;class tO{constructor(e){this.container=e,this._heartbeatsCache=null;const n=this.container.getProvider("app").getImmediate();this._storage=new rO(n),this._heartbeatsCachePromise=this._storage.read().then(r=>(this._heartbeatsCache=r,r))}async triggerHeartbeat(){var e,n;try{const i=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),s=aE();return((e=this._heartbeatsCache)===null||e===void 0?void 0:e.heartbeats)==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,((n=this._heartbeatsCache)===null||n===void 0?void 0:n.heartbeats)==null)||this._heartbeatsCache.lastSentHeartbeatDate===s||this._heartbeatsCache.heartbeats.some(o=>o.date===s)?void 0:(this._heartbeatsCache.heartbeats.push({date:s,agent:i}),this._heartbeatsCache.heartbeats=this._heartbeatsCache.heartbeats.filter(o=>{const a=new Date(o.date).valueOf();return Date.now()-a<=eO}),this._storage.overwrite(this._heartbeatsCache))}catch(r){br.warn(r)}}async getHeartbeatsHeader(){var e;try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,((e=this._heartbeatsCache)===null||e===void 0?void 0:e.heartbeats)==null||this._heartbeatsCache.heartbeats.length===0)return"";const n=aE(),{heartbeatsToSend:r,unsentEntries:i}=nO(this._heartbeatsCache.heartbeats),s=sd(JSON.stringify({version:2,heartbeats:r}));return this._heartbeatsCache.lastSentHeartbeatDate=n,i.length>0?(this._heartbeatsCache.heartbeats=i,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),s}catch(n){return br.warn(n),""}}}function aE(){return new Date().toISOString().substring(0,10)}function nO(t,e=ZD){const n=[];let r=t.slice();for(const i of t){const s=n.find(o=>o.agent===i.agent);if(s){if(s.dates.push(i.date),lE(n)>e){s.dates.pop();break}}else if(n.push({agent:i.agent,dates:[i.date]}),lE(n)>e){n.pop();break}r=r.slice(1)}return{heartbeatsToSend:n,unsentEntries:r}}class rO{constructor(e){this.app=e,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return cx()?dx().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){const n=await JD(this.app);return n!=null&&n.heartbeats?n:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(e){var n;if(await this._canUseIndexedDBPromise){const i=await this.read();return oE(this.app,{lastSentHeartbeatDate:(n=e.lastSentHeartbeatDate)!==null&&n!==void 0?n:i.lastSentHeartbeatDate,heartbeats:e.heartbeats})}else return}async add(e){var n;if(await this._canUseIndexedDBPromise){const i=await this.read();return oE(this.app,{lastSentHeartbeatDate:(n=e.lastSentHeartbeatDate)!==null&&n!==void 0?n:i.lastSentHeartbeatDate,heartbeats:[...i.heartbeats,...e.heartbeats]})}else return}}function lE(t){return sd(JSON.stringify({version:2,heartbeats:t})).length}/**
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
 */function iO(t){Fn(new Tn("platform-logger",e=>new yD(e),"PRIVATE")),Fn(new Tn("heartbeat",e=>new tO(e),"PRIVATE")),Xt(ym,iE,t),Xt(ym,iE,"esm2017"),Xt("fire-js","")}iO("");function Jg(t,e){var n={};for(var r in t)Object.prototype.hasOwnProperty.call(t,r)&&e.indexOf(r)<0&&(n[r]=t[r]);if(t!=null&&typeof Object.getOwnPropertySymbols=="function")for(var i=0,r=Object.getOwnPropertySymbols(t);i<r.length;i++)e.indexOf(r[i])<0&&Object.prototype.propertyIsEnumerable.call(t,r[i])&&(n[r[i]]=t[r[i]]);return n}function _x(){return{"dependent-sdk-initialized-before-auth":"Another Firebase SDK was initialized and is trying to use Auth before Auth is initialized. Please be sure to call `initializeAuth` or `getAuth` before starting any other Firebase SDK."}}const sO=_x,vx=new Is("auth","Firebase",_x());/**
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
 */const cd=new ah("@firebase/auth");function oO(t,...e){cd.logLevel<=ae.WARN&&cd.warn(`Auth (${Cs}): ${t}`,...e)}function Ic(t,...e){cd.logLevel<=ae.ERROR&&cd.error(`Auth (${Cs}): ${t}`,...e)}/**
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
 */function Vn(t,...e){throw Zg(t,...e)}function Qn(t,...e){return Zg(t,...e)}function wx(t,e,n){const r=Object.assign(Object.assign({},sO()),{[e]:n});return new Is("auth","Firebase",r).create(e,{appName:t.name})}function Sr(t){return wx(t,"operation-not-supported-in-this-environment","Operations that alter the current user are not supported in conjunction with FirebaseServerApp")}function Zg(t,...e){if(typeof t!="string"){const n=e[0],r=[...e.slice(1)];return r[0]&&(r[0].appName=t.name),t._errorFactory.create(n,...r)}return vx.create(t,...e)}function Y(t,e,...n){if(!t)throw Zg(e,...n)}function yr(t){const e="INTERNAL ASSERTION FAILED: "+t;throw Ic(e),new Error(e)}function Pr(t,e){t||yr(e)}/**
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
 */function wm(){var t;return typeof self<"u"&&((t=self.location)===null||t===void 0?void 0:t.href)||""}function aO(){return uE()==="http:"||uE()==="https:"}function uE(){var t;return typeof self<"u"&&((t=self.location)===null||t===void 0?void 0:t.protocol)||null}/**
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
 */function lO(){return typeof navigator<"u"&&navigator&&"onLine"in navigator&&typeof navigator.onLine=="boolean"&&(aO()||FN()||"connection"in navigator)?navigator.onLine:!0}function uO(){if(typeof navigator>"u")return null;const t=navigator;return t.languages&&t.languages[0]||t.language||null}/**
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
 */class Yl{constructor(e,n){this.shortDelay=e,this.longDelay=n,Pr(n>e,"Short delay should be less than long delay!"),this.isMobile=Qg()||ux()}get(){return lO()?this.isMobile?this.longDelay:this.shortDelay:Math.min(5e3,this.shortDelay)}}/**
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
 */function ey(t,e){Pr(t.emulator,"Emulator should always be set here");const{url:n}=t.emulator;return e?`${n}${e.startsWith("/")?e.slice(1):e}`:n}/**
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
 */class Ex{static initialize(e,n,r){this.fetchImpl=e,n&&(this.headersImpl=n),r&&(this.responseImpl=r)}static fetch(){if(this.fetchImpl)return this.fetchImpl;if(typeof self<"u"&&"fetch"in self)return self.fetch;if(typeof globalThis<"u"&&globalThis.fetch)return globalThis.fetch;if(typeof fetch<"u")return fetch;yr("Could not find fetch implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static headers(){if(this.headersImpl)return this.headersImpl;if(typeof self<"u"&&"Headers"in self)return self.Headers;if(typeof globalThis<"u"&&globalThis.Headers)return globalThis.Headers;if(typeof Headers<"u")return Headers;yr("Could not find Headers implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static response(){if(this.responseImpl)return this.responseImpl;if(typeof self<"u"&&"Response"in self)return self.Response;if(typeof globalThis<"u"&&globalThis.Response)return globalThis.Response;if(typeof Response<"u")return Response;yr("Could not find Response implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}}/**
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
 */const cO={CREDENTIAL_MISMATCH:"custom-token-mismatch",MISSING_CUSTOM_TOKEN:"internal-error",INVALID_IDENTIFIER:"invalid-email",MISSING_CONTINUE_URI:"internal-error",INVALID_PASSWORD:"wrong-password",MISSING_PASSWORD:"missing-password",INVALID_LOGIN_CREDENTIALS:"invalid-credential",EMAIL_EXISTS:"email-already-in-use",PASSWORD_LOGIN_DISABLED:"operation-not-allowed",INVALID_IDP_RESPONSE:"invalid-credential",INVALID_PENDING_TOKEN:"invalid-credential",FEDERATED_USER_ID_ALREADY_LINKED:"credential-already-in-use",MISSING_REQ_TYPE:"internal-error",EMAIL_NOT_FOUND:"user-not-found",RESET_PASSWORD_EXCEED_LIMIT:"too-many-requests",EXPIRED_OOB_CODE:"expired-action-code",INVALID_OOB_CODE:"invalid-action-code",MISSING_OOB_CODE:"internal-error",CREDENTIAL_TOO_OLD_LOGIN_AGAIN:"requires-recent-login",INVALID_ID_TOKEN:"invalid-user-token",TOKEN_EXPIRED:"user-token-expired",USER_NOT_FOUND:"user-token-expired",TOO_MANY_ATTEMPTS_TRY_LATER:"too-many-requests",PASSWORD_DOES_NOT_MEET_REQUIREMENTS:"password-does-not-meet-requirements",INVALID_CODE:"invalid-verification-code",INVALID_SESSION_INFO:"invalid-verification-id",INVALID_TEMPORARY_PROOF:"invalid-credential",MISSING_SESSION_INFO:"missing-verification-id",SESSION_EXPIRED:"code-expired",MISSING_ANDROID_PACKAGE_NAME:"missing-android-pkg-name",UNAUTHORIZED_DOMAIN:"unauthorized-continue-uri",INVALID_OAUTH_CLIENT_ID:"invalid-oauth-client-id",ADMIN_ONLY_OPERATION:"admin-restricted-operation",INVALID_MFA_PENDING_CREDENTIAL:"invalid-multi-factor-session",MFA_ENROLLMENT_NOT_FOUND:"multi-factor-info-not-found",MISSING_MFA_ENROLLMENT_ID:"missing-multi-factor-info",MISSING_MFA_PENDING_CREDENTIAL:"missing-multi-factor-session",SECOND_FACTOR_EXISTS:"second-factor-already-in-use",SECOND_FACTOR_LIMIT_EXCEEDED:"maximum-second-factor-count-exceeded",BLOCKING_FUNCTION_ERROR_RESPONSE:"internal-error",RECAPTCHA_NOT_ENABLED:"recaptcha-not-enabled",MISSING_RECAPTCHA_TOKEN:"missing-recaptcha-token",INVALID_RECAPTCHA_TOKEN:"invalid-recaptcha-token",INVALID_RECAPTCHA_ACTION:"invalid-recaptcha-action",MISSING_CLIENT_TYPE:"missing-client-type",MISSING_RECAPTCHA_VERSION:"missing-recaptcha-version",INVALID_RECAPTCHA_VERSION:"invalid-recaptcha-version",INVALID_REQ_TYPE:"invalid-req-type"};/**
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
 */const dO=new Yl(3e4,6e4);function Fr(t,e){return t.tenantId&&!e.tenantId?Object.assign(Object.assign({},e),{tenantId:t.tenantId}):e}async function ir(t,e,n,r,i={}){return Tx(t,i,async()=>{let s={},o={};r&&(e==="GET"?o=r:s={body:JSON.stringify(r)});const a=Uo(Object.assign({key:t.config.apiKey},o)).slice(1),l=await t._getAdditionalHeaders();l["Content-Type"]="application/json",t.languageCode&&(l["X-Firebase-Locale"]=t.languageCode);const c=Object.assign({method:e,headers:l},s);return jN()||(c.referrerPolicy="no-referrer"),Ex.fetch()(Sx(t,t.config.apiHost,n,a),c)})}async function Tx(t,e,n){t._canInitEmulator=!1;const r=Object.assign(Object.assign({},cO),e);try{const i=new fO(t),s=await Promise.race([n(),i.promise]);i.clearNetworkTimeout();const o=await s.json();if("needConfirmation"in o)throw Xu(t,"account-exists-with-different-credential",o);if(s.ok&&!("errorMessage"in o))return o;{const a=s.ok?o.errorMessage:o.error.message,[l,c]=a.split(" : ");if(l==="FEDERATED_USER_ID_ALREADY_LINKED")throw Xu(t,"credential-already-in-use",o);if(l==="EMAIL_EXISTS")throw Xu(t,"email-already-in-use",o);if(l==="USER_DISABLED")throw Xu(t,"user-disabled",o);const h=r[l]||l.toLowerCase().replace(/[_\s]+/g,"-");if(c)throw wx(t,h,c);Vn(t,h)}}catch(i){if(i instanceof nr)throw i;Vn(t,"network-request-failed",{message:String(i)})}}async function Xl(t,e,n,r,i={}){const s=await ir(t,e,n,r,i);return"mfaPendingCredential"in s&&Vn(t,"multi-factor-auth-required",{_serverResponse:s}),s}function Sx(t,e,n,r){const i=`${e}${n}?${r}`;return t.config.emulator?ey(t.config,i):`${t.config.apiScheme}://${i}`}function hO(t){switch(t){case"ENFORCE":return"ENFORCE";case"AUDIT":return"AUDIT";case"OFF":return"OFF";default:return"ENFORCEMENT_STATE_UNSPECIFIED"}}class fO{constructor(e){this.auth=e,this.timer=null,this.promise=new Promise((n,r)=>{this.timer=setTimeout(()=>r(Qn(this.auth,"network-request-failed")),dO.get())})}clearNetworkTimeout(){clearTimeout(this.timer)}}function Xu(t,e,n){const r={appName:t.name};n.email&&(r.email=n.email),n.phoneNumber&&(r.phoneNumber=n.phoneNumber);const i=Qn(t,e,r);return i.customData._tokenResponse=n,i}function cE(t){return t!==void 0&&t.enterprise!==void 0}class pO{constructor(e){if(this.siteKey="",this.recaptchaEnforcementState=[],e.recaptchaKey===void 0)throw new Error("recaptchaKey undefined");this.siteKey=e.recaptchaKey.split("/")[3],this.recaptchaEnforcementState=e.recaptchaEnforcementState}getProviderEnforcementState(e){if(!this.recaptchaEnforcementState||this.recaptchaEnforcementState.length===0)return null;for(const n of this.recaptchaEnforcementState)if(n.provider&&n.provider===e)return hO(n.enforcementState);return null}isProviderEnabled(e){return this.getProviderEnforcementState(e)==="ENFORCE"||this.getProviderEnforcementState(e)==="AUDIT"}}async function mO(t,e){return ir(t,"GET","/v2/recaptchaConfig",Fr(t,e))}/**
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
 */async function gO(t,e){return ir(t,"POST","/v1/accounts:delete",e)}async function Ix(t,e){return ir(t,"POST","/v1/accounts:lookup",e)}/**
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
 */function Ha(t){if(t)try{const e=new Date(Number(t));if(!isNaN(e.getTime()))return e.toUTCString()}catch{}}async function yO(t,e=!1){const n=pe(t),r=await n.getIdToken(e),i=ty(r);Y(i&&i.exp&&i.auth_time&&i.iat,n.auth,"internal-error");const s=typeof i.firebase=="object"?i.firebase:void 0,o=s==null?void 0:s.sign_in_provider;return{claims:i,token:r,authTime:Ha(Kf(i.auth_time)),issuedAtTime:Ha(Kf(i.iat)),expirationTime:Ha(Kf(i.exp)),signInProvider:o||null,signInSecondFactor:(s==null?void 0:s.sign_in_second_factor)||null}}function Kf(t){return Number(t)*1e3}function ty(t){const[e,n,r]=t.split(".");if(e===void 0||n===void 0||r===void 0)return Ic("JWT malformed, contained fewer than 3 sections"),null;try{const i=od(n);return i?JSON.parse(i):(Ic("Failed to decode base64 JWT payload"),null)}catch(i){return Ic("Caught error parsing JWT payload as JSON",i==null?void 0:i.toString()),null}}function dE(t){const e=ty(t);return Y(e,"internal-error"),Y(typeof e.exp<"u","internal-error"),Y(typeof e.iat<"u","internal-error"),Number(e.exp)-Number(e.iat)}/**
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
 */async function Io(t,e,n=!1){if(n)return e;try{return await e}catch(r){throw r instanceof nr&&_O(r)&&t.auth.currentUser===t&&await t.auth.signOut(),r}}function _O({code:t}){return t==="auth/user-disabled"||t==="auth/user-token-expired"}/**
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
 */class vO{constructor(e){this.user=e,this.isRunning=!1,this.timerId=null,this.errorBackoff=3e4}_start(){this.isRunning||(this.isRunning=!0,this.schedule())}_stop(){this.isRunning&&(this.isRunning=!1,this.timerId!==null&&clearTimeout(this.timerId))}getInterval(e){var n;if(e){const r=this.errorBackoff;return this.errorBackoff=Math.min(this.errorBackoff*2,96e4),r}else{this.errorBackoff=3e4;const i=((n=this.user.stsTokenManager.expirationTime)!==null&&n!==void 0?n:0)-Date.now()-3e5;return Math.max(0,i)}}schedule(e=!1){if(!this.isRunning)return;const n=this.getInterval(e);this.timerId=setTimeout(async()=>{await this.iteration()},n)}async iteration(){try{await this.user.getIdToken(!0)}catch(e){(e==null?void 0:e.code)==="auth/network-request-failed"&&this.schedule(!0);return}this.schedule()}}/**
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
 */class Em{constructor(e,n){this.createdAt=e,this.lastLoginAt=n,this._initializeTime()}_initializeTime(){this.lastSignInTime=Ha(this.lastLoginAt),this.creationTime=Ha(this.createdAt)}_copy(e){this.createdAt=e.createdAt,this.lastLoginAt=e.lastLoginAt,this._initializeTime()}toJSON(){return{createdAt:this.createdAt,lastLoginAt:this.lastLoginAt}}}/**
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
 */async function dd(t){var e;const n=t.auth,r=await t.getIdToken(),i=await Io(t,Ix(n,{idToken:r}));Y(i==null?void 0:i.users.length,n,"internal-error");const s=i.users[0];t._notifyReloadListener(s);const o=!((e=s.providerUserInfo)===null||e===void 0)&&e.length?xx(s.providerUserInfo):[],a=EO(t.providerData,o),l=t.isAnonymous,c=!(t.email&&s.passwordHash)&&!(a!=null&&a.length),h=l?c:!1,f={uid:s.localId,displayName:s.displayName||null,photoURL:s.photoUrl||null,email:s.email||null,emailVerified:s.emailVerified||!1,phoneNumber:s.phoneNumber||null,tenantId:s.tenantId||null,providerData:a,metadata:new Em(s.createdAt,s.lastLoginAt),isAnonymous:h};Object.assign(t,f)}async function wO(t){const e=pe(t);await dd(e),await e.auth._persistUserIfCurrent(e),e.auth._notifyListenersIfCurrent(e)}function EO(t,e){return[...t.filter(r=>!e.some(i=>i.providerId===r.providerId)),...e]}function xx(t){return t.map(e=>{var{providerId:n}=e,r=Jg(e,["providerId"]);return{providerId:n,uid:r.rawId||"",displayName:r.displayName||null,email:r.email||null,phoneNumber:r.phoneNumber||null,photoURL:r.photoUrl||null}})}/**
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
 */async function TO(t,e){const n=await Tx(t,{},async()=>{const r=Uo({grant_type:"refresh_token",refresh_token:e}).slice(1),{tokenApiHost:i,apiKey:s}=t.config,o=Sx(t,i,"/v1/token",`key=${s}`),a=await t._getAdditionalHeaders();return a["Content-Type"]="application/x-www-form-urlencoded",Ex.fetch()(o,{method:"POST",headers:a,body:r})});return{accessToken:n.access_token,expiresIn:n.expires_in,refreshToken:n.refresh_token}}async function SO(t,e){return ir(t,"POST","/v2/accounts:revokeToken",Fr(t,e))}/**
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
 */class uo{constructor(){this.refreshToken=null,this.accessToken=null,this.expirationTime=null}get isExpired(){return!this.expirationTime||Date.now()>this.expirationTime-3e4}updateFromServerResponse(e){Y(e.idToken,"internal-error"),Y(typeof e.idToken<"u","internal-error"),Y(typeof e.refreshToken<"u","internal-error");const n="expiresIn"in e&&typeof e.expiresIn<"u"?Number(e.expiresIn):dE(e.idToken);this.updateTokensAndExpiration(e.idToken,e.refreshToken,n)}updateFromIdToken(e){Y(e.length!==0,"internal-error");const n=dE(e);this.updateTokensAndExpiration(e,null,n)}async getToken(e,n=!1){return!n&&this.accessToken&&!this.isExpired?this.accessToken:(Y(this.refreshToken,e,"user-token-expired"),this.refreshToken?(await this.refresh(e,this.refreshToken),this.accessToken):null)}clearRefreshToken(){this.refreshToken=null}async refresh(e,n){const{accessToken:r,refreshToken:i,expiresIn:s}=await TO(e,n);this.updateTokensAndExpiration(r,i,Number(s))}updateTokensAndExpiration(e,n,r){this.refreshToken=n||null,this.accessToken=e||null,this.expirationTime=Date.now()+r*1e3}static fromJSON(e,n){const{refreshToken:r,accessToken:i,expirationTime:s}=n,o=new uo;return r&&(Y(typeof r=="string","internal-error",{appName:e}),o.refreshToken=r),i&&(Y(typeof i=="string","internal-error",{appName:e}),o.accessToken=i),s&&(Y(typeof s=="number","internal-error",{appName:e}),o.expirationTime=s),o}toJSON(){return{refreshToken:this.refreshToken,accessToken:this.accessToken,expirationTime:this.expirationTime}}_assign(e){this.accessToken=e.accessToken,this.refreshToken=e.refreshToken,this.expirationTime=e.expirationTime}_clone(){return Object.assign(new uo,this.toJSON())}_performRefresh(){return yr("not implemented")}}/**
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
 */function $r(t,e){Y(typeof t=="string"||typeof t>"u","internal-error",{appName:e})}class _r{constructor(e){var{uid:n,auth:r,stsTokenManager:i}=e,s=Jg(e,["uid","auth","stsTokenManager"]);this.providerId="firebase",this.proactiveRefresh=new vO(this),this.reloadUserInfo=null,this.reloadListener=null,this.uid=n,this.auth=r,this.stsTokenManager=i,this.accessToken=i.accessToken,this.displayName=s.displayName||null,this.email=s.email||null,this.emailVerified=s.emailVerified||!1,this.phoneNumber=s.phoneNumber||null,this.photoURL=s.photoURL||null,this.isAnonymous=s.isAnonymous||!1,this.tenantId=s.tenantId||null,this.providerData=s.providerData?[...s.providerData]:[],this.metadata=new Em(s.createdAt||void 0,s.lastLoginAt||void 0)}async getIdToken(e){const n=await Io(this,this.stsTokenManager.getToken(this.auth,e));return Y(n,this.auth,"internal-error"),this.accessToken!==n&&(this.accessToken=n,await this.auth._persistUserIfCurrent(this),this.auth._notifyListenersIfCurrent(this)),n}getIdTokenResult(e){return yO(this,e)}reload(){return wO(this)}_assign(e){this!==e&&(Y(this.uid===e.uid,this.auth,"internal-error"),this.displayName=e.displayName,this.photoURL=e.photoURL,this.email=e.email,this.emailVerified=e.emailVerified,this.phoneNumber=e.phoneNumber,this.isAnonymous=e.isAnonymous,this.tenantId=e.tenantId,this.providerData=e.providerData.map(n=>Object.assign({},n)),this.metadata._copy(e.metadata),this.stsTokenManager._assign(e.stsTokenManager))}_clone(e){const n=new _r(Object.assign(Object.assign({},this),{auth:e,stsTokenManager:this.stsTokenManager._clone()}));return n.metadata._copy(this.metadata),n}_onReload(e){Y(!this.reloadListener,this.auth,"internal-error"),this.reloadListener=e,this.reloadUserInfo&&(this._notifyReloadListener(this.reloadUserInfo),this.reloadUserInfo=null)}_notifyReloadListener(e){this.reloadListener?this.reloadListener(e):this.reloadUserInfo=e}_startProactiveRefresh(){this.proactiveRefresh._start()}_stopProactiveRefresh(){this.proactiveRefresh._stop()}async _updateTokensIfNecessary(e,n=!1){let r=!1;e.idToken&&e.idToken!==this.stsTokenManager.accessToken&&(this.stsTokenManager.updateFromServerResponse(e),r=!0),n&&await dd(this),await this.auth._persistUserIfCurrent(this),r&&this.auth._notifyListenersIfCurrent(this)}async delete(){if(qn(this.auth.app))return Promise.reject(Sr(this.auth));const e=await this.getIdToken();return await Io(this,gO(this.auth,{idToken:e})),this.stsTokenManager.clearRefreshToken(),this.auth.signOut()}toJSON(){return Object.assign(Object.assign({uid:this.uid,email:this.email||void 0,emailVerified:this.emailVerified,displayName:this.displayName||void 0,isAnonymous:this.isAnonymous,photoURL:this.photoURL||void 0,phoneNumber:this.phoneNumber||void 0,tenantId:this.tenantId||void 0,providerData:this.providerData.map(e=>Object.assign({},e)),stsTokenManager:this.stsTokenManager.toJSON(),_redirectEventId:this._redirectEventId},this.metadata.toJSON()),{apiKey:this.auth.config.apiKey,appName:this.auth.name})}get refreshToken(){return this.stsTokenManager.refreshToken||""}static _fromJSON(e,n){var r,i,s,o,a,l,c,h;const f=(r=n.displayName)!==null&&r!==void 0?r:void 0,m=(i=n.email)!==null&&i!==void 0?i:void 0,y=(s=n.phoneNumber)!==null&&s!==void 0?s:void 0,T=(o=n.photoURL)!==null&&o!==void 0?o:void 0,A=(a=n.tenantId)!==null&&a!==void 0?a:void 0,b=(l=n._redirectEventId)!==null&&l!==void 0?l:void 0,C=(c=n.createdAt)!==null&&c!==void 0?c:void 0,S=(h=n.lastLoginAt)!==null&&h!==void 0?h:void 0,{uid:k,emailVerified:M,isAnonymous:N,providerData:L,stsTokenManager:E}=n;Y(k&&E,e,"internal-error");const _=uo.fromJSON(this.name,E);Y(typeof k=="string",e,"internal-error"),$r(f,e.name),$r(m,e.name),Y(typeof M=="boolean",e,"internal-error"),Y(typeof N=="boolean",e,"internal-error"),$r(y,e.name),$r(T,e.name),$r(A,e.name),$r(b,e.name),$r(C,e.name),$r(S,e.name);const v=new _r({uid:k,auth:e,email:m,emailVerified:M,displayName:f,isAnonymous:N,photoURL:T,phoneNumber:y,tenantId:A,stsTokenManager:_,createdAt:C,lastLoginAt:S});return L&&Array.isArray(L)&&(v.providerData=L.map(I=>Object.assign({},I))),b&&(v._redirectEventId=b),v}static async _fromIdTokenResponse(e,n,r=!1){const i=new uo;i.updateFromServerResponse(n);const s=new _r({uid:n.localId,auth:e,stsTokenManager:i,isAnonymous:r});return await dd(s),s}static async _fromGetAccountInfoResponse(e,n,r){const i=n.users[0];Y(i.localId!==void 0,"internal-error");const s=i.providerUserInfo!==void 0?xx(i.providerUserInfo):[],o=!(i.email&&i.passwordHash)&&!(s!=null&&s.length),a=new uo;a.updateFromIdToken(r);const l=new _r({uid:i.localId,auth:e,stsTokenManager:a,isAnonymous:o}),c={uid:i.localId,displayName:i.displayName||null,photoURL:i.photoUrl||null,email:i.email||null,emailVerified:i.emailVerified||!1,phoneNumber:i.phoneNumber||null,tenantId:i.tenantId||null,providerData:s,metadata:new Em(i.createdAt,i.lastLoginAt),isAnonymous:!(i.email&&i.passwordHash)&&!(s!=null&&s.length)};return Object.assign(l,c),l}}/**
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
 */const hE=new Map;function vr(t){Pr(t instanceof Function,"Expected a class definition");let e=hE.get(t);return e?(Pr(e instanceof t,"Instance stored in cache mismatched with class"),e):(e=new t,hE.set(t,e),e)}/**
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
 */class Cx{constructor(){this.type="NONE",this.storage={}}async _isAvailable(){return!0}async _set(e,n){this.storage[e]=n}async _get(e){const n=this.storage[e];return n===void 0?null:n}async _remove(e){delete this.storage[e]}_addListener(e,n){}_removeListener(e,n){}}Cx.type="NONE";const fE=Cx;/**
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
 */function xc(t,e,n){return`firebase:${t}:${e}:${n}`}class co{constructor(e,n,r){this.persistence=e,this.auth=n,this.userKey=r;const{config:i,name:s}=this.auth;this.fullUserKey=xc(this.userKey,i.apiKey,s),this.fullPersistenceKey=xc("persistence",i.apiKey,s),this.boundEventHandler=n._onStorageEvent.bind(n),this.persistence._addListener(this.fullUserKey,this.boundEventHandler)}setCurrentUser(e){return this.persistence._set(this.fullUserKey,e.toJSON())}async getCurrentUser(){const e=await this.persistence._get(this.fullUserKey);return e?_r._fromJSON(this.auth,e):null}removeCurrentUser(){return this.persistence._remove(this.fullUserKey)}savePersistenceForRedirect(){return this.persistence._set(this.fullPersistenceKey,this.persistence.type)}async setPersistence(e){if(this.persistence===e)return;const n=await this.getCurrentUser();if(await this.removeCurrentUser(),this.persistence=e,n)return this.setCurrentUser(n)}delete(){this.persistence._removeListener(this.fullUserKey,this.boundEventHandler)}static async create(e,n,r="authUser"){if(!n.length)return new co(vr(fE),e,r);const i=(await Promise.all(n.map(async c=>{if(await c._isAvailable())return c}))).filter(c=>c);let s=i[0]||vr(fE);const o=xc(r,e.config.apiKey,e.name);let a=null;for(const c of n)try{const h=await c._get(o);if(h){const f=_r._fromJSON(e,h);c!==s&&(a=f),s=c;break}}catch{}const l=i.filter(c=>c._shouldAllowMigration);return!s._shouldAllowMigration||!l.length?new co(s,e,r):(s=l[0],a&&await s._set(o,a.toJSON()),await Promise.all(n.map(async c=>{if(c!==s)try{await c._remove(o)}catch{}})),new co(s,e,r))}}/**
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
 */function pE(t){const e=t.toLowerCase();if(e.includes("opera/")||e.includes("opr/")||e.includes("opios/"))return"Opera";if(bx(e))return"IEMobile";if(e.includes("msie")||e.includes("trident/"))return"IE";if(e.includes("edge/"))return"Edge";if(kx(e))return"Firefox";if(e.includes("silk/"))return"Silk";if(Nx(e))return"Blackberry";if(Dx(e))return"Webos";if(Ax(e))return"Safari";if((e.includes("chrome/")||Rx(e))&&!e.includes("edge/"))return"Chrome";if(Px(e))return"Android";{const n=/([a-zA-Z\d\.]+)\/[a-zA-Z\d\.]*$/,r=t.match(n);if((r==null?void 0:r.length)===2)return r[1]}return"Other"}function kx(t=Nt()){return/firefox\//i.test(t)}function Ax(t=Nt()){const e=t.toLowerCase();return e.includes("safari/")&&!e.includes("chrome/")&&!e.includes("crios/")&&!e.includes("android")}function Rx(t=Nt()){return/crios\//i.test(t)}function bx(t=Nt()){return/iemobile/i.test(t)}function Px(t=Nt()){return/android/i.test(t)}function Nx(t=Nt()){return/blackberry/i.test(t)}function Dx(t=Nt()){return/webos/i.test(t)}function ny(t=Nt()){return/iphone|ipad|ipod/i.test(t)||/macintosh/i.test(t)&&/mobile/i.test(t)}function IO(t=Nt()){var e;return ny(t)&&!!(!((e=window.navigator)===null||e===void 0)&&e.standalone)}function xO(){return VN()&&document.documentMode===10}function Ox(t=Nt()){return ny(t)||Px(t)||Dx(t)||Nx(t)||/windows phone/i.test(t)||bx(t)}/**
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
 */function Mx(t,e=[]){let n;switch(t){case"Browser":n=pE(Nt());break;case"Worker":n=`${pE(Nt())}-${t}`;break;default:n=t}const r=e.length?e.join(","):"FirebaseCore-web";return`${n}/JsCore/${Cs}/${r}`}/**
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
 */class CO{constructor(e){this.auth=e,this.queue=[]}pushCallback(e,n){const r=s=>new Promise((o,a)=>{try{const l=e(s);o(l)}catch(l){a(l)}});r.onAbort=n,this.queue.push(r);const i=this.queue.length-1;return()=>{this.queue[i]=()=>Promise.resolve()}}async runMiddleware(e){if(this.auth.currentUser===e)return;const n=[];try{for(const r of this.queue)await r(e),r.onAbort&&n.push(r.onAbort)}catch(r){n.reverse();for(const i of n)try{i()}catch{}throw this.auth._errorFactory.create("login-blocked",{originalMessage:r==null?void 0:r.message})}}}/**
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
 */async function kO(t,e={}){return ir(t,"GET","/v2/passwordPolicy",Fr(t,e))}/**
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
 */const AO=6;class RO{constructor(e){var n,r,i,s;const o=e.customStrengthOptions;this.customStrengthOptions={},this.customStrengthOptions.minPasswordLength=(n=o.minPasswordLength)!==null&&n!==void 0?n:AO,o.maxPasswordLength&&(this.customStrengthOptions.maxPasswordLength=o.maxPasswordLength),o.containsLowercaseCharacter!==void 0&&(this.customStrengthOptions.containsLowercaseLetter=o.containsLowercaseCharacter),o.containsUppercaseCharacter!==void 0&&(this.customStrengthOptions.containsUppercaseLetter=o.containsUppercaseCharacter),o.containsNumericCharacter!==void 0&&(this.customStrengthOptions.containsNumericCharacter=o.containsNumericCharacter),o.containsNonAlphanumericCharacter!==void 0&&(this.customStrengthOptions.containsNonAlphanumericCharacter=o.containsNonAlphanumericCharacter),this.enforcementState=e.enforcementState,this.enforcementState==="ENFORCEMENT_STATE_UNSPECIFIED"&&(this.enforcementState="OFF"),this.allowedNonAlphanumericCharacters=(i=(r=e.allowedNonAlphanumericCharacters)===null||r===void 0?void 0:r.join(""))!==null&&i!==void 0?i:"",this.forceUpgradeOnSignin=(s=e.forceUpgradeOnSignin)!==null&&s!==void 0?s:!1,this.schemaVersion=e.schemaVersion}validatePassword(e){var n,r,i,s,o,a;const l={isValid:!0,passwordPolicy:this};return this.validatePasswordLengthOptions(e,l),this.validatePasswordCharacterOptions(e,l),l.isValid&&(l.isValid=(n=l.meetsMinPasswordLength)!==null&&n!==void 0?n:!0),l.isValid&&(l.isValid=(r=l.meetsMaxPasswordLength)!==null&&r!==void 0?r:!0),l.isValid&&(l.isValid=(i=l.containsLowercaseLetter)!==null&&i!==void 0?i:!0),l.isValid&&(l.isValid=(s=l.containsUppercaseLetter)!==null&&s!==void 0?s:!0),l.isValid&&(l.isValid=(o=l.containsNumericCharacter)!==null&&o!==void 0?o:!0),l.isValid&&(l.isValid=(a=l.containsNonAlphanumericCharacter)!==null&&a!==void 0?a:!0),l}validatePasswordLengthOptions(e,n){const r=this.customStrengthOptions.minPasswordLength,i=this.customStrengthOptions.maxPasswordLength;r&&(n.meetsMinPasswordLength=e.length>=r),i&&(n.meetsMaxPasswordLength=e.length<=i)}validatePasswordCharacterOptions(e,n){this.updatePasswordCharacterOptionsStatuses(n,!1,!1,!1,!1);let r;for(let i=0;i<e.length;i++)r=e.charAt(i),this.updatePasswordCharacterOptionsStatuses(n,r>="a"&&r<="z",r>="A"&&r<="Z",r>="0"&&r<="9",this.allowedNonAlphanumericCharacters.includes(r))}updatePasswordCharacterOptionsStatuses(e,n,r,i,s){this.customStrengthOptions.containsLowercaseLetter&&(e.containsLowercaseLetter||(e.containsLowercaseLetter=n)),this.customStrengthOptions.containsUppercaseLetter&&(e.containsUppercaseLetter||(e.containsUppercaseLetter=r)),this.customStrengthOptions.containsNumericCharacter&&(e.containsNumericCharacter||(e.containsNumericCharacter=i)),this.customStrengthOptions.containsNonAlphanumericCharacter&&(e.containsNonAlphanumericCharacter||(e.containsNonAlphanumericCharacter=s))}}/**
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
 */class bO{constructor(e,n,r,i){this.app=e,this.heartbeatServiceProvider=n,this.appCheckServiceProvider=r,this.config=i,this.currentUser=null,this.emulatorConfig=null,this.operations=Promise.resolve(),this.authStateSubscription=new mE(this),this.idTokenSubscription=new mE(this),this.beforeStateQueue=new CO(this),this.redirectUser=null,this.isProactiveRefreshEnabled=!1,this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION=1,this._canInitEmulator=!0,this._isInitialized=!1,this._deleted=!1,this._initializationPromise=null,this._popupRedirectResolver=null,this._errorFactory=vx,this._agentRecaptchaConfig=null,this._tenantRecaptchaConfigs={},this._projectPasswordPolicy=null,this._tenantPasswordPolicies={},this.lastNotifiedUid=void 0,this.languageCode=null,this.tenantId=null,this.settings={appVerificationDisabledForTesting:!1},this.frameworks=[],this.name=e.name,this.clientVersion=i.sdkClientVersion}_initializeWithPersistence(e,n){return n&&(this._popupRedirectResolver=vr(n)),this._initializationPromise=this.queue(async()=>{var r,i;if(!this._deleted&&(this.persistenceManager=await co.create(this,e),!this._deleted)){if(!((r=this._popupRedirectResolver)===null||r===void 0)&&r._shouldInitProactively)try{await this._popupRedirectResolver._initialize(this)}catch{}await this.initializeCurrentUser(n),this.lastNotifiedUid=((i=this.currentUser)===null||i===void 0?void 0:i.uid)||null,!this._deleted&&(this._isInitialized=!0)}}),this._initializationPromise}async _onStorageEvent(){if(this._deleted)return;const e=await this.assertedPersistence.getCurrentUser();if(!(!this.currentUser&&!e)){if(this.currentUser&&e&&this.currentUser.uid===e.uid){this._currentUser._assign(e),await this.currentUser.getIdToken();return}await this._updateCurrentUser(e,!0)}}async initializeCurrentUserFromIdToken(e){try{const n=await Ix(this,{idToken:e}),r=await _r._fromGetAccountInfoResponse(this,n,e);await this.directlySetCurrentUser(r)}catch(n){console.warn("FirebaseServerApp could not login user with provided authIdToken: ",n),await this.directlySetCurrentUser(null)}}async initializeCurrentUser(e){var n;if(qn(this.app)){const o=this.app.settings.authIdToken;return o?new Promise(a=>{setTimeout(()=>this.initializeCurrentUserFromIdToken(o).then(a,a))}):this.directlySetCurrentUser(null)}const r=await this.assertedPersistence.getCurrentUser();let i=r,s=!1;if(e&&this.config.authDomain){await this.getOrInitRedirectPersistenceManager();const o=(n=this.redirectUser)===null||n===void 0?void 0:n._redirectEventId,a=i==null?void 0:i._redirectEventId,l=await this.tryRedirectSignIn(e);(!o||o===a)&&(l!=null&&l.user)&&(i=l.user,s=!0)}if(!i)return this.directlySetCurrentUser(null);if(!i._redirectEventId){if(s)try{await this.beforeStateQueue.runMiddleware(i)}catch(o){i=r,this._popupRedirectResolver._overrideRedirectResult(this,()=>Promise.reject(o))}return i?this.reloadAndSetCurrentUserOrClear(i):this.directlySetCurrentUser(null)}return Y(this._popupRedirectResolver,this,"argument-error"),await this.getOrInitRedirectPersistenceManager(),this.redirectUser&&this.redirectUser._redirectEventId===i._redirectEventId?this.directlySetCurrentUser(i):this.reloadAndSetCurrentUserOrClear(i)}async tryRedirectSignIn(e){let n=null;try{n=await this._popupRedirectResolver._completeRedirectFn(this,e,!0)}catch{await this._setRedirectUser(null)}return n}async reloadAndSetCurrentUserOrClear(e){try{await dd(e)}catch(n){if((n==null?void 0:n.code)!=="auth/network-request-failed")return this.directlySetCurrentUser(null)}return this.directlySetCurrentUser(e)}useDeviceLanguage(){this.languageCode=uO()}async _delete(){this._deleted=!0}async updateCurrentUser(e){if(qn(this.app))return Promise.reject(Sr(this));const n=e?pe(e):null;return n&&Y(n.auth.config.apiKey===this.config.apiKey,this,"invalid-user-token"),this._updateCurrentUser(n&&n._clone(this))}async _updateCurrentUser(e,n=!1){if(!this._deleted)return e&&Y(this.tenantId===e.tenantId,this,"tenant-id-mismatch"),n||await this.beforeStateQueue.runMiddleware(e),this.queue(async()=>{await this.directlySetCurrentUser(e),this.notifyAuthListeners()})}async signOut(){return qn(this.app)?Promise.reject(Sr(this)):(await this.beforeStateQueue.runMiddleware(null),(this.redirectPersistenceManager||this._popupRedirectResolver)&&await this._setRedirectUser(null),this._updateCurrentUser(null,!0))}setPersistence(e){return qn(this.app)?Promise.reject(Sr(this)):this.queue(async()=>{await this.assertedPersistence.setPersistence(vr(e))})}_getRecaptchaConfig(){return this.tenantId==null?this._agentRecaptchaConfig:this._tenantRecaptchaConfigs[this.tenantId]}async validatePassword(e){this._getPasswordPolicyInternal()||await this._updatePasswordPolicy();const n=this._getPasswordPolicyInternal();return n.schemaVersion!==this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION?Promise.reject(this._errorFactory.create("unsupported-password-policy-schema-version",{})):n.validatePassword(e)}_getPasswordPolicyInternal(){return this.tenantId===null?this._projectPasswordPolicy:this._tenantPasswordPolicies[this.tenantId]}async _updatePasswordPolicy(){const e=await kO(this),n=new RO(e);this.tenantId===null?this._projectPasswordPolicy=n:this._tenantPasswordPolicies[this.tenantId]=n}_getPersistence(){return this.assertedPersistence.persistence.type}_updateErrorMap(e){this._errorFactory=new Is("auth","Firebase",e())}onAuthStateChanged(e,n,r){return this.registerStateListener(this.authStateSubscription,e,n,r)}beforeAuthStateChanged(e,n){return this.beforeStateQueue.pushCallback(e,n)}onIdTokenChanged(e,n,r){return this.registerStateListener(this.idTokenSubscription,e,n,r)}authStateReady(){return new Promise((e,n)=>{if(this.currentUser)e();else{const r=this.onAuthStateChanged(()=>{r(),e()},n)}})}async revokeAccessToken(e){if(this.currentUser){const n=await this.currentUser.getIdToken(),r={providerId:"apple.com",tokenType:"ACCESS_TOKEN",token:e,idToken:n};this.tenantId!=null&&(r.tenantId=this.tenantId),await SO(this,r)}}toJSON(){var e;return{apiKey:this.config.apiKey,authDomain:this.config.authDomain,appName:this.name,currentUser:(e=this._currentUser)===null||e===void 0?void 0:e.toJSON()}}async _setRedirectUser(e,n){const r=await this.getOrInitRedirectPersistenceManager(n);return e===null?r.removeCurrentUser():r.setCurrentUser(e)}async getOrInitRedirectPersistenceManager(e){if(!this.redirectPersistenceManager){const n=e&&vr(e)||this._popupRedirectResolver;Y(n,this,"argument-error"),this.redirectPersistenceManager=await co.create(this,[vr(n._redirectPersistence)],"redirectUser"),this.redirectUser=await this.redirectPersistenceManager.getCurrentUser()}return this.redirectPersistenceManager}async _redirectUserForId(e){var n,r;return this._isInitialized&&await this.queue(async()=>{}),((n=this._currentUser)===null||n===void 0?void 0:n._redirectEventId)===e?this._currentUser:((r=this.redirectUser)===null||r===void 0?void 0:r._redirectEventId)===e?this.redirectUser:null}async _persistUserIfCurrent(e){if(e===this.currentUser)return this.queue(async()=>this.directlySetCurrentUser(e))}_notifyListenersIfCurrent(e){e===this.currentUser&&this.notifyAuthListeners()}_key(){return`${this.config.authDomain}:${this.config.apiKey}:${this.name}`}_startProactiveRefresh(){this.isProactiveRefreshEnabled=!0,this.currentUser&&this._currentUser._startProactiveRefresh()}_stopProactiveRefresh(){this.isProactiveRefreshEnabled=!1,this.currentUser&&this._currentUser._stopProactiveRefresh()}get _currentUser(){return this.currentUser}notifyAuthListeners(){var e,n;if(!this._isInitialized)return;this.idTokenSubscription.next(this.currentUser);const r=(n=(e=this.currentUser)===null||e===void 0?void 0:e.uid)!==null&&n!==void 0?n:null;this.lastNotifiedUid!==r&&(this.lastNotifiedUid=r,this.authStateSubscription.next(this.currentUser))}registerStateListener(e,n,r,i){if(this._deleted)return()=>{};const s=typeof n=="function"?n:n.next.bind(n);let o=!1;const a=this._isInitialized?Promise.resolve():this._initializationPromise;if(Y(a,this,"internal-error"),a.then(()=>{o||s(this.currentUser)}),typeof n=="function"){const l=e.addObserver(n,r,i);return()=>{o=!0,l()}}else{const l=e.addObserver(n);return()=>{o=!0,l()}}}async directlySetCurrentUser(e){this.currentUser&&this.currentUser!==e&&this._currentUser._stopProactiveRefresh(),e&&this.isProactiveRefreshEnabled&&e._startProactiveRefresh(),this.currentUser=e,e?await this.assertedPersistence.setCurrentUser(e):await this.assertedPersistence.removeCurrentUser()}queue(e){return this.operations=this.operations.then(e,e),this.operations}get assertedPersistence(){return Y(this.persistenceManager,this,"internal-error"),this.persistenceManager}_logFramework(e){!e||this.frameworks.includes(e)||(this.frameworks.push(e),this.frameworks.sort(),this.clientVersion=Mx(this.config.clientPlatform,this._getFrameworks()))}_getFrameworks(){return this.frameworks}async _getAdditionalHeaders(){var e;const n={"X-Client-Version":this.clientVersion};this.app.options.appId&&(n["X-Firebase-gmpid"]=this.app.options.appId);const r=await((e=this.heartbeatServiceProvider.getImmediate({optional:!0}))===null||e===void 0?void 0:e.getHeartbeatsHeader());r&&(n["X-Firebase-Client"]=r);const i=await this._getAppCheckToken();return i&&(n["X-Firebase-AppCheck"]=i),n}async _getAppCheckToken(){var e;const n=await((e=this.appCheckServiceProvider.getImmediate({optional:!0}))===null||e===void 0?void 0:e.getToken());return n!=null&&n.error&&oO(`Error while retrieving App Check token: ${n.error}`),n==null?void 0:n.token}}function Oi(t){return pe(t)}class mE{constructor(e){this.auth=e,this.observer=null,this.addObserver=QN(n=>this.observer=n)}get next(){return Y(this.observer,this.auth,"internal-error"),this.observer.next.bind(this.observer)}}/**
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
 */let ch={async loadJS(){throw new Error("Unable to load external scripts")},recaptchaV2Script:"",recaptchaEnterpriseScript:"",gapiScript:""};function PO(t){ch=t}function Lx(t){return ch.loadJS(t)}function NO(){return ch.recaptchaEnterpriseScript}function DO(){return ch.gapiScript}function OO(t){return`__${t}${Math.floor(Math.random()*1e6)}`}const MO="recaptcha-enterprise",LO="NO_RECAPTCHA";class jO{constructor(e){this.type=MO,this.auth=Oi(e)}async verify(e="verify",n=!1){async function r(s){if(!n){if(s.tenantId==null&&s._agentRecaptchaConfig!=null)return s._agentRecaptchaConfig.siteKey;if(s.tenantId!=null&&s._tenantRecaptchaConfigs[s.tenantId]!==void 0)return s._tenantRecaptchaConfigs[s.tenantId].siteKey}return new Promise(async(o,a)=>{mO(s,{clientType:"CLIENT_TYPE_WEB",version:"RECAPTCHA_ENTERPRISE"}).then(l=>{if(l.recaptchaKey===void 0)a(new Error("recaptcha Enterprise site key undefined"));else{const c=new pO(l);return s.tenantId==null?s._agentRecaptchaConfig=c:s._tenantRecaptchaConfigs[s.tenantId]=c,o(c.siteKey)}}).catch(l=>{a(l)})})}function i(s,o,a){const l=window.grecaptcha;cE(l)?l.enterprise.ready(()=>{l.enterprise.execute(s,{action:e}).then(c=>{o(c)}).catch(()=>{o(LO)})}):a(Error("No reCAPTCHA enterprise script loaded."))}return new Promise((s,o)=>{r(this.auth).then(a=>{if(!n&&cE(window.grecaptcha))i(a,s,o);else{if(typeof window>"u"){o(new Error("RecaptchaVerifier is only supported in browser"));return}let l=NO();l.length!==0&&(l+=a),Lx(l).then(()=>{i(a,s,o)}).catch(c=>{o(c)})}}).catch(a=>{o(a)})})}}async function gE(t,e,n,r=!1){const i=new jO(t);let s;try{s=await i.verify(n)}catch{s=await i.verify(n,!0)}const o=Object.assign({},e);return r?Object.assign(o,{captchaResp:s}):Object.assign(o,{captchaResponse:s}),Object.assign(o,{clientType:"CLIENT_TYPE_WEB"}),Object.assign(o,{recaptchaVersion:"RECAPTCHA_ENTERPRISE"}),o}async function hd(t,e,n,r){var i;if(!((i=t._getRecaptchaConfig())===null||i===void 0)&&i.isProviderEnabled("EMAIL_PASSWORD_PROVIDER")){const s=await gE(t,e,n,n==="getOobCode");return r(t,s)}else return r(t,e).catch(async s=>{if(s.code==="auth/missing-recaptcha-token"){console.log(`${n} is protected by reCAPTCHA Enterprise for this project. Automatically triggering the reCAPTCHA flow and restarting the flow.`);const o=await gE(t,e,n,n==="getOobCode");return r(t,o)}else return Promise.reject(s)})}/**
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
 */function FO(t,e){const n=xs(t,"auth");if(n.isInitialized()){const i=n.getImmediate(),s=n.getOptions();if(ld(s,e??{}))return i;Vn(i,"already-initialized")}return n.initialize({options:e})}function VO(t,e){const n=(e==null?void 0:e.persistence)||[],r=(Array.isArray(n)?n:[n]).map(vr);e!=null&&e.errorMap&&t._updateErrorMap(e.errorMap),t._initializeWithPersistence(r,e==null?void 0:e.popupRedirectResolver)}function UO(t,e,n){const r=Oi(t);Y(r._canInitEmulator,r,"emulator-config-failed"),Y(/^https?:\/\//.test(e),r,"invalid-emulator-scheme");const i=!1,s=jx(e),{host:o,port:a}=BO(e),l=a===null?"":`:${a}`;r.config.emulator={url:`${s}//${o}${l}/`},r.settings.appVerificationDisabledForTesting=!0,r.emulatorConfig=Object.freeze({host:o,port:a,protocol:s.replace(":",""),options:Object.freeze({disableWarnings:i})}),zO()}function jx(t){const e=t.indexOf(":");return e<0?"":t.substr(0,e+1)}function BO(t){const e=jx(t),n=/(\/\/)?([^?#/]+)/.exec(t.substr(e.length));if(!n)return{host:"",port:null};const r=n[2].split("@").pop()||"",i=/^(\[[^\]]+\])(:|$)/.exec(r);if(i){const s=i[1];return{host:s,port:yE(r.substr(s.length+1))}}else{const[s,o]=r.split(":");return{host:s,port:yE(o)}}}function yE(t){if(!t)return null;const e=Number(t);return isNaN(e)?null:e}function zO(){function t(){const e=document.createElement("p"),n=e.style;e.innerText="Running in emulator mode. Do not use with production credentials.",n.position="fixed",n.width="100%",n.backgroundColor="#ffffff",n.border=".1em solid #000000",n.color="#b50000",n.bottom="0px",n.left="0px",n.margin="0px",n.zIndex="10000",n.textAlign="center",e.classList.add("firebase-emulator-warning"),document.body.appendChild(e)}typeof console<"u"&&typeof console.info=="function"&&console.info("WARNING: You are using the Auth Emulator, which is intended for local testing only.  Do not use with production credentials."),typeof window<"u"&&typeof document<"u"&&(document.readyState==="loading"?window.addEventListener("DOMContentLoaded",t):t())}/**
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
 */class ry{constructor(e,n){this.providerId=e,this.signInMethod=n}toJSON(){return yr("not implemented")}_getIdTokenResponse(e){return yr("not implemented")}_linkToIdToken(e,n){return yr("not implemented")}_getReauthenticationResolver(e){return yr("not implemented")}}async function WO(t,e){return ir(t,"POST","/v1/accounts:update",e)}async function $O(t,e){return ir(t,"POST","/v1/accounts:signUp",e)}/**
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
 */async function HO(t,e){return Xl(t,"POST","/v1/accounts:signInWithPassword",Fr(t,e))}async function qO(t,e){return ir(t,"POST","/v1/accounts:sendOobCode",Fr(t,e))}async function GO(t,e){return qO(t,e)}/**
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
 */async function KO(t,e){return Xl(t,"POST","/v1/accounts:signInWithEmailLink",Fr(t,e))}async function QO(t,e){return Xl(t,"POST","/v1/accounts:signInWithEmailLink",Fr(t,e))}/**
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
 */class Tl extends ry{constructor(e,n,r,i=null){super("password",r),this._email=e,this._password=n,this._tenantId=i}static _fromEmailAndPassword(e,n){return new Tl(e,n,"password")}static _fromEmailAndCode(e,n,r=null){return new Tl(e,n,"emailLink",r)}toJSON(){return{email:this._email,password:this._password,signInMethod:this.signInMethod,tenantId:this._tenantId}}static fromJSON(e){const n=typeof e=="string"?JSON.parse(e):e;if(n!=null&&n.email&&(n!=null&&n.password)){if(n.signInMethod==="password")return this._fromEmailAndPassword(n.email,n.password);if(n.signInMethod==="emailLink")return this._fromEmailAndCode(n.email,n.password,n.tenantId)}return null}async _getIdTokenResponse(e){switch(this.signInMethod){case"password":const n={returnSecureToken:!0,email:this._email,password:this._password,clientType:"CLIENT_TYPE_WEB"};return hd(e,n,"signInWithPassword",HO);case"emailLink":return KO(e,{email:this._email,oobCode:this._password});default:Vn(e,"internal-error")}}async _linkToIdToken(e,n){switch(this.signInMethod){case"password":const r={idToken:n,returnSecureToken:!0,email:this._email,password:this._password,clientType:"CLIENT_TYPE_WEB"};return hd(e,r,"signUpPassword",$O);case"emailLink":return QO(e,{idToken:n,email:this._email,oobCode:this._password});default:Vn(e,"internal-error")}}_getReauthenticationResolver(e){return this._getIdTokenResponse(e)}}/**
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
 */async function ho(t,e){return Xl(t,"POST","/v1/accounts:signInWithIdp",Fr(t,e))}/**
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
 */const YO="http://localhost";class ds extends ry{constructor(){super(...arguments),this.pendingToken=null}static _fromParams(e){const n=new ds(e.providerId,e.signInMethod);return e.idToken||e.accessToken?(e.idToken&&(n.idToken=e.idToken),e.accessToken&&(n.accessToken=e.accessToken),e.nonce&&!e.pendingToken&&(n.nonce=e.nonce),e.pendingToken&&(n.pendingToken=e.pendingToken)):e.oauthToken&&e.oauthTokenSecret?(n.accessToken=e.oauthToken,n.secret=e.oauthTokenSecret):Vn("argument-error"),n}toJSON(){return{idToken:this.idToken,accessToken:this.accessToken,secret:this.secret,nonce:this.nonce,pendingToken:this.pendingToken,providerId:this.providerId,signInMethod:this.signInMethod}}static fromJSON(e){const n=typeof e=="string"?JSON.parse(e):e,{providerId:r,signInMethod:i}=n,s=Jg(n,["providerId","signInMethod"]);if(!r||!i)return null;const o=new ds(r,i);return o.idToken=s.idToken||void 0,o.accessToken=s.accessToken||void 0,o.secret=s.secret,o.nonce=s.nonce,o.pendingToken=s.pendingToken||null,o}_getIdTokenResponse(e){const n=this.buildRequest();return ho(e,n)}_linkToIdToken(e,n){const r=this.buildRequest();return r.idToken=n,ho(e,r)}_getReauthenticationResolver(e){const n=this.buildRequest();return n.autoCreate=!1,ho(e,n)}buildRequest(){const e={requestUri:YO,returnSecureToken:!0};if(this.pendingToken)e.pendingToken=this.pendingToken;else{const n={};this.idToken&&(n.id_token=this.idToken),this.accessToken&&(n.access_token=this.accessToken),this.secret&&(n.oauth_token_secret=this.secret),n.providerId=this.providerId,this.nonce&&!this.pendingToken&&(n.nonce=this.nonce),e.postBody=Uo(n)}return e}}/**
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
 */function XO(t){switch(t){case"recoverEmail":return"RECOVER_EMAIL";case"resetPassword":return"PASSWORD_RESET";case"signIn":return"EMAIL_SIGNIN";case"verifyEmail":return"VERIFY_EMAIL";case"verifyAndChangeEmail":return"VERIFY_AND_CHANGE_EMAIL";case"revertSecondFactorAddition":return"REVERT_SECOND_FACTOR_ADDITION";default:return null}}function JO(t){const e=ba(Pa(t)).link,n=e?ba(Pa(e)).deep_link_id:null,r=ba(Pa(t)).deep_link_id;return(r?ba(Pa(r)).link:null)||r||n||e||t}class iy{constructor(e){var n,r,i,s,o,a;const l=ba(Pa(e)),c=(n=l.apiKey)!==null&&n!==void 0?n:null,h=(r=l.oobCode)!==null&&r!==void 0?r:null,f=XO((i=l.mode)!==null&&i!==void 0?i:null);Y(c&&h&&f,"argument-error"),this.apiKey=c,this.operation=f,this.code=h,this.continueUrl=(s=l.continueUrl)!==null&&s!==void 0?s:null,this.languageCode=(o=l.languageCode)!==null&&o!==void 0?o:null,this.tenantId=(a=l.tenantId)!==null&&a!==void 0?a:null}static parseLink(e){const n=JO(e);try{return new iy(n)}catch{return null}}}/**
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
 */class ks{constructor(){this.providerId=ks.PROVIDER_ID}static credential(e,n){return Tl._fromEmailAndPassword(e,n)}static credentialWithLink(e,n){const r=iy.parseLink(n);return Y(r,"argument-error"),Tl._fromEmailAndCode(e,r.code,r.tenantId)}}ks.PROVIDER_ID="password";ks.EMAIL_PASSWORD_SIGN_IN_METHOD="password";ks.EMAIL_LINK_SIGN_IN_METHOD="emailLink";/**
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
 */class Fx{constructor(e){this.providerId=e,this.defaultLanguageCode=null,this.customParameters={}}setDefaultLanguage(e){this.defaultLanguageCode=e}setCustomParameters(e){return this.customParameters=e,this}getCustomParameters(){return this.customParameters}}/**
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
 */class Jl extends Fx{constructor(){super(...arguments),this.scopes=[]}addScope(e){return this.scopes.includes(e)||this.scopes.push(e),this}getScopes(){return[...this.scopes]}}/**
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
 */class Jr extends Jl{constructor(){super("facebook.com")}static credential(e){return ds._fromParams({providerId:Jr.PROVIDER_ID,signInMethod:Jr.FACEBOOK_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return Jr.credentialFromTaggedObject(e)}static credentialFromError(e){return Jr.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return Jr.credential(e.oauthAccessToken)}catch{return null}}}Jr.FACEBOOK_SIGN_IN_METHOD="facebook.com";Jr.PROVIDER_ID="facebook.com";/**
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
 */class Zr extends Jl{constructor(){super("google.com"),this.addScope("profile")}static credential(e,n){return ds._fromParams({providerId:Zr.PROVIDER_ID,signInMethod:Zr.GOOGLE_SIGN_IN_METHOD,idToken:e,accessToken:n})}static credentialFromResult(e){return Zr.credentialFromTaggedObject(e)}static credentialFromError(e){return Zr.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:n,oauthAccessToken:r}=e;if(!n&&!r)return null;try{return Zr.credential(n,r)}catch{return null}}}Zr.GOOGLE_SIGN_IN_METHOD="google.com";Zr.PROVIDER_ID="google.com";/**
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
 */class ei extends Jl{constructor(){super("github.com")}static credential(e){return ds._fromParams({providerId:ei.PROVIDER_ID,signInMethod:ei.GITHUB_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return ei.credentialFromTaggedObject(e)}static credentialFromError(e){return ei.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return ei.credential(e.oauthAccessToken)}catch{return null}}}ei.GITHUB_SIGN_IN_METHOD="github.com";ei.PROVIDER_ID="github.com";/**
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
 */class ti extends Jl{constructor(){super("twitter.com")}static credential(e,n){return ds._fromParams({providerId:ti.PROVIDER_ID,signInMethod:ti.TWITTER_SIGN_IN_METHOD,oauthToken:e,oauthTokenSecret:n})}static credentialFromResult(e){return ti.credentialFromTaggedObject(e)}static credentialFromError(e){return ti.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthAccessToken:n,oauthTokenSecret:r}=e;if(!n||!r)return null;try{return ti.credential(n,r)}catch{return null}}}ti.TWITTER_SIGN_IN_METHOD="twitter.com";ti.PROVIDER_ID="twitter.com";/**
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
 */async function ZO(t,e){return Xl(t,"POST","/v1/accounts:signUp",Fr(t,e))}/**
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
 */class hs{constructor(e){this.user=e.user,this.providerId=e.providerId,this._tokenResponse=e._tokenResponse,this.operationType=e.operationType}static async _fromIdTokenResponse(e,n,r,i=!1){const s=await _r._fromIdTokenResponse(e,r,i),o=_E(r);return new hs({user:s,providerId:o,_tokenResponse:r,operationType:n})}static async _forOperation(e,n,r){await e._updateTokensIfNecessary(r,!0);const i=_E(r);return new hs({user:e,providerId:i,_tokenResponse:r,operationType:n})}}function _E(t){return t.providerId?t.providerId:"phoneNumber"in t?"phone":null}/**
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
 */class fd extends nr{constructor(e,n,r,i){var s;super(n.code,n.message),this.operationType=r,this.user=i,Object.setPrototypeOf(this,fd.prototype),this.customData={appName:e.name,tenantId:(s=e.tenantId)!==null&&s!==void 0?s:void 0,_serverResponse:n.customData._serverResponse,operationType:r}}static _fromErrorAndOperation(e,n,r,i){return new fd(e,n,r,i)}}function Vx(t,e,n,r){return(e==="reauthenticate"?n._getReauthenticationResolver(t):n._getIdTokenResponse(t)).catch(s=>{throw s.code==="auth/multi-factor-auth-required"?fd._fromErrorAndOperation(t,s,e,r):s})}async function eM(t,e,n=!1){const r=await Io(t,e._linkToIdToken(t.auth,await t.getIdToken()),n);return hs._forOperation(t,"link",r)}/**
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
 */async function Ux(t,e,n=!1){const{auth:r}=t;if(qn(r.app))return Promise.reject(Sr(r));const i="reauthenticate";try{const s=await Io(t,Vx(r,i,e,t),n);Y(s.idToken,r,"internal-error");const o=ty(s.idToken);Y(o,r,"internal-error");const{sub:a}=o;return Y(t.uid===a,r,"user-mismatch"),hs._forOperation(t,i,s)}catch(s){throw(s==null?void 0:s.code)==="auth/user-not-found"&&Vn(r,"user-mismatch"),s}}/**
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
 */async function Bx(t,e,n=!1){if(qn(t.app))return Promise.reject(Sr(t));const r="signIn",i=await Vx(t,r,e),s=await hs._fromIdTokenResponse(t,r,i);return n||await t._updateCurrentUser(s.user),s}async function tM(t,e){return Bx(Oi(t),e)}async function nM(t,e){return Ux(pe(t),e)}/**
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
 */async function zx(t){const e=Oi(t);e._getPasswordPolicyInternal()&&await e._updatePasswordPolicy()}async function rM(t,e,n){const r=Oi(t);await hd(r,{requestType:"PASSWORD_RESET",email:e,clientType:"CLIENT_TYPE_WEB"},"getOobCode",GO)}async function iM(t,e,n){if(qn(t.app))return Promise.reject(Sr(t));const r=Oi(t),o=await hd(r,{returnSecureToken:!0,email:e,password:n,clientType:"CLIENT_TYPE_WEB"},"signUpPassword",ZO).catch(l=>{throw l.code==="auth/password-does-not-meet-requirements"&&zx(t),l}),a=await hs._fromIdTokenResponse(r,"signIn",o);return await r._updateCurrentUser(a.user),a}function sM(t,e,n){return qn(t.app)?Promise.reject(Sr(t)):tM(pe(t),ks.credential(e,n)).catch(async r=>{throw r.code==="auth/password-does-not-meet-requirements"&&zx(t),r})}function oM(t,e){return aM(pe(t),null,e)}async function aM(t,e,n){const{auth:r}=t,s={idToken:await t.getIdToken(),returnSecureToken:!0};n&&(s.password=n);const o=await Io(t,WO(r,s));await t._updateTokensIfNecessary(o,!0)}function lM(t,e,n,r){return pe(t).onIdTokenChanged(e,n,r)}function uM(t,e,n){return pe(t).beforeAuthStateChanged(e,n)}function cM(t,e,n,r){return pe(t).onAuthStateChanged(e,n,r)}function dM(t){return pe(t).signOut()}const pd="__sak";/**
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
 */class Wx{constructor(e,n){this.storageRetriever=e,this.type=n}_isAvailable(){try{return this.storage?(this.storage.setItem(pd,"1"),this.storage.removeItem(pd),Promise.resolve(!0)):Promise.resolve(!1)}catch{return Promise.resolve(!1)}}_set(e,n){return this.storage.setItem(e,JSON.stringify(n)),Promise.resolve()}_get(e){const n=this.storage.getItem(e);return Promise.resolve(n?JSON.parse(n):null)}_remove(e){return this.storage.removeItem(e),Promise.resolve()}get storage(){return this.storageRetriever()}}/**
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
 */const hM=1e3,fM=10;class $x extends Wx{constructor(){super(()=>window.localStorage,"LOCAL"),this.boundEventHandler=(e,n)=>this.onStorageEvent(e,n),this.listeners={},this.localCache={},this.pollTimer=null,this.fallbackToPolling=Ox(),this._shouldAllowMigration=!0}forAllChangedKeys(e){for(const n of Object.keys(this.listeners)){const r=this.storage.getItem(n),i=this.localCache[n];r!==i&&e(n,i,r)}}onStorageEvent(e,n=!1){if(!e.key){this.forAllChangedKeys((o,a,l)=>{this.notifyListeners(o,l)});return}const r=e.key;n?this.detachListener():this.stopPolling();const i=()=>{const o=this.storage.getItem(r);!n&&this.localCache[r]===o||this.notifyListeners(r,o)},s=this.storage.getItem(r);xO()&&s!==e.newValue&&e.newValue!==e.oldValue?setTimeout(i,fM):i()}notifyListeners(e,n){this.localCache[e]=n;const r=this.listeners[e];if(r)for(const i of Array.from(r))i(n&&JSON.parse(n))}startPolling(){this.stopPolling(),this.pollTimer=setInterval(()=>{this.forAllChangedKeys((e,n,r)=>{this.onStorageEvent(new StorageEvent("storage",{key:e,oldValue:n,newValue:r}),!0)})},hM)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}attachListener(){window.addEventListener("storage",this.boundEventHandler)}detachListener(){window.removeEventListener("storage",this.boundEventHandler)}_addListener(e,n){Object.keys(this.listeners).length===0&&(this.fallbackToPolling?this.startPolling():this.attachListener()),this.listeners[e]||(this.listeners[e]=new Set,this.localCache[e]=this.storage.getItem(e)),this.listeners[e].add(n)}_removeListener(e,n){this.listeners[e]&&(this.listeners[e].delete(n),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&(this.detachListener(),this.stopPolling())}async _set(e,n){await super._set(e,n),this.localCache[e]=JSON.stringify(n)}async _get(e){const n=await super._get(e);return this.localCache[e]=JSON.stringify(n),n}async _remove(e){await super._remove(e),delete this.localCache[e]}}$x.type="LOCAL";const pM=$x;/**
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
 */class Hx extends Wx{constructor(){super(()=>window.sessionStorage,"SESSION")}_addListener(e,n){}_removeListener(e,n){}}Hx.type="SESSION";const qx=Hx;/**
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
 */function mM(t){return Promise.all(t.map(async e=>{try{return{fulfilled:!0,value:await e}}catch(n){return{fulfilled:!1,reason:n}}}))}/**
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
 */class dh{constructor(e){this.eventTarget=e,this.handlersMap={},this.boundEventHandler=this.handleEvent.bind(this)}static _getInstance(e){const n=this.receivers.find(i=>i.isListeningto(e));if(n)return n;const r=new dh(e);return this.receivers.push(r),r}isListeningto(e){return this.eventTarget===e}async handleEvent(e){const n=e,{eventId:r,eventType:i,data:s}=n.data,o=this.handlersMap[i];if(!(o!=null&&o.size))return;n.ports[0].postMessage({status:"ack",eventId:r,eventType:i});const a=Array.from(o).map(async c=>c(n.origin,s)),l=await mM(a);n.ports[0].postMessage({status:"done",eventId:r,eventType:i,response:l})}_subscribe(e,n){Object.keys(this.handlersMap).length===0&&this.eventTarget.addEventListener("message",this.boundEventHandler),this.handlersMap[e]||(this.handlersMap[e]=new Set),this.handlersMap[e].add(n)}_unsubscribe(e,n){this.handlersMap[e]&&n&&this.handlersMap[e].delete(n),(!n||this.handlersMap[e].size===0)&&delete this.handlersMap[e],Object.keys(this.handlersMap).length===0&&this.eventTarget.removeEventListener("message",this.boundEventHandler)}}dh.receivers=[];/**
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
 */function sy(t="",e=10){let n="";for(let r=0;r<e;r++)n+=Math.floor(Math.random()*10);return t+n}/**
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
 */class gM{constructor(e){this.target=e,this.handlers=new Set}removeMessageHandler(e){e.messageChannel&&(e.messageChannel.port1.removeEventListener("message",e.onMessage),e.messageChannel.port1.close()),this.handlers.delete(e)}async _send(e,n,r=50){const i=typeof MessageChannel<"u"?new MessageChannel:null;if(!i)throw new Error("connection_unavailable");let s,o;return new Promise((a,l)=>{const c=sy("",20);i.port1.start();const h=setTimeout(()=>{l(new Error("unsupported_event"))},r);o={messageChannel:i,onMessage(f){const m=f;if(m.data.eventId===c)switch(m.data.status){case"ack":clearTimeout(h),s=setTimeout(()=>{l(new Error("timeout"))},3e3);break;case"done":clearTimeout(s),a(m.data.response);break;default:clearTimeout(h),clearTimeout(s),l(new Error("invalid_response"));break}}},this.handlers.add(o),i.port1.addEventListener("message",o.onMessage),this.target.postMessage({eventType:e,eventId:c,data:n},[i.port2])}).finally(()=>{o&&this.removeMessageHandler(o)})}}/**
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
 */function Yn(){return window}function yM(t){Yn().location.href=t}/**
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
 */function Gx(){return typeof Yn().WorkerGlobalScope<"u"&&typeof Yn().importScripts=="function"}async function _M(){if(!(navigator!=null&&navigator.serviceWorker))return null;try{return(await navigator.serviceWorker.ready).active}catch{return null}}function vM(){var t;return((t=navigator==null?void 0:navigator.serviceWorker)===null||t===void 0?void 0:t.controller)||null}function wM(){return Gx()?self:null}/**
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
 */const Kx="firebaseLocalStorageDb",EM=1,md="firebaseLocalStorage",Qx="fbase_key";class Zl{constructor(e){this.request=e}toPromise(){return new Promise((e,n)=>{this.request.addEventListener("success",()=>{e(this.request.result)}),this.request.addEventListener("error",()=>{n(this.request.error)})})}}function hh(t,e){return t.transaction([md],e?"readwrite":"readonly").objectStore(md)}function TM(){const t=indexedDB.deleteDatabase(Kx);return new Zl(t).toPromise()}function Tm(){const t=indexedDB.open(Kx,EM);return new Promise((e,n)=>{t.addEventListener("error",()=>{n(t.error)}),t.addEventListener("upgradeneeded",()=>{const r=t.result;try{r.createObjectStore(md,{keyPath:Qx})}catch(i){n(i)}}),t.addEventListener("success",async()=>{const r=t.result;r.objectStoreNames.contains(md)?e(r):(r.close(),await TM(),e(await Tm()))})})}async function vE(t,e,n){const r=hh(t,!0).put({[Qx]:e,value:n});return new Zl(r).toPromise()}async function SM(t,e){const n=hh(t,!1).get(e),r=await new Zl(n).toPromise();return r===void 0?null:r.value}function wE(t,e){const n=hh(t,!0).delete(e);return new Zl(n).toPromise()}const IM=800,xM=3;class Yx{constructor(){this.type="LOCAL",this._shouldAllowMigration=!0,this.listeners={},this.localCache={},this.pollTimer=null,this.pendingWrites=0,this.receiver=null,this.sender=null,this.serviceWorkerReceiverAvailable=!1,this.activeServiceWorker=null,this._workerInitializationPromise=this.initializeServiceWorkerMessaging().then(()=>{},()=>{})}async _openDb(){return this.db?this.db:(this.db=await Tm(),this.db)}async _withRetries(e){let n=0;for(;;)try{const r=await this._openDb();return await e(r)}catch(r){if(n++>xM)throw r;this.db&&(this.db.close(),this.db=void 0)}}async initializeServiceWorkerMessaging(){return Gx()?this.initializeReceiver():this.initializeSender()}async initializeReceiver(){this.receiver=dh._getInstance(wM()),this.receiver._subscribe("keyChanged",async(e,n)=>({keyProcessed:(await this._poll()).includes(n.key)})),this.receiver._subscribe("ping",async(e,n)=>["keyChanged"])}async initializeSender(){var e,n;if(this.activeServiceWorker=await _M(),!this.activeServiceWorker)return;this.sender=new gM(this.activeServiceWorker);const r=await this.sender._send("ping",{},800);r&&!((e=r[0])===null||e===void 0)&&e.fulfilled&&!((n=r[0])===null||n===void 0)&&n.value.includes("keyChanged")&&(this.serviceWorkerReceiverAvailable=!0)}async notifyServiceWorker(e){if(!(!this.sender||!this.activeServiceWorker||vM()!==this.activeServiceWorker))try{await this.sender._send("keyChanged",{key:e},this.serviceWorkerReceiverAvailable?800:50)}catch{}}async _isAvailable(){try{if(!indexedDB)return!1;const e=await Tm();return await vE(e,pd,"1"),await wE(e,pd),!0}catch{}return!1}async _withPendingWrite(e){this.pendingWrites++;try{await e()}finally{this.pendingWrites--}}async _set(e,n){return this._withPendingWrite(async()=>(await this._withRetries(r=>vE(r,e,n)),this.localCache[e]=n,this.notifyServiceWorker(e)))}async _get(e){const n=await this._withRetries(r=>SM(r,e));return this.localCache[e]=n,n}async _remove(e){return this._withPendingWrite(async()=>(await this._withRetries(n=>wE(n,e)),delete this.localCache[e],this.notifyServiceWorker(e)))}async _poll(){const e=await this._withRetries(i=>{const s=hh(i,!1).getAll();return new Zl(s).toPromise()});if(!e)return[];if(this.pendingWrites!==0)return[];const n=[],r=new Set;if(e.length!==0)for(const{fbase_key:i,value:s}of e)r.add(i),JSON.stringify(this.localCache[i])!==JSON.stringify(s)&&(this.notifyListeners(i,s),n.push(i));for(const i of Object.keys(this.localCache))this.localCache[i]&&!r.has(i)&&(this.notifyListeners(i,null),n.push(i));return n}notifyListeners(e,n){this.localCache[e]=n;const r=this.listeners[e];if(r)for(const i of Array.from(r))i(n)}startPolling(){this.stopPolling(),this.pollTimer=setInterval(async()=>this._poll(),IM)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}_addListener(e,n){Object.keys(this.listeners).length===0&&this.startPolling(),this.listeners[e]||(this.listeners[e]=new Set,this._get(e)),this.listeners[e].add(n)}_removeListener(e,n){this.listeners[e]&&(this.listeners[e].delete(n),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&this.stopPolling()}}Yx.type="LOCAL";const CM=Yx;new Yl(3e4,6e4);/**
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
 */function kM(t,e){return e?vr(e):(Y(t._popupRedirectResolver,t,"argument-error"),t._popupRedirectResolver)}/**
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
 */class oy extends ry{constructor(e){super("custom","custom"),this.params=e}_getIdTokenResponse(e){return ho(e,this._buildIdpRequest())}_linkToIdToken(e,n){return ho(e,this._buildIdpRequest(n))}_getReauthenticationResolver(e){return ho(e,this._buildIdpRequest())}_buildIdpRequest(e){const n={requestUri:this.params.requestUri,sessionId:this.params.sessionId,postBody:this.params.postBody,tenantId:this.params.tenantId,pendingToken:this.params.pendingToken,returnSecureToken:!0,returnIdpCredential:!0};return e&&(n.idToken=e),n}}function AM(t){return Bx(t.auth,new oy(t),t.bypassAuthState)}function RM(t){const{auth:e,user:n}=t;return Y(n,e,"internal-error"),Ux(n,new oy(t),t.bypassAuthState)}async function bM(t){const{auth:e,user:n}=t;return Y(n,e,"internal-error"),eM(n,new oy(t),t.bypassAuthState)}/**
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
 */class Xx{constructor(e,n,r,i,s=!1){this.auth=e,this.resolver=r,this.user=i,this.bypassAuthState=s,this.pendingPromise=null,this.eventManager=null,this.filter=Array.isArray(n)?n:[n]}execute(){return new Promise(async(e,n)=>{this.pendingPromise={resolve:e,reject:n};try{this.eventManager=await this.resolver._initialize(this.auth),await this.onExecution(),this.eventManager.registerConsumer(this)}catch(r){this.reject(r)}})}async onAuthEvent(e){const{urlResponse:n,sessionId:r,postBody:i,tenantId:s,error:o,type:a}=e;if(o){this.reject(o);return}const l={auth:this.auth,requestUri:n,sessionId:r,tenantId:s||void 0,postBody:i||void 0,user:this.user,bypassAuthState:this.bypassAuthState};try{this.resolve(await this.getIdpTask(a)(l))}catch(c){this.reject(c)}}onError(e){this.reject(e)}getIdpTask(e){switch(e){case"signInViaPopup":case"signInViaRedirect":return AM;case"linkViaPopup":case"linkViaRedirect":return bM;case"reauthViaPopup":case"reauthViaRedirect":return RM;default:Vn(this.auth,"internal-error")}}resolve(e){Pr(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.resolve(e),this.unregisterAndCleanUp()}reject(e){Pr(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.reject(e),this.unregisterAndCleanUp()}unregisterAndCleanUp(){this.eventManager&&this.eventManager.unregisterConsumer(this),this.pendingPromise=null,this.cleanUp()}}/**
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
 */const PM=new Yl(2e3,1e4);class to extends Xx{constructor(e,n,r,i,s){super(e,n,i,s),this.provider=r,this.authWindow=null,this.pollId=null,to.currentPopupAction&&to.currentPopupAction.cancel(),to.currentPopupAction=this}async executeNotNull(){const e=await this.execute();return Y(e,this.auth,"internal-error"),e}async onExecution(){Pr(this.filter.length===1,"Popup operations only handle one event");const e=sy();this.authWindow=await this.resolver._openPopup(this.auth,this.provider,this.filter[0],e),this.authWindow.associatedEvent=e,this.resolver._originValidation(this.auth).catch(n=>{this.reject(n)}),this.resolver._isIframeWebStorageSupported(this.auth,n=>{n||this.reject(Qn(this.auth,"web-storage-unsupported"))}),this.pollUserCancellation()}get eventId(){var e;return((e=this.authWindow)===null||e===void 0?void 0:e.associatedEvent)||null}cancel(){this.reject(Qn(this.auth,"cancelled-popup-request"))}cleanUp(){this.authWindow&&this.authWindow.close(),this.pollId&&window.clearTimeout(this.pollId),this.authWindow=null,this.pollId=null,to.currentPopupAction=null}pollUserCancellation(){const e=()=>{var n,r;if(!((r=(n=this.authWindow)===null||n===void 0?void 0:n.window)===null||r===void 0)&&r.closed){this.pollId=window.setTimeout(()=>{this.pollId=null,this.reject(Qn(this.auth,"popup-closed-by-user"))},8e3);return}this.pollId=window.setTimeout(e,PM.get())};e()}}to.currentPopupAction=null;/**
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
 */const NM="pendingRedirect",Cc=new Map;class DM extends Xx{constructor(e,n,r=!1){super(e,["signInViaRedirect","linkViaRedirect","reauthViaRedirect","unknown"],n,void 0,r),this.eventId=null}async execute(){let e=Cc.get(this.auth._key());if(!e){try{const r=await OM(this.resolver,this.auth)?await super.execute():null;e=()=>Promise.resolve(r)}catch(n){e=()=>Promise.reject(n)}Cc.set(this.auth._key(),e)}return this.bypassAuthState||Cc.set(this.auth._key(),()=>Promise.resolve(null)),e()}async onAuthEvent(e){if(e.type==="signInViaRedirect")return super.onAuthEvent(e);if(e.type==="unknown"){this.resolve(null);return}if(e.eventId){const n=await this.auth._redirectUserForId(e.eventId);if(n)return this.user=n,super.onAuthEvent(e);this.resolve(null)}}async onExecution(){}cleanUp(){}}async function OM(t,e){const n=jM(e),r=LM(t);if(!await r._isAvailable())return!1;const i=await r._get(n)==="true";return await r._remove(n),i}function MM(t,e){Cc.set(t._key(),e)}function LM(t){return vr(t._redirectPersistence)}function jM(t){return xc(NM,t.config.apiKey,t.name)}async function FM(t,e,n=!1){if(qn(t.app))return Promise.reject(Sr(t));const r=Oi(t),i=kM(r,e),o=await new DM(r,i,n).execute();return o&&!n&&(delete o.user._redirectEventId,await r._persistUserIfCurrent(o.user),await r._setRedirectUser(null,e)),o}/**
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
 */const VM=10*60*1e3;class UM{constructor(e){this.auth=e,this.cachedEventUids=new Set,this.consumers=new Set,this.queuedRedirectEvent=null,this.hasHandledPotentialRedirect=!1,this.lastProcessedEventTime=Date.now()}registerConsumer(e){this.consumers.add(e),this.queuedRedirectEvent&&this.isEventForConsumer(this.queuedRedirectEvent,e)&&(this.sendToConsumer(this.queuedRedirectEvent,e),this.saveEventToCache(this.queuedRedirectEvent),this.queuedRedirectEvent=null)}unregisterConsumer(e){this.consumers.delete(e)}onEvent(e){if(this.hasEventBeenHandled(e))return!1;let n=!1;return this.consumers.forEach(r=>{this.isEventForConsumer(e,r)&&(n=!0,this.sendToConsumer(e,r),this.saveEventToCache(e))}),this.hasHandledPotentialRedirect||!BM(e)||(this.hasHandledPotentialRedirect=!0,n||(this.queuedRedirectEvent=e,n=!0)),n}sendToConsumer(e,n){var r;if(e.error&&!Jx(e)){const i=((r=e.error.code)===null||r===void 0?void 0:r.split("auth/")[1])||"internal-error";n.onError(Qn(this.auth,i))}else n.onAuthEvent(e)}isEventForConsumer(e,n){const r=n.eventId===null||!!e.eventId&&e.eventId===n.eventId;return n.filter.includes(e.type)&&r}hasEventBeenHandled(e){return Date.now()-this.lastProcessedEventTime>=VM&&this.cachedEventUids.clear(),this.cachedEventUids.has(EE(e))}saveEventToCache(e){this.cachedEventUids.add(EE(e)),this.lastProcessedEventTime=Date.now()}}function EE(t){return[t.type,t.eventId,t.sessionId,t.tenantId].filter(e=>e).join("-")}function Jx({type:t,error:e}){return t==="unknown"&&(e==null?void 0:e.code)==="auth/no-auth-event"}function BM(t){switch(t.type){case"signInViaRedirect":case"linkViaRedirect":case"reauthViaRedirect":return!0;case"unknown":return Jx(t);default:return!1}}/**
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
 */async function zM(t,e={}){return ir(t,"GET","/v1/projects",e)}/**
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
 */const WM=/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,$M=/^https?/;async function HM(t){if(t.config.emulator)return;const{authorizedDomains:e}=await zM(t);for(const n of e)try{if(qM(n))return}catch{}Vn(t,"unauthorized-domain")}function qM(t){const e=wm(),{protocol:n,hostname:r}=new URL(e);if(t.startsWith("chrome-extension://")){const o=new URL(t);return o.hostname===""&&r===""?n==="chrome-extension:"&&t.replace("chrome-extension://","")===e.replace("chrome-extension://",""):n==="chrome-extension:"&&o.hostname===r}if(!$M.test(n))return!1;if(WM.test(t))return r===t;const i=t.replace(/\./g,"\\.");return new RegExp("^(.+\\."+i+"|"+i+")$","i").test(r)}/**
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
 */const GM=new Yl(3e4,6e4);function TE(){const t=Yn().___jsl;if(t!=null&&t.H){for(const e of Object.keys(t.H))if(t.H[e].r=t.H[e].r||[],t.H[e].L=t.H[e].L||[],t.H[e].r=[...t.H[e].L],t.CP)for(let n=0;n<t.CP.length;n++)t.CP[n]=null}}function KM(t){return new Promise((e,n)=>{var r,i,s;function o(){TE(),gapi.load("gapi.iframes",{callback:()=>{e(gapi.iframes.getContext())},ontimeout:()=>{TE(),n(Qn(t,"network-request-failed"))},timeout:GM.get()})}if(!((i=(r=Yn().gapi)===null||r===void 0?void 0:r.iframes)===null||i===void 0)&&i.Iframe)e(gapi.iframes.getContext());else if(!((s=Yn().gapi)===null||s===void 0)&&s.load)o();else{const a=OO("iframefcb");return Yn()[a]=()=>{gapi.load?o():n(Qn(t,"network-request-failed"))},Lx(`${DO()}?onload=${a}`).catch(l=>n(l))}}).catch(e=>{throw kc=null,e})}let kc=null;function QM(t){return kc=kc||KM(t),kc}/**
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
 */const YM=new Yl(5e3,15e3),XM="__/auth/iframe",JM="emulator/auth/iframe",ZM={style:{position:"absolute",top:"-100px",width:"1px",height:"1px"},"aria-hidden":"true",tabindex:"-1"},e2=new Map([["identitytoolkit.googleapis.com","p"],["staging-identitytoolkit.sandbox.googleapis.com","s"],["test-identitytoolkit.sandbox.googleapis.com","t"]]);function t2(t){const e=t.config;Y(e.authDomain,t,"auth-domain-config-required");const n=e.emulator?ey(e,JM):`https://${t.config.authDomain}/${XM}`,r={apiKey:e.apiKey,appName:t.name,v:Cs},i=e2.get(t.config.apiHost);i&&(r.eid=i);const s=t._getFrameworks();return s.length&&(r.fw=s.join(",")),`${n}?${Uo(r).slice(1)}`}async function n2(t){const e=await QM(t),n=Yn().gapi;return Y(n,t,"internal-error"),e.open({where:document.body,url:t2(t),messageHandlersFilter:n.iframes.CROSS_ORIGIN_IFRAMES_FILTER,attributes:ZM,dontclear:!0},r=>new Promise(async(i,s)=>{await r.restyle({setHideOnLeave:!1});const o=Qn(t,"network-request-failed"),a=Yn().setTimeout(()=>{s(o)},YM.get());function l(){Yn().clearTimeout(a),i(r)}r.ping(l).then(l,()=>{s(o)})}))}/**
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
 */const r2={location:"yes",resizable:"yes",statusbar:"yes",toolbar:"no"},i2=500,s2=600,o2="_blank",a2="http://localhost";class SE{constructor(e){this.window=e,this.associatedEvent=null}close(){if(this.window)try{this.window.close()}catch{}}}function l2(t,e,n,r=i2,i=s2){const s=Math.max((window.screen.availHeight-i)/2,0).toString(),o=Math.max((window.screen.availWidth-r)/2,0).toString();let a="";const l=Object.assign(Object.assign({},r2),{width:r.toString(),height:i.toString(),top:s,left:o}),c=Nt().toLowerCase();n&&(a=Rx(c)?o2:n),kx(c)&&(e=e||a2,l.scrollbars="yes");const h=Object.entries(l).reduce((m,[y,T])=>`${m}${y}=${T},`,"");if(IO(c)&&a!=="_self")return u2(e||"",a),new SE(null);const f=window.open(e||"",a,h);Y(f,t,"popup-blocked");try{f.focus()}catch{}return new SE(f)}function u2(t,e){const n=document.createElement("a");n.href=t,n.target=e;const r=document.createEvent("MouseEvent");r.initMouseEvent("click",!0,!0,window,1,0,0,0,0,!1,!1,!1,!1,1,null),n.dispatchEvent(r)}/**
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
 */const c2="__/auth/handler",d2="emulator/auth/handler",h2=encodeURIComponent("fac");async function IE(t,e,n,r,i,s){Y(t.config.authDomain,t,"auth-domain-config-required"),Y(t.config.apiKey,t,"invalid-api-key");const o={apiKey:t.config.apiKey,appName:t.name,authType:n,redirectUrl:r,v:Cs,eventId:i};if(e instanceof Fx){e.setDefaultLanguage(t.languageCode),o.providerId=e.providerId||"",pm(e.getCustomParameters())||(o.customParameters=JSON.stringify(e.getCustomParameters()));for(const[h,f]of Object.entries({}))o[h]=f}if(e instanceof Jl){const h=e.getScopes().filter(f=>f!=="");h.length>0&&(o.scopes=h.join(","))}t.tenantId&&(o.tid=t.tenantId);const a=o;for(const h of Object.keys(a))a[h]===void 0&&delete a[h];const l=await t._getAppCheckToken(),c=l?`#${h2}=${encodeURIComponent(l)}`:"";return`${f2(t)}?${Uo(a).slice(1)}${c}`}function f2({config:t}){return t.emulator?ey(t,d2):`https://${t.authDomain}/${c2}`}/**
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
 */const Qf="webStorageSupport";class p2{constructor(){this.eventManagers={},this.iframes={},this.originValidationPromises={},this._redirectPersistence=qx,this._completeRedirectFn=FM,this._overrideRedirectResult=MM}async _openPopup(e,n,r,i){var s;Pr((s=this.eventManagers[e._key()])===null||s===void 0?void 0:s.manager,"_initialize() not called before _openPopup()");const o=await IE(e,n,r,wm(),i);return l2(e,o,sy())}async _openRedirect(e,n,r,i){await this._originValidation(e);const s=await IE(e,n,r,wm(),i);return yM(s),new Promise(()=>{})}_initialize(e){const n=e._key();if(this.eventManagers[n]){const{manager:i,promise:s}=this.eventManagers[n];return i?Promise.resolve(i):(Pr(s,"If manager is not set, promise should be"),s)}const r=this.initAndGetManager(e);return this.eventManagers[n]={promise:r},r.catch(()=>{delete this.eventManagers[n]}),r}async initAndGetManager(e){const n=await n2(e),r=new UM(e);return n.register("authEvent",i=>(Y(i==null?void 0:i.authEvent,e,"invalid-auth-event"),{status:r.onEvent(i.authEvent)?"ACK":"ERROR"}),gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER),this.eventManagers[e._key()]={manager:r},this.iframes[e._key()]=n,r}_isIframeWebStorageSupported(e,n){this.iframes[e._key()].send(Qf,{type:Qf},i=>{var s;const o=(s=i==null?void 0:i[0])===null||s===void 0?void 0:s[Qf];o!==void 0&&n(!!o),Vn(e,"internal-error")},gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER)}_originValidation(e){const n=e._key();return this.originValidationPromises[n]||(this.originValidationPromises[n]=HM(e)),this.originValidationPromises[n]}get _shouldInitProactively(){return Ox()||Ax()||ny()}}const m2=p2;var xE="@firebase/auth",CE="1.7.9";/**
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
 */class g2{constructor(e){this.auth=e,this.internalListeners=new Map}getUid(){var e;return this.assertAuthConfigured(),((e=this.auth.currentUser)===null||e===void 0?void 0:e.uid)||null}async getToken(e){return this.assertAuthConfigured(),await this.auth._initializationPromise,this.auth.currentUser?{accessToken:await this.auth.currentUser.getIdToken(e)}:null}addAuthTokenListener(e){if(this.assertAuthConfigured(),this.internalListeners.has(e))return;const n=this.auth.onIdTokenChanged(r=>{e((r==null?void 0:r.stsTokenManager.accessToken)||null)});this.internalListeners.set(e,n),this.updateProactiveRefresh()}removeAuthTokenListener(e){this.assertAuthConfigured();const n=this.internalListeners.get(e);n&&(this.internalListeners.delete(e),n(),this.updateProactiveRefresh())}assertAuthConfigured(){Y(this.auth._initializationPromise,"dependent-sdk-initialized-before-auth")}updateProactiveRefresh(){this.internalListeners.size>0?this.auth._startProactiveRefresh():this.auth._stopProactiveRefresh()}}/**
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
 */function y2(t){switch(t){case"Node":return"node";case"ReactNative":return"rn";case"Worker":return"webworker";case"Cordova":return"cordova";case"WebExtension":return"web-extension";default:return}}function _2(t){Fn(new Tn("auth",(e,{options:n})=>{const r=e.getProvider("app").getImmediate(),i=e.getProvider("heartbeat"),s=e.getProvider("app-check-internal"),{apiKey:o,authDomain:a}=r.options;Y(o&&!o.includes(":"),"invalid-api-key",{appName:r.name});const l={apiKey:o,authDomain:a,clientPlatform:t,apiHost:"identitytoolkit.googleapis.com",tokenApiHost:"securetoken.googleapis.com",apiScheme:"https",sdkClientVersion:Mx(t)},c=new bO(r,i,s,l);return VO(c,n),c},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((e,n,r)=>{e.getProvider("auth-internal").initialize()})),Fn(new Tn("auth-internal",e=>{const n=Oi(e.getProvider("auth").getImmediate());return(r=>new g2(r))(n)},"PRIVATE").setInstantiationMode("EXPLICIT")),Xt(xE,CE,y2(t)),Xt(xE,CE,"esm2017")}/**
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
 */const v2=5*60,w2=ax("authIdTokenMaxAge")||v2;let kE=null;const E2=t=>async e=>{const n=e&&await e.getIdTokenResult(),r=n&&(new Date().getTime()-Date.parse(n.issuedAtTime))/1e3;if(r&&r>w2)return;const i=n==null?void 0:n.token;kE!==i&&(kE=i,await fetch(t,{method:i?"POST":"DELETE",headers:i?{Authorization:`Bearer ${i}`}:{}}))};function T2(t=uh()){const e=xs(t,"auth");if(e.isInitialized())return e.getImmediate();const n=FO(t,{popupRedirectResolver:m2,persistence:[CM,pM,qx]}),r=ax("authTokenSyncURL");if(r&&typeof isSecureContext=="boolean"&&isSecureContext){const s=new URL(r,location.origin);if(location.origin===s.origin){const o=E2(s.toString());uM(n,o,()=>o(n.currentUser)),lM(n,a=>o(a))}}const i=ix("auth");return i&&UO(n,`http://${i}`),n}function S2(){var t,e;return(e=(t=document.getElementsByTagName("head"))===null||t===void 0?void 0:t[0])!==null&&e!==void 0?e:document}PO({loadJS(t){return new Promise((e,n)=>{const r=document.createElement("script");r.setAttribute("src",t),r.onload=e,r.onerror=i=>{const s=Qn("internal-error");s.customData=i,n(s)},r.type="text/javascript",r.charset="UTF-8",S2().appendChild(r)})},gapiScript:"https://apis.google.com/js/api.js",recaptchaV2Script:"https://www.google.com/recaptcha/api.js",recaptchaEnterpriseScript:"https://www.google.com/recaptcha/enterprise.js?render="});_2("Browser");var AE=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var is,Zx;(function(){var t;/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/function e(E,_){function v(){}v.prototype=_.prototype,E.D=_.prototype,E.prototype=new v,E.prototype.constructor=E,E.C=function(I,x,D){for(var R=Array(arguments.length-2),nt=2;nt<arguments.length;nt++)R[nt-2]=arguments[nt];return _.prototype[x].apply(I,R)}}function n(){this.blockSize=-1}function r(){this.blockSize=-1,this.blockSize=64,this.g=Array(4),this.B=Array(this.blockSize),this.o=this.h=0,this.s()}e(r,n),r.prototype.s=function(){this.g[0]=1732584193,this.g[1]=4023233417,this.g[2]=2562383102,this.g[3]=271733878,this.o=this.h=0};function i(E,_,v){v||(v=0);var I=Array(16);if(typeof _=="string")for(var x=0;16>x;++x)I[x]=_.charCodeAt(v++)|_.charCodeAt(v++)<<8|_.charCodeAt(v++)<<16|_.charCodeAt(v++)<<24;else for(x=0;16>x;++x)I[x]=_[v++]|_[v++]<<8|_[v++]<<16|_[v++]<<24;_=E.g[0],v=E.g[1],x=E.g[2];var D=E.g[3],R=_+(D^v&(x^D))+I[0]+3614090360&4294967295;_=v+(R<<7&4294967295|R>>>25),R=D+(x^_&(v^x))+I[1]+3905402710&4294967295,D=_+(R<<12&4294967295|R>>>20),R=x+(v^D&(_^v))+I[2]+606105819&4294967295,x=D+(R<<17&4294967295|R>>>15),R=v+(_^x&(D^_))+I[3]+3250441966&4294967295,v=x+(R<<22&4294967295|R>>>10),R=_+(D^v&(x^D))+I[4]+4118548399&4294967295,_=v+(R<<7&4294967295|R>>>25),R=D+(x^_&(v^x))+I[5]+1200080426&4294967295,D=_+(R<<12&4294967295|R>>>20),R=x+(v^D&(_^v))+I[6]+2821735955&4294967295,x=D+(R<<17&4294967295|R>>>15),R=v+(_^x&(D^_))+I[7]+4249261313&4294967295,v=x+(R<<22&4294967295|R>>>10),R=_+(D^v&(x^D))+I[8]+1770035416&4294967295,_=v+(R<<7&4294967295|R>>>25),R=D+(x^_&(v^x))+I[9]+2336552879&4294967295,D=_+(R<<12&4294967295|R>>>20),R=x+(v^D&(_^v))+I[10]+4294925233&4294967295,x=D+(R<<17&4294967295|R>>>15),R=v+(_^x&(D^_))+I[11]+2304563134&4294967295,v=x+(R<<22&4294967295|R>>>10),R=_+(D^v&(x^D))+I[12]+1804603682&4294967295,_=v+(R<<7&4294967295|R>>>25),R=D+(x^_&(v^x))+I[13]+4254626195&4294967295,D=_+(R<<12&4294967295|R>>>20),R=x+(v^D&(_^v))+I[14]+2792965006&4294967295,x=D+(R<<17&4294967295|R>>>15),R=v+(_^x&(D^_))+I[15]+1236535329&4294967295,v=x+(R<<22&4294967295|R>>>10),R=_+(x^D&(v^x))+I[1]+4129170786&4294967295,_=v+(R<<5&4294967295|R>>>27),R=D+(v^x&(_^v))+I[6]+3225465664&4294967295,D=_+(R<<9&4294967295|R>>>23),R=x+(_^v&(D^_))+I[11]+643717713&4294967295,x=D+(R<<14&4294967295|R>>>18),R=v+(D^_&(x^D))+I[0]+3921069994&4294967295,v=x+(R<<20&4294967295|R>>>12),R=_+(x^D&(v^x))+I[5]+3593408605&4294967295,_=v+(R<<5&4294967295|R>>>27),R=D+(v^x&(_^v))+I[10]+38016083&4294967295,D=_+(R<<9&4294967295|R>>>23),R=x+(_^v&(D^_))+I[15]+3634488961&4294967295,x=D+(R<<14&4294967295|R>>>18),R=v+(D^_&(x^D))+I[4]+3889429448&4294967295,v=x+(R<<20&4294967295|R>>>12),R=_+(x^D&(v^x))+I[9]+568446438&4294967295,_=v+(R<<5&4294967295|R>>>27),R=D+(v^x&(_^v))+I[14]+3275163606&4294967295,D=_+(R<<9&4294967295|R>>>23),R=x+(_^v&(D^_))+I[3]+4107603335&4294967295,x=D+(R<<14&4294967295|R>>>18),R=v+(D^_&(x^D))+I[8]+1163531501&4294967295,v=x+(R<<20&4294967295|R>>>12),R=_+(x^D&(v^x))+I[13]+2850285829&4294967295,_=v+(R<<5&4294967295|R>>>27),R=D+(v^x&(_^v))+I[2]+4243563512&4294967295,D=_+(R<<9&4294967295|R>>>23),R=x+(_^v&(D^_))+I[7]+1735328473&4294967295,x=D+(R<<14&4294967295|R>>>18),R=v+(D^_&(x^D))+I[12]+2368359562&4294967295,v=x+(R<<20&4294967295|R>>>12),R=_+(v^x^D)+I[5]+4294588738&4294967295,_=v+(R<<4&4294967295|R>>>28),R=D+(_^v^x)+I[8]+2272392833&4294967295,D=_+(R<<11&4294967295|R>>>21),R=x+(D^_^v)+I[11]+1839030562&4294967295,x=D+(R<<16&4294967295|R>>>16),R=v+(x^D^_)+I[14]+4259657740&4294967295,v=x+(R<<23&4294967295|R>>>9),R=_+(v^x^D)+I[1]+2763975236&4294967295,_=v+(R<<4&4294967295|R>>>28),R=D+(_^v^x)+I[4]+1272893353&4294967295,D=_+(R<<11&4294967295|R>>>21),R=x+(D^_^v)+I[7]+4139469664&4294967295,x=D+(R<<16&4294967295|R>>>16),R=v+(x^D^_)+I[10]+3200236656&4294967295,v=x+(R<<23&4294967295|R>>>9),R=_+(v^x^D)+I[13]+681279174&4294967295,_=v+(R<<4&4294967295|R>>>28),R=D+(_^v^x)+I[0]+3936430074&4294967295,D=_+(R<<11&4294967295|R>>>21),R=x+(D^_^v)+I[3]+3572445317&4294967295,x=D+(R<<16&4294967295|R>>>16),R=v+(x^D^_)+I[6]+76029189&4294967295,v=x+(R<<23&4294967295|R>>>9),R=_+(v^x^D)+I[9]+3654602809&4294967295,_=v+(R<<4&4294967295|R>>>28),R=D+(_^v^x)+I[12]+3873151461&4294967295,D=_+(R<<11&4294967295|R>>>21),R=x+(D^_^v)+I[15]+530742520&4294967295,x=D+(R<<16&4294967295|R>>>16),R=v+(x^D^_)+I[2]+3299628645&4294967295,v=x+(R<<23&4294967295|R>>>9),R=_+(x^(v|~D))+I[0]+4096336452&4294967295,_=v+(R<<6&4294967295|R>>>26),R=D+(v^(_|~x))+I[7]+1126891415&4294967295,D=_+(R<<10&4294967295|R>>>22),R=x+(_^(D|~v))+I[14]+2878612391&4294967295,x=D+(R<<15&4294967295|R>>>17),R=v+(D^(x|~_))+I[5]+4237533241&4294967295,v=x+(R<<21&4294967295|R>>>11),R=_+(x^(v|~D))+I[12]+1700485571&4294967295,_=v+(R<<6&4294967295|R>>>26),R=D+(v^(_|~x))+I[3]+2399980690&4294967295,D=_+(R<<10&4294967295|R>>>22),R=x+(_^(D|~v))+I[10]+4293915773&4294967295,x=D+(R<<15&4294967295|R>>>17),R=v+(D^(x|~_))+I[1]+2240044497&4294967295,v=x+(R<<21&4294967295|R>>>11),R=_+(x^(v|~D))+I[8]+1873313359&4294967295,_=v+(R<<6&4294967295|R>>>26),R=D+(v^(_|~x))+I[15]+4264355552&4294967295,D=_+(R<<10&4294967295|R>>>22),R=x+(_^(D|~v))+I[6]+2734768916&4294967295,x=D+(R<<15&4294967295|R>>>17),R=v+(D^(x|~_))+I[13]+1309151649&4294967295,v=x+(R<<21&4294967295|R>>>11),R=_+(x^(v|~D))+I[4]+4149444226&4294967295,_=v+(R<<6&4294967295|R>>>26),R=D+(v^(_|~x))+I[11]+3174756917&4294967295,D=_+(R<<10&4294967295|R>>>22),R=x+(_^(D|~v))+I[2]+718787259&4294967295,x=D+(R<<15&4294967295|R>>>17),R=v+(D^(x|~_))+I[9]+3951481745&4294967295,E.g[0]=E.g[0]+_&4294967295,E.g[1]=E.g[1]+(x+(R<<21&4294967295|R>>>11))&4294967295,E.g[2]=E.g[2]+x&4294967295,E.g[3]=E.g[3]+D&4294967295}r.prototype.u=function(E,_){_===void 0&&(_=E.length);for(var v=_-this.blockSize,I=this.B,x=this.h,D=0;D<_;){if(x==0)for(;D<=v;)i(this,E,D),D+=this.blockSize;if(typeof E=="string"){for(;D<_;)if(I[x++]=E.charCodeAt(D++),x==this.blockSize){i(this,I),x=0;break}}else for(;D<_;)if(I[x++]=E[D++],x==this.blockSize){i(this,I),x=0;break}}this.h=x,this.o+=_},r.prototype.v=function(){var E=Array((56>this.h?this.blockSize:2*this.blockSize)-this.h);E[0]=128;for(var _=1;_<E.length-8;++_)E[_]=0;var v=8*this.o;for(_=E.length-8;_<E.length;++_)E[_]=v&255,v/=256;for(this.u(E),E=Array(16),_=v=0;4>_;++_)for(var I=0;32>I;I+=8)E[v++]=this.g[_]>>>I&255;return E};function s(E,_){var v=a;return Object.prototype.hasOwnProperty.call(v,E)?v[E]:v[E]=_(E)}function o(E,_){this.h=_;for(var v=[],I=!0,x=E.length-1;0<=x;x--){var D=E[x]|0;I&&D==_||(v[x]=D,I=!1)}this.g=v}var a={};function l(E){return-128<=E&&128>E?s(E,function(_){return new o([_|0],0>_?-1:0)}):new o([E|0],0>E?-1:0)}function c(E){if(isNaN(E)||!isFinite(E))return f;if(0>E)return b(c(-E));for(var _=[],v=1,I=0;E>=v;I++)_[I]=E/v|0,v*=4294967296;return new o(_,0)}function h(E,_){if(E.length==0)throw Error("number format error: empty string");if(_=_||10,2>_||36<_)throw Error("radix out of range: "+_);if(E.charAt(0)=="-")return b(h(E.substring(1),_));if(0<=E.indexOf("-"))throw Error('number format error: interior "-" character');for(var v=c(Math.pow(_,8)),I=f,x=0;x<E.length;x+=8){var D=Math.min(8,E.length-x),R=parseInt(E.substring(x,x+D),_);8>D?(D=c(Math.pow(_,D)),I=I.j(D).add(c(R))):(I=I.j(v),I=I.add(c(R)))}return I}var f=l(0),m=l(1),y=l(16777216);t=o.prototype,t.m=function(){if(A(this))return-b(this).m();for(var E=0,_=1,v=0;v<this.g.length;v++){var I=this.i(v);E+=(0<=I?I:4294967296+I)*_,_*=4294967296}return E},t.toString=function(E){if(E=E||10,2>E||36<E)throw Error("radix out of range: "+E);if(T(this))return"0";if(A(this))return"-"+b(this).toString(E);for(var _=c(Math.pow(E,6)),v=this,I="";;){var x=M(v,_).g;v=C(v,x.j(_));var D=((0<v.g.length?v.g[0]:v.h)>>>0).toString(E);if(v=x,T(v))return D+I;for(;6>D.length;)D="0"+D;I=D+I}},t.i=function(E){return 0>E?0:E<this.g.length?this.g[E]:this.h};function T(E){if(E.h!=0)return!1;for(var _=0;_<E.g.length;_++)if(E.g[_]!=0)return!1;return!0}function A(E){return E.h==-1}t.l=function(E){return E=C(this,E),A(E)?-1:T(E)?0:1};function b(E){for(var _=E.g.length,v=[],I=0;I<_;I++)v[I]=~E.g[I];return new o(v,~E.h).add(m)}t.abs=function(){return A(this)?b(this):this},t.add=function(E){for(var _=Math.max(this.g.length,E.g.length),v=[],I=0,x=0;x<=_;x++){var D=I+(this.i(x)&65535)+(E.i(x)&65535),R=(D>>>16)+(this.i(x)>>>16)+(E.i(x)>>>16);I=R>>>16,D&=65535,R&=65535,v[x]=R<<16|D}return new o(v,v[v.length-1]&-2147483648?-1:0)};function C(E,_){return E.add(b(_))}t.j=function(E){if(T(this)||T(E))return f;if(A(this))return A(E)?b(this).j(b(E)):b(b(this).j(E));if(A(E))return b(this.j(b(E)));if(0>this.l(y)&&0>E.l(y))return c(this.m()*E.m());for(var _=this.g.length+E.g.length,v=[],I=0;I<2*_;I++)v[I]=0;for(I=0;I<this.g.length;I++)for(var x=0;x<E.g.length;x++){var D=this.i(I)>>>16,R=this.i(I)&65535,nt=E.i(x)>>>16,Bn=E.i(x)&65535;v[2*I+2*x]+=R*Bn,S(v,2*I+2*x),v[2*I+2*x+1]+=D*Bn,S(v,2*I+2*x+1),v[2*I+2*x+1]+=R*nt,S(v,2*I+2*x+1),v[2*I+2*x+2]+=D*nt,S(v,2*I+2*x+2)}for(I=0;I<_;I++)v[I]=v[2*I+1]<<16|v[2*I];for(I=_;I<2*_;I++)v[I]=0;return new o(v,0)};function S(E,_){for(;(E[_]&65535)!=E[_];)E[_+1]+=E[_]>>>16,E[_]&=65535,_++}function k(E,_){this.g=E,this.h=_}function M(E,_){if(T(_))throw Error("division by zero");if(T(E))return new k(f,f);if(A(E))return _=M(b(E),_),new k(b(_.g),b(_.h));if(A(_))return _=M(E,b(_)),new k(b(_.g),_.h);if(30<E.g.length){if(A(E)||A(_))throw Error("slowDivide_ only works with positive integers.");for(var v=m,I=_;0>=I.l(E);)v=N(v),I=N(I);var x=L(v,1),D=L(I,1);for(I=L(I,2),v=L(v,2);!T(I);){var R=D.add(I);0>=R.l(E)&&(x=x.add(v),D=R),I=L(I,1),v=L(v,1)}return _=C(E,x.j(_)),new k(x,_)}for(x=f;0<=E.l(_);){for(v=Math.max(1,Math.floor(E.m()/_.m())),I=Math.ceil(Math.log(v)/Math.LN2),I=48>=I?1:Math.pow(2,I-48),D=c(v),R=D.j(_);A(R)||0<R.l(E);)v-=I,D=c(v),R=D.j(_);T(D)&&(D=m),x=x.add(D),E=C(E,R)}return new k(x,E)}t.A=function(E){return M(this,E).h},t.and=function(E){for(var _=Math.max(this.g.length,E.g.length),v=[],I=0;I<_;I++)v[I]=this.i(I)&E.i(I);return new o(v,this.h&E.h)},t.or=function(E){for(var _=Math.max(this.g.length,E.g.length),v=[],I=0;I<_;I++)v[I]=this.i(I)|E.i(I);return new o(v,this.h|E.h)},t.xor=function(E){for(var _=Math.max(this.g.length,E.g.length),v=[],I=0;I<_;I++)v[I]=this.i(I)^E.i(I);return new o(v,this.h^E.h)};function N(E){for(var _=E.g.length+1,v=[],I=0;I<_;I++)v[I]=E.i(I)<<1|E.i(I-1)>>>31;return new o(v,E.h)}function L(E,_){var v=_>>5;_%=32;for(var I=E.g.length-v,x=[],D=0;D<I;D++)x[D]=0<_?E.i(D+v)>>>_|E.i(D+v+1)<<32-_:E.i(D+v);return new o(x,E.h)}r.prototype.digest=r.prototype.v,r.prototype.reset=r.prototype.s,r.prototype.update=r.prototype.u,Zx=r,o.prototype.add=o.prototype.add,o.prototype.multiply=o.prototype.j,o.prototype.modulo=o.prototype.A,o.prototype.compare=o.prototype.l,o.prototype.toNumber=o.prototype.m,o.prototype.toString=o.prototype.toString,o.prototype.getBits=o.prototype.i,o.fromNumber=c,o.fromString=h,is=o}).apply(typeof AE<"u"?AE:typeof self<"u"?self:typeof window<"u"?window:{});var Ju=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var eC,Na,tC,Ac,Sm,nC,rC,iC;(function(){var t,e=typeof Object.defineProperties=="function"?Object.defineProperty:function(u,p,g){return u==Array.prototype||u==Object.prototype||(u[p]=g.value),u};function n(u){u=[typeof globalThis=="object"&&globalThis,u,typeof window=="object"&&window,typeof self=="object"&&self,typeof Ju=="object"&&Ju];for(var p=0;p<u.length;++p){var g=u[p];if(g&&g.Math==Math)return g}throw Error("Cannot find global object")}var r=n(this);function i(u,p){if(p)e:{var g=r;u=u.split(".");for(var w=0;w<u.length-1;w++){var O=u[w];if(!(O in g))break e;g=g[O]}u=u[u.length-1],w=g[u],p=p(w),p!=w&&p!=null&&e(g,u,{configurable:!0,writable:!0,value:p})}}function s(u,p){u instanceof String&&(u+="");var g=0,w=!1,O={next:function(){if(!w&&g<u.length){var j=g++;return{value:p(j,u[j]),done:!1}}return w=!0,{done:!0,value:void 0}}};return O[Symbol.iterator]=function(){return O},O}i("Array.prototype.values",function(u){return u||function(){return s(this,function(p,g){return g})}});/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/var o=o||{},a=this||self;function l(u){var p=typeof u;return p=p!="object"?p:u?Array.isArray(u)?"array":p:"null",p=="array"||p=="object"&&typeof u.length=="number"}function c(u){var p=typeof u;return p=="object"&&u!=null||p=="function"}function h(u,p,g){return u.call.apply(u.bind,arguments)}function f(u,p,g){if(!u)throw Error();if(2<arguments.length){var w=Array.prototype.slice.call(arguments,2);return function(){var O=Array.prototype.slice.call(arguments);return Array.prototype.unshift.apply(O,w),u.apply(p,O)}}return function(){return u.apply(p,arguments)}}function m(u,p,g){return m=Function.prototype.bind&&Function.prototype.bind.toString().indexOf("native code")!=-1?h:f,m.apply(null,arguments)}function y(u,p){var g=Array.prototype.slice.call(arguments,1);return function(){var w=g.slice();return w.push.apply(w,arguments),u.apply(this,w)}}function T(u,p){function g(){}g.prototype=p.prototype,u.aa=p.prototype,u.prototype=new g,u.prototype.constructor=u,u.Qb=function(w,O,j){for(var z=Array(arguments.length-2),Te=2;Te<arguments.length;Te++)z[Te-2]=arguments[Te];return p.prototype[O].apply(w,z)}}function A(u){const p=u.length;if(0<p){const g=Array(p);for(let w=0;w<p;w++)g[w]=u[w];return g}return[]}function b(u,p){for(let g=1;g<arguments.length;g++){const w=arguments[g];if(l(w)){const O=u.length||0,j=w.length||0;u.length=O+j;for(let z=0;z<j;z++)u[O+z]=w[z]}else u.push(w)}}class C{constructor(p,g){this.i=p,this.j=g,this.h=0,this.g=null}get(){let p;return 0<this.h?(this.h--,p=this.g,this.g=p.next,p.next=null):p=this.i(),p}}function S(u){return/^[\s\xa0]*$/.test(u)}function k(){var u=a.navigator;return u&&(u=u.userAgent)?u:""}function M(u){return M[" "](u),u}M[" "]=function(){};var N=k().indexOf("Gecko")!=-1&&!(k().toLowerCase().indexOf("webkit")!=-1&&k().indexOf("Edge")==-1)&&!(k().indexOf("Trident")!=-1||k().indexOf("MSIE")!=-1)&&k().indexOf("Edge")==-1;function L(u,p,g){for(const w in u)p.call(g,u[w],w,u)}function E(u,p){for(const g in u)p.call(void 0,u[g],g,u)}function _(u){const p={};for(const g in u)p[g]=u[g];return p}const v="constructor hasOwnProperty isPrototypeOf propertyIsEnumerable toLocaleString toString valueOf".split(" ");function I(u,p){let g,w;for(let O=1;O<arguments.length;O++){w=arguments[O];for(g in w)u[g]=w[g];for(let j=0;j<v.length;j++)g=v[j],Object.prototype.hasOwnProperty.call(w,g)&&(u[g]=w[g])}}function x(u){var p=1;u=u.split(":");const g=[];for(;0<p&&u.length;)g.push(u.shift()),p--;return u.length&&g.push(u.join(":")),g}function D(u){a.setTimeout(()=>{throw u},0)}function R(){var u=W;let p=null;return u.g&&(p=u.g,u.g=u.g.next,u.g||(u.h=null),p.next=null),p}class nt{constructor(){this.h=this.g=null}add(p,g){const w=Bn.get();w.set(p,g),this.h?this.h.next=w:this.g=w,this.h=w}}var Bn=new C(()=>new ji,u=>u.reset());class ji{constructor(){this.next=this.g=this.h=null}set(p,g){this.h=p,this.g=g,this.next=null}reset(){this.next=this.g=this.h=null}}let In,$=!1,W=new nt,J=()=>{const u=a.Promise.resolve(void 0);In=()=>{u.then(xe)}};var xe=()=>{for(var u;u=R();){try{u.h.call(u.g)}catch(g){D(g)}var p=Bn;p.j(u),100>p.h&&(p.h++,u.next=p.g,p.g=u)}$=!1};function me(){this.s=this.s,this.C=this.C}me.prototype.s=!1,me.prototype.ma=function(){this.s||(this.s=!0,this.N())},me.prototype.N=function(){if(this.C)for(;this.C.length;)this.C.shift()()};function ze(u,p){this.type=u,this.g=this.target=p,this.defaultPrevented=!1}ze.prototype.h=function(){this.defaultPrevented=!0};var sr=function(){if(!a.addEventListener||!Object.defineProperty)return!1;var u=!1,p=Object.defineProperty({},"passive",{get:function(){u=!0}});try{const g=()=>{};a.addEventListener("test",g,p),a.removeEventListener("test",g,p)}catch{}return u}();function or(u,p){if(ze.call(this,u?u.type:""),this.relatedTarget=this.g=this.target=null,this.button=this.screenY=this.screenX=this.clientY=this.clientX=0,this.key="",this.metaKey=this.shiftKey=this.altKey=this.ctrlKey=!1,this.state=null,this.pointerId=0,this.pointerType="",this.i=null,u){var g=this.type=u.type,w=u.changedTouches&&u.changedTouches.length?u.changedTouches[0]:null;if(this.target=u.target||u.srcElement,this.g=p,p=u.relatedTarget){if(N){e:{try{M(p.nodeName);var O=!0;break e}catch{}O=!1}O||(p=null)}}else g=="mouseover"?p=u.fromElement:g=="mouseout"&&(p=u.toElement);this.relatedTarget=p,w?(this.clientX=w.clientX!==void 0?w.clientX:w.pageX,this.clientY=w.clientY!==void 0?w.clientY:w.pageY,this.screenX=w.screenX||0,this.screenY=w.screenY||0):(this.clientX=u.clientX!==void 0?u.clientX:u.pageX,this.clientY=u.clientY!==void 0?u.clientY:u.pageY,this.screenX=u.screenX||0,this.screenY=u.screenY||0),this.button=u.button,this.key=u.key||"",this.ctrlKey=u.ctrlKey,this.altKey=u.altKey,this.shiftKey=u.shiftKey,this.metaKey=u.metaKey,this.pointerId=u.pointerId||0,this.pointerType=typeof u.pointerType=="string"?u.pointerType:ar[u.pointerType]||"",this.state=u.state,this.i=u,u.defaultPrevented&&or.aa.h.call(this)}}T(or,ze);var ar={2:"touch",3:"pen",4:"mouse"};or.prototype.h=function(){or.aa.h.call(this);var u=this.i;u.preventDefault?u.preventDefault():u.returnValue=!1};var lr="closure_listenable_"+(1e6*Math.random()|0),CA=0;function kA(u,p,g,w,O){this.listener=u,this.proxy=null,this.src=p,this.type=g,this.capture=!!w,this.ha=O,this.key=++CA,this.da=this.fa=!1}function gu(u){u.da=!0,u.listener=null,u.proxy=null,u.src=null,u.ha=null}function yu(u){this.src=u,this.g={},this.h=0}yu.prototype.add=function(u,p,g,w,O){var j=u.toString();u=this.g[j],u||(u=this.g[j]=[],this.h++);var z=Hh(u,p,w,O);return-1<z?(p=u[z],g||(p.fa=!1)):(p=new kA(p,this.src,j,!!w,O),p.fa=g,u.push(p)),p};function $h(u,p){var g=p.type;if(g in u.g){var w=u.g[g],O=Array.prototype.indexOf.call(w,p,void 0),j;(j=0<=O)&&Array.prototype.splice.call(w,O,1),j&&(gu(p),u.g[g].length==0&&(delete u.g[g],u.h--))}}function Hh(u,p,g,w){for(var O=0;O<u.length;++O){var j=u[O];if(!j.da&&j.listener==p&&j.capture==!!g&&j.ha==w)return O}return-1}var qh="closure_lm_"+(1e6*Math.random()|0),Gh={};function M_(u,p,g,w,O){if(Array.isArray(p)){for(var j=0;j<p.length;j++)M_(u,p[j],g,w,O);return null}return g=F_(g),u&&u[lr]?u.K(p,g,c(w)?!!w.capture:!1,O):AA(u,p,g,!1,w,O)}function AA(u,p,g,w,O,j){if(!p)throw Error("Invalid event type");var z=c(O)?!!O.capture:!!O,Te=Qh(u);if(Te||(u[qh]=Te=new yu(u)),g=Te.add(p,g,w,z,j),g.proxy)return g;if(w=RA(),g.proxy=w,w.src=u,w.listener=g,u.addEventListener)sr||(O=z),O===void 0&&(O=!1),u.addEventListener(p.toString(),w,O);else if(u.attachEvent)u.attachEvent(j_(p.toString()),w);else if(u.addListener&&u.removeListener)u.addListener(w);else throw Error("addEventListener and attachEvent are unavailable.");return g}function RA(){function u(g){return p.call(u.src,u.listener,g)}const p=bA;return u}function L_(u,p,g,w,O){if(Array.isArray(p))for(var j=0;j<p.length;j++)L_(u,p[j],g,w,O);else w=c(w)?!!w.capture:!!w,g=F_(g),u&&u[lr]?(u=u.i,p=String(p).toString(),p in u.g&&(j=u.g[p],g=Hh(j,g,w,O),-1<g&&(gu(j[g]),Array.prototype.splice.call(j,g,1),j.length==0&&(delete u.g[p],u.h--)))):u&&(u=Qh(u))&&(p=u.g[p.toString()],u=-1,p&&(u=Hh(p,g,w,O)),(g=-1<u?p[u]:null)&&Kh(g))}function Kh(u){if(typeof u!="number"&&u&&!u.da){var p=u.src;if(p&&p[lr])$h(p.i,u);else{var g=u.type,w=u.proxy;p.removeEventListener?p.removeEventListener(g,w,u.capture):p.detachEvent?p.detachEvent(j_(g),w):p.addListener&&p.removeListener&&p.removeListener(w),(g=Qh(p))?($h(g,u),g.h==0&&(g.src=null,p[qh]=null)):gu(u)}}}function j_(u){return u in Gh?Gh[u]:Gh[u]="on"+u}function bA(u,p){if(u.da)u=!0;else{p=new or(p,this);var g=u.listener,w=u.ha||u.src;u.fa&&Kh(u),u=g.call(w,p)}return u}function Qh(u){return u=u[qh],u instanceof yu?u:null}var Yh="__closure_events_fn_"+(1e9*Math.random()>>>0);function F_(u){return typeof u=="function"?u:(u[Yh]||(u[Yh]=function(p){return u.handleEvent(p)}),u[Yh])}function _t(){me.call(this),this.i=new yu(this),this.M=this,this.F=null}T(_t,me),_t.prototype[lr]=!0,_t.prototype.removeEventListener=function(u,p,g,w){L_(this,u,p,g,w)};function Dt(u,p){var g,w=u.F;if(w)for(g=[];w;w=w.F)g.push(w);if(u=u.M,w=p.type||p,typeof p=="string")p=new ze(p,u);else if(p instanceof ze)p.target=p.target||u;else{var O=p;p=new ze(w,u),I(p,O)}if(O=!0,g)for(var j=g.length-1;0<=j;j--){var z=p.g=g[j];O=_u(z,w,!0,p)&&O}if(z=p.g=u,O=_u(z,w,!0,p)&&O,O=_u(z,w,!1,p)&&O,g)for(j=0;j<g.length;j++)z=p.g=g[j],O=_u(z,w,!1,p)&&O}_t.prototype.N=function(){if(_t.aa.N.call(this),this.i){var u=this.i,p;for(p in u.g){for(var g=u.g[p],w=0;w<g.length;w++)gu(g[w]);delete u.g[p],u.h--}}this.F=null},_t.prototype.K=function(u,p,g,w){return this.i.add(String(u),p,!1,g,w)},_t.prototype.L=function(u,p,g,w){return this.i.add(String(u),p,!0,g,w)};function _u(u,p,g,w){if(p=u.i.g[String(p)],!p)return!0;p=p.concat();for(var O=!0,j=0;j<p.length;++j){var z=p[j];if(z&&!z.da&&z.capture==g){var Te=z.listener,ct=z.ha||z.src;z.fa&&$h(u.i,z),O=Te.call(ct,w)!==!1&&O}}return O&&!w.defaultPrevented}function V_(u,p,g){if(typeof u=="function")g&&(u=m(u,g));else if(u&&typeof u.handleEvent=="function")u=m(u.handleEvent,u);else throw Error("Invalid listener argument");return 2147483647<Number(p)?-1:a.setTimeout(u,p||0)}function U_(u){u.g=V_(()=>{u.g=null,u.i&&(u.i=!1,U_(u))},u.l);const p=u.h;u.h=null,u.m.apply(null,p)}class PA extends me{constructor(p,g){super(),this.m=p,this.l=g,this.h=null,this.i=!1,this.g=null}j(p){this.h=arguments,this.g?this.i=!0:U_(this)}N(){super.N(),this.g&&(a.clearTimeout(this.g),this.g=null,this.i=!1,this.h=null)}}function Ko(u){me.call(this),this.h=u,this.g={}}T(Ko,me);var B_=[];function z_(u){L(u.g,function(p,g){this.g.hasOwnProperty(g)&&Kh(p)},u),u.g={}}Ko.prototype.N=function(){Ko.aa.N.call(this),z_(this)},Ko.prototype.handleEvent=function(){throw Error("EventHandler.handleEvent not implemented")};var Xh=a.JSON.stringify,NA=a.JSON.parse,DA=class{stringify(u){return a.JSON.stringify(u,void 0)}parse(u){return a.JSON.parse(u,void 0)}};function Jh(){}Jh.prototype.h=null;function W_(u){return u.h||(u.h=u.i())}function $_(){}var Qo={OPEN:"a",kb:"b",Ja:"c",wb:"d"};function Zh(){ze.call(this,"d")}T(Zh,ze);function ef(){ze.call(this,"c")}T(ef,ze);var Fi={},H_=null;function vu(){return H_=H_||new _t}Fi.La="serverreachability";function q_(u){ze.call(this,Fi.La,u)}T(q_,ze);function Yo(u){const p=vu();Dt(p,new q_(p))}Fi.STAT_EVENT="statevent";function G_(u,p){ze.call(this,Fi.STAT_EVENT,u),this.stat=p}T(G_,ze);function Ot(u){const p=vu();Dt(p,new G_(p,u))}Fi.Ma="timingevent";function K_(u,p){ze.call(this,Fi.Ma,u),this.size=p}T(K_,ze);function Xo(u,p){if(typeof u!="function")throw Error("Fn must not be null and must be a function");return a.setTimeout(function(){u()},p)}function Jo(){this.g=!0}Jo.prototype.xa=function(){this.g=!1};function OA(u,p,g,w,O,j){u.info(function(){if(u.g)if(j)for(var z="",Te=j.split("&"),ct=0;ct<Te.length;ct++){var de=Te[ct].split("=");if(1<de.length){var vt=de[0];de=de[1];var wt=vt.split("_");z=2<=wt.length&&wt[1]=="type"?z+(vt+"="+de+"&"):z+(vt+"=redacted&")}}else z=null;else z=j;return"XMLHTTP REQ ("+w+") [attempt "+O+"]: "+p+`
`+g+`
`+z})}function MA(u,p,g,w,O,j,z){u.info(function(){return"XMLHTTP RESP ("+w+") [ attempt "+O+"]: "+p+`
`+g+`
`+j+" "+z})}function Ps(u,p,g,w){u.info(function(){return"XMLHTTP TEXT ("+p+"): "+jA(u,g)+(w?" "+w:"")})}function LA(u,p){u.info(function(){return"TIMEOUT: "+p})}Jo.prototype.info=function(){};function jA(u,p){if(!u.g)return p;if(!p)return null;try{var g=JSON.parse(p);if(g){for(u=0;u<g.length;u++)if(Array.isArray(g[u])){var w=g[u];if(!(2>w.length)){var O=w[1];if(Array.isArray(O)&&!(1>O.length)){var j=O[0];if(j!="noop"&&j!="stop"&&j!="close")for(var z=1;z<O.length;z++)O[z]=""}}}}return Xh(g)}catch{return p}}var wu={NO_ERROR:0,gb:1,tb:2,sb:3,nb:4,rb:5,ub:6,Ia:7,TIMEOUT:8,xb:9},Q_={lb:"complete",Hb:"success",Ja:"error",Ia:"abort",zb:"ready",Ab:"readystatechange",TIMEOUT:"timeout",vb:"incrementaldata",yb:"progress",ob:"downloadprogress",Pb:"uploadprogress"},tf;function Eu(){}T(Eu,Jh),Eu.prototype.g=function(){return new XMLHttpRequest},Eu.prototype.i=function(){return{}},tf=new Eu;function Ur(u,p,g,w){this.j=u,this.i=p,this.l=g,this.R=w||1,this.U=new Ko(this),this.I=45e3,this.H=null,this.o=!1,this.m=this.A=this.v=this.L=this.F=this.S=this.B=null,this.D=[],this.g=null,this.C=0,this.s=this.u=null,this.X=-1,this.J=!1,this.O=0,this.M=null,this.W=this.K=this.T=this.P=!1,this.h=new Y_}function Y_(){this.i=null,this.g="",this.h=!1}var X_={},nf={};function rf(u,p,g){u.L=1,u.v=xu(ur(p)),u.m=g,u.P=!0,J_(u,null)}function J_(u,p){u.F=Date.now(),Tu(u),u.A=ur(u.v);var g=u.A,w=u.R;Array.isArray(w)||(w=[String(w)]),hv(g.i,"t",w),u.C=0,g=u.j.J,u.h=new Y_,u.g=bv(u.j,g?p:null,!u.m),0<u.O&&(u.M=new PA(m(u.Y,u,u.g),u.O)),p=u.U,g=u.g,w=u.ca;var O="readystatechange";Array.isArray(O)||(O&&(B_[0]=O.toString()),O=B_);for(var j=0;j<O.length;j++){var z=M_(g,O[j],w||p.handleEvent,!1,p.h||p);if(!z)break;p.g[z.key]=z}p=u.H?_(u.H):{},u.m?(u.u||(u.u="POST"),p["Content-Type"]="application/x-www-form-urlencoded",u.g.ea(u.A,u.u,u.m,p)):(u.u="GET",u.g.ea(u.A,u.u,null,p)),Yo(),OA(u.i,u.u,u.A,u.l,u.R,u.m)}Ur.prototype.ca=function(u){u=u.target;const p=this.M;p&&cr(u)==3?p.j():this.Y(u)},Ur.prototype.Y=function(u){try{if(u==this.g)e:{const wt=cr(this.g);var p=this.g.Ba();const Os=this.g.Z();if(!(3>wt)&&(wt!=3||this.g&&(this.h.h||this.g.oa()||vv(this.g)))){this.J||wt!=4||p==7||(p==8||0>=Os?Yo(3):Yo(2)),sf(this);var g=this.g.Z();this.X=g;t:if(Z_(this)){var w=vv(this.g);u="";var O=w.length,j=cr(this.g)==4;if(!this.h.i){if(typeof TextDecoder>"u"){Vi(this),Zo(this);var z="";break t}this.h.i=new a.TextDecoder}for(p=0;p<O;p++)this.h.h=!0,u+=this.h.i.decode(w[p],{stream:!(j&&p==O-1)});w.length=0,this.h.g+=u,this.C=0,z=this.h.g}else z=this.g.oa();if(this.o=g==200,MA(this.i,this.u,this.A,this.l,this.R,wt,g),this.o){if(this.T&&!this.K){t:{if(this.g){var Te,ct=this.g;if((Te=ct.g?ct.g.getResponseHeader("X-HTTP-Initial-Response"):null)&&!S(Te)){var de=Te;break t}}de=null}if(g=de)Ps(this.i,this.l,g,"Initial handshake response via X-HTTP-Initial-Response"),this.K=!0,of(this,g);else{this.o=!1,this.s=3,Ot(12),Vi(this),Zo(this);break e}}if(this.P){g=!0;let xn;for(;!this.J&&this.C<z.length;)if(xn=FA(this,z),xn==nf){wt==4&&(this.s=4,Ot(14),g=!1),Ps(this.i,this.l,null,"[Incomplete Response]");break}else if(xn==X_){this.s=4,Ot(15),Ps(this.i,this.l,z,"[Invalid Chunk]"),g=!1;break}else Ps(this.i,this.l,xn,null),of(this,xn);if(Z_(this)&&this.C!=0&&(this.h.g=this.h.g.slice(this.C),this.C=0),wt!=4||z.length!=0||this.h.h||(this.s=1,Ot(16),g=!1),this.o=this.o&&g,!g)Ps(this.i,this.l,z,"[Invalid Chunked Response]"),Vi(this),Zo(this);else if(0<z.length&&!this.W){this.W=!0;var vt=this.j;vt.g==this&&vt.ba&&!vt.M&&(vt.j.info("Great, no buffering proxy detected. Bytes received: "+z.length),hf(vt),vt.M=!0,Ot(11))}}else Ps(this.i,this.l,z,null),of(this,z);wt==4&&Vi(this),this.o&&!this.J&&(wt==4?Cv(this.j,this):(this.o=!1,Tu(this)))}else tR(this.g),g==400&&0<z.indexOf("Unknown SID")?(this.s=3,Ot(12)):(this.s=0,Ot(13)),Vi(this),Zo(this)}}}catch{}finally{}};function Z_(u){return u.g?u.u=="GET"&&u.L!=2&&u.j.Ca:!1}function FA(u,p){var g=u.C,w=p.indexOf(`
`,g);return w==-1?nf:(g=Number(p.substring(g,w)),isNaN(g)?X_:(w+=1,w+g>p.length?nf:(p=p.slice(w,w+g),u.C=w+g,p)))}Ur.prototype.cancel=function(){this.J=!0,Vi(this)};function Tu(u){u.S=Date.now()+u.I,ev(u,u.I)}function ev(u,p){if(u.B!=null)throw Error("WatchDog timer not null");u.B=Xo(m(u.ba,u),p)}function sf(u){u.B&&(a.clearTimeout(u.B),u.B=null)}Ur.prototype.ba=function(){this.B=null;const u=Date.now();0<=u-this.S?(LA(this.i,this.A),this.L!=2&&(Yo(),Ot(17)),Vi(this),this.s=2,Zo(this)):ev(this,this.S-u)};function Zo(u){u.j.G==0||u.J||Cv(u.j,u)}function Vi(u){sf(u);var p=u.M;p&&typeof p.ma=="function"&&p.ma(),u.M=null,z_(u.U),u.g&&(p=u.g,u.g=null,p.abort(),p.ma())}function of(u,p){try{var g=u.j;if(g.G!=0&&(g.g==u||af(g.h,u))){if(!u.K&&af(g.h,u)&&g.G==3){try{var w=g.Da.g.parse(p)}catch{w=null}if(Array.isArray(w)&&w.length==3){var O=w;if(O[0]==0){e:if(!g.u){if(g.g)if(g.g.F+3e3<u.F)Pu(g),Ru(g);else break e;df(g),Ot(18)}}else g.za=O[1],0<g.za-g.T&&37500>O[2]&&g.F&&g.v==0&&!g.C&&(g.C=Xo(m(g.Za,g),6e3));if(1>=rv(g.h)&&g.ca){try{g.ca()}catch{}g.ca=void 0}}else Bi(g,11)}else if((u.K||g.g==u)&&Pu(g),!S(p))for(O=g.Da.g.parse(p),p=0;p<O.length;p++){let de=O[p];if(g.T=de[0],de=de[1],g.G==2)if(de[0]=="c"){g.K=de[1],g.ia=de[2];const vt=de[3];vt!=null&&(g.la=vt,g.j.info("VER="+g.la));const wt=de[4];wt!=null&&(g.Aa=wt,g.j.info("SVER="+g.Aa));const Os=de[5];Os!=null&&typeof Os=="number"&&0<Os&&(w=1.5*Os,g.L=w,g.j.info("backChannelRequestTimeoutMs_="+w)),w=g;const xn=u.g;if(xn){const Du=xn.g?xn.g.getResponseHeader("X-Client-Wire-Protocol"):null;if(Du){var j=w.h;j.g||Du.indexOf("spdy")==-1&&Du.indexOf("quic")==-1&&Du.indexOf("h2")==-1||(j.j=j.l,j.g=new Set,j.h&&(lf(j,j.h),j.h=null))}if(w.D){const ff=xn.g?xn.g.getResponseHeader("X-HTTP-Session-Id"):null;ff&&(w.ya=ff,Ce(w.I,w.D,ff))}}g.G=3,g.l&&g.l.ua(),g.ba&&(g.R=Date.now()-u.F,g.j.info("Handshake RTT: "+g.R+"ms")),w=g;var z=u;if(w.qa=Rv(w,w.J?w.ia:null,w.W),z.K){iv(w.h,z);var Te=z,ct=w.L;ct&&(Te.I=ct),Te.B&&(sf(Te),Tu(Te)),w.g=z}else Iv(w);0<g.i.length&&bu(g)}else de[0]!="stop"&&de[0]!="close"||Bi(g,7);else g.G==3&&(de[0]=="stop"||de[0]=="close"?de[0]=="stop"?Bi(g,7):cf(g):de[0]!="noop"&&g.l&&g.l.ta(de),g.v=0)}}Yo(4)}catch{}}var VA=class{constructor(u,p){this.g=u,this.map=p}};function tv(u){this.l=u||10,a.PerformanceNavigationTiming?(u=a.performance.getEntriesByType("navigation"),u=0<u.length&&(u[0].nextHopProtocol=="hq"||u[0].nextHopProtocol=="h2")):u=!!(a.chrome&&a.chrome.loadTimes&&a.chrome.loadTimes()&&a.chrome.loadTimes().wasFetchedViaSpdy),this.j=u?this.l:1,this.g=null,1<this.j&&(this.g=new Set),this.h=null,this.i=[]}function nv(u){return u.h?!0:u.g?u.g.size>=u.j:!1}function rv(u){return u.h?1:u.g?u.g.size:0}function af(u,p){return u.h?u.h==p:u.g?u.g.has(p):!1}function lf(u,p){u.g?u.g.add(p):u.h=p}function iv(u,p){u.h&&u.h==p?u.h=null:u.g&&u.g.has(p)&&u.g.delete(p)}tv.prototype.cancel=function(){if(this.i=sv(this),this.h)this.h.cancel(),this.h=null;else if(this.g&&this.g.size!==0){for(const u of this.g.values())u.cancel();this.g.clear()}};function sv(u){if(u.h!=null)return u.i.concat(u.h.D);if(u.g!=null&&u.g.size!==0){let p=u.i;for(const g of u.g.values())p=p.concat(g.D);return p}return A(u.i)}function UA(u){if(u.V&&typeof u.V=="function")return u.V();if(typeof Map<"u"&&u instanceof Map||typeof Set<"u"&&u instanceof Set)return Array.from(u.values());if(typeof u=="string")return u.split("");if(l(u)){for(var p=[],g=u.length,w=0;w<g;w++)p.push(u[w]);return p}p=[],g=0;for(w in u)p[g++]=u[w];return p}function BA(u){if(u.na&&typeof u.na=="function")return u.na();if(!u.V||typeof u.V!="function"){if(typeof Map<"u"&&u instanceof Map)return Array.from(u.keys());if(!(typeof Set<"u"&&u instanceof Set)){if(l(u)||typeof u=="string"){var p=[];u=u.length;for(var g=0;g<u;g++)p.push(g);return p}p=[],g=0;for(const w in u)p[g++]=w;return p}}}function ov(u,p){if(u.forEach&&typeof u.forEach=="function")u.forEach(p,void 0);else if(l(u)||typeof u=="string")Array.prototype.forEach.call(u,p,void 0);else for(var g=BA(u),w=UA(u),O=w.length,j=0;j<O;j++)p.call(void 0,w[j],g&&g[j],u)}var av=RegExp("^(?:([^:/?#.]+):)?(?://(?:([^\\\\/?#]*)@)?([^\\\\/?#]*?)(?::([0-9]+))?(?=[\\\\/?#]|$))?([^?#]+)?(?:\\?([^#]*))?(?:#([\\s\\S]*))?$");function zA(u,p){if(u){u=u.split("&");for(var g=0;g<u.length;g++){var w=u[g].indexOf("="),O=null;if(0<=w){var j=u[g].substring(0,w);O=u[g].substring(w+1)}else j=u[g];p(j,O?decodeURIComponent(O.replace(/\+/g," ")):"")}}}function Ui(u){if(this.g=this.o=this.j="",this.s=null,this.m=this.l="",this.h=!1,u instanceof Ui){this.h=u.h,Su(this,u.j),this.o=u.o,this.g=u.g,Iu(this,u.s),this.l=u.l;var p=u.i,g=new na;g.i=p.i,p.g&&(g.g=new Map(p.g),g.h=p.h),lv(this,g),this.m=u.m}else u&&(p=String(u).match(av))?(this.h=!1,Su(this,p[1]||"",!0),this.o=ea(p[2]||""),this.g=ea(p[3]||"",!0),Iu(this,p[4]),this.l=ea(p[5]||"",!0),lv(this,p[6]||"",!0),this.m=ea(p[7]||"")):(this.h=!1,this.i=new na(null,this.h))}Ui.prototype.toString=function(){var u=[],p=this.j;p&&u.push(ta(p,uv,!0),":");var g=this.g;return(g||p=="file")&&(u.push("//"),(p=this.o)&&u.push(ta(p,uv,!0),"@"),u.push(encodeURIComponent(String(g)).replace(/%25([0-9a-fA-F]{2})/g,"%$1")),g=this.s,g!=null&&u.push(":",String(g))),(g=this.l)&&(this.g&&g.charAt(0)!="/"&&u.push("/"),u.push(ta(g,g.charAt(0)=="/"?HA:$A,!0))),(g=this.i.toString())&&u.push("?",g),(g=this.m)&&u.push("#",ta(g,GA)),u.join("")};function ur(u){return new Ui(u)}function Su(u,p,g){u.j=g?ea(p,!0):p,u.j&&(u.j=u.j.replace(/:$/,""))}function Iu(u,p){if(p){if(p=Number(p),isNaN(p)||0>p)throw Error("Bad port number "+p);u.s=p}else u.s=null}function lv(u,p,g){p instanceof na?(u.i=p,KA(u.i,u.h)):(g||(p=ta(p,qA)),u.i=new na(p,u.h))}function Ce(u,p,g){u.i.set(p,g)}function xu(u){return Ce(u,"zx",Math.floor(2147483648*Math.random()).toString(36)+Math.abs(Math.floor(2147483648*Math.random())^Date.now()).toString(36)),u}function ea(u,p){return u?p?decodeURI(u.replace(/%25/g,"%2525")):decodeURIComponent(u):""}function ta(u,p,g){return typeof u=="string"?(u=encodeURI(u).replace(p,WA),g&&(u=u.replace(/%25([0-9a-fA-F]{2})/g,"%$1")),u):null}function WA(u){return u=u.charCodeAt(0),"%"+(u>>4&15).toString(16)+(u&15).toString(16)}var uv=/[#\/\?@]/g,$A=/[#\?:]/g,HA=/[#\?]/g,qA=/[#\?@]/g,GA=/#/g;function na(u,p){this.h=this.g=null,this.i=u||null,this.j=!!p}function Br(u){u.g||(u.g=new Map,u.h=0,u.i&&zA(u.i,function(p,g){u.add(decodeURIComponent(p.replace(/\+/g," ")),g)}))}t=na.prototype,t.add=function(u,p){Br(this),this.i=null,u=Ns(this,u);var g=this.g.get(u);return g||this.g.set(u,g=[]),g.push(p),this.h+=1,this};function cv(u,p){Br(u),p=Ns(u,p),u.g.has(p)&&(u.i=null,u.h-=u.g.get(p).length,u.g.delete(p))}function dv(u,p){return Br(u),p=Ns(u,p),u.g.has(p)}t.forEach=function(u,p){Br(this),this.g.forEach(function(g,w){g.forEach(function(O){u.call(p,O,w,this)},this)},this)},t.na=function(){Br(this);const u=Array.from(this.g.values()),p=Array.from(this.g.keys()),g=[];for(let w=0;w<p.length;w++){const O=u[w];for(let j=0;j<O.length;j++)g.push(p[w])}return g},t.V=function(u){Br(this);let p=[];if(typeof u=="string")dv(this,u)&&(p=p.concat(this.g.get(Ns(this,u))));else{u=Array.from(this.g.values());for(let g=0;g<u.length;g++)p=p.concat(u[g])}return p},t.set=function(u,p){return Br(this),this.i=null,u=Ns(this,u),dv(this,u)&&(this.h-=this.g.get(u).length),this.g.set(u,[p]),this.h+=1,this},t.get=function(u,p){return u?(u=this.V(u),0<u.length?String(u[0]):p):p};function hv(u,p,g){cv(u,p),0<g.length&&(u.i=null,u.g.set(Ns(u,p),A(g)),u.h+=g.length)}t.toString=function(){if(this.i)return this.i;if(!this.g)return"";const u=[],p=Array.from(this.g.keys());for(var g=0;g<p.length;g++){var w=p[g];const j=encodeURIComponent(String(w)),z=this.V(w);for(w=0;w<z.length;w++){var O=j;z[w]!==""&&(O+="="+encodeURIComponent(String(z[w]))),u.push(O)}}return this.i=u.join("&")};function Ns(u,p){return p=String(p),u.j&&(p=p.toLowerCase()),p}function KA(u,p){p&&!u.j&&(Br(u),u.i=null,u.g.forEach(function(g,w){var O=w.toLowerCase();w!=O&&(cv(this,w),hv(this,O,g))},u)),u.j=p}function QA(u,p){const g=new Jo;if(a.Image){const w=new Image;w.onload=y(zr,g,"TestLoadImage: loaded",!0,p,w),w.onerror=y(zr,g,"TestLoadImage: error",!1,p,w),w.onabort=y(zr,g,"TestLoadImage: abort",!1,p,w),w.ontimeout=y(zr,g,"TestLoadImage: timeout",!1,p,w),a.setTimeout(function(){w.ontimeout&&w.ontimeout()},1e4),w.src=u}else p(!1)}function YA(u,p){const g=new Jo,w=new AbortController,O=setTimeout(()=>{w.abort(),zr(g,"TestPingServer: timeout",!1,p)},1e4);fetch(u,{signal:w.signal}).then(j=>{clearTimeout(O),j.ok?zr(g,"TestPingServer: ok",!0,p):zr(g,"TestPingServer: server error",!1,p)}).catch(()=>{clearTimeout(O),zr(g,"TestPingServer: error",!1,p)})}function zr(u,p,g,w,O){try{O&&(O.onload=null,O.onerror=null,O.onabort=null,O.ontimeout=null),w(g)}catch{}}function XA(){this.g=new DA}function JA(u,p,g){const w=g||"";try{ov(u,function(O,j){let z=O;c(O)&&(z=Xh(O)),p.push(w+j+"="+encodeURIComponent(z))})}catch(O){throw p.push(w+"type="+encodeURIComponent("_badmap")),O}}function Cu(u){this.l=u.Ub||null,this.j=u.eb||!1}T(Cu,Jh),Cu.prototype.g=function(){return new ku(this.l,this.j)},Cu.prototype.i=function(u){return function(){return u}}({});function ku(u,p){_t.call(this),this.D=u,this.o=p,this.m=void 0,this.status=this.readyState=0,this.responseType=this.responseText=this.response=this.statusText="",this.onreadystatechange=null,this.u=new Headers,this.h=null,this.B="GET",this.A="",this.g=!1,this.v=this.j=this.l=null}T(ku,_t),t=ku.prototype,t.open=function(u,p){if(this.readyState!=0)throw this.abort(),Error("Error reopening a connection");this.B=u,this.A=p,this.readyState=1,ia(this)},t.send=function(u){if(this.readyState!=1)throw this.abort(),Error("need to call open() first. ");this.g=!0;const p={headers:this.u,method:this.B,credentials:this.m,cache:void 0};u&&(p.body=u),(this.D||a).fetch(new Request(this.A,p)).then(this.Sa.bind(this),this.ga.bind(this))},t.abort=function(){this.response=this.responseText="",this.u=new Headers,this.status=0,this.j&&this.j.cancel("Request was aborted.").catch(()=>{}),1<=this.readyState&&this.g&&this.readyState!=4&&(this.g=!1,ra(this)),this.readyState=0},t.Sa=function(u){if(this.g&&(this.l=u,this.h||(this.status=this.l.status,this.statusText=this.l.statusText,this.h=u.headers,this.readyState=2,ia(this)),this.g&&(this.readyState=3,ia(this),this.g)))if(this.responseType==="arraybuffer")u.arrayBuffer().then(this.Qa.bind(this),this.ga.bind(this));else if(typeof a.ReadableStream<"u"&&"body"in u){if(this.j=u.body.getReader(),this.o){if(this.responseType)throw Error('responseType must be empty for "streamBinaryChunks" mode responses.');this.response=[]}else this.response=this.responseText="",this.v=new TextDecoder;fv(this)}else u.text().then(this.Ra.bind(this),this.ga.bind(this))};function fv(u){u.j.read().then(u.Pa.bind(u)).catch(u.ga.bind(u))}t.Pa=function(u){if(this.g){if(this.o&&u.value)this.response.push(u.value);else if(!this.o){var p=u.value?u.value:new Uint8Array(0);(p=this.v.decode(p,{stream:!u.done}))&&(this.response=this.responseText+=p)}u.done?ra(this):ia(this),this.readyState==3&&fv(this)}},t.Ra=function(u){this.g&&(this.response=this.responseText=u,ra(this))},t.Qa=function(u){this.g&&(this.response=u,ra(this))},t.ga=function(){this.g&&ra(this)};function ra(u){u.readyState=4,u.l=null,u.j=null,u.v=null,ia(u)}t.setRequestHeader=function(u,p){this.u.append(u,p)},t.getResponseHeader=function(u){return this.h&&this.h.get(u.toLowerCase())||""},t.getAllResponseHeaders=function(){if(!this.h)return"";const u=[],p=this.h.entries();for(var g=p.next();!g.done;)g=g.value,u.push(g[0]+": "+g[1]),g=p.next();return u.join(`\r
`)};function ia(u){u.onreadystatechange&&u.onreadystatechange.call(u)}Object.defineProperty(ku.prototype,"withCredentials",{get:function(){return this.m==="include"},set:function(u){this.m=u?"include":"same-origin"}});function pv(u){let p="";return L(u,function(g,w){p+=w,p+=":",p+=g,p+=`\r
`}),p}function uf(u,p,g){e:{for(w in g){var w=!1;break e}w=!0}w||(g=pv(g),typeof u=="string"?g!=null&&encodeURIComponent(String(g)):Ce(u,p,g))}function Ue(u){_t.call(this),this.headers=new Map,this.o=u||null,this.h=!1,this.v=this.g=null,this.D="",this.m=0,this.l="",this.j=this.B=this.u=this.A=!1,this.I=null,this.H="",this.J=!1}T(Ue,_t);var ZA=/^https?$/i,eR=["POST","PUT"];t=Ue.prototype,t.Ha=function(u){this.J=u},t.ea=function(u,p,g,w){if(this.g)throw Error("[goog.net.XhrIo] Object is active with another request="+this.D+"; newUri="+u);p=p?p.toUpperCase():"GET",this.D=u,this.l="",this.m=0,this.A=!1,this.h=!0,this.g=this.o?this.o.g():tf.g(),this.v=this.o?W_(this.o):W_(tf),this.g.onreadystatechange=m(this.Ea,this);try{this.B=!0,this.g.open(p,String(u),!0),this.B=!1}catch(j){mv(this,j);return}if(u=g||"",g=new Map(this.headers),w)if(Object.getPrototypeOf(w)===Object.prototype)for(var O in w)g.set(O,w[O]);else if(typeof w.keys=="function"&&typeof w.get=="function")for(const j of w.keys())g.set(j,w.get(j));else throw Error("Unknown input type for opt_headers: "+String(w));w=Array.from(g.keys()).find(j=>j.toLowerCase()=="content-type"),O=a.FormData&&u instanceof a.FormData,!(0<=Array.prototype.indexOf.call(eR,p,void 0))||w||O||g.set("Content-Type","application/x-www-form-urlencoded;charset=utf-8");for(const[j,z]of g)this.g.setRequestHeader(j,z);this.H&&(this.g.responseType=this.H),"withCredentials"in this.g&&this.g.withCredentials!==this.J&&(this.g.withCredentials=this.J);try{_v(this),this.u=!0,this.g.send(u),this.u=!1}catch(j){mv(this,j)}};function mv(u,p){u.h=!1,u.g&&(u.j=!0,u.g.abort(),u.j=!1),u.l=p,u.m=5,gv(u),Au(u)}function gv(u){u.A||(u.A=!0,Dt(u,"complete"),Dt(u,"error"))}t.abort=function(u){this.g&&this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1,this.m=u||7,Dt(this,"complete"),Dt(this,"abort"),Au(this))},t.N=function(){this.g&&(this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1),Au(this,!0)),Ue.aa.N.call(this)},t.Ea=function(){this.s||(this.B||this.u||this.j?yv(this):this.bb())},t.bb=function(){yv(this)};function yv(u){if(u.h&&typeof o<"u"&&(!u.v[1]||cr(u)!=4||u.Z()!=2)){if(u.u&&cr(u)==4)V_(u.Ea,0,u);else if(Dt(u,"readystatechange"),cr(u)==4){u.h=!1;try{const z=u.Z();e:switch(z){case 200:case 201:case 202:case 204:case 206:case 304:case 1223:var p=!0;break e;default:p=!1}var g;if(!(g=p)){var w;if(w=z===0){var O=String(u.D).match(av)[1]||null;!O&&a.self&&a.self.location&&(O=a.self.location.protocol.slice(0,-1)),w=!ZA.test(O?O.toLowerCase():"")}g=w}if(g)Dt(u,"complete"),Dt(u,"success");else{u.m=6;try{var j=2<cr(u)?u.g.statusText:""}catch{j=""}u.l=j+" ["+u.Z()+"]",gv(u)}}finally{Au(u)}}}}function Au(u,p){if(u.g){_v(u);const g=u.g,w=u.v[0]?()=>{}:null;u.g=null,u.v=null,p||Dt(u,"ready");try{g.onreadystatechange=w}catch{}}}function _v(u){u.I&&(a.clearTimeout(u.I),u.I=null)}t.isActive=function(){return!!this.g};function cr(u){return u.g?u.g.readyState:0}t.Z=function(){try{return 2<cr(this)?this.g.status:-1}catch{return-1}},t.oa=function(){try{return this.g?this.g.responseText:""}catch{return""}},t.Oa=function(u){if(this.g){var p=this.g.responseText;return u&&p.indexOf(u)==0&&(p=p.substring(u.length)),NA(p)}};function vv(u){try{if(!u.g)return null;if("response"in u.g)return u.g.response;switch(u.H){case"":case"text":return u.g.responseText;case"arraybuffer":if("mozResponseArrayBuffer"in u.g)return u.g.mozResponseArrayBuffer}return null}catch{return null}}function tR(u){const p={};u=(u.g&&2<=cr(u)&&u.g.getAllResponseHeaders()||"").split(`\r
`);for(let w=0;w<u.length;w++){if(S(u[w]))continue;var g=x(u[w]);const O=g[0];if(g=g[1],typeof g!="string")continue;g=g.trim();const j=p[O]||[];p[O]=j,j.push(g)}E(p,function(w){return w.join(", ")})}t.Ba=function(){return this.m},t.Ka=function(){return typeof this.l=="string"?this.l:String(this.l)};function sa(u,p,g){return g&&g.internalChannelParams&&g.internalChannelParams[u]||p}function wv(u){this.Aa=0,this.i=[],this.j=new Jo,this.ia=this.qa=this.I=this.W=this.g=this.ya=this.D=this.H=this.m=this.S=this.o=null,this.Ya=this.U=0,this.Va=sa("failFast",!1,u),this.F=this.C=this.u=this.s=this.l=null,this.X=!0,this.za=this.T=-1,this.Y=this.v=this.B=0,this.Ta=sa("baseRetryDelayMs",5e3,u),this.cb=sa("retryDelaySeedMs",1e4,u),this.Wa=sa("forwardChannelMaxRetries",2,u),this.wa=sa("forwardChannelRequestTimeoutMs",2e4,u),this.pa=u&&u.xmlHttpFactory||void 0,this.Xa=u&&u.Tb||void 0,this.Ca=u&&u.useFetchStreams||!1,this.L=void 0,this.J=u&&u.supportsCrossDomainXhr||!1,this.K="",this.h=new tv(u&&u.concurrentRequestLimit),this.Da=new XA,this.P=u&&u.fastHandshake||!1,this.O=u&&u.encodeInitMessageHeaders||!1,this.P&&this.O&&(this.O=!1),this.Ua=u&&u.Rb||!1,u&&u.xa&&this.j.xa(),u&&u.forceLongPolling&&(this.X=!1),this.ba=!this.P&&this.X&&u&&u.detectBufferingProxy||!1,this.ja=void 0,u&&u.longPollingTimeout&&0<u.longPollingTimeout&&(this.ja=u.longPollingTimeout),this.ca=void 0,this.R=0,this.M=!1,this.ka=this.A=null}t=wv.prototype,t.la=8,t.G=1,t.connect=function(u,p,g,w){Ot(0),this.W=u,this.H=p||{},g&&w!==void 0&&(this.H.OSID=g,this.H.OAID=w),this.F=this.X,this.I=Rv(this,null,this.W),bu(this)};function cf(u){if(Ev(u),u.G==3){var p=u.U++,g=ur(u.I);if(Ce(g,"SID",u.K),Ce(g,"RID",p),Ce(g,"TYPE","terminate"),oa(u,g),p=new Ur(u,u.j,p),p.L=2,p.v=xu(ur(g)),g=!1,a.navigator&&a.navigator.sendBeacon)try{g=a.navigator.sendBeacon(p.v.toString(),"")}catch{}!g&&a.Image&&(new Image().src=p.v,g=!0),g||(p.g=bv(p.j,null),p.g.ea(p.v)),p.F=Date.now(),Tu(p)}Av(u)}function Ru(u){u.g&&(hf(u),u.g.cancel(),u.g=null)}function Ev(u){Ru(u),u.u&&(a.clearTimeout(u.u),u.u=null),Pu(u),u.h.cancel(),u.s&&(typeof u.s=="number"&&a.clearTimeout(u.s),u.s=null)}function bu(u){if(!nv(u.h)&&!u.s){u.s=!0;var p=u.Ga;In||J(),$||(In(),$=!0),W.add(p,u),u.B=0}}function nR(u,p){return rv(u.h)>=u.h.j-(u.s?1:0)?!1:u.s?(u.i=p.D.concat(u.i),!0):u.G==1||u.G==2||u.B>=(u.Va?0:u.Wa)?!1:(u.s=Xo(m(u.Ga,u,p),kv(u,u.B)),u.B++,!0)}t.Ga=function(u){if(this.s)if(this.s=null,this.G==1){if(!u){this.U=Math.floor(1e5*Math.random()),u=this.U++;const O=new Ur(this,this.j,u);let j=this.o;if(this.S&&(j?(j=_(j),I(j,this.S)):j=this.S),this.m!==null||this.O||(O.H=j,j=null),this.P)e:{for(var p=0,g=0;g<this.i.length;g++){t:{var w=this.i[g];if("__data__"in w.map&&(w=w.map.__data__,typeof w=="string")){w=w.length;break t}w=void 0}if(w===void 0)break;if(p+=w,4096<p){p=g;break e}if(p===4096||g===this.i.length-1){p=g+1;break e}}p=1e3}else p=1e3;p=Sv(this,O,p),g=ur(this.I),Ce(g,"RID",u),Ce(g,"CVER",22),this.D&&Ce(g,"X-HTTP-Session-Id",this.D),oa(this,g),j&&(this.O?p="headers="+encodeURIComponent(String(pv(j)))+"&"+p:this.m&&uf(g,this.m,j)),lf(this.h,O),this.Ua&&Ce(g,"TYPE","init"),this.P?(Ce(g,"$req",p),Ce(g,"SID","null"),O.T=!0,rf(O,g,null)):rf(O,g,p),this.G=2}}else this.G==3&&(u?Tv(this,u):this.i.length==0||nv(this.h)||Tv(this))};function Tv(u,p){var g;p?g=p.l:g=u.U++;const w=ur(u.I);Ce(w,"SID",u.K),Ce(w,"RID",g),Ce(w,"AID",u.T),oa(u,w),u.m&&u.o&&uf(w,u.m,u.o),g=new Ur(u,u.j,g,u.B+1),u.m===null&&(g.H=u.o),p&&(u.i=p.D.concat(u.i)),p=Sv(u,g,1e3),g.I=Math.round(.5*u.wa)+Math.round(.5*u.wa*Math.random()),lf(u.h,g),rf(g,w,p)}function oa(u,p){u.H&&L(u.H,function(g,w){Ce(p,w,g)}),u.l&&ov({},function(g,w){Ce(p,w,g)})}function Sv(u,p,g){g=Math.min(u.i.length,g);var w=u.l?m(u.l.Na,u.l,u):null;e:{var O=u.i;let j=-1;for(;;){const z=["count="+g];j==-1?0<g?(j=O[0].g,z.push("ofs="+j)):j=0:z.push("ofs="+j);let Te=!0;for(let ct=0;ct<g;ct++){let de=O[ct].g;const vt=O[ct].map;if(de-=j,0>de)j=Math.max(0,O[ct].g-100),Te=!1;else try{JA(vt,z,"req"+de+"_")}catch{w&&w(vt)}}if(Te){w=z.join("&");break e}}}return u=u.i.splice(0,g),p.D=u,w}function Iv(u){if(!u.g&&!u.u){u.Y=1;var p=u.Fa;In||J(),$||(In(),$=!0),W.add(p,u),u.v=0}}function df(u){return u.g||u.u||3<=u.v?!1:(u.Y++,u.u=Xo(m(u.Fa,u),kv(u,u.v)),u.v++,!0)}t.Fa=function(){if(this.u=null,xv(this),this.ba&&!(this.M||this.g==null||0>=this.R)){var u=2*this.R;this.j.info("BP detection timer enabled: "+u),this.A=Xo(m(this.ab,this),u)}},t.ab=function(){this.A&&(this.A=null,this.j.info("BP detection timeout reached."),this.j.info("Buffering proxy detected and switch to long-polling!"),this.F=!1,this.M=!0,Ot(10),Ru(this),xv(this))};function hf(u){u.A!=null&&(a.clearTimeout(u.A),u.A=null)}function xv(u){u.g=new Ur(u,u.j,"rpc",u.Y),u.m===null&&(u.g.H=u.o),u.g.O=0;var p=ur(u.qa);Ce(p,"RID","rpc"),Ce(p,"SID",u.K),Ce(p,"AID",u.T),Ce(p,"CI",u.F?"0":"1"),!u.F&&u.ja&&Ce(p,"TO",u.ja),Ce(p,"TYPE","xmlhttp"),oa(u,p),u.m&&u.o&&uf(p,u.m,u.o),u.L&&(u.g.I=u.L);var g=u.g;u=u.ia,g.L=1,g.v=xu(ur(p)),g.m=null,g.P=!0,J_(g,u)}t.Za=function(){this.C!=null&&(this.C=null,Ru(this),df(this),Ot(19))};function Pu(u){u.C!=null&&(a.clearTimeout(u.C),u.C=null)}function Cv(u,p){var g=null;if(u.g==p){Pu(u),hf(u),u.g=null;var w=2}else if(af(u.h,p))g=p.D,iv(u.h,p),w=1;else return;if(u.G!=0){if(p.o)if(w==1){g=p.m?p.m.length:0,p=Date.now()-p.F;var O=u.B;w=vu(),Dt(w,new K_(w,g)),bu(u)}else Iv(u);else if(O=p.s,O==3||O==0&&0<p.X||!(w==1&&nR(u,p)||w==2&&df(u)))switch(g&&0<g.length&&(p=u.h,p.i=p.i.concat(g)),O){case 1:Bi(u,5);break;case 4:Bi(u,10);break;case 3:Bi(u,6);break;default:Bi(u,2)}}}function kv(u,p){let g=u.Ta+Math.floor(Math.random()*u.cb);return u.isActive()||(g*=2),g*p}function Bi(u,p){if(u.j.info("Error code "+p),p==2){var g=m(u.fb,u),w=u.Xa;const O=!w;w=new Ui(w||"//www.google.com/images/cleardot.gif"),a.location&&a.location.protocol=="http"||Su(w,"https"),xu(w),O?QA(w.toString(),g):YA(w.toString(),g)}else Ot(2);u.G=0,u.l&&u.l.sa(p),Av(u),Ev(u)}t.fb=function(u){u?(this.j.info("Successfully pinged google.com"),Ot(2)):(this.j.info("Failed to ping google.com"),Ot(1))};function Av(u){if(u.G=0,u.ka=[],u.l){const p=sv(u.h);(p.length!=0||u.i.length!=0)&&(b(u.ka,p),b(u.ka,u.i),u.h.i.length=0,A(u.i),u.i.length=0),u.l.ra()}}function Rv(u,p,g){var w=g instanceof Ui?ur(g):new Ui(g);if(w.g!="")p&&(w.g=p+"."+w.g),Iu(w,w.s);else{var O=a.location;w=O.protocol,p=p?p+"."+O.hostname:O.hostname,O=+O.port;var j=new Ui(null);w&&Su(j,w),p&&(j.g=p),O&&Iu(j,O),g&&(j.l=g),w=j}return g=u.D,p=u.ya,g&&p&&Ce(w,g,p),Ce(w,"VER",u.la),oa(u,w),w}function bv(u,p,g){if(p&&!u.J)throw Error("Can't create secondary domain capable XhrIo object.");return p=u.Ca&&!u.pa?new Ue(new Cu({eb:g})):new Ue(u.pa),p.Ha(u.J),p}t.isActive=function(){return!!this.l&&this.l.isActive(this)};function Pv(){}t=Pv.prototype,t.ua=function(){},t.ta=function(){},t.sa=function(){},t.ra=function(){},t.isActive=function(){return!0},t.Na=function(){};function Nu(){}Nu.prototype.g=function(u,p){return new en(u,p)};function en(u,p){_t.call(this),this.g=new wv(p),this.l=u,this.h=p&&p.messageUrlParams||null,u=p&&p.messageHeaders||null,p&&p.clientProtocolHeaderRequired&&(u?u["X-Client-Protocol"]="webchannel":u={"X-Client-Protocol":"webchannel"}),this.g.o=u,u=p&&p.initMessageHeaders||null,p&&p.messageContentType&&(u?u["X-WebChannel-Content-Type"]=p.messageContentType:u={"X-WebChannel-Content-Type":p.messageContentType}),p&&p.va&&(u?u["X-WebChannel-Client-Profile"]=p.va:u={"X-WebChannel-Client-Profile":p.va}),this.g.S=u,(u=p&&p.Sb)&&!S(u)&&(this.g.m=u),this.v=p&&p.supportsCrossDomainXhr||!1,this.u=p&&p.sendRawJson||!1,(p=p&&p.httpSessionIdParam)&&!S(p)&&(this.g.D=p,u=this.h,u!==null&&p in u&&(u=this.h,p in u&&delete u[p])),this.j=new Ds(this)}T(en,_t),en.prototype.m=function(){this.g.l=this.j,this.v&&(this.g.J=!0),this.g.connect(this.l,this.h||void 0)},en.prototype.close=function(){cf(this.g)},en.prototype.o=function(u){var p=this.g;if(typeof u=="string"){var g={};g.__data__=u,u=g}else this.u&&(g={},g.__data__=Xh(u),u=g);p.i.push(new VA(p.Ya++,u)),p.G==3&&bu(p)},en.prototype.N=function(){this.g.l=null,delete this.j,cf(this.g),delete this.g,en.aa.N.call(this)};function Nv(u){Zh.call(this),u.__headers__&&(this.headers=u.__headers__,this.statusCode=u.__status__,delete u.__headers__,delete u.__status__);var p=u.__sm__;if(p){e:{for(const g in p){u=g;break e}u=void 0}(this.i=u)&&(u=this.i,p=p!==null&&u in p?p[u]:void 0),this.data=p}else this.data=u}T(Nv,Zh);function Dv(){ef.call(this),this.status=1}T(Dv,ef);function Ds(u){this.g=u}T(Ds,Pv),Ds.prototype.ua=function(){Dt(this.g,"a")},Ds.prototype.ta=function(u){Dt(this.g,new Nv(u))},Ds.prototype.sa=function(u){Dt(this.g,new Dv)},Ds.prototype.ra=function(){Dt(this.g,"b")},Nu.prototype.createWebChannel=Nu.prototype.g,en.prototype.send=en.prototype.o,en.prototype.open=en.prototype.m,en.prototype.close=en.prototype.close,iC=function(){return new Nu},rC=function(){return vu()},nC=Fi,Sm={mb:0,pb:1,qb:2,Jb:3,Ob:4,Lb:5,Mb:6,Kb:7,Ib:8,Nb:9,PROXY:10,NOPROXY:11,Gb:12,Cb:13,Db:14,Bb:15,Eb:16,Fb:17,ib:18,hb:19,jb:20},wu.NO_ERROR=0,wu.TIMEOUT=8,wu.HTTP_ERROR=6,Ac=wu,Q_.COMPLETE="complete",tC=Q_,$_.EventType=Qo,Qo.OPEN="a",Qo.CLOSE="b",Qo.ERROR="c",Qo.MESSAGE="d",_t.prototype.listen=_t.prototype.K,Na=$_,Ue.prototype.listenOnce=Ue.prototype.L,Ue.prototype.getLastError=Ue.prototype.Ka,Ue.prototype.getLastErrorCode=Ue.prototype.Ba,Ue.prototype.getStatus=Ue.prototype.Z,Ue.prototype.getResponseJson=Ue.prototype.Oa,Ue.prototype.getResponseText=Ue.prototype.oa,Ue.prototype.send=Ue.prototype.ea,Ue.prototype.setWithCredentials=Ue.prototype.Ha,eC=Ue}).apply(typeof Ju<"u"?Ju:typeof self<"u"?self:typeof window<"u"?window:{});const RE="@firebase/firestore";/**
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
 */class xt{constructor(e){this.uid=e}isAuthenticated(){return this.uid!=null}toKey(){return this.isAuthenticated()?"uid:"+this.uid:"anonymous-user"}isEqual(e){return e.uid===this.uid}}xt.UNAUTHENTICATED=new xt(null),xt.GOOGLE_CREDENTIALS=new xt("google-credentials-uid"),xt.FIRST_PARTY=new xt("first-party-uid"),xt.MOCK_USER=new xt("mock-user");/**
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
 */let Bo="10.14.0";/**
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
 */const fs=new ah("@firebase/firestore");function ma(){return fs.logLevel}function G(t,...e){if(fs.logLevel<=ae.DEBUG){const n=e.map(ay);fs.debug(`Firestore (${Bo}): ${t}`,...n)}}function Nr(t,...e){if(fs.logLevel<=ae.ERROR){const n=e.map(ay);fs.error(`Firestore (${Bo}): ${t}`,...n)}}function xo(t,...e){if(fs.logLevel<=ae.WARN){const n=e.map(ay);fs.warn(`Firestore (${Bo}): ${t}`,...n)}}function ay(t){if(typeof t=="string")return t;try{/**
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
 */function Z(t="Unexpected state"){const e=`FIRESTORE (${Bo}) INTERNAL ASSERTION FAILED: `+t;throw Nr(e),new Error(e)}function we(t,e){t||Z()}function te(t,e){return t}/**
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
 */const F={OK:"ok",CANCELLED:"cancelled",UNKNOWN:"unknown",INVALID_ARGUMENT:"invalid-argument",DEADLINE_EXCEEDED:"deadline-exceeded",NOT_FOUND:"not-found",ALREADY_EXISTS:"already-exists",PERMISSION_DENIED:"permission-denied",UNAUTHENTICATED:"unauthenticated",RESOURCE_EXHAUSTED:"resource-exhausted",FAILED_PRECONDITION:"failed-precondition",ABORTED:"aborted",OUT_OF_RANGE:"out-of-range",UNIMPLEMENTED:"unimplemented",INTERNAL:"internal",UNAVAILABLE:"unavailable",DATA_LOSS:"data-loss"};class H extends nr{constructor(e,n){super(e,n),this.code=e,this.message=n,this.toString=()=>`${this.name}: [code=${this.code}]: ${this.message}`}}/**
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
 */class Ir{constructor(){this.promise=new Promise((e,n)=>{this.resolve=e,this.reject=n})}}/**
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
 */class sC{constructor(e,n){this.user=n,this.type="OAuth",this.headers=new Map,this.headers.set("Authorization",`Bearer ${e}`)}}class I2{getToken(){return Promise.resolve(null)}invalidateToken(){}start(e,n){e.enqueueRetryable(()=>n(xt.UNAUTHENTICATED))}shutdown(){}}class x2{constructor(e){this.token=e,this.changeListener=null}getToken(){return Promise.resolve(this.token)}invalidateToken(){}start(e,n){this.changeListener=n,e.enqueueRetryable(()=>n(this.token.user))}shutdown(){this.changeListener=null}}class C2{constructor(e){this.t=e,this.currentUser=xt.UNAUTHENTICATED,this.i=0,this.forceRefresh=!1,this.auth=null}start(e,n){we(this.o===void 0);let r=this.i;const i=l=>this.i!==r?(r=this.i,n(l)):Promise.resolve();let s=new Ir;this.o=()=>{this.i++,this.currentUser=this.u(),s.resolve(),s=new Ir,e.enqueueRetryable(()=>i(this.currentUser))};const o=()=>{const l=s;e.enqueueRetryable(async()=>{await l.promise,await i(this.currentUser)})},a=l=>{G("FirebaseAuthCredentialsProvider","Auth detected"),this.auth=l,this.o&&(this.auth.addAuthTokenListener(this.o),o())};this.t.onInit(l=>a(l)),setTimeout(()=>{if(!this.auth){const l=this.t.getImmediate({optional:!0});l?a(l):(G("FirebaseAuthCredentialsProvider","Auth not yet detected"),s.resolve(),s=new Ir)}},0),o()}getToken(){const e=this.i,n=this.forceRefresh;return this.forceRefresh=!1,this.auth?this.auth.getToken(n).then(r=>this.i!==e?(G("FirebaseAuthCredentialsProvider","getToken aborted due to token change."),this.getToken()):r?(we(typeof r.accessToken=="string"),new sC(r.accessToken,this.currentUser)):null):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.auth&&this.o&&this.auth.removeAuthTokenListener(this.o),this.o=void 0}u(){const e=this.auth&&this.auth.getUid();return we(e===null||typeof e=="string"),new xt(e)}}class k2{constructor(e,n,r){this.l=e,this.h=n,this.P=r,this.type="FirstParty",this.user=xt.FIRST_PARTY,this.I=new Map}T(){return this.P?this.P():null}get headers(){this.I.set("X-Goog-AuthUser",this.l);const e=this.T();return e&&this.I.set("Authorization",e),this.h&&this.I.set("X-Goog-Iam-Authorization-Token",this.h),this.I}}class A2{constructor(e,n,r){this.l=e,this.h=n,this.P=r}getToken(){return Promise.resolve(new k2(this.l,this.h,this.P))}start(e,n){e.enqueueRetryable(()=>n(xt.FIRST_PARTY))}shutdown(){}invalidateToken(){}}class R2{constructor(e){this.value=e,this.type="AppCheck",this.headers=new Map,e&&e.length>0&&this.headers.set("x-firebase-appcheck",this.value)}}class b2{constructor(e){this.A=e,this.forceRefresh=!1,this.appCheck=null,this.R=null}start(e,n){we(this.o===void 0);const r=s=>{s.error!=null&&G("FirebaseAppCheckTokenProvider",`Error getting App Check token; using placeholder token instead. Error: ${s.error.message}`);const o=s.token!==this.R;return this.R=s.token,G("FirebaseAppCheckTokenProvider",`Received ${o?"new":"existing"} token.`),o?n(s.token):Promise.resolve()};this.o=s=>{e.enqueueRetryable(()=>r(s))};const i=s=>{G("FirebaseAppCheckTokenProvider","AppCheck detected"),this.appCheck=s,this.o&&this.appCheck.addTokenListener(this.o)};this.A.onInit(s=>i(s)),setTimeout(()=>{if(!this.appCheck){const s=this.A.getImmediate({optional:!0});s?i(s):G("FirebaseAppCheckTokenProvider","AppCheck not yet detected")}},0)}getToken(){const e=this.forceRefresh;return this.forceRefresh=!1,this.appCheck?this.appCheck.getToken(e).then(n=>n?(we(typeof n.token=="string"),this.R=n.token,new R2(n.token)):null):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.appCheck&&this.o&&this.appCheck.removeTokenListener(this.o),this.o=void 0}}/**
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
 */function P2(t){const e=typeof self<"u"&&(self.crypto||self.msCrypto),n=new Uint8Array(t);if(e&&typeof e.getRandomValues=="function")e.getRandomValues(n);else for(let r=0;r<t;r++)n[r]=Math.floor(256*Math.random());return n}/**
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
 */class oC{static newId(){const e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",n=Math.floor(256/e.length)*e.length;let r="";for(;r.length<20;){const i=P2(40);for(let s=0;s<i.length;++s)r.length<20&&i[s]<n&&(r+=e.charAt(i[s]%e.length))}return r}}function he(t,e){return t<e?-1:t>e?1:0}function Co(t,e,n){return t.length===e.length&&t.every((r,i)=>n(r,e[i]))}/**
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
 */class tt{constructor(e,n){if(this.seconds=e,this.nanoseconds=n,n<0)throw new H(F.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+n);if(n>=1e9)throw new H(F.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+n);if(e<-62135596800)throw new H(F.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e);if(e>=253402300800)throw new H(F.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e)}static now(){return tt.fromMillis(Date.now())}static fromDate(e){return tt.fromMillis(e.getTime())}static fromMillis(e){const n=Math.floor(e/1e3),r=Math.floor(1e6*(e-1e3*n));return new tt(n,r)}toDate(){return new Date(this.toMillis())}toMillis(){return 1e3*this.seconds+this.nanoseconds/1e6}_compareTo(e){return this.seconds===e.seconds?he(this.nanoseconds,e.nanoseconds):he(this.seconds,e.seconds)}isEqual(e){return e.seconds===this.seconds&&e.nanoseconds===this.nanoseconds}toString(){return"Timestamp(seconds="+this.seconds+", nanoseconds="+this.nanoseconds+")"}toJSON(){return{seconds:this.seconds,nanoseconds:this.nanoseconds}}valueOf(){const e=this.seconds- -62135596800;return String(e).padStart(12,"0")+"."+String(this.nanoseconds).padStart(9,"0")}}/**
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
 */class ee{constructor(e){this.timestamp=e}static fromTimestamp(e){return new ee(e)}static min(){return new ee(new tt(0,0))}static max(){return new ee(new tt(253402300799,999999999))}compareTo(e){return this.timestamp._compareTo(e.timestamp)}isEqual(e){return this.timestamp.isEqual(e.timestamp)}toMicroseconds(){return 1e6*this.timestamp.seconds+this.timestamp.nanoseconds/1e3}toString(){return"SnapshotVersion("+this.timestamp.toString()+")"}toTimestamp(){return this.timestamp}}/**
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
 */class Sl{constructor(e,n,r){n===void 0?n=0:n>e.length&&Z(),r===void 0?r=e.length-n:r>e.length-n&&Z(),this.segments=e,this.offset=n,this.len=r}get length(){return this.len}isEqual(e){return Sl.comparator(this,e)===0}child(e){const n=this.segments.slice(this.offset,this.limit());return e instanceof Sl?e.forEach(r=>{n.push(r)}):n.push(e),this.construct(n)}limit(){return this.offset+this.length}popFirst(e){return e=e===void 0?1:e,this.construct(this.segments,this.offset+e,this.length-e)}popLast(){return this.construct(this.segments,this.offset,this.length-1)}firstSegment(){return this.segments[this.offset]}lastSegment(){return this.get(this.length-1)}get(e){return this.segments[this.offset+e]}isEmpty(){return this.length===0}isPrefixOf(e){if(e.length<this.length)return!1;for(let n=0;n<this.length;n++)if(this.get(n)!==e.get(n))return!1;return!0}isImmediateParentOf(e){if(this.length+1!==e.length)return!1;for(let n=0;n<this.length;n++)if(this.get(n)!==e.get(n))return!1;return!0}forEach(e){for(let n=this.offset,r=this.limit();n<r;n++)e(this.segments[n])}toArray(){return this.segments.slice(this.offset,this.limit())}static comparator(e,n){const r=Math.min(e.length,n.length);for(let i=0;i<r;i++){const s=e.get(i),o=n.get(i);if(s<o)return-1;if(s>o)return 1}return e.length<n.length?-1:e.length>n.length?1:0}}class be extends Sl{construct(e,n,r){return new be(e,n,r)}canonicalString(){return this.toArray().join("/")}toString(){return this.canonicalString()}toUriEncodedString(){return this.toArray().map(encodeURIComponent).join("/")}static fromString(...e){const n=[];for(const r of e){if(r.indexOf("//")>=0)throw new H(F.INVALID_ARGUMENT,`Invalid segment (${r}). Paths must not contain // in them.`);n.push(...r.split("/").filter(i=>i.length>0))}return new be(n)}static emptyPath(){return new be([])}}const N2=/^[_a-zA-Z][_a-zA-Z0-9]*$/;class ft extends Sl{construct(e,n,r){return new ft(e,n,r)}static isValidIdentifier(e){return N2.test(e)}canonicalString(){return this.toArray().map(e=>(e=e.replace(/\\/g,"\\\\").replace(/`/g,"\\`"),ft.isValidIdentifier(e)||(e="`"+e+"`"),e)).join(".")}toString(){return this.canonicalString()}isKeyField(){return this.length===1&&this.get(0)==="__name__"}static keyField(){return new ft(["__name__"])}static fromServerFormat(e){const n=[];let r="",i=0;const s=()=>{if(r.length===0)throw new H(F.INVALID_ARGUMENT,`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`);n.push(r),r=""};let o=!1;for(;i<e.length;){const a=e[i];if(a==="\\"){if(i+1===e.length)throw new H(F.INVALID_ARGUMENT,"Path has trailing escape character: "+e);const l=e[i+1];if(l!=="\\"&&l!=="."&&l!=="`")throw new H(F.INVALID_ARGUMENT,"Path has invalid escape sequence: "+e);r+=l,i+=2}else a==="`"?(o=!o,i++):a!=="."||o?(r+=a,i++):(s(),i++)}if(s(),o)throw new H(F.INVALID_ARGUMENT,"Unterminated ` in path: "+e);return new ft(n)}static emptyPath(){return new ft([])}}/**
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
 */class K{constructor(e){this.path=e}static fromPath(e){return new K(be.fromString(e))}static fromName(e){return new K(be.fromString(e).popFirst(5))}static empty(){return new K(be.emptyPath())}get collectionGroup(){return this.path.popLast().lastSegment()}hasCollectionId(e){return this.path.length>=2&&this.path.get(this.path.length-2)===e}getCollectionGroup(){return this.path.get(this.path.length-2)}getCollectionPath(){return this.path.popLast()}isEqual(e){return e!==null&&be.comparator(this.path,e.path)===0}toString(){return this.path.toString()}static comparator(e,n){return be.comparator(e.path,n.path)}static isDocumentKey(e){return e.length%2==0}static fromSegments(e){return new K(new be(e.slice()))}}function D2(t,e){const n=t.toTimestamp().seconds,r=t.toTimestamp().nanoseconds+1,i=ee.fromTimestamp(r===1e9?new tt(n+1,0):new tt(n,r));return new Si(i,K.empty(),e)}function O2(t){return new Si(t.readTime,t.key,-1)}class Si{constructor(e,n,r){this.readTime=e,this.documentKey=n,this.largestBatchId=r}static min(){return new Si(ee.min(),K.empty(),-1)}static max(){return new Si(ee.max(),K.empty(),-1)}}function M2(t,e){let n=t.readTime.compareTo(e.readTime);return n!==0?n:(n=K.comparator(t.documentKey,e.documentKey),n!==0?n:he(t.largestBatchId,e.largestBatchId))}/**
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
 */const L2="The current tab is not in the required state to perform this operation. It might be necessary to refresh the browser tab.";class j2{constructor(){this.onCommittedListeners=[]}addOnCommittedListener(e){this.onCommittedListeners.push(e)}raiseOnCommittedEvent(){this.onCommittedListeners.forEach(e=>e())}}/**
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
 */async function eu(t){if(t.code!==F.FAILED_PRECONDITION||t.message!==L2)throw t;G("LocalStore","Unexpectedly lost primary lease")}/**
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
 */class V{constructor(e){this.nextCallback=null,this.catchCallback=null,this.result=void 0,this.error=void 0,this.isDone=!1,this.callbackAttached=!1,e(n=>{this.isDone=!0,this.result=n,this.nextCallback&&this.nextCallback(n)},n=>{this.isDone=!0,this.error=n,this.catchCallback&&this.catchCallback(n)})}catch(e){return this.next(void 0,e)}next(e,n){return this.callbackAttached&&Z(),this.callbackAttached=!0,this.isDone?this.error?this.wrapFailure(n,this.error):this.wrapSuccess(e,this.result):new V((r,i)=>{this.nextCallback=s=>{this.wrapSuccess(e,s).next(r,i)},this.catchCallback=s=>{this.wrapFailure(n,s).next(r,i)}})}toPromise(){return new Promise((e,n)=>{this.next(e,n)})}wrapUserFunction(e){try{const n=e();return n instanceof V?n:V.resolve(n)}catch(n){return V.reject(n)}}wrapSuccess(e,n){return e?this.wrapUserFunction(()=>e(n)):V.resolve(n)}wrapFailure(e,n){return e?this.wrapUserFunction(()=>e(n)):V.reject(n)}static resolve(e){return new V((n,r)=>{n(e)})}static reject(e){return new V((n,r)=>{r(e)})}static waitFor(e){return new V((n,r)=>{let i=0,s=0,o=!1;e.forEach(a=>{++i,a.next(()=>{++s,o&&s===i&&n()},l=>r(l))}),o=!0,s===i&&n()})}static or(e){let n=V.resolve(!1);for(const r of e)n=n.next(i=>i?V.resolve(i):r());return n}static forEach(e,n){const r=[];return e.forEach((i,s)=>{r.push(n.call(this,i,s))}),this.waitFor(r)}static mapArray(e,n){return new V((r,i)=>{const s=e.length,o=new Array(s);let a=0;for(let l=0;l<s;l++){const c=l;n(e[c]).next(h=>{o[c]=h,++a,a===s&&r(o)},h=>i(h))}})}static doWhile(e,n){return new V((r,i)=>{const s=()=>{e()===!0?n().next(()=>{s()},i):r()};s()})}}function F2(t){const e=t.match(/Android ([\d.]+)/i),n=e?e[1].split(".").slice(0,2).join("."):"-1";return Number(n)}function tu(t){return t.name==="IndexedDbTransactionError"}/**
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
 */class ly{constructor(e,n){this.previousValue=e,n&&(n.sequenceNumberHandler=r=>this.ie(r),this.se=r=>n.writeSequenceNumber(r))}ie(e){return this.previousValue=Math.max(e,this.previousValue),this.previousValue}next(){const e=++this.previousValue;return this.se&&this.se(e),e}}ly.oe=-1;function fh(t){return t==null}function gd(t){return t===0&&1/t==-1/0}function V2(t){return typeof t=="number"&&Number.isInteger(t)&&!gd(t)&&t<=Number.MAX_SAFE_INTEGER&&t>=Number.MIN_SAFE_INTEGER}/**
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
 */function bE(t){let e=0;for(const n in t)Object.prototype.hasOwnProperty.call(t,n)&&e++;return e}function As(t,e){for(const n in t)Object.prototype.hasOwnProperty.call(t,n)&&e(n,t[n])}function aC(t){for(const e in t)if(Object.prototype.hasOwnProperty.call(t,e))return!1;return!0}/**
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
 */let Ye=class Im{constructor(e,n){this.comparator=e,this.root=n||_i.EMPTY}insert(e,n){return new Im(this.comparator,this.root.insert(e,n,this.comparator).copy(null,null,_i.BLACK,null,null))}remove(e){return new Im(this.comparator,this.root.remove(e,this.comparator).copy(null,null,_i.BLACK,null,null))}get(e){let n=this.root;for(;!n.isEmpty();){const r=this.comparator(e,n.key);if(r===0)return n.value;r<0?n=n.left:r>0&&(n=n.right)}return null}indexOf(e){let n=0,r=this.root;for(;!r.isEmpty();){const i=this.comparator(e,r.key);if(i===0)return n+r.left.size;i<0?r=r.left:(n+=r.left.size+1,r=r.right)}return-1}isEmpty(){return this.root.isEmpty()}get size(){return this.root.size}minKey(){return this.root.minKey()}maxKey(){return this.root.maxKey()}inorderTraversal(e){return this.root.inorderTraversal(e)}forEach(e){this.inorderTraversal((n,r)=>(e(n,r),!1))}toString(){const e=[];return this.inorderTraversal((n,r)=>(e.push(`${n}:${r}`),!1)),`{${e.join(", ")}}`}reverseTraversal(e){return this.root.reverseTraversal(e)}getIterator(){return new Zu(this.root,null,this.comparator,!1)}getIteratorFrom(e){return new Zu(this.root,e,this.comparator,!1)}getReverseIterator(){return new Zu(this.root,null,this.comparator,!0)}getReverseIteratorFrom(e){return new Zu(this.root,e,this.comparator,!0)}},Zu=class{constructor(e,n,r,i){this.isReverse=i,this.nodeStack=[];let s=1;for(;!e.isEmpty();)if(s=n?r(e.key,n):1,n&&i&&(s*=-1),s<0)e=this.isReverse?e.left:e.right;else{if(s===0){this.nodeStack.push(e);break}this.nodeStack.push(e),e=this.isReverse?e.right:e.left}}getNext(){let e=this.nodeStack.pop();const n={key:e.key,value:e.value};if(this.isReverse)for(e=e.left;!e.isEmpty();)this.nodeStack.push(e),e=e.right;else for(e=e.right;!e.isEmpty();)this.nodeStack.push(e),e=e.left;return n}hasNext(){return this.nodeStack.length>0}peek(){if(this.nodeStack.length===0)return null;const e=this.nodeStack[this.nodeStack.length-1];return{key:e.key,value:e.value}}},_i=class dr{constructor(e,n,r,i,s){this.key=e,this.value=n,this.color=r??dr.RED,this.left=i??dr.EMPTY,this.right=s??dr.EMPTY,this.size=this.left.size+1+this.right.size}copy(e,n,r,i,s){return new dr(e??this.key,n??this.value,r??this.color,i??this.left,s??this.right)}isEmpty(){return!1}inorderTraversal(e){return this.left.inorderTraversal(e)||e(this.key,this.value)||this.right.inorderTraversal(e)}reverseTraversal(e){return this.right.reverseTraversal(e)||e(this.key,this.value)||this.left.reverseTraversal(e)}min(){return this.left.isEmpty()?this:this.left.min()}minKey(){return this.min().key}maxKey(){return this.right.isEmpty()?this.key:this.right.maxKey()}insert(e,n,r){let i=this;const s=r(e,i.key);return i=s<0?i.copy(null,null,null,i.left.insert(e,n,r),null):s===0?i.copy(null,n,null,null,null):i.copy(null,null,null,null,i.right.insert(e,n,r)),i.fixUp()}removeMin(){if(this.left.isEmpty())return dr.EMPTY;let e=this;return e.left.isRed()||e.left.left.isRed()||(e=e.moveRedLeft()),e=e.copy(null,null,null,e.left.removeMin(),null),e.fixUp()}remove(e,n){let r,i=this;if(n(e,i.key)<0)i.left.isEmpty()||i.left.isRed()||i.left.left.isRed()||(i=i.moveRedLeft()),i=i.copy(null,null,null,i.left.remove(e,n),null);else{if(i.left.isRed()&&(i=i.rotateRight()),i.right.isEmpty()||i.right.isRed()||i.right.left.isRed()||(i=i.moveRedRight()),n(e,i.key)===0){if(i.right.isEmpty())return dr.EMPTY;r=i.right.min(),i=i.copy(r.key,r.value,null,null,i.right.removeMin())}i=i.copy(null,null,null,null,i.right.remove(e,n))}return i.fixUp()}isRed(){return this.color}fixUp(){let e=this;return e.right.isRed()&&!e.left.isRed()&&(e=e.rotateLeft()),e.left.isRed()&&e.left.left.isRed()&&(e=e.rotateRight()),e.left.isRed()&&e.right.isRed()&&(e=e.colorFlip()),e}moveRedLeft(){let e=this.colorFlip();return e.right.left.isRed()&&(e=e.copy(null,null,null,null,e.right.rotateRight()),e=e.rotateLeft(),e=e.colorFlip()),e}moveRedRight(){let e=this.colorFlip();return e.left.left.isRed()&&(e=e.rotateRight(),e=e.colorFlip()),e}rotateLeft(){const e=this.copy(null,null,dr.RED,null,this.right.left);return this.right.copy(null,null,this.color,e,null)}rotateRight(){const e=this.copy(null,null,dr.RED,this.left.right,null);return this.left.copy(null,null,this.color,null,e)}colorFlip(){const e=this.left.copy(null,null,!this.left.color,null,null),n=this.right.copy(null,null,!this.right.color,null,null);return this.copy(null,null,!this.color,e,n)}checkMaxDepth(){const e=this.check();return Math.pow(2,e)<=this.size+1}check(){if(this.isRed()&&this.left.isRed()||this.right.isRed())throw Z();const e=this.left.check();if(e!==this.right.check())throw Z();return e+(this.isRed()?0:1)}};_i.EMPTY=null,_i.RED=!0,_i.BLACK=!1;_i.EMPTY=new class{constructor(){this.size=0}get key(){throw Z()}get value(){throw Z()}get color(){throw Z()}get left(){throw Z()}get right(){throw Z()}copy(e,n,r,i,s){return this}insert(e,n,r){return new _i(e,n)}remove(e,n){return this}isEmpty(){return!0}inorderTraversal(e){return!1}reverseTraversal(e){return!1}minKey(){return null}maxKey(){return null}isRed(){return!1}checkMaxDepth(){return!0}check(){return 0}};/**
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
 */class mt{constructor(e){this.comparator=e,this.data=new Ye(this.comparator)}has(e){return this.data.get(e)!==null}first(){return this.data.minKey()}last(){return this.data.maxKey()}get size(){return this.data.size}indexOf(e){return this.data.indexOf(e)}forEach(e){this.data.inorderTraversal((n,r)=>(e(n),!1))}forEachInRange(e,n){const r=this.data.getIteratorFrom(e[0]);for(;r.hasNext();){const i=r.getNext();if(this.comparator(i.key,e[1])>=0)return;n(i.key)}}forEachWhile(e,n){let r;for(r=n!==void 0?this.data.getIteratorFrom(n):this.data.getIterator();r.hasNext();)if(!e(r.getNext().key))return}firstAfterOrEqual(e){const n=this.data.getIteratorFrom(e);return n.hasNext()?n.getNext().key:null}getIterator(){return new PE(this.data.getIterator())}getIteratorFrom(e){return new PE(this.data.getIteratorFrom(e))}add(e){return this.copy(this.data.remove(e).insert(e,!0))}delete(e){return this.has(e)?this.copy(this.data.remove(e)):this}isEmpty(){return this.data.isEmpty()}unionWith(e){let n=this;return n.size<e.size&&(n=e,e=this),e.forEach(r=>{n=n.add(r)}),n}isEqual(e){if(!(e instanceof mt)||this.size!==e.size)return!1;const n=this.data.getIterator(),r=e.data.getIterator();for(;n.hasNext();){const i=n.getNext().key,s=r.getNext().key;if(this.comparator(i,s)!==0)return!1}return!0}toArray(){const e=[];return this.forEach(n=>{e.push(n)}),e}toString(){const e=[];return this.forEach(n=>e.push(n)),"SortedSet("+e.toString()+")"}copy(e){const n=new mt(this.comparator);return n.data=e,n}}class PE{constructor(e){this.iter=e}getNext(){return this.iter.getNext().key}hasNext(){return this.iter.hasNext()}}/**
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
 */class sn{constructor(e){this.fields=e,e.sort(ft.comparator)}static empty(){return new sn([])}unionWith(e){let n=new mt(ft.comparator);for(const r of this.fields)n=n.add(r);for(const r of e)n=n.add(r);return new sn(n.toArray())}covers(e){for(const n of this.fields)if(n.isPrefixOf(e))return!0;return!1}isEqual(e){return Co(this.fields,e.fields,(n,r)=>n.isEqual(r))}}/**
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
 */class lC extends Error{constructor(){super(...arguments),this.name="Base64DecodeError"}}/**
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
 */class yt{constructor(e){this.binaryString=e}static fromBase64String(e){const n=function(i){try{return atob(i)}catch(s){throw typeof DOMException<"u"&&s instanceof DOMException?new lC("Invalid base64 string: "+s):s}}(e);return new yt(n)}static fromUint8Array(e){const n=function(i){let s="";for(let o=0;o<i.length;++o)s+=String.fromCharCode(i[o]);return s}(e);return new yt(n)}[Symbol.iterator](){let e=0;return{next:()=>e<this.binaryString.length?{value:this.binaryString.charCodeAt(e++),done:!1}:{value:void 0,done:!0}}}toBase64(){return function(n){return btoa(n)}(this.binaryString)}toUint8Array(){return function(n){const r=new Uint8Array(n.length);for(let i=0;i<n.length;i++)r[i]=n.charCodeAt(i);return r}(this.binaryString)}approximateByteSize(){return 2*this.binaryString.length}compareTo(e){return he(this.binaryString,e.binaryString)}isEqual(e){return this.binaryString===e.binaryString}}yt.EMPTY_BYTE_STRING=new yt("");const U2=new RegExp(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.(\d+))?Z$/);function Ii(t){if(we(!!t),typeof t=="string"){let e=0;const n=U2.exec(t);if(we(!!n),n[1]){let i=n[1];i=(i+"000000000").substr(0,9),e=Number(i)}const r=new Date(t);return{seconds:Math.floor(r.getTime()/1e3),nanos:e}}return{seconds:$e(t.seconds),nanos:$e(t.nanos)}}function $e(t){return typeof t=="number"?t:typeof t=="string"?Number(t):0}function ps(t){return typeof t=="string"?yt.fromBase64String(t):yt.fromUint8Array(t)}/**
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
 */function uy(t){var e,n;return((n=(((e=t==null?void 0:t.mapValue)===null||e===void 0?void 0:e.fields)||{}).__type__)===null||n===void 0?void 0:n.stringValue)==="server_timestamp"}function cy(t){const e=t.mapValue.fields.__previous_value__;return uy(e)?cy(e):e}function Il(t){const e=Ii(t.mapValue.fields.__local_write_time__.timestampValue);return new tt(e.seconds,e.nanos)}/**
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
 */class B2{constructor(e,n,r,i,s,o,a,l,c){this.databaseId=e,this.appId=n,this.persistenceKey=r,this.host=i,this.ssl=s,this.forceLongPolling=o,this.autoDetectLongPolling=a,this.longPollingOptions=l,this.useFetchStreams=c}}class xl{constructor(e,n){this.projectId=e,this.database=n||"(default)"}static empty(){return new xl("","")}get isDefaultDatabase(){return this.database==="(default)"}isEqual(e){return e instanceof xl&&e.projectId===this.projectId&&e.database===this.database}}/**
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
 */const ec={mapValue:{}};function ms(t){return"nullValue"in t?0:"booleanValue"in t?1:"integerValue"in t||"doubleValue"in t?2:"timestampValue"in t?3:"stringValue"in t?5:"bytesValue"in t?6:"referenceValue"in t?7:"geoPointValue"in t?8:"arrayValue"in t?9:"mapValue"in t?uy(t)?4:W2(t)?9007199254740991:z2(t)?10:11:Z()}function er(t,e){if(t===e)return!0;const n=ms(t);if(n!==ms(e))return!1;switch(n){case 0:case 9007199254740991:return!0;case 1:return t.booleanValue===e.booleanValue;case 4:return Il(t).isEqual(Il(e));case 3:return function(i,s){if(typeof i.timestampValue=="string"&&typeof s.timestampValue=="string"&&i.timestampValue.length===s.timestampValue.length)return i.timestampValue===s.timestampValue;const o=Ii(i.timestampValue),a=Ii(s.timestampValue);return o.seconds===a.seconds&&o.nanos===a.nanos}(t,e);case 5:return t.stringValue===e.stringValue;case 6:return function(i,s){return ps(i.bytesValue).isEqual(ps(s.bytesValue))}(t,e);case 7:return t.referenceValue===e.referenceValue;case 8:return function(i,s){return $e(i.geoPointValue.latitude)===$e(s.geoPointValue.latitude)&&$e(i.geoPointValue.longitude)===$e(s.geoPointValue.longitude)}(t,e);case 2:return function(i,s){if("integerValue"in i&&"integerValue"in s)return $e(i.integerValue)===$e(s.integerValue);if("doubleValue"in i&&"doubleValue"in s){const o=$e(i.doubleValue),a=$e(s.doubleValue);return o===a?gd(o)===gd(a):isNaN(o)&&isNaN(a)}return!1}(t,e);case 9:return Co(t.arrayValue.values||[],e.arrayValue.values||[],er);case 10:case 11:return function(i,s){const o=i.mapValue.fields||{},a=s.mapValue.fields||{};if(bE(o)!==bE(a))return!1;for(const l in o)if(o.hasOwnProperty(l)&&(a[l]===void 0||!er(o[l],a[l])))return!1;return!0}(t,e);default:return Z()}}function Cl(t,e){return(t.values||[]).find(n=>er(n,e))!==void 0}function ko(t,e){if(t===e)return 0;const n=ms(t),r=ms(e);if(n!==r)return he(n,r);switch(n){case 0:case 9007199254740991:return 0;case 1:return he(t.booleanValue,e.booleanValue);case 2:return function(s,o){const a=$e(s.integerValue||s.doubleValue),l=$e(o.integerValue||o.doubleValue);return a<l?-1:a>l?1:a===l?0:isNaN(a)?isNaN(l)?0:-1:1}(t,e);case 3:return NE(t.timestampValue,e.timestampValue);case 4:return NE(Il(t),Il(e));case 5:return he(t.stringValue,e.stringValue);case 6:return function(s,o){const a=ps(s),l=ps(o);return a.compareTo(l)}(t.bytesValue,e.bytesValue);case 7:return function(s,o){const a=s.split("/"),l=o.split("/");for(let c=0;c<a.length&&c<l.length;c++){const h=he(a[c],l[c]);if(h!==0)return h}return he(a.length,l.length)}(t.referenceValue,e.referenceValue);case 8:return function(s,o){const a=he($e(s.latitude),$e(o.latitude));return a!==0?a:he($e(s.longitude),$e(o.longitude))}(t.geoPointValue,e.geoPointValue);case 9:return DE(t.arrayValue,e.arrayValue);case 10:return function(s,o){var a,l,c,h;const f=s.fields||{},m=o.fields||{},y=(a=f.value)===null||a===void 0?void 0:a.arrayValue,T=(l=m.value)===null||l===void 0?void 0:l.arrayValue,A=he(((c=y==null?void 0:y.values)===null||c===void 0?void 0:c.length)||0,((h=T==null?void 0:T.values)===null||h===void 0?void 0:h.length)||0);return A!==0?A:DE(y,T)}(t.mapValue,e.mapValue);case 11:return function(s,o){if(s===ec.mapValue&&o===ec.mapValue)return 0;if(s===ec.mapValue)return 1;if(o===ec.mapValue)return-1;const a=s.fields||{},l=Object.keys(a),c=o.fields||{},h=Object.keys(c);l.sort(),h.sort();for(let f=0;f<l.length&&f<h.length;++f){const m=he(l[f],h[f]);if(m!==0)return m;const y=ko(a[l[f]],c[h[f]]);if(y!==0)return y}return he(l.length,h.length)}(t.mapValue,e.mapValue);default:throw Z()}}function NE(t,e){if(typeof t=="string"&&typeof e=="string"&&t.length===e.length)return he(t,e);const n=Ii(t),r=Ii(e),i=he(n.seconds,r.seconds);return i!==0?i:he(n.nanos,r.nanos)}function DE(t,e){const n=t.values||[],r=e.values||[];for(let i=0;i<n.length&&i<r.length;++i){const s=ko(n[i],r[i]);if(s)return s}return he(n.length,r.length)}function Ao(t){return xm(t)}function xm(t){return"nullValue"in t?"null":"booleanValue"in t?""+t.booleanValue:"integerValue"in t?""+t.integerValue:"doubleValue"in t?""+t.doubleValue:"timestampValue"in t?function(n){const r=Ii(n);return`time(${r.seconds},${r.nanos})`}(t.timestampValue):"stringValue"in t?t.stringValue:"bytesValue"in t?function(n){return ps(n).toBase64()}(t.bytesValue):"referenceValue"in t?function(n){return K.fromName(n).toString()}(t.referenceValue):"geoPointValue"in t?function(n){return`geo(${n.latitude},${n.longitude})`}(t.geoPointValue):"arrayValue"in t?function(n){let r="[",i=!0;for(const s of n.values||[])i?i=!1:r+=",",r+=xm(s);return r+"]"}(t.arrayValue):"mapValue"in t?function(n){const r=Object.keys(n.fields||{}).sort();let i="{",s=!0;for(const o of r)s?s=!1:i+=",",i+=`${o}:${xm(n.fields[o])}`;return i+"}"}(t.mapValue):Z()}function OE(t,e){return{referenceValue:`projects/${t.projectId}/databases/${t.database}/documents/${e.path.canonicalString()}`}}function Cm(t){return!!t&&"integerValue"in t}function dy(t){return!!t&&"arrayValue"in t}function ME(t){return!!t&&"nullValue"in t}function LE(t){return!!t&&"doubleValue"in t&&isNaN(Number(t.doubleValue))}function Rc(t){return!!t&&"mapValue"in t}function z2(t){var e,n;return((n=(((e=t==null?void 0:t.mapValue)===null||e===void 0?void 0:e.fields)||{}).__type__)===null||n===void 0?void 0:n.stringValue)==="__vector__"}function qa(t){if(t.geoPointValue)return{geoPointValue:Object.assign({},t.geoPointValue)};if(t.timestampValue&&typeof t.timestampValue=="object")return{timestampValue:Object.assign({},t.timestampValue)};if(t.mapValue){const e={mapValue:{fields:{}}};return As(t.mapValue.fields,(n,r)=>e.mapValue.fields[n]=qa(r)),e}if(t.arrayValue){const e={arrayValue:{values:[]}};for(let n=0;n<(t.arrayValue.values||[]).length;++n)e.arrayValue.values[n]=qa(t.arrayValue.values[n]);return e}return Object.assign({},t)}function W2(t){return(((t.mapValue||{}).fields||{}).__type__||{}).stringValue==="__max__"}/**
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
 */class zt{constructor(e){this.value=e}static empty(){return new zt({mapValue:{}})}field(e){if(e.isEmpty())return this.value;{let n=this.value;for(let r=0;r<e.length-1;++r)if(n=(n.mapValue.fields||{})[e.get(r)],!Rc(n))return null;return n=(n.mapValue.fields||{})[e.lastSegment()],n||null}}set(e,n){this.getFieldsMap(e.popLast())[e.lastSegment()]=qa(n)}setAll(e){let n=ft.emptyPath(),r={},i=[];e.forEach((o,a)=>{if(!n.isImmediateParentOf(a)){const l=this.getFieldsMap(n);this.applyChanges(l,r,i),r={},i=[],n=a.popLast()}o?r[a.lastSegment()]=qa(o):i.push(a.lastSegment())});const s=this.getFieldsMap(n);this.applyChanges(s,r,i)}delete(e){const n=this.field(e.popLast());Rc(n)&&n.mapValue.fields&&delete n.mapValue.fields[e.lastSegment()]}isEqual(e){return er(this.value,e.value)}getFieldsMap(e){let n=this.value;n.mapValue.fields||(n.mapValue={fields:{}});for(let r=0;r<e.length;++r){let i=n.mapValue.fields[e.get(r)];Rc(i)&&i.mapValue.fields||(i={mapValue:{fields:{}}},n.mapValue.fields[e.get(r)]=i),n=i}return n.mapValue.fields}applyChanges(e,n,r){As(n,(i,s)=>e[i]=s);for(const i of r)delete e[i]}clone(){return new zt(qa(this.value))}}function uC(t){const e=[];return As(t.fields,(n,r)=>{const i=new ft([n]);if(Rc(r)){const s=uC(r.mapValue).fields;if(s.length===0)e.push(i);else for(const o of s)e.push(i.child(o))}else e.push(i)}),new sn(e)}/**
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
 */class kt{constructor(e,n,r,i,s,o,a){this.key=e,this.documentType=n,this.version=r,this.readTime=i,this.createTime=s,this.data=o,this.documentState=a}static newInvalidDocument(e){return new kt(e,0,ee.min(),ee.min(),ee.min(),zt.empty(),0)}static newFoundDocument(e,n,r,i){return new kt(e,1,n,ee.min(),r,i,0)}static newNoDocument(e,n){return new kt(e,2,n,ee.min(),ee.min(),zt.empty(),0)}static newUnknownDocument(e,n){return new kt(e,3,n,ee.min(),ee.min(),zt.empty(),2)}convertToFoundDocument(e,n){return!this.createTime.isEqual(ee.min())||this.documentType!==2&&this.documentType!==0||(this.createTime=e),this.version=e,this.documentType=1,this.data=n,this.documentState=0,this}convertToNoDocument(e){return this.version=e,this.documentType=2,this.data=zt.empty(),this.documentState=0,this}convertToUnknownDocument(e){return this.version=e,this.documentType=3,this.data=zt.empty(),this.documentState=2,this}setHasCommittedMutations(){return this.documentState=2,this}setHasLocalMutations(){return this.documentState=1,this.version=ee.min(),this}setReadTime(e){return this.readTime=e,this}get hasLocalMutations(){return this.documentState===1}get hasCommittedMutations(){return this.documentState===2}get hasPendingWrites(){return this.hasLocalMutations||this.hasCommittedMutations}isValidDocument(){return this.documentType!==0}isFoundDocument(){return this.documentType===1}isNoDocument(){return this.documentType===2}isUnknownDocument(){return this.documentType===3}isEqual(e){return e instanceof kt&&this.key.isEqual(e.key)&&this.version.isEqual(e.version)&&this.documentType===e.documentType&&this.documentState===e.documentState&&this.data.isEqual(e.data)}mutableCopy(){return new kt(this.key,this.documentType,this.version,this.readTime,this.createTime,this.data.clone(),this.documentState)}toString(){return`Document(${this.key}, ${this.version}, ${JSON.stringify(this.data.value)}, {createTime: ${this.createTime}}), {documentType: ${this.documentType}}), {documentState: ${this.documentState}})`}}/**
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
 */class yd{constructor(e,n){this.position=e,this.inclusive=n}}function jE(t,e,n){let r=0;for(let i=0;i<t.position.length;i++){const s=e[i],o=t.position[i];if(s.field.isKeyField()?r=K.comparator(K.fromName(o.referenceValue),n.key):r=ko(o,n.data.field(s.field)),s.dir==="desc"&&(r*=-1),r!==0)break}return r}function FE(t,e){if(t===null)return e===null;if(e===null||t.inclusive!==e.inclusive||t.position.length!==e.position.length)return!1;for(let n=0;n<t.position.length;n++)if(!er(t.position[n],e.position[n]))return!1;return!0}/**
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
 */class kl{constructor(e,n="asc"){this.field=e,this.dir=n}}function $2(t,e){return t.dir===e.dir&&t.field.isEqual(e.field)}/**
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
 */class cC{}class Ke extends cC{constructor(e,n,r){super(),this.field=e,this.op=n,this.value=r}static create(e,n,r){return e.isKeyField()?n==="in"||n==="not-in"?this.createKeyFieldInFilter(e,n,r):new q2(e,n,r):n==="array-contains"?new Q2(e,r):n==="in"?new Y2(e,r):n==="not-in"?new X2(e,r):n==="array-contains-any"?new J2(e,r):new Ke(e,n,r)}static createKeyFieldInFilter(e,n,r){return n==="in"?new G2(e,r):new K2(e,r)}matches(e){const n=e.data.field(this.field);return this.op==="!="?n!==null&&this.matchesComparison(ko(n,this.value)):n!==null&&ms(this.value)===ms(n)&&this.matchesComparison(ko(n,this.value))}matchesComparison(e){switch(this.op){case"<":return e<0;case"<=":return e<=0;case"==":return e===0;case"!=":return e!==0;case">":return e>0;case">=":return e>=0;default:return Z()}}isInequality(){return["<","<=",">",">=","!=","not-in"].indexOf(this.op)>=0}getFlattenedFilters(){return[this]}getFilters(){return[this]}}class Un extends cC{constructor(e,n){super(),this.filters=e,this.op=n,this.ae=null}static create(e,n){return new Un(e,n)}matches(e){return dC(this)?this.filters.find(n=>!n.matches(e))===void 0:this.filters.find(n=>n.matches(e))!==void 0}getFlattenedFilters(){return this.ae!==null||(this.ae=this.filters.reduce((e,n)=>e.concat(n.getFlattenedFilters()),[])),this.ae}getFilters(){return Object.assign([],this.filters)}}function dC(t){return t.op==="and"}function hC(t){return H2(t)&&dC(t)}function H2(t){for(const e of t.filters)if(e instanceof Un)return!1;return!0}function km(t){if(t instanceof Ke)return t.field.canonicalString()+t.op.toString()+Ao(t.value);if(hC(t))return t.filters.map(e=>km(e)).join(",");{const e=t.filters.map(n=>km(n)).join(",");return`${t.op}(${e})`}}function fC(t,e){return t instanceof Ke?function(r,i){return i instanceof Ke&&r.op===i.op&&r.field.isEqual(i.field)&&er(r.value,i.value)}(t,e):t instanceof Un?function(r,i){return i instanceof Un&&r.op===i.op&&r.filters.length===i.filters.length?r.filters.reduce((s,o,a)=>s&&fC(o,i.filters[a]),!0):!1}(t,e):void Z()}function pC(t){return t instanceof Ke?function(n){return`${n.field.canonicalString()} ${n.op} ${Ao(n.value)}`}(t):t instanceof Un?function(n){return n.op.toString()+" {"+n.getFilters().map(pC).join(" ,")+"}"}(t):"Filter"}class q2 extends Ke{constructor(e,n,r){super(e,n,r),this.key=K.fromName(r.referenceValue)}matches(e){const n=K.comparator(e.key,this.key);return this.matchesComparison(n)}}class G2 extends Ke{constructor(e,n){super(e,"in",n),this.keys=mC("in",n)}matches(e){return this.keys.some(n=>n.isEqual(e.key))}}class K2 extends Ke{constructor(e,n){super(e,"not-in",n),this.keys=mC("not-in",n)}matches(e){return!this.keys.some(n=>n.isEqual(e.key))}}function mC(t,e){var n;return(((n=e.arrayValue)===null||n===void 0?void 0:n.values)||[]).map(r=>K.fromName(r.referenceValue))}class Q2 extends Ke{constructor(e,n){super(e,"array-contains",n)}matches(e){const n=e.data.field(this.field);return dy(n)&&Cl(n.arrayValue,this.value)}}class Y2 extends Ke{constructor(e,n){super(e,"in",n)}matches(e){const n=e.data.field(this.field);return n!==null&&Cl(this.value.arrayValue,n)}}class X2 extends Ke{constructor(e,n){super(e,"not-in",n)}matches(e){if(Cl(this.value.arrayValue,{nullValue:"NULL_VALUE"}))return!1;const n=e.data.field(this.field);return n!==null&&!Cl(this.value.arrayValue,n)}}class J2 extends Ke{constructor(e,n){super(e,"array-contains-any",n)}matches(e){const n=e.data.field(this.field);return!(!dy(n)||!n.arrayValue.values)&&n.arrayValue.values.some(r=>Cl(this.value.arrayValue,r))}}/**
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
 */class Z2{constructor(e,n=null,r=[],i=[],s=null,o=null,a=null){this.path=e,this.collectionGroup=n,this.orderBy=r,this.filters=i,this.limit=s,this.startAt=o,this.endAt=a,this.ue=null}}function VE(t,e=null,n=[],r=[],i=null,s=null,o=null){return new Z2(t,e,n,r,i,s,o)}function hy(t){const e=te(t);if(e.ue===null){let n=e.path.canonicalString();e.collectionGroup!==null&&(n+="|cg:"+e.collectionGroup),n+="|f:",n+=e.filters.map(r=>km(r)).join(","),n+="|ob:",n+=e.orderBy.map(r=>function(s){return s.field.canonicalString()+s.dir}(r)).join(","),fh(e.limit)||(n+="|l:",n+=e.limit),e.startAt&&(n+="|lb:",n+=e.startAt.inclusive?"b:":"a:",n+=e.startAt.position.map(r=>Ao(r)).join(",")),e.endAt&&(n+="|ub:",n+=e.endAt.inclusive?"a:":"b:",n+=e.endAt.position.map(r=>Ao(r)).join(",")),e.ue=n}return e.ue}function fy(t,e){if(t.limit!==e.limit||t.orderBy.length!==e.orderBy.length)return!1;for(let n=0;n<t.orderBy.length;n++)if(!$2(t.orderBy[n],e.orderBy[n]))return!1;if(t.filters.length!==e.filters.length)return!1;for(let n=0;n<t.filters.length;n++)if(!fC(t.filters[n],e.filters[n]))return!1;return t.collectionGroup===e.collectionGroup&&!!t.path.isEqual(e.path)&&!!FE(t.startAt,e.startAt)&&FE(t.endAt,e.endAt)}function Am(t){return K.isDocumentKey(t.path)&&t.collectionGroup===null&&t.filters.length===0}/**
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
 */class zo{constructor(e,n=null,r=[],i=[],s=null,o="F",a=null,l=null){this.path=e,this.collectionGroup=n,this.explicitOrderBy=r,this.filters=i,this.limit=s,this.limitType=o,this.startAt=a,this.endAt=l,this.ce=null,this.le=null,this.he=null,this.startAt,this.endAt}}function eL(t,e,n,r,i,s,o,a){return new zo(t,e,n,r,i,s,o,a)}function ph(t){return new zo(t)}function UE(t){return t.filters.length===0&&t.limit===null&&t.startAt==null&&t.endAt==null&&(t.explicitOrderBy.length===0||t.explicitOrderBy.length===1&&t.explicitOrderBy[0].field.isKeyField())}function gC(t){return t.collectionGroup!==null}function Ga(t){const e=te(t);if(e.ce===null){e.ce=[];const n=new Set;for(const s of e.explicitOrderBy)e.ce.push(s),n.add(s.field.canonicalString());const r=e.explicitOrderBy.length>0?e.explicitOrderBy[e.explicitOrderBy.length-1].dir:"asc";(function(o){let a=new mt(ft.comparator);return o.filters.forEach(l=>{l.getFlattenedFilters().forEach(c=>{c.isInequality()&&(a=a.add(c.field))})}),a})(e).forEach(s=>{n.has(s.canonicalString())||s.isKeyField()||e.ce.push(new kl(s,r))}),n.has(ft.keyField().canonicalString())||e.ce.push(new kl(ft.keyField(),r))}return e.ce}function Xn(t){const e=te(t);return e.le||(e.le=tL(e,Ga(t))),e.le}function tL(t,e){if(t.limitType==="F")return VE(t.path,t.collectionGroup,e,t.filters,t.limit,t.startAt,t.endAt);{e=e.map(i=>{const s=i.dir==="desc"?"asc":"desc";return new kl(i.field,s)});const n=t.endAt?new yd(t.endAt.position,t.endAt.inclusive):null,r=t.startAt?new yd(t.startAt.position,t.startAt.inclusive):null;return VE(t.path,t.collectionGroup,e,t.filters,t.limit,n,r)}}function Rm(t,e){const n=t.filters.concat([e]);return new zo(t.path,t.collectionGroup,t.explicitOrderBy.slice(),n,t.limit,t.limitType,t.startAt,t.endAt)}function _d(t,e,n){return new zo(t.path,t.collectionGroup,t.explicitOrderBy.slice(),t.filters.slice(),e,n,t.startAt,t.endAt)}function mh(t,e){return fy(Xn(t),Xn(e))&&t.limitType===e.limitType}function yC(t){return`${hy(Xn(t))}|lt:${t.limitType}`}function Us(t){return`Query(target=${function(n){let r=n.path.canonicalString();return n.collectionGroup!==null&&(r+=" collectionGroup="+n.collectionGroup),n.filters.length>0&&(r+=`, filters: [${n.filters.map(i=>pC(i)).join(", ")}]`),fh(n.limit)||(r+=", limit: "+n.limit),n.orderBy.length>0&&(r+=`, orderBy: [${n.orderBy.map(i=>function(o){return`${o.field.canonicalString()} (${o.dir})`}(i)).join(", ")}]`),n.startAt&&(r+=", startAt: ",r+=n.startAt.inclusive?"b:":"a:",r+=n.startAt.position.map(i=>Ao(i)).join(",")),n.endAt&&(r+=", endAt: ",r+=n.endAt.inclusive?"a:":"b:",r+=n.endAt.position.map(i=>Ao(i)).join(",")),`Target(${r})`}(Xn(t))}; limitType=${t.limitType})`}function gh(t,e){return e.isFoundDocument()&&function(r,i){const s=i.key.path;return r.collectionGroup!==null?i.key.hasCollectionId(r.collectionGroup)&&r.path.isPrefixOf(s):K.isDocumentKey(r.path)?r.path.isEqual(s):r.path.isImmediateParentOf(s)}(t,e)&&function(r,i){for(const s of Ga(r))if(!s.field.isKeyField()&&i.data.field(s.field)===null)return!1;return!0}(t,e)&&function(r,i){for(const s of r.filters)if(!s.matches(i))return!1;return!0}(t,e)&&function(r,i){return!(r.startAt&&!function(o,a,l){const c=jE(o,a,l);return o.inclusive?c<=0:c<0}(r.startAt,Ga(r),i)||r.endAt&&!function(o,a,l){const c=jE(o,a,l);return o.inclusive?c>=0:c>0}(r.endAt,Ga(r),i))}(t,e)}function nL(t){return t.collectionGroup||(t.path.length%2==1?t.path.lastSegment():t.path.get(t.path.length-2))}function _C(t){return(e,n)=>{let r=!1;for(const i of Ga(t)){const s=rL(i,e,n);if(s!==0)return s;r=r||i.field.isKeyField()}return 0}}function rL(t,e,n){const r=t.field.isKeyField()?K.comparator(e.key,n.key):function(s,o,a){const l=o.data.field(s),c=a.data.field(s);return l!==null&&c!==null?ko(l,c):Z()}(t.field,e,n);switch(t.dir){case"asc":return r;case"desc":return-1*r;default:return Z()}}/**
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
 */class Wo{constructor(e,n){this.mapKeyFn=e,this.equalsFn=n,this.inner={},this.innerSize=0}get(e){const n=this.mapKeyFn(e),r=this.inner[n];if(r!==void 0){for(const[i,s]of r)if(this.equalsFn(i,e))return s}}has(e){return this.get(e)!==void 0}set(e,n){const r=this.mapKeyFn(e),i=this.inner[r];if(i===void 0)return this.inner[r]=[[e,n]],void this.innerSize++;for(let s=0;s<i.length;s++)if(this.equalsFn(i[s][0],e))return void(i[s]=[e,n]);i.push([e,n]),this.innerSize++}delete(e){const n=this.mapKeyFn(e),r=this.inner[n];if(r===void 0)return!1;for(let i=0;i<r.length;i++)if(this.equalsFn(r[i][0],e))return r.length===1?delete this.inner[n]:r.splice(i,1),this.innerSize--,!0;return!1}forEach(e){As(this.inner,(n,r)=>{for(const[i,s]of r)e(i,s)})}isEmpty(){return aC(this.inner)}size(){return this.innerSize}}/**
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
 */const iL=new Ye(K.comparator);function Dr(){return iL}const vC=new Ye(K.comparator);function Da(...t){let e=vC;for(const n of t)e=e.insert(n.key,n);return e}function wC(t){let e=vC;return t.forEach((n,r)=>e=e.insert(n,r.overlayedDocument)),e}function Yi(){return Ka()}function EC(){return Ka()}function Ka(){return new Wo(t=>t.toString(),(t,e)=>t.isEqual(e))}const sL=new Ye(K.comparator),oL=new mt(K.comparator);function le(...t){let e=oL;for(const n of t)e=e.add(n);return e}const aL=new mt(he);function lL(){return aL}/**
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
 */function py(t,e){if(t.useProto3Json){if(isNaN(e))return{doubleValue:"NaN"};if(e===1/0)return{doubleValue:"Infinity"};if(e===-1/0)return{doubleValue:"-Infinity"}}return{doubleValue:gd(e)?"-0":e}}function TC(t){return{integerValue:""+t}}function SC(t,e){return V2(e)?TC(e):py(t,e)}/**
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
 */class yh{constructor(){this._=void 0}}function uL(t,e,n){return t instanceof Al?function(i,s){const o={fields:{__type__:{stringValue:"server_timestamp"},__local_write_time__:{timestampValue:{seconds:i.seconds,nanos:i.nanoseconds}}}};return s&&uy(s)&&(s=cy(s)),s&&(o.fields.__previous_value__=s),{mapValue:o}}(n,e):t instanceof Rl?xC(t,e):t instanceof bl?CC(t,e):function(i,s){const o=IC(i,s),a=BE(o)+BE(i.Pe);return Cm(o)&&Cm(i.Pe)?TC(a):py(i.serializer,a)}(t,e)}function cL(t,e,n){return t instanceof Rl?xC(t,e):t instanceof bl?CC(t,e):n}function IC(t,e){return t instanceof Pl?function(r){return Cm(r)||function(s){return!!s&&"doubleValue"in s}(r)}(e)?e:{integerValue:0}:null}class Al extends yh{}class Rl extends yh{constructor(e){super(),this.elements=e}}function xC(t,e){const n=kC(e);for(const r of t.elements)n.some(i=>er(i,r))||n.push(r);return{arrayValue:{values:n}}}class bl extends yh{constructor(e){super(),this.elements=e}}function CC(t,e){let n=kC(e);for(const r of t.elements)n=n.filter(i=>!er(i,r));return{arrayValue:{values:n}}}class Pl extends yh{constructor(e,n){super(),this.serializer=e,this.Pe=n}}function BE(t){return $e(t.integerValue||t.doubleValue)}function kC(t){return dy(t)&&t.arrayValue.values?t.arrayValue.values.slice():[]}/**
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
 */class AC{constructor(e,n){this.field=e,this.transform=n}}function dL(t,e){return t.field.isEqual(e.field)&&function(r,i){return r instanceof Rl&&i instanceof Rl||r instanceof bl&&i instanceof bl?Co(r.elements,i.elements,er):r instanceof Pl&&i instanceof Pl?er(r.Pe,i.Pe):r instanceof Al&&i instanceof Al}(t.transform,e.transform)}class hL{constructor(e,n){this.version=e,this.transformResults=n}}class Mn{constructor(e,n){this.updateTime=e,this.exists=n}static none(){return new Mn}static exists(e){return new Mn(void 0,e)}static updateTime(e){return new Mn(e)}get isNone(){return this.updateTime===void 0&&this.exists===void 0}isEqual(e){return this.exists===e.exists&&(this.updateTime?!!e.updateTime&&this.updateTime.isEqual(e.updateTime):!e.updateTime)}}function bc(t,e){return t.updateTime!==void 0?e.isFoundDocument()&&e.version.isEqual(t.updateTime):t.exists===void 0||t.exists===e.isFoundDocument()}class _h{}function RC(t,e){if(!t.hasLocalMutations||e&&e.fields.length===0)return null;if(e===null)return t.isNoDocument()?new PC(t.key,Mn.none()):new nu(t.key,t.data,Mn.none());{const n=t.data,r=zt.empty();let i=new mt(ft.comparator);for(let s of e.fields)if(!i.has(s)){let o=n.field(s);o===null&&s.length>1&&(s=s.popLast(),o=n.field(s)),o===null?r.delete(s):r.set(s,o),i=i.add(s)}return new Mi(t.key,r,new sn(i.toArray()),Mn.none())}}function fL(t,e,n){t instanceof nu?function(i,s,o){const a=i.value.clone(),l=WE(i.fieldTransforms,s,o.transformResults);a.setAll(l),s.convertToFoundDocument(o.version,a).setHasCommittedMutations()}(t,e,n):t instanceof Mi?function(i,s,o){if(!bc(i.precondition,s))return void s.convertToUnknownDocument(o.version);const a=WE(i.fieldTransforms,s,o.transformResults),l=s.data;l.setAll(bC(i)),l.setAll(a),s.convertToFoundDocument(o.version,l).setHasCommittedMutations()}(t,e,n):function(i,s,o){s.convertToNoDocument(o.version).setHasCommittedMutations()}(0,e,n)}function Qa(t,e,n,r){return t instanceof nu?function(s,o,a,l){if(!bc(s.precondition,o))return a;const c=s.value.clone(),h=$E(s.fieldTransforms,l,o);return c.setAll(h),o.convertToFoundDocument(o.version,c).setHasLocalMutations(),null}(t,e,n,r):t instanceof Mi?function(s,o,a,l){if(!bc(s.precondition,o))return a;const c=$E(s.fieldTransforms,l,o),h=o.data;return h.setAll(bC(s)),h.setAll(c),o.convertToFoundDocument(o.version,h).setHasLocalMutations(),a===null?null:a.unionWith(s.fieldMask.fields).unionWith(s.fieldTransforms.map(f=>f.field))}(t,e,n,r):function(s,o,a){return bc(s.precondition,o)?(o.convertToNoDocument(o.version).setHasLocalMutations(),null):a}(t,e,n)}function pL(t,e){let n=null;for(const r of t.fieldTransforms){const i=e.data.field(r.field),s=IC(r.transform,i||null);s!=null&&(n===null&&(n=zt.empty()),n.set(r.field,s))}return n||null}function zE(t,e){return t.type===e.type&&!!t.key.isEqual(e.key)&&!!t.precondition.isEqual(e.precondition)&&!!function(r,i){return r===void 0&&i===void 0||!(!r||!i)&&Co(r,i,(s,o)=>dL(s,o))}(t.fieldTransforms,e.fieldTransforms)&&(t.type===0?t.value.isEqual(e.value):t.type!==1||t.data.isEqual(e.data)&&t.fieldMask.isEqual(e.fieldMask))}class nu extends _h{constructor(e,n,r,i=[]){super(),this.key=e,this.value=n,this.precondition=r,this.fieldTransforms=i,this.type=0}getFieldMask(){return null}}class Mi extends _h{constructor(e,n,r,i,s=[]){super(),this.key=e,this.data=n,this.fieldMask=r,this.precondition=i,this.fieldTransforms=s,this.type=1}getFieldMask(){return this.fieldMask}}function bC(t){const e=new Map;return t.fieldMask.fields.forEach(n=>{if(!n.isEmpty()){const r=t.data.field(n);e.set(n,r)}}),e}function WE(t,e,n){const r=new Map;we(t.length===n.length);for(let i=0;i<n.length;i++){const s=t[i],o=s.transform,a=e.data.field(s.field);r.set(s.field,cL(o,a,n[i]))}return r}function $E(t,e,n){const r=new Map;for(const i of t){const s=i.transform,o=n.data.field(i.field);r.set(i.field,uL(s,o,e))}return r}class PC extends _h{constructor(e,n){super(),this.key=e,this.precondition=n,this.type=2,this.fieldTransforms=[]}getFieldMask(){return null}}class mL extends _h{constructor(e,n){super(),this.key=e,this.precondition=n,this.type=3,this.fieldTransforms=[]}getFieldMask(){return null}}/**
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
 */class gL{constructor(e,n,r,i){this.batchId=e,this.localWriteTime=n,this.baseMutations=r,this.mutations=i}applyToRemoteDocument(e,n){const r=n.mutationResults;for(let i=0;i<this.mutations.length;i++){const s=this.mutations[i];s.key.isEqual(e.key)&&fL(s,e,r[i])}}applyToLocalView(e,n){for(const r of this.baseMutations)r.key.isEqual(e.key)&&(n=Qa(r,e,n,this.localWriteTime));for(const r of this.mutations)r.key.isEqual(e.key)&&(n=Qa(r,e,n,this.localWriteTime));return n}applyToLocalDocumentSet(e,n){const r=EC();return this.mutations.forEach(i=>{const s=e.get(i.key),o=s.overlayedDocument;let a=this.applyToLocalView(o,s.mutatedFields);a=n.has(i.key)?null:a;const l=RC(o,a);l!==null&&r.set(i.key,l),o.isValidDocument()||o.convertToNoDocument(ee.min())}),r}keys(){return this.mutations.reduce((e,n)=>e.add(n.key),le())}isEqual(e){return this.batchId===e.batchId&&Co(this.mutations,e.mutations,(n,r)=>zE(n,r))&&Co(this.baseMutations,e.baseMutations,(n,r)=>zE(n,r))}}class my{constructor(e,n,r,i){this.batch=e,this.commitVersion=n,this.mutationResults=r,this.docVersions=i}static from(e,n,r){we(e.mutations.length===r.length);let i=function(){return sL}();const s=e.mutations;for(let o=0;o<s.length;o++)i=i.insert(s[o].key,r[o].version);return new my(e,n,r,i)}}/**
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
 */class yL{constructor(e,n){this.largestBatchId=e,this.mutation=n}getKey(){return this.mutation.key}isEqual(e){return e!==null&&this.mutation===e.mutation}toString(){return`Overlay{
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
 */class _L{constructor(e,n){this.count=e,this.unchangedNames=n}}/**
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
 */var qe,ue;function vL(t){switch(t){default:return Z();case F.CANCELLED:case F.UNKNOWN:case F.DEADLINE_EXCEEDED:case F.RESOURCE_EXHAUSTED:case F.INTERNAL:case F.UNAVAILABLE:case F.UNAUTHENTICATED:return!1;case F.INVALID_ARGUMENT:case F.NOT_FOUND:case F.ALREADY_EXISTS:case F.PERMISSION_DENIED:case F.FAILED_PRECONDITION:case F.ABORTED:case F.OUT_OF_RANGE:case F.UNIMPLEMENTED:case F.DATA_LOSS:return!0}}function NC(t){if(t===void 0)return Nr("GRPC error has no .code"),F.UNKNOWN;switch(t){case qe.OK:return F.OK;case qe.CANCELLED:return F.CANCELLED;case qe.UNKNOWN:return F.UNKNOWN;case qe.DEADLINE_EXCEEDED:return F.DEADLINE_EXCEEDED;case qe.RESOURCE_EXHAUSTED:return F.RESOURCE_EXHAUSTED;case qe.INTERNAL:return F.INTERNAL;case qe.UNAVAILABLE:return F.UNAVAILABLE;case qe.UNAUTHENTICATED:return F.UNAUTHENTICATED;case qe.INVALID_ARGUMENT:return F.INVALID_ARGUMENT;case qe.NOT_FOUND:return F.NOT_FOUND;case qe.ALREADY_EXISTS:return F.ALREADY_EXISTS;case qe.PERMISSION_DENIED:return F.PERMISSION_DENIED;case qe.FAILED_PRECONDITION:return F.FAILED_PRECONDITION;case qe.ABORTED:return F.ABORTED;case qe.OUT_OF_RANGE:return F.OUT_OF_RANGE;case qe.UNIMPLEMENTED:return F.UNIMPLEMENTED;case qe.DATA_LOSS:return F.DATA_LOSS;default:return Z()}}(ue=qe||(qe={}))[ue.OK=0]="OK",ue[ue.CANCELLED=1]="CANCELLED",ue[ue.UNKNOWN=2]="UNKNOWN",ue[ue.INVALID_ARGUMENT=3]="INVALID_ARGUMENT",ue[ue.DEADLINE_EXCEEDED=4]="DEADLINE_EXCEEDED",ue[ue.NOT_FOUND=5]="NOT_FOUND",ue[ue.ALREADY_EXISTS=6]="ALREADY_EXISTS",ue[ue.PERMISSION_DENIED=7]="PERMISSION_DENIED",ue[ue.UNAUTHENTICATED=16]="UNAUTHENTICATED",ue[ue.RESOURCE_EXHAUSTED=8]="RESOURCE_EXHAUSTED",ue[ue.FAILED_PRECONDITION=9]="FAILED_PRECONDITION",ue[ue.ABORTED=10]="ABORTED",ue[ue.OUT_OF_RANGE=11]="OUT_OF_RANGE",ue[ue.UNIMPLEMENTED=12]="UNIMPLEMENTED",ue[ue.INTERNAL=13]="INTERNAL",ue[ue.UNAVAILABLE=14]="UNAVAILABLE",ue[ue.DATA_LOSS=15]="DATA_LOSS";/**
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
 */function wL(){return new TextEncoder}/**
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
 */const EL=new is([4294967295,4294967295],0);function HE(t){const e=wL().encode(t),n=new Zx;return n.update(e),new Uint8Array(n.digest())}function qE(t){const e=new DataView(t.buffer),n=e.getUint32(0,!0),r=e.getUint32(4,!0),i=e.getUint32(8,!0),s=e.getUint32(12,!0);return[new is([n,r],0),new is([i,s],0)]}class gy{constructor(e,n,r){if(this.bitmap=e,this.padding=n,this.hashCount=r,n<0||n>=8)throw new Oa(`Invalid padding: ${n}`);if(r<0)throw new Oa(`Invalid hash count: ${r}`);if(e.length>0&&this.hashCount===0)throw new Oa(`Invalid hash count: ${r}`);if(e.length===0&&n!==0)throw new Oa(`Invalid padding when bitmap length is 0: ${n}`);this.Ie=8*e.length-n,this.Te=is.fromNumber(this.Ie)}Ee(e,n,r){let i=e.add(n.multiply(is.fromNumber(r)));return i.compare(EL)===1&&(i=new is([i.getBits(0),i.getBits(1)],0)),i.modulo(this.Te).toNumber()}de(e){return(this.bitmap[Math.floor(e/8)]&1<<e%8)!=0}mightContain(e){if(this.Ie===0)return!1;const n=HE(e),[r,i]=qE(n);for(let s=0;s<this.hashCount;s++){const o=this.Ee(r,i,s);if(!this.de(o))return!1}return!0}static create(e,n,r){const i=e%8==0?0:8-e%8,s=new Uint8Array(Math.ceil(e/8)),o=new gy(s,i,n);return r.forEach(a=>o.insert(a)),o}insert(e){if(this.Ie===0)return;const n=HE(e),[r,i]=qE(n);for(let s=0;s<this.hashCount;s++){const o=this.Ee(r,i,s);this.Ae(o)}}Ae(e){const n=Math.floor(e/8),r=e%8;this.bitmap[n]|=1<<r}}class Oa extends Error{constructor(){super(...arguments),this.name="BloomFilterError"}}/**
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
 */class vh{constructor(e,n,r,i,s){this.snapshotVersion=e,this.targetChanges=n,this.targetMismatches=r,this.documentUpdates=i,this.resolvedLimboDocuments=s}static createSynthesizedRemoteEventForCurrentChange(e,n,r){const i=new Map;return i.set(e,ru.createSynthesizedTargetChangeForCurrentChange(e,n,r)),new vh(ee.min(),i,new Ye(he),Dr(),le())}}class ru{constructor(e,n,r,i,s){this.resumeToken=e,this.current=n,this.addedDocuments=r,this.modifiedDocuments=i,this.removedDocuments=s}static createSynthesizedTargetChangeForCurrentChange(e,n,r){return new ru(r,n,le(),le(),le())}}/**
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
 */class Pc{constructor(e,n,r,i){this.Re=e,this.removedTargetIds=n,this.key=r,this.Ve=i}}class DC{constructor(e,n){this.targetId=e,this.me=n}}class OC{constructor(e,n,r=yt.EMPTY_BYTE_STRING,i=null){this.state=e,this.targetIds=n,this.resumeToken=r,this.cause=i}}class GE{constructor(){this.fe=0,this.ge=QE(),this.pe=yt.EMPTY_BYTE_STRING,this.ye=!1,this.we=!0}get current(){return this.ye}get resumeToken(){return this.pe}get Se(){return this.fe!==0}get be(){return this.we}De(e){e.approximateByteSize()>0&&(this.we=!0,this.pe=e)}ve(){let e=le(),n=le(),r=le();return this.ge.forEach((i,s)=>{switch(s){case 0:e=e.add(i);break;case 2:n=n.add(i);break;case 1:r=r.add(i);break;default:Z()}}),new ru(this.pe,this.ye,e,n,r)}Ce(){this.we=!1,this.ge=QE()}Fe(e,n){this.we=!0,this.ge=this.ge.insert(e,n)}Me(e){this.we=!0,this.ge=this.ge.remove(e)}xe(){this.fe+=1}Oe(){this.fe-=1,we(this.fe>=0)}Ne(){this.we=!0,this.ye=!0}}class TL{constructor(e){this.Le=e,this.Be=new Map,this.ke=Dr(),this.qe=KE(),this.Qe=new Ye(he)}Ke(e){for(const n of e.Re)e.Ve&&e.Ve.isFoundDocument()?this.$e(n,e.Ve):this.Ue(n,e.key,e.Ve);for(const n of e.removedTargetIds)this.Ue(n,e.key,e.Ve)}We(e){this.forEachTarget(e,n=>{const r=this.Ge(n);switch(e.state){case 0:this.ze(n)&&r.De(e.resumeToken);break;case 1:r.Oe(),r.Se||r.Ce(),r.De(e.resumeToken);break;case 2:r.Oe(),r.Se||this.removeTarget(n);break;case 3:this.ze(n)&&(r.Ne(),r.De(e.resumeToken));break;case 4:this.ze(n)&&(this.je(n),r.De(e.resumeToken));break;default:Z()}})}forEachTarget(e,n){e.targetIds.length>0?e.targetIds.forEach(n):this.Be.forEach((r,i)=>{this.ze(i)&&n(i)})}He(e){const n=e.targetId,r=e.me.count,i=this.Je(n);if(i){const s=i.target;if(Am(s))if(r===0){const o=new K(s.path);this.Ue(n,o,kt.newNoDocument(o,ee.min()))}else we(r===1);else{const o=this.Ye(n);if(o!==r){const a=this.Ze(e),l=a?this.Xe(a,e,o):1;if(l!==0){this.je(n);const c=l===2?"TargetPurposeExistenceFilterMismatchBloom":"TargetPurposeExistenceFilterMismatch";this.Qe=this.Qe.insert(n,c)}}}}}Ze(e){const n=e.me.unchangedNames;if(!n||!n.bits)return null;const{bits:{bitmap:r="",padding:i=0},hashCount:s=0}=n;let o,a;try{o=ps(r).toUint8Array()}catch(l){if(l instanceof lC)return xo("Decoding the base64 bloom filter in existence filter failed ("+l.message+"); ignoring the bloom filter and falling back to full re-query."),null;throw l}try{a=new gy(o,i,s)}catch(l){return xo(l instanceof Oa?"BloomFilter error: ":"Applying bloom filter failed: ",l),null}return a.Ie===0?null:a}Xe(e,n,r){return n.me.count===r-this.nt(e,n.targetId)?0:2}nt(e,n){const r=this.Le.getRemoteKeysForTarget(n);let i=0;return r.forEach(s=>{const o=this.Le.tt(),a=`projects/${o.projectId}/databases/${o.database}/documents/${s.path.canonicalString()}`;e.mightContain(a)||(this.Ue(n,s,null),i++)}),i}rt(e){const n=new Map;this.Be.forEach((s,o)=>{const a=this.Je(o);if(a){if(s.current&&Am(a.target)){const l=new K(a.target.path);this.ke.get(l)!==null||this.it(o,l)||this.Ue(o,l,kt.newNoDocument(l,e))}s.be&&(n.set(o,s.ve()),s.Ce())}});let r=le();this.qe.forEach((s,o)=>{let a=!0;o.forEachWhile(l=>{const c=this.Je(l);return!c||c.purpose==="TargetPurposeLimboResolution"||(a=!1,!1)}),a&&(r=r.add(s))}),this.ke.forEach((s,o)=>o.setReadTime(e));const i=new vh(e,n,this.Qe,this.ke,r);return this.ke=Dr(),this.qe=KE(),this.Qe=new Ye(he),i}$e(e,n){if(!this.ze(e))return;const r=this.it(e,n.key)?2:0;this.Ge(e).Fe(n.key,r),this.ke=this.ke.insert(n.key,n),this.qe=this.qe.insert(n.key,this.st(n.key).add(e))}Ue(e,n,r){if(!this.ze(e))return;const i=this.Ge(e);this.it(e,n)?i.Fe(n,1):i.Me(n),this.qe=this.qe.insert(n,this.st(n).delete(e)),r&&(this.ke=this.ke.insert(n,r))}removeTarget(e){this.Be.delete(e)}Ye(e){const n=this.Ge(e).ve();return this.Le.getRemoteKeysForTarget(e).size+n.addedDocuments.size-n.removedDocuments.size}xe(e){this.Ge(e).xe()}Ge(e){let n=this.Be.get(e);return n||(n=new GE,this.Be.set(e,n)),n}st(e){let n=this.qe.get(e);return n||(n=new mt(he),this.qe=this.qe.insert(e,n)),n}ze(e){const n=this.Je(e)!==null;return n||G("WatchChangeAggregator","Detected inactive target",e),n}Je(e){const n=this.Be.get(e);return n&&n.Se?null:this.Le.ot(e)}je(e){this.Be.set(e,new GE),this.Le.getRemoteKeysForTarget(e).forEach(n=>{this.Ue(e,n,null)})}it(e,n){return this.Le.getRemoteKeysForTarget(e).has(n)}}function KE(){return new Ye(K.comparator)}function QE(){return new Ye(K.comparator)}const SL={asc:"ASCENDING",desc:"DESCENDING"},IL={"<":"LESS_THAN","<=":"LESS_THAN_OR_EQUAL",">":"GREATER_THAN",">=":"GREATER_THAN_OR_EQUAL","==":"EQUAL","!=":"NOT_EQUAL","array-contains":"ARRAY_CONTAINS",in:"IN","not-in":"NOT_IN","array-contains-any":"ARRAY_CONTAINS_ANY"},xL={and:"AND",or:"OR"};class CL{constructor(e,n){this.databaseId=e,this.useProto3Json=n}}function bm(t,e){return t.useProto3Json||fh(e)?e:{value:e}}function vd(t,e){return t.useProto3Json?`${new Date(1e3*e.seconds).toISOString().replace(/\.\d*/,"").replace("Z","")}.${("000000000"+e.nanoseconds).slice(-9)}Z`:{seconds:""+e.seconds,nanos:e.nanoseconds}}function MC(t,e){return t.useProto3Json?e.toBase64():e.toUint8Array()}function kL(t,e){return vd(t,e.toTimestamp())}function Jn(t){return we(!!t),ee.fromTimestamp(function(n){const r=Ii(n);return new tt(r.seconds,r.nanos)}(t))}function yy(t,e){return Pm(t,e).canonicalString()}function Pm(t,e){const n=function(i){return new be(["projects",i.projectId,"databases",i.database])}(t).child("documents");return e===void 0?n:n.child(e)}function LC(t){const e=be.fromString(t);return we(BC(e)),e}function Nm(t,e){return yy(t.databaseId,e.path)}function Yf(t,e){const n=LC(e);if(n.get(1)!==t.databaseId.projectId)throw new H(F.INVALID_ARGUMENT,"Tried to deserialize key from different project: "+n.get(1)+" vs "+t.databaseId.projectId);if(n.get(3)!==t.databaseId.database)throw new H(F.INVALID_ARGUMENT,"Tried to deserialize key from different database: "+n.get(3)+" vs "+t.databaseId.database);return new K(FC(n))}function jC(t,e){return yy(t.databaseId,e)}function AL(t){const e=LC(t);return e.length===4?be.emptyPath():FC(e)}function Dm(t){return new be(["projects",t.databaseId.projectId,"databases",t.databaseId.database]).canonicalString()}function FC(t){return we(t.length>4&&t.get(4)==="documents"),t.popFirst(5)}function YE(t,e,n){return{name:Nm(t,e),fields:n.value.mapValue.fields}}function RL(t,e){let n;if("targetChange"in e){e.targetChange;const r=function(c){return c==="NO_CHANGE"?0:c==="ADD"?1:c==="REMOVE"?2:c==="CURRENT"?3:c==="RESET"?4:Z()}(e.targetChange.targetChangeType||"NO_CHANGE"),i=e.targetChange.targetIds||[],s=function(c,h){return c.useProto3Json?(we(h===void 0||typeof h=="string"),yt.fromBase64String(h||"")):(we(h===void 0||h instanceof Buffer||h instanceof Uint8Array),yt.fromUint8Array(h||new Uint8Array))}(t,e.targetChange.resumeToken),o=e.targetChange.cause,a=o&&function(c){const h=c.code===void 0?F.UNKNOWN:NC(c.code);return new H(h,c.message||"")}(o);n=new OC(r,i,s,a||null)}else if("documentChange"in e){e.documentChange;const r=e.documentChange;r.document,r.document.name,r.document.updateTime;const i=Yf(t,r.document.name),s=Jn(r.document.updateTime),o=r.document.createTime?Jn(r.document.createTime):ee.min(),a=new zt({mapValue:{fields:r.document.fields}}),l=kt.newFoundDocument(i,s,o,a),c=r.targetIds||[],h=r.removedTargetIds||[];n=new Pc(c,h,l.key,l)}else if("documentDelete"in e){e.documentDelete;const r=e.documentDelete;r.document;const i=Yf(t,r.document),s=r.readTime?Jn(r.readTime):ee.min(),o=kt.newNoDocument(i,s),a=r.removedTargetIds||[];n=new Pc([],a,o.key,o)}else if("documentRemove"in e){e.documentRemove;const r=e.documentRemove;r.document;const i=Yf(t,r.document),s=r.removedTargetIds||[];n=new Pc([],s,i,null)}else{if(!("filter"in e))return Z();{e.filter;const r=e.filter;r.targetId;const{count:i=0,unchangedNames:s}=r,o=new _L(i,s),a=r.targetId;n=new DC(a,o)}}return n}function bL(t,e){let n;if(e instanceof nu)n={update:YE(t,e.key,e.value)};else if(e instanceof PC)n={delete:Nm(t,e.key)};else if(e instanceof Mi)n={update:YE(t,e.key,e.data),updateMask:VL(e.fieldMask)};else{if(!(e instanceof mL))return Z();n={verify:Nm(t,e.key)}}return e.fieldTransforms.length>0&&(n.updateTransforms=e.fieldTransforms.map(r=>function(s,o){const a=o.transform;if(a instanceof Al)return{fieldPath:o.field.canonicalString(),setToServerValue:"REQUEST_TIME"};if(a instanceof Rl)return{fieldPath:o.field.canonicalString(),appendMissingElements:{values:a.elements}};if(a instanceof bl)return{fieldPath:o.field.canonicalString(),removeAllFromArray:{values:a.elements}};if(a instanceof Pl)return{fieldPath:o.field.canonicalString(),increment:a.Pe};throw Z()}(0,r))),e.precondition.isNone||(n.currentDocument=function(i,s){return s.updateTime!==void 0?{updateTime:kL(i,s.updateTime)}:s.exists!==void 0?{exists:s.exists}:Z()}(t,e.precondition)),n}function PL(t,e){return t&&t.length>0?(we(e!==void 0),t.map(n=>function(i,s){let o=i.updateTime?Jn(i.updateTime):Jn(s);return o.isEqual(ee.min())&&(o=Jn(s)),new hL(o,i.transformResults||[])}(n,e))):[]}function NL(t,e){return{documents:[jC(t,e.path)]}}function DL(t,e){const n={structuredQuery:{}},r=e.path;let i;e.collectionGroup!==null?(i=r,n.structuredQuery.from=[{collectionId:e.collectionGroup,allDescendants:!0}]):(i=r.popLast(),n.structuredQuery.from=[{collectionId:r.lastSegment()}]),n.parent=jC(t,i);const s=function(c){if(c.length!==0)return UC(Un.create(c,"and"))}(e.filters);s&&(n.structuredQuery.where=s);const o=function(c){if(c.length!==0)return c.map(h=>function(m){return{field:Bs(m.field),direction:LL(m.dir)}}(h))}(e.orderBy);o&&(n.structuredQuery.orderBy=o);const a=bm(t,e.limit);return a!==null&&(n.structuredQuery.limit=a),e.startAt&&(n.structuredQuery.startAt=function(c){return{before:c.inclusive,values:c.position}}(e.startAt)),e.endAt&&(n.structuredQuery.endAt=function(c){return{before:!c.inclusive,values:c.position}}(e.endAt)),{_t:n,parent:i}}function OL(t){let e=AL(t.parent);const n=t.structuredQuery,r=n.from?n.from.length:0;let i=null;if(r>0){we(r===1);const h=n.from[0];h.allDescendants?i=h.collectionId:e=e.child(h.collectionId)}let s=[];n.where&&(s=function(f){const m=VC(f);return m instanceof Un&&hC(m)?m.getFilters():[m]}(n.where));let o=[];n.orderBy&&(o=function(f){return f.map(m=>function(T){return new kl(zs(T.field),function(b){switch(b){case"ASCENDING":return"asc";case"DESCENDING":return"desc";default:return}}(T.direction))}(m))}(n.orderBy));let a=null;n.limit&&(a=function(f){let m;return m=typeof f=="object"?f.value:f,fh(m)?null:m}(n.limit));let l=null;n.startAt&&(l=function(f){const m=!!f.before,y=f.values||[];return new yd(y,m)}(n.startAt));let c=null;return n.endAt&&(c=function(f){const m=!f.before,y=f.values||[];return new yd(y,m)}(n.endAt)),eL(e,i,o,s,a,"F",l,c)}function ML(t,e){const n=function(i){switch(i){case"TargetPurposeListen":return null;case"TargetPurposeExistenceFilterMismatch":return"existence-filter-mismatch";case"TargetPurposeExistenceFilterMismatchBloom":return"existence-filter-mismatch-bloom";case"TargetPurposeLimboResolution":return"limbo-document";default:return Z()}}(e.purpose);return n==null?null:{"goog-listen-tags":n}}function VC(t){return t.unaryFilter!==void 0?function(n){switch(n.unaryFilter.op){case"IS_NAN":const r=zs(n.unaryFilter.field);return Ke.create(r,"==",{doubleValue:NaN});case"IS_NULL":const i=zs(n.unaryFilter.field);return Ke.create(i,"==",{nullValue:"NULL_VALUE"});case"IS_NOT_NAN":const s=zs(n.unaryFilter.field);return Ke.create(s,"!=",{doubleValue:NaN});case"IS_NOT_NULL":const o=zs(n.unaryFilter.field);return Ke.create(o,"!=",{nullValue:"NULL_VALUE"});default:return Z()}}(t):t.fieldFilter!==void 0?function(n){return Ke.create(zs(n.fieldFilter.field),function(i){switch(i){case"EQUAL":return"==";case"NOT_EQUAL":return"!=";case"GREATER_THAN":return">";case"GREATER_THAN_OR_EQUAL":return">=";case"LESS_THAN":return"<";case"LESS_THAN_OR_EQUAL":return"<=";case"ARRAY_CONTAINS":return"array-contains";case"IN":return"in";case"NOT_IN":return"not-in";case"ARRAY_CONTAINS_ANY":return"array-contains-any";default:return Z()}}(n.fieldFilter.op),n.fieldFilter.value)}(t):t.compositeFilter!==void 0?function(n){return Un.create(n.compositeFilter.filters.map(r=>VC(r)),function(i){switch(i){case"AND":return"and";case"OR":return"or";default:return Z()}}(n.compositeFilter.op))}(t):Z()}function LL(t){return SL[t]}function jL(t){return IL[t]}function FL(t){return xL[t]}function Bs(t){return{fieldPath:t.canonicalString()}}function zs(t){return ft.fromServerFormat(t.fieldPath)}function UC(t){return t instanceof Ke?function(n){if(n.op==="=="){if(LE(n.value))return{unaryFilter:{field:Bs(n.field),op:"IS_NAN"}};if(ME(n.value))return{unaryFilter:{field:Bs(n.field),op:"IS_NULL"}}}else if(n.op==="!="){if(LE(n.value))return{unaryFilter:{field:Bs(n.field),op:"IS_NOT_NAN"}};if(ME(n.value))return{unaryFilter:{field:Bs(n.field),op:"IS_NOT_NULL"}}}return{fieldFilter:{field:Bs(n.field),op:jL(n.op),value:n.value}}}(t):t instanceof Un?function(n){const r=n.getFilters().map(i=>UC(i));return r.length===1?r[0]:{compositeFilter:{op:FL(n.op),filters:r}}}(t):Z()}function VL(t){const e=[];return t.fields.forEach(n=>e.push(n.canonicalString())),{fieldPaths:e}}function BC(t){return t.length>=4&&t.get(0)==="projects"&&t.get(2)==="databases"}/**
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
 */class oi{constructor(e,n,r,i,s=ee.min(),o=ee.min(),a=yt.EMPTY_BYTE_STRING,l=null){this.target=e,this.targetId=n,this.purpose=r,this.sequenceNumber=i,this.snapshotVersion=s,this.lastLimboFreeSnapshotVersion=o,this.resumeToken=a,this.expectedCount=l}withSequenceNumber(e){return new oi(this.target,this.targetId,this.purpose,e,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,this.expectedCount)}withResumeToken(e,n){return new oi(this.target,this.targetId,this.purpose,this.sequenceNumber,n,this.lastLimboFreeSnapshotVersion,e,null)}withExpectedCount(e){return new oi(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,e)}withLastLimboFreeSnapshotVersion(e){return new oi(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,e,this.resumeToken,this.expectedCount)}}/**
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
 */class UL{constructor(e){this.ct=e}}function BL(t){const e=OL({parent:t.parent,structuredQuery:t.structuredQuery});return t.limitType==="LAST"?_d(e,e.limit,"L"):e}/**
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
 */class zL{constructor(){this.un=new WL}addToCollectionParentIndex(e,n){return this.un.add(n),V.resolve()}getCollectionParents(e,n){return V.resolve(this.un.getEntries(n))}addFieldIndex(e,n){return V.resolve()}deleteFieldIndex(e,n){return V.resolve()}deleteAllFieldIndexes(e){return V.resolve()}createTargetIndexes(e,n){return V.resolve()}getDocumentsMatchingTarget(e,n){return V.resolve(null)}getIndexType(e,n){return V.resolve(0)}getFieldIndexes(e,n){return V.resolve([])}getNextCollectionGroupToUpdate(e){return V.resolve(null)}getMinOffset(e,n){return V.resolve(Si.min())}getMinOffsetFromCollectionGroup(e,n){return V.resolve(Si.min())}updateCollectionGroup(e,n,r){return V.resolve()}updateIndexEntries(e,n){return V.resolve()}}class WL{constructor(){this.index={}}add(e){const n=e.lastSegment(),r=e.popLast(),i=this.index[n]||new mt(be.comparator),s=!i.has(r);return this.index[n]=i.add(r),s}has(e){const n=e.lastSegment(),r=e.popLast(),i=this.index[n];return i&&i.has(r)}getEntries(e){return(this.index[e]||new mt(be.comparator)).toArray()}}/**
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
 */class Ro{constructor(e){this.Ln=e}next(){return this.Ln+=2,this.Ln}static Bn(){return new Ro(0)}static kn(){return new Ro(-1)}}/**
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
 */class $L{constructor(){this.changes=new Wo(e=>e.toString(),(e,n)=>e.isEqual(n)),this.changesApplied=!1}addEntry(e){this.assertNotApplied(),this.changes.set(e.key,e)}removeEntry(e,n){this.assertNotApplied(),this.changes.set(e,kt.newInvalidDocument(e).setReadTime(n))}getEntry(e,n){this.assertNotApplied();const r=this.changes.get(n);return r!==void 0?V.resolve(r):this.getFromCache(e,n)}getEntries(e,n){return this.getAllFromCache(e,n)}apply(e){return this.assertNotApplied(),this.changesApplied=!0,this.applyChanges(e)}assertNotApplied(){}}/**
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
 */class HL{constructor(e,n){this.overlayedDocument=e,this.mutatedFields=n}}/**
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
 */class qL{constructor(e,n,r,i){this.remoteDocumentCache=e,this.mutationQueue=n,this.documentOverlayCache=r,this.indexManager=i}getDocument(e,n){let r=null;return this.documentOverlayCache.getOverlay(e,n).next(i=>(r=i,this.remoteDocumentCache.getEntry(e,n))).next(i=>(r!==null&&Qa(r.mutation,i,sn.empty(),tt.now()),i))}getDocuments(e,n){return this.remoteDocumentCache.getEntries(e,n).next(r=>this.getLocalViewOfDocuments(e,r,le()).next(()=>r))}getLocalViewOfDocuments(e,n,r=le()){const i=Yi();return this.populateOverlays(e,i,n).next(()=>this.computeViews(e,n,i,r).next(s=>{let o=Da();return s.forEach((a,l)=>{o=o.insert(a,l.overlayedDocument)}),o}))}getOverlayedDocuments(e,n){const r=Yi();return this.populateOverlays(e,r,n).next(()=>this.computeViews(e,n,r,le()))}populateOverlays(e,n,r){const i=[];return r.forEach(s=>{n.has(s)||i.push(s)}),this.documentOverlayCache.getOverlays(e,i).next(s=>{s.forEach((o,a)=>{n.set(o,a)})})}computeViews(e,n,r,i){let s=Dr();const o=Ka(),a=function(){return Ka()}();return n.forEach((l,c)=>{const h=r.get(c.key);i.has(c.key)&&(h===void 0||h.mutation instanceof Mi)?s=s.insert(c.key,c):h!==void 0?(o.set(c.key,h.mutation.getFieldMask()),Qa(h.mutation,c,h.mutation.getFieldMask(),tt.now())):o.set(c.key,sn.empty())}),this.recalculateAndSaveOverlays(e,s).next(l=>(l.forEach((c,h)=>o.set(c,h)),n.forEach((c,h)=>{var f;return a.set(c,new HL(h,(f=o.get(c))!==null&&f!==void 0?f:null))}),a))}recalculateAndSaveOverlays(e,n){const r=Ka();let i=new Ye((o,a)=>o-a),s=le();return this.mutationQueue.getAllMutationBatchesAffectingDocumentKeys(e,n).next(o=>{for(const a of o)a.keys().forEach(l=>{const c=n.get(l);if(c===null)return;let h=r.get(l)||sn.empty();h=a.applyToLocalView(c,h),r.set(l,h);const f=(i.get(a.batchId)||le()).add(l);i=i.insert(a.batchId,f)})}).next(()=>{const o=[],a=i.getReverseIterator();for(;a.hasNext();){const l=a.getNext(),c=l.key,h=l.value,f=EC();h.forEach(m=>{if(!s.has(m)){const y=RC(n.get(m),r.get(m));y!==null&&f.set(m,y),s=s.add(m)}}),o.push(this.documentOverlayCache.saveOverlays(e,c,f))}return V.waitFor(o)}).next(()=>r)}recalculateAndSaveOverlaysForDocumentKeys(e,n){return this.remoteDocumentCache.getEntries(e,n).next(r=>this.recalculateAndSaveOverlays(e,r))}getDocumentsMatchingQuery(e,n,r,i){return function(o){return K.isDocumentKey(o.path)&&o.collectionGroup===null&&o.filters.length===0}(n)?this.getDocumentsMatchingDocumentQuery(e,n.path):gC(n)?this.getDocumentsMatchingCollectionGroupQuery(e,n,r,i):this.getDocumentsMatchingCollectionQuery(e,n,r,i)}getNextDocuments(e,n,r,i){return this.remoteDocumentCache.getAllFromCollectionGroup(e,n,r,i).next(s=>{const o=i-s.size>0?this.documentOverlayCache.getOverlaysForCollectionGroup(e,n,r.largestBatchId,i-s.size):V.resolve(Yi());let a=-1,l=s;return o.next(c=>V.forEach(c,(h,f)=>(a<f.largestBatchId&&(a=f.largestBatchId),s.get(h)?V.resolve():this.remoteDocumentCache.getEntry(e,h).next(m=>{l=l.insert(h,m)}))).next(()=>this.populateOverlays(e,c,s)).next(()=>this.computeViews(e,l,c,le())).next(h=>({batchId:a,changes:wC(h)})))})}getDocumentsMatchingDocumentQuery(e,n){return this.getDocument(e,new K(n)).next(r=>{let i=Da();return r.isFoundDocument()&&(i=i.insert(r.key,r)),i})}getDocumentsMatchingCollectionGroupQuery(e,n,r,i){const s=n.collectionGroup;let o=Da();return this.indexManager.getCollectionParents(e,s).next(a=>V.forEach(a,l=>{const c=function(f,m){return new zo(m,null,f.explicitOrderBy.slice(),f.filters.slice(),f.limit,f.limitType,f.startAt,f.endAt)}(n,l.child(s));return this.getDocumentsMatchingCollectionQuery(e,c,r,i).next(h=>{h.forEach((f,m)=>{o=o.insert(f,m)})})}).next(()=>o))}getDocumentsMatchingCollectionQuery(e,n,r,i){let s;return this.documentOverlayCache.getOverlaysForCollection(e,n.path,r.largestBatchId).next(o=>(s=o,this.remoteDocumentCache.getDocumentsMatchingQuery(e,n,r,s,i))).next(o=>{s.forEach((l,c)=>{const h=c.getKey();o.get(h)===null&&(o=o.insert(h,kt.newInvalidDocument(h)))});let a=Da();return o.forEach((l,c)=>{const h=s.get(l);h!==void 0&&Qa(h.mutation,c,sn.empty(),tt.now()),gh(n,c)&&(a=a.insert(l,c))}),a})}}/**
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
 */class GL{constructor(e){this.serializer=e,this.hr=new Map,this.Pr=new Map}getBundleMetadata(e,n){return V.resolve(this.hr.get(n))}saveBundleMetadata(e,n){return this.hr.set(n.id,function(i){return{id:i.id,version:i.version,createTime:Jn(i.createTime)}}(n)),V.resolve()}getNamedQuery(e,n){return V.resolve(this.Pr.get(n))}saveNamedQuery(e,n){return this.Pr.set(n.name,function(i){return{name:i.name,query:BL(i.bundledQuery),readTime:Jn(i.readTime)}}(n)),V.resolve()}}/**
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
 */class KL{constructor(){this.overlays=new Ye(K.comparator),this.Ir=new Map}getOverlay(e,n){return V.resolve(this.overlays.get(n))}getOverlays(e,n){const r=Yi();return V.forEach(n,i=>this.getOverlay(e,i).next(s=>{s!==null&&r.set(i,s)})).next(()=>r)}saveOverlays(e,n,r){return r.forEach((i,s)=>{this.ht(e,n,s)}),V.resolve()}removeOverlaysForBatchId(e,n,r){const i=this.Ir.get(r);return i!==void 0&&(i.forEach(s=>this.overlays=this.overlays.remove(s)),this.Ir.delete(r)),V.resolve()}getOverlaysForCollection(e,n,r){const i=Yi(),s=n.length+1,o=new K(n.child("")),a=this.overlays.getIteratorFrom(o);for(;a.hasNext();){const l=a.getNext().value,c=l.getKey();if(!n.isPrefixOf(c.path))break;c.path.length===s&&l.largestBatchId>r&&i.set(l.getKey(),l)}return V.resolve(i)}getOverlaysForCollectionGroup(e,n,r,i){let s=new Ye((c,h)=>c-h);const o=this.overlays.getIterator();for(;o.hasNext();){const c=o.getNext().value;if(c.getKey().getCollectionGroup()===n&&c.largestBatchId>r){let h=s.get(c.largestBatchId);h===null&&(h=Yi(),s=s.insert(c.largestBatchId,h)),h.set(c.getKey(),c)}}const a=Yi(),l=s.getIterator();for(;l.hasNext()&&(l.getNext().value.forEach((c,h)=>a.set(c,h)),!(a.size()>=i)););return V.resolve(a)}ht(e,n,r){const i=this.overlays.get(r.key);if(i!==null){const o=this.Ir.get(i.largestBatchId).delete(r.key);this.Ir.set(i.largestBatchId,o)}this.overlays=this.overlays.insert(r.key,new yL(n,r));let s=this.Ir.get(n);s===void 0&&(s=le(),this.Ir.set(n,s)),this.Ir.set(n,s.add(r.key))}}/**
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
 */class QL{constructor(){this.sessionToken=yt.EMPTY_BYTE_STRING}getSessionToken(e){return V.resolve(this.sessionToken)}setSessionToken(e,n){return this.sessionToken=n,V.resolve()}}/**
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
 */class _y{constructor(){this.Tr=new mt(st.Er),this.dr=new mt(st.Ar)}isEmpty(){return this.Tr.isEmpty()}addReference(e,n){const r=new st(e,n);this.Tr=this.Tr.add(r),this.dr=this.dr.add(r)}Rr(e,n){e.forEach(r=>this.addReference(r,n))}removeReference(e,n){this.Vr(new st(e,n))}mr(e,n){e.forEach(r=>this.removeReference(r,n))}gr(e){const n=new K(new be([])),r=new st(n,e),i=new st(n,e+1),s=[];return this.dr.forEachInRange([r,i],o=>{this.Vr(o),s.push(o.key)}),s}pr(){this.Tr.forEach(e=>this.Vr(e))}Vr(e){this.Tr=this.Tr.delete(e),this.dr=this.dr.delete(e)}yr(e){const n=new K(new be([])),r=new st(n,e),i=new st(n,e+1);let s=le();return this.dr.forEachInRange([r,i],o=>{s=s.add(o.key)}),s}containsKey(e){const n=new st(e,0),r=this.Tr.firstAfterOrEqual(n);return r!==null&&e.isEqual(r.key)}}class st{constructor(e,n){this.key=e,this.wr=n}static Er(e,n){return K.comparator(e.key,n.key)||he(e.wr,n.wr)}static Ar(e,n){return he(e.wr,n.wr)||K.comparator(e.key,n.key)}}/**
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
 */class YL{constructor(e,n){this.indexManager=e,this.referenceDelegate=n,this.mutationQueue=[],this.Sr=1,this.br=new mt(st.Er)}checkEmpty(e){return V.resolve(this.mutationQueue.length===0)}addMutationBatch(e,n,r,i){const s=this.Sr;this.Sr++,this.mutationQueue.length>0&&this.mutationQueue[this.mutationQueue.length-1];const o=new gL(s,n,r,i);this.mutationQueue.push(o);for(const a of i)this.br=this.br.add(new st(a.key,s)),this.indexManager.addToCollectionParentIndex(e,a.key.path.popLast());return V.resolve(o)}lookupMutationBatch(e,n){return V.resolve(this.Dr(n))}getNextMutationBatchAfterBatchId(e,n){const r=n+1,i=this.vr(r),s=i<0?0:i;return V.resolve(this.mutationQueue.length>s?this.mutationQueue[s]:null)}getHighestUnacknowledgedBatchId(){return V.resolve(this.mutationQueue.length===0?-1:this.Sr-1)}getAllMutationBatches(e){return V.resolve(this.mutationQueue.slice())}getAllMutationBatchesAffectingDocumentKey(e,n){const r=new st(n,0),i=new st(n,Number.POSITIVE_INFINITY),s=[];return this.br.forEachInRange([r,i],o=>{const a=this.Dr(o.wr);s.push(a)}),V.resolve(s)}getAllMutationBatchesAffectingDocumentKeys(e,n){let r=new mt(he);return n.forEach(i=>{const s=new st(i,0),o=new st(i,Number.POSITIVE_INFINITY);this.br.forEachInRange([s,o],a=>{r=r.add(a.wr)})}),V.resolve(this.Cr(r))}getAllMutationBatchesAffectingQuery(e,n){const r=n.path,i=r.length+1;let s=r;K.isDocumentKey(s)||(s=s.child(""));const o=new st(new K(s),0);let a=new mt(he);return this.br.forEachWhile(l=>{const c=l.key.path;return!!r.isPrefixOf(c)&&(c.length===i&&(a=a.add(l.wr)),!0)},o),V.resolve(this.Cr(a))}Cr(e){const n=[];return e.forEach(r=>{const i=this.Dr(r);i!==null&&n.push(i)}),n}removeMutationBatch(e,n){we(this.Fr(n.batchId,"removed")===0),this.mutationQueue.shift();let r=this.br;return V.forEach(n.mutations,i=>{const s=new st(i.key,n.batchId);return r=r.delete(s),this.referenceDelegate.markPotentiallyOrphaned(e,i.key)}).next(()=>{this.br=r})}On(e){}containsKey(e,n){const r=new st(n,0),i=this.br.firstAfterOrEqual(r);return V.resolve(n.isEqual(i&&i.key))}performConsistencyCheck(e){return this.mutationQueue.length,V.resolve()}Fr(e,n){return this.vr(e)}vr(e){return this.mutationQueue.length===0?0:e-this.mutationQueue[0].batchId}Dr(e){const n=this.vr(e);return n<0||n>=this.mutationQueue.length?null:this.mutationQueue[n]}}/**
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
 */class XL{constructor(e){this.Mr=e,this.docs=function(){return new Ye(K.comparator)}(),this.size=0}setIndexManager(e){this.indexManager=e}addEntry(e,n){const r=n.key,i=this.docs.get(r),s=i?i.size:0,o=this.Mr(n);return this.docs=this.docs.insert(r,{document:n.mutableCopy(),size:o}),this.size+=o-s,this.indexManager.addToCollectionParentIndex(e,r.path.popLast())}removeEntry(e){const n=this.docs.get(e);n&&(this.docs=this.docs.remove(e),this.size-=n.size)}getEntry(e,n){const r=this.docs.get(n);return V.resolve(r?r.document.mutableCopy():kt.newInvalidDocument(n))}getEntries(e,n){let r=Dr();return n.forEach(i=>{const s=this.docs.get(i);r=r.insert(i,s?s.document.mutableCopy():kt.newInvalidDocument(i))}),V.resolve(r)}getDocumentsMatchingQuery(e,n,r,i){let s=Dr();const o=n.path,a=new K(o.child("")),l=this.docs.getIteratorFrom(a);for(;l.hasNext();){const{key:c,value:{document:h}}=l.getNext();if(!o.isPrefixOf(c.path))break;c.path.length>o.length+1||M2(O2(h),r)<=0||(i.has(h.key)||gh(n,h))&&(s=s.insert(h.key,h.mutableCopy()))}return V.resolve(s)}getAllFromCollectionGroup(e,n,r,i){Z()}Or(e,n){return V.forEach(this.docs,r=>n(r))}newChangeBuffer(e){return new JL(this)}getSize(e){return V.resolve(this.size)}}class JL extends $L{constructor(e){super(),this.cr=e}applyChanges(e){const n=[];return this.changes.forEach((r,i)=>{i.isValidDocument()?n.push(this.cr.addEntry(e,i)):this.cr.removeEntry(r)}),V.waitFor(n)}getFromCache(e,n){return this.cr.getEntry(e,n)}getAllFromCache(e,n){return this.cr.getEntries(e,n)}}/**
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
 */class ZL{constructor(e){this.persistence=e,this.Nr=new Wo(n=>hy(n),fy),this.lastRemoteSnapshotVersion=ee.min(),this.highestTargetId=0,this.Lr=0,this.Br=new _y,this.targetCount=0,this.kr=Ro.Bn()}forEachTarget(e,n){return this.Nr.forEach((r,i)=>n(i)),V.resolve()}getLastRemoteSnapshotVersion(e){return V.resolve(this.lastRemoteSnapshotVersion)}getHighestSequenceNumber(e){return V.resolve(this.Lr)}allocateTargetId(e){return this.highestTargetId=this.kr.next(),V.resolve(this.highestTargetId)}setTargetsMetadata(e,n,r){return r&&(this.lastRemoteSnapshotVersion=r),n>this.Lr&&(this.Lr=n),V.resolve()}Kn(e){this.Nr.set(e.target,e);const n=e.targetId;n>this.highestTargetId&&(this.kr=new Ro(n),this.highestTargetId=n),e.sequenceNumber>this.Lr&&(this.Lr=e.sequenceNumber)}addTargetData(e,n){return this.Kn(n),this.targetCount+=1,V.resolve()}updateTargetData(e,n){return this.Kn(n),V.resolve()}removeTargetData(e,n){return this.Nr.delete(n.target),this.Br.gr(n.targetId),this.targetCount-=1,V.resolve()}removeTargets(e,n,r){let i=0;const s=[];return this.Nr.forEach((o,a)=>{a.sequenceNumber<=n&&r.get(a.targetId)===null&&(this.Nr.delete(o),s.push(this.removeMatchingKeysForTargetId(e,a.targetId)),i++)}),V.waitFor(s).next(()=>i)}getTargetCount(e){return V.resolve(this.targetCount)}getTargetData(e,n){const r=this.Nr.get(n)||null;return V.resolve(r)}addMatchingKeys(e,n,r){return this.Br.Rr(n,r),V.resolve()}removeMatchingKeys(e,n,r){this.Br.mr(n,r);const i=this.persistence.referenceDelegate,s=[];return i&&n.forEach(o=>{s.push(i.markPotentiallyOrphaned(e,o))}),V.waitFor(s)}removeMatchingKeysForTargetId(e,n){return this.Br.gr(n),V.resolve()}getMatchingKeysForTargetId(e,n){const r=this.Br.yr(n);return V.resolve(r)}containsKey(e,n){return V.resolve(this.Br.containsKey(n))}}/**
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
 */class ej{constructor(e,n){this.qr={},this.overlays={},this.Qr=new ly(0),this.Kr=!1,this.Kr=!0,this.$r=new QL,this.referenceDelegate=e(this),this.Ur=new ZL(this),this.indexManager=new zL,this.remoteDocumentCache=function(i){return new XL(i)}(r=>this.referenceDelegate.Wr(r)),this.serializer=new UL(n),this.Gr=new GL(this.serializer)}start(){return Promise.resolve()}shutdown(){return this.Kr=!1,Promise.resolve()}get started(){return this.Kr}setDatabaseDeletedListener(){}setNetworkEnabled(){}getIndexManager(e){return this.indexManager}getDocumentOverlayCache(e){let n=this.overlays[e.toKey()];return n||(n=new KL,this.overlays[e.toKey()]=n),n}getMutationQueue(e,n){let r=this.qr[e.toKey()];return r||(r=new YL(n,this.referenceDelegate),this.qr[e.toKey()]=r),r}getGlobalsCache(){return this.$r}getTargetCache(){return this.Ur}getRemoteDocumentCache(){return this.remoteDocumentCache}getBundleCache(){return this.Gr}runTransaction(e,n,r){G("MemoryPersistence","Starting transaction:",e);const i=new tj(this.Qr.next());return this.referenceDelegate.zr(),r(i).next(s=>this.referenceDelegate.jr(i).next(()=>s)).toPromise().then(s=>(i.raiseOnCommittedEvent(),s))}Hr(e,n){return V.or(Object.values(this.qr).map(r=>()=>r.containsKey(e,n)))}}class tj extends j2{constructor(e){super(),this.currentSequenceNumber=e}}class vy{constructor(e){this.persistence=e,this.Jr=new _y,this.Yr=null}static Zr(e){return new vy(e)}get Xr(){if(this.Yr)return this.Yr;throw Z()}addReference(e,n,r){return this.Jr.addReference(r,n),this.Xr.delete(r.toString()),V.resolve()}removeReference(e,n,r){return this.Jr.removeReference(r,n),this.Xr.add(r.toString()),V.resolve()}markPotentiallyOrphaned(e,n){return this.Xr.add(n.toString()),V.resolve()}removeTarget(e,n){this.Jr.gr(n.targetId).forEach(i=>this.Xr.add(i.toString()));const r=this.persistence.getTargetCache();return r.getMatchingKeysForTargetId(e,n.targetId).next(i=>{i.forEach(s=>this.Xr.add(s.toString()))}).next(()=>r.removeTargetData(e,n))}zr(){this.Yr=new Set}jr(e){const n=this.persistence.getRemoteDocumentCache().newChangeBuffer();return V.forEach(this.Xr,r=>{const i=K.fromPath(r);return this.ei(e,i).next(s=>{s||n.removeEntry(i,ee.min())})}).next(()=>(this.Yr=null,n.apply(e)))}updateLimboDocument(e,n){return this.ei(e,n).next(r=>{r?this.Xr.delete(n.toString()):this.Xr.add(n.toString())})}Wr(e){return 0}ei(e,n){return V.or([()=>V.resolve(this.Jr.containsKey(n)),()=>this.persistence.getTargetCache().containsKey(e,n),()=>this.persistence.Hr(e,n)])}}/**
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
 */class wy{constructor(e,n,r,i){this.targetId=e,this.fromCache=n,this.$i=r,this.Ui=i}static Wi(e,n){let r=le(),i=le();for(const s of n.docChanges)switch(s.type){case 0:r=r.add(s.doc.key);break;case 1:i=i.add(s.doc.key)}return new wy(e,n.fromCache,r,i)}}/**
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
 */class nj{constructor(){this._documentReadCount=0}get documentReadCount(){return this._documentReadCount}incrementDocumentReadCount(e){this._documentReadCount+=e}}/**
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
 */class rj{constructor(){this.Gi=!1,this.zi=!1,this.ji=100,this.Hi=function(){return BN()?8:F2(Nt())>0?6:4}()}initialize(e,n){this.Ji=e,this.indexManager=n,this.Gi=!0}getDocumentsMatchingQuery(e,n,r,i){const s={result:null};return this.Yi(e,n).next(o=>{s.result=o}).next(()=>{if(!s.result)return this.Zi(e,n,i,r).next(o=>{s.result=o})}).next(()=>{if(s.result)return;const o=new nj;return this.Xi(e,n,o).next(a=>{if(s.result=a,this.zi)return this.es(e,n,o,a.size)})}).next(()=>s.result)}es(e,n,r,i){return r.documentReadCount<this.ji?(ma()<=ae.DEBUG&&G("QueryEngine","SDK will not create cache indexes for query:",Us(n),"since it only creates cache indexes for collection contains","more than or equal to",this.ji,"documents"),V.resolve()):(ma()<=ae.DEBUG&&G("QueryEngine","Query:",Us(n),"scans",r.documentReadCount,"local documents and returns",i,"documents as results."),r.documentReadCount>this.Hi*i?(ma()<=ae.DEBUG&&G("QueryEngine","The SDK decides to create cache indexes for query:",Us(n),"as using cache indexes may help improve performance."),this.indexManager.createTargetIndexes(e,Xn(n))):V.resolve())}Yi(e,n){if(UE(n))return V.resolve(null);let r=Xn(n);return this.indexManager.getIndexType(e,r).next(i=>i===0?null:(n.limit!==null&&i===1&&(n=_d(n,null,"F"),r=Xn(n)),this.indexManager.getDocumentsMatchingTarget(e,r).next(s=>{const o=le(...s);return this.Ji.getDocuments(e,o).next(a=>this.indexManager.getMinOffset(e,r).next(l=>{const c=this.ts(n,a);return this.ns(n,c,o,l.readTime)?this.Yi(e,_d(n,null,"F")):this.rs(e,c,n,l)}))})))}Zi(e,n,r,i){return UE(n)||i.isEqual(ee.min())?V.resolve(null):this.Ji.getDocuments(e,r).next(s=>{const o=this.ts(n,s);return this.ns(n,o,r,i)?V.resolve(null):(ma()<=ae.DEBUG&&G("QueryEngine","Re-using previous result from %s to execute query: %s",i.toString(),Us(n)),this.rs(e,o,n,D2(i,-1)).next(a=>a))})}ts(e,n){let r=new mt(_C(e));return n.forEach((i,s)=>{gh(e,s)&&(r=r.add(s))}),r}ns(e,n,r,i){if(e.limit===null)return!1;if(r.size!==n.size)return!0;const s=e.limitType==="F"?n.last():n.first();return!!s&&(s.hasPendingWrites||s.version.compareTo(i)>0)}Xi(e,n,r){return ma()<=ae.DEBUG&&G("QueryEngine","Using full collection scan to execute query:",Us(n)),this.Ji.getDocumentsMatchingQuery(e,n,Si.min(),r)}rs(e,n,r,i){return this.Ji.getDocumentsMatchingQuery(e,r,i).next(s=>(n.forEach(o=>{s=s.insert(o.key,o)}),s))}}/**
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
 */class ij{constructor(e,n,r,i){this.persistence=e,this.ss=n,this.serializer=i,this.os=new Ye(he),this._s=new Wo(s=>hy(s),fy),this.us=new Map,this.cs=e.getRemoteDocumentCache(),this.Ur=e.getTargetCache(),this.Gr=e.getBundleCache(),this.ls(r)}ls(e){this.documentOverlayCache=this.persistence.getDocumentOverlayCache(e),this.indexManager=this.persistence.getIndexManager(e),this.mutationQueue=this.persistence.getMutationQueue(e,this.indexManager),this.localDocuments=new qL(this.cs,this.mutationQueue,this.documentOverlayCache,this.indexManager),this.cs.setIndexManager(this.indexManager),this.ss.initialize(this.localDocuments,this.indexManager)}collectGarbage(e){return this.persistence.runTransaction("Collect garbage","readwrite-primary",n=>e.collect(n,this.os))}}function sj(t,e,n,r){return new ij(t,e,n,r)}async function zC(t,e){const n=te(t);return await n.persistence.runTransaction("Handle user change","readonly",r=>{let i;return n.mutationQueue.getAllMutationBatches(r).next(s=>(i=s,n.ls(e),n.mutationQueue.getAllMutationBatches(r))).next(s=>{const o=[],a=[];let l=le();for(const c of i){o.push(c.batchId);for(const h of c.mutations)l=l.add(h.key)}for(const c of s){a.push(c.batchId);for(const h of c.mutations)l=l.add(h.key)}return n.localDocuments.getDocuments(r,l).next(c=>({hs:c,removedBatchIds:o,addedBatchIds:a}))})})}function oj(t,e){const n=te(t);return n.persistence.runTransaction("Acknowledge batch","readwrite-primary",r=>{const i=e.batch.keys(),s=n.cs.newChangeBuffer({trackRemovals:!0});return function(a,l,c,h){const f=c.batch,m=f.keys();let y=V.resolve();return m.forEach(T=>{y=y.next(()=>h.getEntry(l,T)).next(A=>{const b=c.docVersions.get(T);we(b!==null),A.version.compareTo(b)<0&&(f.applyToRemoteDocument(A,c),A.isValidDocument()&&(A.setReadTime(c.commitVersion),h.addEntry(A)))})}),y.next(()=>a.mutationQueue.removeMutationBatch(l,f))}(n,r,e,s).next(()=>s.apply(r)).next(()=>n.mutationQueue.performConsistencyCheck(r)).next(()=>n.documentOverlayCache.removeOverlaysForBatchId(r,i,e.batch.batchId)).next(()=>n.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(r,function(a){let l=le();for(let c=0;c<a.mutationResults.length;++c)a.mutationResults[c].transformResults.length>0&&(l=l.add(a.batch.mutations[c].key));return l}(e))).next(()=>n.localDocuments.getDocuments(r,i))})}function WC(t){const e=te(t);return e.persistence.runTransaction("Get last remote snapshot version","readonly",n=>e.Ur.getLastRemoteSnapshotVersion(n))}function aj(t,e){const n=te(t),r=e.snapshotVersion;let i=n.os;return n.persistence.runTransaction("Apply remote event","readwrite-primary",s=>{const o=n.cs.newChangeBuffer({trackRemovals:!0});i=n.os;const a=[];e.targetChanges.forEach((h,f)=>{const m=i.get(f);if(!m)return;a.push(n.Ur.removeMatchingKeys(s,h.removedDocuments,f).next(()=>n.Ur.addMatchingKeys(s,h.addedDocuments,f)));let y=m.withSequenceNumber(s.currentSequenceNumber);e.targetMismatches.get(f)!==null?y=y.withResumeToken(yt.EMPTY_BYTE_STRING,ee.min()).withLastLimboFreeSnapshotVersion(ee.min()):h.resumeToken.approximateByteSize()>0&&(y=y.withResumeToken(h.resumeToken,r)),i=i.insert(f,y),function(A,b,C){return A.resumeToken.approximateByteSize()===0||b.snapshotVersion.toMicroseconds()-A.snapshotVersion.toMicroseconds()>=3e8?!0:C.addedDocuments.size+C.modifiedDocuments.size+C.removedDocuments.size>0}(m,y,h)&&a.push(n.Ur.updateTargetData(s,y))});let l=Dr(),c=le();if(e.documentUpdates.forEach(h=>{e.resolvedLimboDocuments.has(h)&&a.push(n.persistence.referenceDelegate.updateLimboDocument(s,h))}),a.push(lj(s,o,e.documentUpdates).next(h=>{l=h.Ps,c=h.Is})),!r.isEqual(ee.min())){const h=n.Ur.getLastRemoteSnapshotVersion(s).next(f=>n.Ur.setTargetsMetadata(s,s.currentSequenceNumber,r));a.push(h)}return V.waitFor(a).next(()=>o.apply(s)).next(()=>n.localDocuments.getLocalViewOfDocuments(s,l,c)).next(()=>l)}).then(s=>(n.os=i,s))}function lj(t,e,n){let r=le(),i=le();return n.forEach(s=>r=r.add(s)),e.getEntries(t,r).next(s=>{let o=Dr();return n.forEach((a,l)=>{const c=s.get(a);l.isFoundDocument()!==c.isFoundDocument()&&(i=i.add(a)),l.isNoDocument()&&l.version.isEqual(ee.min())?(e.removeEntry(a,l.readTime),o=o.insert(a,l)):!c.isValidDocument()||l.version.compareTo(c.version)>0||l.version.compareTo(c.version)===0&&c.hasPendingWrites?(e.addEntry(l),o=o.insert(a,l)):G("LocalStore","Ignoring outdated watch update for ",a,". Current version:",c.version," Watch version:",l.version)}),{Ps:o,Is:i}})}function uj(t,e){const n=te(t);return n.persistence.runTransaction("Get next mutation batch","readonly",r=>(e===void 0&&(e=-1),n.mutationQueue.getNextMutationBatchAfterBatchId(r,e)))}function cj(t,e){const n=te(t);return n.persistence.runTransaction("Allocate target","readwrite",r=>{let i;return n.Ur.getTargetData(r,e).next(s=>s?(i=s,V.resolve(i)):n.Ur.allocateTargetId(r).next(o=>(i=new oi(e,o,"TargetPurposeListen",r.currentSequenceNumber),n.Ur.addTargetData(r,i).next(()=>i))))}).then(r=>{const i=n.os.get(r.targetId);return(i===null||r.snapshotVersion.compareTo(i.snapshotVersion)>0)&&(n.os=n.os.insert(r.targetId,r),n._s.set(e,r.targetId)),r})}async function Om(t,e,n){const r=te(t),i=r.os.get(e),s=n?"readwrite":"readwrite-primary";try{n||await r.persistence.runTransaction("Release target",s,o=>r.persistence.referenceDelegate.removeTarget(o,i))}catch(o){if(!tu(o))throw o;G("LocalStore",`Failed to update sequence numbers for target ${e}: ${o}`)}r.os=r.os.remove(e),r._s.delete(i.target)}function XE(t,e,n){const r=te(t);let i=ee.min(),s=le();return r.persistence.runTransaction("Execute query","readwrite",o=>function(l,c,h){const f=te(l),m=f._s.get(h);return m!==void 0?V.resolve(f.os.get(m)):f.Ur.getTargetData(c,h)}(r,o,Xn(e)).next(a=>{if(a)return i=a.lastLimboFreeSnapshotVersion,r.Ur.getMatchingKeysForTargetId(o,a.targetId).next(l=>{s=l})}).next(()=>r.ss.getDocumentsMatchingQuery(o,e,n?i:ee.min(),n?s:le())).next(a=>(dj(r,nL(e),a),{documents:a,Ts:s})))}function dj(t,e,n){let r=t.us.get(e)||ee.min();n.forEach((i,s)=>{s.readTime.compareTo(r)>0&&(r=s.readTime)}),t.us.set(e,r)}class JE{constructor(){this.activeTargetIds=lL()}fs(e){this.activeTargetIds=this.activeTargetIds.add(e)}gs(e){this.activeTargetIds=this.activeTargetIds.delete(e)}Vs(){const e={activeTargetIds:this.activeTargetIds.toArray(),updateTimeMs:Date.now()};return JSON.stringify(e)}}class hj{constructor(){this.so=new JE,this.oo={},this.onlineStateHandler=null,this.sequenceNumberHandler=null}addPendingMutation(e){}updateMutationState(e,n,r){}addLocalQueryTarget(e,n=!0){return n&&this.so.fs(e),this.oo[e]||"not-current"}updateQueryState(e,n,r){this.oo[e]=n}removeLocalQueryTarget(e){this.so.gs(e)}isLocalQueryTarget(e){return this.so.activeTargetIds.has(e)}clearQueryState(e){delete this.oo[e]}getAllActiveQueryTargets(){return this.so.activeTargetIds}isActiveQueryTarget(e){return this.so.activeTargetIds.has(e)}start(){return this.so=new JE,Promise.resolve()}handleUserChange(e,n,r){}setOnlineState(e){}shutdown(){}writeSequenceNumber(e){}notifyBundleLoaded(e){}}/**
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
 */class fj{_o(e){}shutdown(){}}/**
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
 */class ZE{constructor(){this.ao=()=>this.uo(),this.co=()=>this.lo(),this.ho=[],this.Po()}_o(e){this.ho.push(e)}shutdown(){window.removeEventListener("online",this.ao),window.removeEventListener("offline",this.co)}Po(){window.addEventListener("online",this.ao),window.addEventListener("offline",this.co)}uo(){G("ConnectivityMonitor","Network connectivity changed: AVAILABLE");for(const e of this.ho)e(0)}lo(){G("ConnectivityMonitor","Network connectivity changed: UNAVAILABLE");for(const e of this.ho)e(1)}static D(){return typeof window<"u"&&window.addEventListener!==void 0&&window.removeEventListener!==void 0}}/**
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
 */let tc=null;function Xf(){return tc===null?tc=function(){return 268435456+Math.round(2147483648*Math.random())}():tc++,"0x"+tc.toString(16)}/**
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
 */const pj={BatchGetDocuments:"batchGet",Commit:"commit",RunQuery:"runQuery",RunAggregationQuery:"runAggregationQuery"};/**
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
 */class mj{constructor(e){this.Io=e.Io,this.To=e.To}Eo(e){this.Ao=e}Ro(e){this.Vo=e}mo(e){this.fo=e}onMessage(e){this.po=e}close(){this.To()}send(e){this.Io(e)}yo(){this.Ao()}wo(){this.Vo()}So(e){this.fo(e)}bo(e){this.po(e)}}/**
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
 */const St="WebChannelConnection";class gj extends class{constructor(n){this.databaseInfo=n,this.databaseId=n.databaseId;const r=n.ssl?"https":"http",i=encodeURIComponent(this.databaseId.projectId),s=encodeURIComponent(this.databaseId.database);this.Do=r+"://"+n.host,this.vo=`projects/${i}/databases/${s}`,this.Co=this.databaseId.database==="(default)"?`project_id=${i}`:`project_id=${i}&database_id=${s}`}get Fo(){return!1}Mo(n,r,i,s,o){const a=Xf(),l=this.xo(n,r.toUriEncodedString());G("RestConnection",`Sending RPC '${n}' ${a}:`,l,i);const c={"google-cloud-resource-prefix":this.vo,"x-goog-request-params":this.Co};return this.Oo(c,s,o),this.No(n,l,c,i).then(h=>(G("RestConnection",`Received RPC '${n}' ${a}: `,h),h),h=>{throw xo("RestConnection",`RPC '${n}' ${a} failed with error: `,h,"url: ",l,"request:",i),h})}Lo(n,r,i,s,o,a){return this.Mo(n,r,i,s,o)}Oo(n,r,i){n["X-Goog-Api-Client"]=function(){return"gl-js/ fire/"+Bo}(),n["Content-Type"]="text/plain",this.databaseInfo.appId&&(n["X-Firebase-GMPID"]=this.databaseInfo.appId),r&&r.headers.forEach((s,o)=>n[o]=s),i&&i.headers.forEach((s,o)=>n[o]=s)}xo(n,r){const i=pj[n];return`${this.Do}/v1/${r}:${i}`}terminate(){}}{constructor(e){super(e),this.forceLongPolling=e.forceLongPolling,this.autoDetectLongPolling=e.autoDetectLongPolling,this.useFetchStreams=e.useFetchStreams,this.longPollingOptions=e.longPollingOptions}No(e,n,r,i){const s=Xf();return new Promise((o,a)=>{const l=new eC;l.setWithCredentials(!0),l.listenOnce(tC.COMPLETE,()=>{try{switch(l.getLastErrorCode()){case Ac.NO_ERROR:const h=l.getResponseJson();G(St,`XHR for RPC '${e}' ${s} received:`,JSON.stringify(h)),o(h);break;case Ac.TIMEOUT:G(St,`RPC '${e}' ${s} timed out`),a(new H(F.DEADLINE_EXCEEDED,"Request time out"));break;case Ac.HTTP_ERROR:const f=l.getStatus();if(G(St,`RPC '${e}' ${s} failed with status:`,f,"response text:",l.getResponseText()),f>0){let m=l.getResponseJson();Array.isArray(m)&&(m=m[0]);const y=m==null?void 0:m.error;if(y&&y.status&&y.message){const T=function(b){const C=b.toLowerCase().replace(/_/g,"-");return Object.values(F).indexOf(C)>=0?C:F.UNKNOWN}(y.status);a(new H(T,y.message))}else a(new H(F.UNKNOWN,"Server responded with status "+l.getStatus()))}else a(new H(F.UNAVAILABLE,"Connection failed."));break;default:Z()}}finally{G(St,`RPC '${e}' ${s} completed.`)}});const c=JSON.stringify(i);G(St,`RPC '${e}' ${s} sending request:`,i),l.send(n,"POST",c,r,15)})}Bo(e,n,r){const i=Xf(),s=[this.Do,"/","google.firestore.v1.Firestore","/",e,"/channel"],o=iC(),a=rC(),l={httpSessionIdParam:"gsessionid",initMessageHeaders:{},messageUrlParams:{database:`projects/${this.databaseId.projectId}/databases/${this.databaseId.database}`},sendRawJson:!0,supportsCrossDomainXhr:!0,internalChannelParams:{forwardChannelRequestTimeoutMs:6e5},forceLongPolling:this.forceLongPolling,detectBufferingProxy:this.autoDetectLongPolling},c=this.longPollingOptions.timeoutSeconds;c!==void 0&&(l.longPollingTimeout=Math.round(1e3*c)),this.useFetchStreams&&(l.useFetchStreams=!0),this.Oo(l.initMessageHeaders,n,r),l.encodeInitMessageHeaders=!0;const h=s.join("");G(St,`Creating RPC '${e}' stream ${i}: ${h}`,l);const f=o.createWebChannel(h,l);let m=!1,y=!1;const T=new mj({Io:b=>{y?G(St,`Not sending because RPC '${e}' stream ${i} is closed:`,b):(m||(G(St,`Opening RPC '${e}' stream ${i} transport.`),f.open(),m=!0),G(St,`RPC '${e}' stream ${i} sending:`,b),f.send(b))},To:()=>f.close()}),A=(b,C,S)=>{b.listen(C,k=>{try{S(k)}catch(M){setTimeout(()=>{throw M},0)}})};return A(f,Na.EventType.OPEN,()=>{y||(G(St,`RPC '${e}' stream ${i} transport opened.`),T.yo())}),A(f,Na.EventType.CLOSE,()=>{y||(y=!0,G(St,`RPC '${e}' stream ${i} transport closed`),T.So())}),A(f,Na.EventType.ERROR,b=>{y||(y=!0,xo(St,`RPC '${e}' stream ${i} transport errored:`,b),T.So(new H(F.UNAVAILABLE,"The operation could not be completed")))}),A(f,Na.EventType.MESSAGE,b=>{var C;if(!y){const S=b.data[0];we(!!S);const k=S,M=k.error||((C=k[0])===null||C===void 0?void 0:C.error);if(M){G(St,`RPC '${e}' stream ${i} received error:`,M);const N=M.status;let L=function(v){const I=qe[v];if(I!==void 0)return NC(I)}(N),E=M.message;L===void 0&&(L=F.INTERNAL,E="Unknown error status: "+N+" with message "+M.message),y=!0,T.So(new H(L,E)),f.close()}else G(St,`RPC '${e}' stream ${i} received:`,S),T.bo(S)}}),A(a,nC.STAT_EVENT,b=>{b.stat===Sm.PROXY?G(St,`RPC '${e}' stream ${i} detected buffering proxy`):b.stat===Sm.NOPROXY&&G(St,`RPC '${e}' stream ${i} detected no buffering proxy`)}),setTimeout(()=>{T.wo()},0),T}}function Jf(){return typeof document<"u"?document:null}/**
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
 */function wh(t){return new CL(t,!0)}/**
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
 */class $C{constructor(e,n,r=1e3,i=1.5,s=6e4){this.ui=e,this.timerId=n,this.ko=r,this.qo=i,this.Qo=s,this.Ko=0,this.$o=null,this.Uo=Date.now(),this.reset()}reset(){this.Ko=0}Wo(){this.Ko=this.Qo}Go(e){this.cancel();const n=Math.floor(this.Ko+this.zo()),r=Math.max(0,Date.now()-this.Uo),i=Math.max(0,n-r);i>0&&G("ExponentialBackoff",`Backing off for ${i} ms (base delay: ${this.Ko} ms, delay with jitter: ${n} ms, last attempt: ${r} ms ago)`),this.$o=this.ui.enqueueAfterDelay(this.timerId,i,()=>(this.Uo=Date.now(),e())),this.Ko*=this.qo,this.Ko<this.ko&&(this.Ko=this.ko),this.Ko>this.Qo&&(this.Ko=this.Qo)}jo(){this.$o!==null&&(this.$o.skipDelay(),this.$o=null)}cancel(){this.$o!==null&&(this.$o.cancel(),this.$o=null)}zo(){return(Math.random()-.5)*this.Ko}}/**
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
 */class HC{constructor(e,n,r,i,s,o,a,l){this.ui=e,this.Ho=r,this.Jo=i,this.connection=s,this.authCredentialsProvider=o,this.appCheckCredentialsProvider=a,this.listener=l,this.state=0,this.Yo=0,this.Zo=null,this.Xo=null,this.stream=null,this.e_=0,this.t_=new $C(e,n)}n_(){return this.state===1||this.state===5||this.r_()}r_(){return this.state===2||this.state===3}start(){this.e_=0,this.state!==4?this.auth():this.i_()}async stop(){this.n_()&&await this.close(0)}s_(){this.state=0,this.t_.reset()}o_(){this.r_()&&this.Zo===null&&(this.Zo=this.ui.enqueueAfterDelay(this.Ho,6e4,()=>this.__()))}a_(e){this.u_(),this.stream.send(e)}async __(){if(this.r_())return this.close(0)}u_(){this.Zo&&(this.Zo.cancel(),this.Zo=null)}c_(){this.Xo&&(this.Xo.cancel(),this.Xo=null)}async close(e,n){this.u_(),this.c_(),this.t_.cancel(),this.Yo++,e!==4?this.t_.reset():n&&n.code===F.RESOURCE_EXHAUSTED?(Nr(n.toString()),Nr("Using maximum backoff delay to prevent overloading the backend."),this.t_.Wo()):n&&n.code===F.UNAUTHENTICATED&&this.state!==3&&(this.authCredentialsProvider.invalidateToken(),this.appCheckCredentialsProvider.invalidateToken()),this.stream!==null&&(this.l_(),this.stream.close(),this.stream=null),this.state=e,await this.listener.mo(n)}l_(){}auth(){this.state=1;const e=this.h_(this.Yo),n=this.Yo;Promise.all([this.authCredentialsProvider.getToken(),this.appCheckCredentialsProvider.getToken()]).then(([r,i])=>{this.Yo===n&&this.P_(r,i)},r=>{e(()=>{const i=new H(F.UNKNOWN,"Fetching auth token failed: "+r.message);return this.I_(i)})})}P_(e,n){const r=this.h_(this.Yo);this.stream=this.T_(e,n),this.stream.Eo(()=>{r(()=>this.listener.Eo())}),this.stream.Ro(()=>{r(()=>(this.state=2,this.Xo=this.ui.enqueueAfterDelay(this.Jo,1e4,()=>(this.r_()&&(this.state=3),Promise.resolve())),this.listener.Ro()))}),this.stream.mo(i=>{r(()=>this.I_(i))}),this.stream.onMessage(i=>{r(()=>++this.e_==1?this.E_(i):this.onNext(i))})}i_(){this.state=5,this.t_.Go(async()=>{this.state=0,this.start()})}I_(e){return G("PersistentStream",`close with error: ${e}`),this.stream=null,this.close(4,e)}h_(e){return n=>{this.ui.enqueueAndForget(()=>this.Yo===e?n():(G("PersistentStream","stream callback skipped by getCloseGuardedDispatcher."),Promise.resolve()))}}}class yj extends HC{constructor(e,n,r,i,s,o){super(e,"listen_stream_connection_backoff","listen_stream_idle","health_check_timeout",n,r,i,o),this.serializer=s}T_(e,n){return this.connection.Bo("Listen",e,n)}E_(e){return this.onNext(e)}onNext(e){this.t_.reset();const n=RL(this.serializer,e),r=function(s){if(!("targetChange"in s))return ee.min();const o=s.targetChange;return o.targetIds&&o.targetIds.length?ee.min():o.readTime?Jn(o.readTime):ee.min()}(e);return this.listener.d_(n,r)}A_(e){const n={};n.database=Dm(this.serializer),n.addTarget=function(s,o){let a;const l=o.target;if(a=Am(l)?{documents:NL(s,l)}:{query:DL(s,l)._t},a.targetId=o.targetId,o.resumeToken.approximateByteSize()>0){a.resumeToken=MC(s,o.resumeToken);const c=bm(s,o.expectedCount);c!==null&&(a.expectedCount=c)}else if(o.snapshotVersion.compareTo(ee.min())>0){a.readTime=vd(s,o.snapshotVersion.toTimestamp());const c=bm(s,o.expectedCount);c!==null&&(a.expectedCount=c)}return a}(this.serializer,e);const r=ML(this.serializer,e);r&&(n.labels=r),this.a_(n)}R_(e){const n={};n.database=Dm(this.serializer),n.removeTarget=e,this.a_(n)}}class _j extends HC{constructor(e,n,r,i,s,o){super(e,"write_stream_connection_backoff","write_stream_idle","health_check_timeout",n,r,i,o),this.serializer=s}get V_(){return this.e_>0}start(){this.lastStreamToken=void 0,super.start()}l_(){this.V_&&this.m_([])}T_(e,n){return this.connection.Bo("Write",e,n)}E_(e){return we(!!e.streamToken),this.lastStreamToken=e.streamToken,we(!e.writeResults||e.writeResults.length===0),this.listener.f_()}onNext(e){we(!!e.streamToken),this.lastStreamToken=e.streamToken,this.t_.reset();const n=PL(e.writeResults,e.commitTime),r=Jn(e.commitTime);return this.listener.g_(r,n)}p_(){const e={};e.database=Dm(this.serializer),this.a_(e)}m_(e){const n={streamToken:this.lastStreamToken,writes:e.map(r=>bL(this.serializer,r))};this.a_(n)}}/**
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
 */class vj extends class{}{constructor(e,n,r,i){super(),this.authCredentials=e,this.appCheckCredentials=n,this.connection=r,this.serializer=i,this.y_=!1}w_(){if(this.y_)throw new H(F.FAILED_PRECONDITION,"The client has already been terminated.")}Mo(e,n,r,i){return this.w_(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then(([s,o])=>this.connection.Mo(e,Pm(n,r),i,s,o)).catch(s=>{throw s.name==="FirebaseError"?(s.code===F.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),s):new H(F.UNKNOWN,s.toString())})}Lo(e,n,r,i,s){return this.w_(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then(([o,a])=>this.connection.Lo(e,Pm(n,r),i,o,a,s)).catch(o=>{throw o.name==="FirebaseError"?(o.code===F.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),o):new H(F.UNKNOWN,o.toString())})}terminate(){this.y_=!0,this.connection.terminate()}}class wj{constructor(e,n){this.asyncQueue=e,this.onlineStateHandler=n,this.state="Unknown",this.S_=0,this.b_=null,this.D_=!0}v_(){this.S_===0&&(this.C_("Unknown"),this.b_=this.asyncQueue.enqueueAfterDelay("online_state_timeout",1e4,()=>(this.b_=null,this.F_("Backend didn't respond within 10 seconds."),this.C_("Offline"),Promise.resolve())))}M_(e){this.state==="Online"?this.C_("Unknown"):(this.S_++,this.S_>=1&&(this.x_(),this.F_(`Connection failed 1 times. Most recent error: ${e.toString()}`),this.C_("Offline")))}set(e){this.x_(),this.S_=0,e==="Online"&&(this.D_=!1),this.C_(e)}C_(e){e!==this.state&&(this.state=e,this.onlineStateHandler(e))}F_(e){const n=`Could not reach Cloud Firestore backend. ${e}
This typically indicates that your device does not have a healthy Internet connection at the moment. The client will operate in offline mode until it is able to successfully connect to the backend.`;this.D_?(Nr(n),this.D_=!1):G("OnlineStateTracker",n)}x_(){this.b_!==null&&(this.b_.cancel(),this.b_=null)}}/**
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
 */class Ej{constructor(e,n,r,i,s){this.localStore=e,this.datastore=n,this.asyncQueue=r,this.remoteSyncer={},this.O_=[],this.N_=new Map,this.L_=new Set,this.B_=[],this.k_=s,this.k_._o(o=>{r.enqueueAndForget(async()=>{Rs(this)&&(G("RemoteStore","Restarting streams for network reachability change."),await async function(l){const c=te(l);c.L_.add(4),await iu(c),c.q_.set("Unknown"),c.L_.delete(4),await Eh(c)}(this))})}),this.q_=new wj(r,i)}}async function Eh(t){if(Rs(t))for(const e of t.B_)await e(!0)}async function iu(t){for(const e of t.B_)await e(!1)}function qC(t,e){const n=te(t);n.N_.has(e.targetId)||(n.N_.set(e.targetId,e),Iy(n)?Sy(n):$o(n).r_()&&Ty(n,e))}function Ey(t,e){const n=te(t),r=$o(n);n.N_.delete(e),r.r_()&&GC(n,e),n.N_.size===0&&(r.r_()?r.o_():Rs(n)&&n.q_.set("Unknown"))}function Ty(t,e){if(t.Q_.xe(e.targetId),e.resumeToken.approximateByteSize()>0||e.snapshotVersion.compareTo(ee.min())>0){const n=t.remoteSyncer.getRemoteKeysForTarget(e.targetId).size;e=e.withExpectedCount(n)}$o(t).A_(e)}function GC(t,e){t.Q_.xe(e),$o(t).R_(e)}function Sy(t){t.Q_=new TL({getRemoteKeysForTarget:e=>t.remoteSyncer.getRemoteKeysForTarget(e),ot:e=>t.N_.get(e)||null,tt:()=>t.datastore.serializer.databaseId}),$o(t).start(),t.q_.v_()}function Iy(t){return Rs(t)&&!$o(t).n_()&&t.N_.size>0}function Rs(t){return te(t).L_.size===0}function KC(t){t.Q_=void 0}async function Tj(t){t.q_.set("Online")}async function Sj(t){t.N_.forEach((e,n)=>{Ty(t,e)})}async function Ij(t,e){KC(t),Iy(t)?(t.q_.M_(e),Sy(t)):t.q_.set("Unknown")}async function xj(t,e,n){if(t.q_.set("Online"),e instanceof OC&&e.state===2&&e.cause)try{await async function(i,s){const o=s.cause;for(const a of s.targetIds)i.N_.has(a)&&(await i.remoteSyncer.rejectListen(a,o),i.N_.delete(a),i.Q_.removeTarget(a))}(t,e)}catch(r){G("RemoteStore","Failed to remove targets %s: %s ",e.targetIds.join(","),r),await wd(t,r)}else if(e instanceof Pc?t.Q_.Ke(e):e instanceof DC?t.Q_.He(e):t.Q_.We(e),!n.isEqual(ee.min()))try{const r=await WC(t.localStore);n.compareTo(r)>=0&&await function(s,o){const a=s.Q_.rt(o);return a.targetChanges.forEach((l,c)=>{if(l.resumeToken.approximateByteSize()>0){const h=s.N_.get(c);h&&s.N_.set(c,h.withResumeToken(l.resumeToken,o))}}),a.targetMismatches.forEach((l,c)=>{const h=s.N_.get(l);if(!h)return;s.N_.set(l,h.withResumeToken(yt.EMPTY_BYTE_STRING,h.snapshotVersion)),GC(s,l);const f=new oi(h.target,l,c,h.sequenceNumber);Ty(s,f)}),s.remoteSyncer.applyRemoteEvent(a)}(t,n)}catch(r){G("RemoteStore","Failed to raise snapshot:",r),await wd(t,r)}}async function wd(t,e,n){if(!tu(e))throw e;t.L_.add(1),await iu(t),t.q_.set("Offline"),n||(n=()=>WC(t.localStore)),t.asyncQueue.enqueueRetryable(async()=>{G("RemoteStore","Retrying IndexedDB access"),await n(),t.L_.delete(1),await Eh(t)})}function QC(t,e){return e().catch(n=>wd(t,n,e))}async function Th(t){const e=te(t),n=xi(e);let r=e.O_.length>0?e.O_[e.O_.length-1].batchId:-1;for(;Cj(e);)try{const i=await uj(e.localStore,r);if(i===null){e.O_.length===0&&n.o_();break}r=i.batchId,kj(e,i)}catch(i){await wd(e,i)}YC(e)&&XC(e)}function Cj(t){return Rs(t)&&t.O_.length<10}function kj(t,e){t.O_.push(e);const n=xi(t);n.r_()&&n.V_&&n.m_(e.mutations)}function YC(t){return Rs(t)&&!xi(t).n_()&&t.O_.length>0}function XC(t){xi(t).start()}async function Aj(t){xi(t).p_()}async function Rj(t){const e=xi(t);for(const n of t.O_)e.m_(n.mutations)}async function bj(t,e,n){const r=t.O_.shift(),i=my.from(r,e,n);await QC(t,()=>t.remoteSyncer.applySuccessfulWrite(i)),await Th(t)}async function Pj(t,e){e&&xi(t).V_&&await async function(r,i){if(function(o){return vL(o)&&o!==F.ABORTED}(i.code)){const s=r.O_.shift();xi(r).s_(),await QC(r,()=>r.remoteSyncer.rejectFailedWrite(s.batchId,i)),await Th(r)}}(t,e),YC(t)&&XC(t)}async function e0(t,e){const n=te(t);n.asyncQueue.verifyOperationInProgress(),G("RemoteStore","RemoteStore received new credentials");const r=Rs(n);n.L_.add(3),await iu(n),r&&n.q_.set("Unknown"),await n.remoteSyncer.handleCredentialChange(e),n.L_.delete(3),await Eh(n)}async function Nj(t,e){const n=te(t);e?(n.L_.delete(2),await Eh(n)):e||(n.L_.add(2),await iu(n),n.q_.set("Unknown"))}function $o(t){return t.K_||(t.K_=function(n,r,i){const s=te(n);return s.w_(),new yj(r,s.connection,s.authCredentials,s.appCheckCredentials,s.serializer,i)}(t.datastore,t.asyncQueue,{Eo:Tj.bind(null,t),Ro:Sj.bind(null,t),mo:Ij.bind(null,t),d_:xj.bind(null,t)}),t.B_.push(async e=>{e?(t.K_.s_(),Iy(t)?Sy(t):t.q_.set("Unknown")):(await t.K_.stop(),KC(t))})),t.K_}function xi(t){return t.U_||(t.U_=function(n,r,i){const s=te(n);return s.w_(),new _j(r,s.connection,s.authCredentials,s.appCheckCredentials,s.serializer,i)}(t.datastore,t.asyncQueue,{Eo:()=>Promise.resolve(),Ro:Aj.bind(null,t),mo:Pj.bind(null,t),f_:Rj.bind(null,t),g_:bj.bind(null,t)}),t.B_.push(async e=>{e?(t.U_.s_(),await Th(t)):(await t.U_.stop(),t.O_.length>0&&(G("RemoteStore",`Stopping write stream with ${t.O_.length} pending writes`),t.O_=[]))})),t.U_}/**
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
 */class xy{constructor(e,n,r,i,s){this.asyncQueue=e,this.timerId=n,this.targetTimeMs=r,this.op=i,this.removalCallback=s,this.deferred=new Ir,this.then=this.deferred.promise.then.bind(this.deferred.promise),this.deferred.promise.catch(o=>{})}get promise(){return this.deferred.promise}static createAndSchedule(e,n,r,i,s){const o=Date.now()+r,a=new xy(e,n,o,i,s);return a.start(r),a}start(e){this.timerHandle=setTimeout(()=>this.handleDelayElapsed(),e)}skipDelay(){return this.handleDelayElapsed()}cancel(e){this.timerHandle!==null&&(this.clearTimeout(),this.deferred.reject(new H(F.CANCELLED,"Operation cancelled"+(e?": "+e:""))))}handleDelayElapsed(){this.asyncQueue.enqueueAndForget(()=>this.timerHandle!==null?(this.clearTimeout(),this.op().then(e=>this.deferred.resolve(e))):Promise.resolve())}clearTimeout(){this.timerHandle!==null&&(this.removalCallback(this),clearTimeout(this.timerHandle),this.timerHandle=null)}}function Cy(t,e){if(Nr("AsyncQueue",`${e}: ${t}`),tu(t))return new H(F.UNAVAILABLE,`${e}: ${t}`);throw t}/**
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
 */class fo{constructor(e){this.comparator=e?(n,r)=>e(n,r)||K.comparator(n.key,r.key):(n,r)=>K.comparator(n.key,r.key),this.keyedMap=Da(),this.sortedSet=new Ye(this.comparator)}static emptySet(e){return new fo(e.comparator)}has(e){return this.keyedMap.get(e)!=null}get(e){return this.keyedMap.get(e)}first(){return this.sortedSet.minKey()}last(){return this.sortedSet.maxKey()}isEmpty(){return this.sortedSet.isEmpty()}indexOf(e){const n=this.keyedMap.get(e);return n?this.sortedSet.indexOf(n):-1}get size(){return this.sortedSet.size}forEach(e){this.sortedSet.inorderTraversal((n,r)=>(e(n),!1))}add(e){const n=this.delete(e.key);return n.copy(n.keyedMap.insert(e.key,e),n.sortedSet.insert(e,null))}delete(e){const n=this.get(e);return n?this.copy(this.keyedMap.remove(e),this.sortedSet.remove(n)):this}isEqual(e){if(!(e instanceof fo)||this.size!==e.size)return!1;const n=this.sortedSet.getIterator(),r=e.sortedSet.getIterator();for(;n.hasNext();){const i=n.getNext().key,s=r.getNext().key;if(!i.isEqual(s))return!1}return!0}toString(){const e=[];return this.forEach(n=>{e.push(n.toString())}),e.length===0?"DocumentSet ()":`DocumentSet (
  `+e.join(`  
`)+`
)`}copy(e,n){const r=new fo;return r.comparator=this.comparator,r.keyedMap=e,r.sortedSet=n,r}}/**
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
 */class t0{constructor(){this.W_=new Ye(K.comparator)}track(e){const n=e.doc.key,r=this.W_.get(n);r?e.type!==0&&r.type===3?this.W_=this.W_.insert(n,e):e.type===3&&r.type!==1?this.W_=this.W_.insert(n,{type:r.type,doc:e.doc}):e.type===2&&r.type===2?this.W_=this.W_.insert(n,{type:2,doc:e.doc}):e.type===2&&r.type===0?this.W_=this.W_.insert(n,{type:0,doc:e.doc}):e.type===1&&r.type===0?this.W_=this.W_.remove(n):e.type===1&&r.type===2?this.W_=this.W_.insert(n,{type:1,doc:r.doc}):e.type===0&&r.type===1?this.W_=this.W_.insert(n,{type:2,doc:e.doc}):Z():this.W_=this.W_.insert(n,e)}G_(){const e=[];return this.W_.inorderTraversal((n,r)=>{e.push(r)}),e}}class bo{constructor(e,n,r,i,s,o,a,l,c){this.query=e,this.docs=n,this.oldDocs=r,this.docChanges=i,this.mutatedKeys=s,this.fromCache=o,this.syncStateChanged=a,this.excludesMetadataChanges=l,this.hasCachedResults=c}static fromInitialDocuments(e,n,r,i,s){const o=[];return n.forEach(a=>{o.push({type:0,doc:a})}),new bo(e,n,fo.emptySet(n),o,r,i,!0,!1,s)}get hasPendingWrites(){return!this.mutatedKeys.isEmpty()}isEqual(e){if(!(this.fromCache===e.fromCache&&this.hasCachedResults===e.hasCachedResults&&this.syncStateChanged===e.syncStateChanged&&this.mutatedKeys.isEqual(e.mutatedKeys)&&mh(this.query,e.query)&&this.docs.isEqual(e.docs)&&this.oldDocs.isEqual(e.oldDocs)))return!1;const n=this.docChanges,r=e.docChanges;if(n.length!==r.length)return!1;for(let i=0;i<n.length;i++)if(n[i].type!==r[i].type||!n[i].doc.isEqual(r[i].doc))return!1;return!0}}/**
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
 */class Dj{constructor(){this.z_=void 0,this.j_=[]}H_(){return this.j_.some(e=>e.J_())}}class Oj{constructor(){this.queries=n0(),this.onlineState="Unknown",this.Y_=new Set}terminate(){(function(n,r){const i=te(n),s=i.queries;i.queries=n0(),s.forEach((o,a)=>{for(const l of a.j_)l.onError(r)})})(this,new H(F.ABORTED,"Firestore shutting down"))}}function n0(){return new Wo(t=>yC(t),mh)}async function ky(t,e){const n=te(t);let r=3;const i=e.query;let s=n.queries.get(i);s?!s.H_()&&e.J_()&&(r=2):(s=new Dj,r=e.J_()?0:1);try{switch(r){case 0:s.z_=await n.onListen(i,!0);break;case 1:s.z_=await n.onListen(i,!1);break;case 2:await n.onFirstRemoteStoreListen(i)}}catch(o){const a=Cy(o,`Initialization of query '${Us(e.query)}' failed`);return void e.onError(a)}n.queries.set(i,s),s.j_.push(e),e.Z_(n.onlineState),s.z_&&e.X_(s.z_)&&Ry(n)}async function Ay(t,e){const n=te(t),r=e.query;let i=3;const s=n.queries.get(r);if(s){const o=s.j_.indexOf(e);o>=0&&(s.j_.splice(o,1),s.j_.length===0?i=e.J_()?0:1:!s.H_()&&e.J_()&&(i=2))}switch(i){case 0:return n.queries.delete(r),n.onUnlisten(r,!0);case 1:return n.queries.delete(r),n.onUnlisten(r,!1);case 2:return n.onLastRemoteStoreUnlisten(r);default:return}}function Mj(t,e){const n=te(t);let r=!1;for(const i of e){const s=i.query,o=n.queries.get(s);if(o){for(const a of o.j_)a.X_(i)&&(r=!0);o.z_=i}}r&&Ry(n)}function Lj(t,e,n){const r=te(t),i=r.queries.get(e);if(i)for(const s of i.j_)s.onError(n);r.queries.delete(e)}function Ry(t){t.Y_.forEach(e=>{e.next()})}var Mm,r0;(r0=Mm||(Mm={})).ea="default",r0.Cache="cache";class by{constructor(e,n,r){this.query=e,this.ta=n,this.na=!1,this.ra=null,this.onlineState="Unknown",this.options=r||{}}X_(e){if(!this.options.includeMetadataChanges){const r=[];for(const i of e.docChanges)i.type!==3&&r.push(i);e=new bo(e.query,e.docs,e.oldDocs,r,e.mutatedKeys,e.fromCache,e.syncStateChanged,!0,e.hasCachedResults)}let n=!1;return this.na?this.ia(e)&&(this.ta.next(e),n=!0):this.sa(e,this.onlineState)&&(this.oa(e),n=!0),this.ra=e,n}onError(e){this.ta.error(e)}Z_(e){this.onlineState=e;let n=!1;return this.ra&&!this.na&&this.sa(this.ra,e)&&(this.oa(this.ra),n=!0),n}sa(e,n){if(!e.fromCache||!this.J_())return!0;const r=n!=="Offline";return(!this.options._a||!r)&&(!e.docs.isEmpty()||e.hasCachedResults||n==="Offline")}ia(e){if(e.docChanges.length>0)return!0;const n=this.ra&&this.ra.hasPendingWrites!==e.hasPendingWrites;return!(!e.syncStateChanged&&!n)&&this.options.includeMetadataChanges===!0}oa(e){e=bo.fromInitialDocuments(e.query,e.docs,e.mutatedKeys,e.fromCache,e.hasCachedResults),this.na=!0,this.ta.next(e)}J_(){return this.options.source!==Mm.Cache}}/**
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
 */class JC{constructor(e){this.key=e}}class ZC{constructor(e){this.key=e}}class jj{constructor(e,n){this.query=e,this.Ta=n,this.Ea=null,this.hasCachedResults=!1,this.current=!1,this.da=le(),this.mutatedKeys=le(),this.Aa=_C(e),this.Ra=new fo(this.Aa)}get Va(){return this.Ta}ma(e,n){const r=n?n.fa:new t0,i=n?n.Ra:this.Ra;let s=n?n.mutatedKeys:this.mutatedKeys,o=i,a=!1;const l=this.query.limitType==="F"&&i.size===this.query.limit?i.last():null,c=this.query.limitType==="L"&&i.size===this.query.limit?i.first():null;if(e.inorderTraversal((h,f)=>{const m=i.get(h),y=gh(this.query,f)?f:null,T=!!m&&this.mutatedKeys.has(m.key),A=!!y&&(y.hasLocalMutations||this.mutatedKeys.has(y.key)&&y.hasCommittedMutations);let b=!1;m&&y?m.data.isEqual(y.data)?T!==A&&(r.track({type:3,doc:y}),b=!0):this.ga(m,y)||(r.track({type:2,doc:y}),b=!0,(l&&this.Aa(y,l)>0||c&&this.Aa(y,c)<0)&&(a=!0)):!m&&y?(r.track({type:0,doc:y}),b=!0):m&&!y&&(r.track({type:1,doc:m}),b=!0,(l||c)&&(a=!0)),b&&(y?(o=o.add(y),s=A?s.add(h):s.delete(h)):(o=o.delete(h),s=s.delete(h)))}),this.query.limit!==null)for(;o.size>this.query.limit;){const h=this.query.limitType==="F"?o.last():o.first();o=o.delete(h.key),s=s.delete(h.key),r.track({type:1,doc:h})}return{Ra:o,fa:r,ns:a,mutatedKeys:s}}ga(e,n){return e.hasLocalMutations&&n.hasCommittedMutations&&!n.hasLocalMutations}applyChanges(e,n,r,i){const s=this.Ra;this.Ra=e.Ra,this.mutatedKeys=e.mutatedKeys;const o=e.fa.G_();o.sort((h,f)=>function(y,T){const A=b=>{switch(b){case 0:return 1;case 2:case 3:return 2;case 1:return 0;default:return Z()}};return A(y)-A(T)}(h.type,f.type)||this.Aa(h.doc,f.doc)),this.pa(r),i=i!=null&&i;const a=n&&!i?this.ya():[],l=this.da.size===0&&this.current&&!i?1:0,c=l!==this.Ea;return this.Ea=l,o.length!==0||c?{snapshot:new bo(this.query,e.Ra,s,o,e.mutatedKeys,l===0,c,!1,!!r&&r.resumeToken.approximateByteSize()>0),wa:a}:{wa:a}}Z_(e){return this.current&&e==="Offline"?(this.current=!1,this.applyChanges({Ra:this.Ra,fa:new t0,mutatedKeys:this.mutatedKeys,ns:!1},!1)):{wa:[]}}Sa(e){return!this.Ta.has(e)&&!!this.Ra.has(e)&&!this.Ra.get(e).hasLocalMutations}pa(e){e&&(e.addedDocuments.forEach(n=>this.Ta=this.Ta.add(n)),e.modifiedDocuments.forEach(n=>{}),e.removedDocuments.forEach(n=>this.Ta=this.Ta.delete(n)),this.current=e.current)}ya(){if(!this.current)return[];const e=this.da;this.da=le(),this.Ra.forEach(r=>{this.Sa(r.key)&&(this.da=this.da.add(r.key))});const n=[];return e.forEach(r=>{this.da.has(r)||n.push(new ZC(r))}),this.da.forEach(r=>{e.has(r)||n.push(new JC(r))}),n}ba(e){this.Ta=e.Ts,this.da=le();const n=this.ma(e.documents);return this.applyChanges(n,!0)}Da(){return bo.fromInitialDocuments(this.query,this.Ra,this.mutatedKeys,this.Ea===0,this.hasCachedResults)}}class Fj{constructor(e,n,r){this.query=e,this.targetId=n,this.view=r}}class Vj{constructor(e){this.key=e,this.va=!1}}class Uj{constructor(e,n,r,i,s,o){this.localStore=e,this.remoteStore=n,this.eventManager=r,this.sharedClientState=i,this.currentUser=s,this.maxConcurrentLimboResolutions=o,this.Ca={},this.Fa=new Wo(a=>yC(a),mh),this.Ma=new Map,this.xa=new Set,this.Oa=new Ye(K.comparator),this.Na=new Map,this.La=new _y,this.Ba={},this.ka=new Map,this.qa=Ro.kn(),this.onlineState="Unknown",this.Qa=void 0}get isPrimaryClient(){return this.Qa===!0}}async function Bj(t,e,n=!0){const r=sk(t);let i;const s=r.Fa.get(e);return s?(r.sharedClientState.addLocalQueryTarget(s.targetId),i=s.view.Da()):i=await ek(r,e,n,!0),i}async function zj(t,e){const n=sk(t);await ek(n,e,!0,!1)}async function ek(t,e,n,r){const i=await cj(t.localStore,Xn(e)),s=i.targetId,o=t.sharedClientState.addLocalQueryTarget(s,n);let a;return r&&(a=await Wj(t,e,s,o==="current",i.resumeToken)),t.isPrimaryClient&&n&&qC(t.remoteStore,i),a}async function Wj(t,e,n,r,i){t.Ka=(f,m,y)=>async function(A,b,C,S){let k=b.view.ma(C);k.ns&&(k=await XE(A.localStore,b.query,!1).then(({documents:E})=>b.view.ma(E,k)));const M=S&&S.targetChanges.get(b.targetId),N=S&&S.targetMismatches.get(b.targetId)!=null,L=b.view.applyChanges(k,A.isPrimaryClient,M,N);return s0(A,b.targetId,L.wa),L.snapshot}(t,f,m,y);const s=await XE(t.localStore,e,!0),o=new jj(e,s.Ts),a=o.ma(s.documents),l=ru.createSynthesizedTargetChangeForCurrentChange(n,r&&t.onlineState!=="Offline",i),c=o.applyChanges(a,t.isPrimaryClient,l);s0(t,n,c.wa);const h=new Fj(e,n,o);return t.Fa.set(e,h),t.Ma.has(n)?t.Ma.get(n).push(e):t.Ma.set(n,[e]),c.snapshot}async function $j(t,e,n){const r=te(t),i=r.Fa.get(e),s=r.Ma.get(i.targetId);if(s.length>1)return r.Ma.set(i.targetId,s.filter(o=>!mh(o,e))),void r.Fa.delete(e);r.isPrimaryClient?(r.sharedClientState.removeLocalQueryTarget(i.targetId),r.sharedClientState.isActiveQueryTarget(i.targetId)||await Om(r.localStore,i.targetId,!1).then(()=>{r.sharedClientState.clearQueryState(i.targetId),n&&Ey(r.remoteStore,i.targetId),Lm(r,i.targetId)}).catch(eu)):(Lm(r,i.targetId),await Om(r.localStore,i.targetId,!0))}async function Hj(t,e){const n=te(t),r=n.Fa.get(e),i=n.Ma.get(r.targetId);n.isPrimaryClient&&i.length===1&&(n.sharedClientState.removeLocalQueryTarget(r.targetId),Ey(n.remoteStore,r.targetId))}async function qj(t,e,n){const r=Zj(t);try{const i=await function(o,a){const l=te(o),c=tt.now(),h=a.reduce((y,T)=>y.add(T.key),le());let f,m;return l.persistence.runTransaction("Locally write mutations","readwrite",y=>{let T=Dr(),A=le();return l.cs.getEntries(y,h).next(b=>{T=b,T.forEach((C,S)=>{S.isValidDocument()||(A=A.add(C))})}).next(()=>l.localDocuments.getOverlayedDocuments(y,T)).next(b=>{f=b;const C=[];for(const S of a){const k=pL(S,f.get(S.key).overlayedDocument);k!=null&&C.push(new Mi(S.key,k,uC(k.value.mapValue),Mn.exists(!0)))}return l.mutationQueue.addMutationBatch(y,c,C,a)}).next(b=>{m=b;const C=b.applyToLocalDocumentSet(f,A);return l.documentOverlayCache.saveOverlays(y,b.batchId,C)})}).then(()=>({batchId:m.batchId,changes:wC(f)}))}(r.localStore,e);r.sharedClientState.addPendingMutation(i.batchId),function(o,a,l){let c=o.Ba[o.currentUser.toKey()];c||(c=new Ye(he)),c=c.insert(a,l),o.Ba[o.currentUser.toKey()]=c}(r,i.batchId,n),await su(r,i.changes),await Th(r.remoteStore)}catch(i){const s=Cy(i,"Failed to persist write");n.reject(s)}}async function tk(t,e){const n=te(t);try{const r=await aj(n.localStore,e);e.targetChanges.forEach((i,s)=>{const o=n.Na.get(s);o&&(we(i.addedDocuments.size+i.modifiedDocuments.size+i.removedDocuments.size<=1),i.addedDocuments.size>0?o.va=!0:i.modifiedDocuments.size>0?we(o.va):i.removedDocuments.size>0&&(we(o.va),o.va=!1))}),await su(n,r,e)}catch(r){await eu(r)}}function i0(t,e,n){const r=te(t);if(r.isPrimaryClient&&n===0||!r.isPrimaryClient&&n===1){const i=[];r.Fa.forEach((s,o)=>{const a=o.view.Z_(e);a.snapshot&&i.push(a.snapshot)}),function(o,a){const l=te(o);l.onlineState=a;let c=!1;l.queries.forEach((h,f)=>{for(const m of f.j_)m.Z_(a)&&(c=!0)}),c&&Ry(l)}(r.eventManager,e),i.length&&r.Ca.d_(i),r.onlineState=e,r.isPrimaryClient&&r.sharedClientState.setOnlineState(e)}}async function Gj(t,e,n){const r=te(t);r.sharedClientState.updateQueryState(e,"rejected",n);const i=r.Na.get(e),s=i&&i.key;if(s){let o=new Ye(K.comparator);o=o.insert(s,kt.newNoDocument(s,ee.min()));const a=le().add(s),l=new vh(ee.min(),new Map,new Ye(he),o,a);await tk(r,l),r.Oa=r.Oa.remove(s),r.Na.delete(e),Py(r)}else await Om(r.localStore,e,!1).then(()=>Lm(r,e,n)).catch(eu)}async function Kj(t,e){const n=te(t),r=e.batch.batchId;try{const i=await oj(n.localStore,e);rk(n,r,null),nk(n,r),n.sharedClientState.updateMutationState(r,"acknowledged"),await su(n,i)}catch(i){await eu(i)}}async function Qj(t,e,n){const r=te(t);try{const i=await function(o,a){const l=te(o);return l.persistence.runTransaction("Reject batch","readwrite-primary",c=>{let h;return l.mutationQueue.lookupMutationBatch(c,a).next(f=>(we(f!==null),h=f.keys(),l.mutationQueue.removeMutationBatch(c,f))).next(()=>l.mutationQueue.performConsistencyCheck(c)).next(()=>l.documentOverlayCache.removeOverlaysForBatchId(c,h,a)).next(()=>l.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(c,h)).next(()=>l.localDocuments.getDocuments(c,h))})}(r.localStore,e);rk(r,e,n),nk(r,e),r.sharedClientState.updateMutationState(e,"rejected",n),await su(r,i)}catch(i){await eu(i)}}function nk(t,e){(t.ka.get(e)||[]).forEach(n=>{n.resolve()}),t.ka.delete(e)}function rk(t,e,n){const r=te(t);let i=r.Ba[r.currentUser.toKey()];if(i){const s=i.get(e);s&&(n?s.reject(n):s.resolve(),i=i.remove(e)),r.Ba[r.currentUser.toKey()]=i}}function Lm(t,e,n=null){t.sharedClientState.removeLocalQueryTarget(e);for(const r of t.Ma.get(e))t.Fa.delete(r),n&&t.Ca.$a(r,n);t.Ma.delete(e),t.isPrimaryClient&&t.La.gr(e).forEach(r=>{t.La.containsKey(r)||ik(t,r)})}function ik(t,e){t.xa.delete(e.path.canonicalString());const n=t.Oa.get(e);n!==null&&(Ey(t.remoteStore,n),t.Oa=t.Oa.remove(e),t.Na.delete(n),Py(t))}function s0(t,e,n){for(const r of n)r instanceof JC?(t.La.addReference(r.key,e),Yj(t,r)):r instanceof ZC?(G("SyncEngine","Document no longer in limbo: "+r.key),t.La.removeReference(r.key,e),t.La.containsKey(r.key)||ik(t,r.key)):Z()}function Yj(t,e){const n=e.key,r=n.path.canonicalString();t.Oa.get(n)||t.xa.has(r)||(G("SyncEngine","New document in limbo: "+n),t.xa.add(r),Py(t))}function Py(t){for(;t.xa.size>0&&t.Oa.size<t.maxConcurrentLimboResolutions;){const e=t.xa.values().next().value;t.xa.delete(e);const n=new K(be.fromString(e)),r=t.qa.next();t.Na.set(r,new Vj(n)),t.Oa=t.Oa.insert(n,r),qC(t.remoteStore,new oi(Xn(ph(n.path)),r,"TargetPurposeLimboResolution",ly.oe))}}async function su(t,e,n){const r=te(t),i=[],s=[],o=[];r.Fa.isEmpty()||(r.Fa.forEach((a,l)=>{o.push(r.Ka(l,e,n).then(c=>{var h;if((c||n)&&r.isPrimaryClient){const f=c?!c.fromCache:(h=n==null?void 0:n.targetChanges.get(l.targetId))===null||h===void 0?void 0:h.current;r.sharedClientState.updateQueryState(l.targetId,f?"current":"not-current")}if(c){i.push(c);const f=wy.Wi(l.targetId,c);s.push(f)}}))}),await Promise.all(o),r.Ca.d_(i),await async function(l,c){const h=te(l);try{await h.persistence.runTransaction("notifyLocalViewChanges","readwrite",f=>V.forEach(c,m=>V.forEach(m.$i,y=>h.persistence.referenceDelegate.addReference(f,m.targetId,y)).next(()=>V.forEach(m.Ui,y=>h.persistence.referenceDelegate.removeReference(f,m.targetId,y)))))}catch(f){if(!tu(f))throw f;G("LocalStore","Failed to update sequence numbers: "+f)}for(const f of c){const m=f.targetId;if(!f.fromCache){const y=h.os.get(m),T=y.snapshotVersion,A=y.withLastLimboFreeSnapshotVersion(T);h.os=h.os.insert(m,A)}}}(r.localStore,s))}async function Xj(t,e){const n=te(t);if(!n.currentUser.isEqual(e)){G("SyncEngine","User change. New user:",e.toKey());const r=await zC(n.localStore,e);n.currentUser=e,function(s,o){s.ka.forEach(a=>{a.forEach(l=>{l.reject(new H(F.CANCELLED,o))})}),s.ka.clear()}(n,"'waitForPendingWrites' promise is rejected due to a user change."),n.sharedClientState.handleUserChange(e,r.removedBatchIds,r.addedBatchIds),await su(n,r.hs)}}function Jj(t,e){const n=te(t),r=n.Na.get(e);if(r&&r.va)return le().add(r.key);{let i=le();const s=n.Ma.get(e);if(!s)return i;for(const o of s){const a=n.Fa.get(o);i=i.unionWith(a.view.Va)}return i}}function sk(t){const e=te(t);return e.remoteStore.remoteSyncer.applyRemoteEvent=tk.bind(null,e),e.remoteStore.remoteSyncer.getRemoteKeysForTarget=Jj.bind(null,e),e.remoteStore.remoteSyncer.rejectListen=Gj.bind(null,e),e.Ca.d_=Mj.bind(null,e.eventManager),e.Ca.$a=Lj.bind(null,e.eventManager),e}function Zj(t){const e=te(t);return e.remoteStore.remoteSyncer.applySuccessfulWrite=Kj.bind(null,e),e.remoteStore.remoteSyncer.rejectFailedWrite=Qj.bind(null,e),e}class Ed{constructor(){this.kind="memory",this.synchronizeTabs=!1}async initialize(e){this.serializer=wh(e.databaseInfo.databaseId),this.sharedClientState=this.Wa(e),this.persistence=this.Ga(e),await this.persistence.start(),this.localStore=this.za(e),this.gcScheduler=this.ja(e,this.localStore),this.indexBackfillerScheduler=this.Ha(e,this.localStore)}ja(e,n){return null}Ha(e,n){return null}za(e){return sj(this.persistence,new rj,e.initialUser,this.serializer)}Ga(e){return new ej(vy.Zr,this.serializer)}Wa(e){return new hj}async terminate(){var e,n;(e=this.gcScheduler)===null||e===void 0||e.stop(),(n=this.indexBackfillerScheduler)===null||n===void 0||n.stop(),this.sharedClientState.shutdown(),await this.persistence.shutdown()}}Ed.provider={build:()=>new Ed};class jm{async initialize(e,n){this.localStore||(this.localStore=e.localStore,this.sharedClientState=e.sharedClientState,this.datastore=this.createDatastore(n),this.remoteStore=this.createRemoteStore(n),this.eventManager=this.createEventManager(n),this.syncEngine=this.createSyncEngine(n,!e.synchronizeTabs),this.sharedClientState.onlineStateHandler=r=>i0(this.syncEngine,r,1),this.remoteStore.remoteSyncer.handleCredentialChange=Xj.bind(null,this.syncEngine),await Nj(this.remoteStore,this.syncEngine.isPrimaryClient))}createEventManager(e){return function(){return new Oj}()}createDatastore(e){const n=wh(e.databaseInfo.databaseId),r=function(s){return new gj(s)}(e.databaseInfo);return function(s,o,a,l){return new vj(s,o,a,l)}(e.authCredentials,e.appCheckCredentials,r,n)}createRemoteStore(e){return function(r,i,s,o,a){return new Ej(r,i,s,o,a)}(this.localStore,this.datastore,e.asyncQueue,n=>i0(this.syncEngine,n,0),function(){return ZE.D()?new ZE:new fj}())}createSyncEngine(e,n){return function(i,s,o,a,l,c,h){const f=new Uj(i,s,o,a,l,c);return h&&(f.Qa=!0),f}(this.localStore,this.remoteStore,this.eventManager,this.sharedClientState,e.initialUser,e.maxConcurrentLimboResolutions,n)}async terminate(){var e,n;await async function(i){const s=te(i);G("RemoteStore","RemoteStore shutting down."),s.L_.add(5),await iu(s),s.k_.shutdown(),s.q_.set("Unknown")}(this.remoteStore),(e=this.datastore)===null||e===void 0||e.terminate(),(n=this.eventManager)===null||n===void 0||n.terminate()}}jm.provider={build:()=>new jm};/**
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
 */class Ny{constructor(e){this.observer=e,this.muted=!1}next(e){this.muted||this.observer.next&&this.Ya(this.observer.next,e)}error(e){this.muted||(this.observer.error?this.Ya(this.observer.error,e):Nr("Uncaught Error in snapshot listener:",e.toString()))}Za(){this.muted=!0}Ya(e,n){setTimeout(()=>{this.muted||e(n)},0)}}/**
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
 */class eF{constructor(e,n,r,i,s){this.authCredentials=e,this.appCheckCredentials=n,this.asyncQueue=r,this.databaseInfo=i,this.user=xt.UNAUTHENTICATED,this.clientId=oC.newId(),this.authCredentialListener=()=>Promise.resolve(),this.appCheckCredentialListener=()=>Promise.resolve(),this._uninitializedComponentsProvider=s,this.authCredentials.start(r,async o=>{G("FirestoreClient","Received user=",o.uid),await this.authCredentialListener(o),this.user=o}),this.appCheckCredentials.start(r,o=>(G("FirestoreClient","Received new app check token=",o),this.appCheckCredentialListener(o,this.user)))}get configuration(){return{asyncQueue:this.asyncQueue,databaseInfo:this.databaseInfo,clientId:this.clientId,authCredentials:this.authCredentials,appCheckCredentials:this.appCheckCredentials,initialUser:this.user,maxConcurrentLimboResolutions:100}}setCredentialChangeListener(e){this.authCredentialListener=e}setAppCheckTokenChangeListener(e){this.appCheckCredentialListener=e}terminate(){this.asyncQueue.enterRestrictedMode();const e=new Ir;return this.asyncQueue.enqueueAndForgetEvenWhileRestricted(async()=>{try{this._onlineComponents&&await this._onlineComponents.terminate(),this._offlineComponents&&await this._offlineComponents.terminate(),this.authCredentials.shutdown(),this.appCheckCredentials.shutdown(),e.resolve()}catch(n){const r=Cy(n,"Failed to shutdown persistence");e.reject(r)}}),e.promise}}async function Zf(t,e){t.asyncQueue.verifyOperationInProgress(),G("FirestoreClient","Initializing OfflineComponentProvider");const n=t.configuration;await e.initialize(n);let r=n.initialUser;t.setCredentialChangeListener(async i=>{r.isEqual(i)||(await zC(e.localStore,i),r=i)}),e.persistence.setDatabaseDeletedListener(()=>t.terminate()),t._offlineComponents=e}async function o0(t,e){t.asyncQueue.verifyOperationInProgress();const n=await tF(t);G("FirestoreClient","Initializing OnlineComponentProvider"),await e.initialize(n,t.configuration),t.setCredentialChangeListener(r=>e0(e.remoteStore,r)),t.setAppCheckTokenChangeListener((r,i)=>e0(e.remoteStore,i)),t._onlineComponents=e}async function tF(t){if(!t._offlineComponents)if(t._uninitializedComponentsProvider){G("FirestoreClient","Using user provided OfflineComponentProvider");try{await Zf(t,t._uninitializedComponentsProvider._offline)}catch(e){const n=e;if(!function(i){return i.name==="FirebaseError"?i.code===F.FAILED_PRECONDITION||i.code===F.UNIMPLEMENTED:!(typeof DOMException<"u"&&i instanceof DOMException)||i.code===22||i.code===20||i.code===11}(n))throw n;xo("Error using user provided cache. Falling back to memory cache: "+n),await Zf(t,new Ed)}}else G("FirestoreClient","Using default OfflineComponentProvider"),await Zf(t,new Ed);return t._offlineComponents}async function ok(t){return t._onlineComponents||(t._uninitializedComponentsProvider?(G("FirestoreClient","Using user provided OnlineComponentProvider"),await o0(t,t._uninitializedComponentsProvider._online)):(G("FirestoreClient","Using default OnlineComponentProvider"),await o0(t,new jm))),t._onlineComponents}function nF(t){return ok(t).then(e=>e.syncEngine)}async function Td(t){const e=await ok(t),n=e.eventManager;return n.onListen=Bj.bind(null,e.syncEngine),n.onUnlisten=$j.bind(null,e.syncEngine),n.onFirstRemoteStoreListen=zj.bind(null,e.syncEngine),n.onLastRemoteStoreUnlisten=Hj.bind(null,e.syncEngine),n}function rF(t,e,n={}){const r=new Ir;return t.asyncQueue.enqueueAndForget(async()=>function(s,o,a,l,c){const h=new Ny({next:m=>{h.Za(),o.enqueueAndForget(()=>Ay(s,f));const y=m.docs.has(a);!y&&m.fromCache?c.reject(new H(F.UNAVAILABLE,"Failed to get document because the client is offline.")):y&&m.fromCache&&l&&l.source==="server"?c.reject(new H(F.UNAVAILABLE,'Failed to get document from server. (However, this document does exist in the local cache. Run again without setting source to "server" to retrieve the cached document.)')):c.resolve(m)},error:m=>c.reject(m)}),f=new by(ph(a.path),h,{includeMetadataChanges:!0,_a:!0});return ky(s,f)}(await Td(t),t.asyncQueue,e,n,r)),r.promise}function iF(t,e,n={}){const r=new Ir;return t.asyncQueue.enqueueAndForget(async()=>function(s,o,a,l,c){const h=new Ny({next:m=>{h.Za(),o.enqueueAndForget(()=>Ay(s,f)),m.fromCache&&l.source==="server"?c.reject(new H(F.UNAVAILABLE,'Failed to get documents from server. (However, these documents may exist in the local cache. Run again without setting source to "server" to retrieve the cached documents.)')):c.resolve(m)},error:m=>c.reject(m)}),f=new by(a,h,{includeMetadataChanges:!0,_a:!0});return ky(s,f)}(await Td(t),t.asyncQueue,e,n,r)),r.promise}/**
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
 */function ak(t){const e={};return t.timeoutSeconds!==void 0&&(e.timeoutSeconds=t.timeoutSeconds),e}/**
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
 */const a0=new Map;/**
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
 */function lk(t,e,n){if(!n)throw new H(F.INVALID_ARGUMENT,`Function ${t}() cannot be called with an empty ${e}.`)}function sF(t,e,n,r){if(e===!0&&r===!0)throw new H(F.INVALID_ARGUMENT,`${t} and ${n} cannot be used together.`)}function l0(t){if(!K.isDocumentKey(t))throw new H(F.INVALID_ARGUMENT,`Invalid document reference. Document references must have an even number of segments, but ${t} has ${t.length}.`)}function u0(t){if(K.isDocumentKey(t))throw new H(F.INVALID_ARGUMENT,`Invalid collection reference. Collection references must have an odd number of segments, but ${t} has ${t.length}.`)}function Sh(t){if(t===void 0)return"undefined";if(t===null)return"null";if(typeof t=="string")return t.length>20&&(t=`${t.substring(0,20)}...`),JSON.stringify(t);if(typeof t=="number"||typeof t=="boolean")return""+t;if(typeof t=="object"){if(t instanceof Array)return"an array";{const e=function(r){return r.constructor?r.constructor.name:null}(t);return e?`a custom ${e} object`:"an object"}}return typeof t=="function"?"a function":Z()}function an(t,e){if("_delegate"in t&&(t=t._delegate),!(t instanceof e)){if(e.name===t.constructor.name)throw new H(F.INVALID_ARGUMENT,"Type does not match the expected instance. Did you pass a reference from a different Firestore SDK?");{const n=Sh(t);throw new H(F.INVALID_ARGUMENT,`Expected type '${e.name}', but it was: ${n}`)}}return t}function oF(t,e){if(e<=0)throw new H(F.INVALID_ARGUMENT,`Function ${t}() requires a positive number, but it was: ${e}.`)}/**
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
 */class c0{constructor(e){var n,r;if(e.host===void 0){if(e.ssl!==void 0)throw new H(F.INVALID_ARGUMENT,"Can't provide ssl option if host option is not set");this.host="firestore.googleapis.com",this.ssl=!0}else this.host=e.host,this.ssl=(n=e.ssl)===null||n===void 0||n;if(this.credentials=e.credentials,this.ignoreUndefinedProperties=!!e.ignoreUndefinedProperties,this.localCache=e.localCache,e.cacheSizeBytes===void 0)this.cacheSizeBytes=41943040;else{if(e.cacheSizeBytes!==-1&&e.cacheSizeBytes<1048576)throw new H(F.INVALID_ARGUMENT,"cacheSizeBytes must be at least 1048576");this.cacheSizeBytes=e.cacheSizeBytes}sF("experimentalForceLongPolling",e.experimentalForceLongPolling,"experimentalAutoDetectLongPolling",e.experimentalAutoDetectLongPolling),this.experimentalForceLongPolling=!!e.experimentalForceLongPolling,this.experimentalForceLongPolling?this.experimentalAutoDetectLongPolling=!1:e.experimentalAutoDetectLongPolling===void 0?this.experimentalAutoDetectLongPolling=!0:this.experimentalAutoDetectLongPolling=!!e.experimentalAutoDetectLongPolling,this.experimentalLongPollingOptions=ak((r=e.experimentalLongPollingOptions)!==null&&r!==void 0?r:{}),function(s){if(s.timeoutSeconds!==void 0){if(isNaN(s.timeoutSeconds))throw new H(F.INVALID_ARGUMENT,`invalid long polling timeout: ${s.timeoutSeconds} (must not be NaN)`);if(s.timeoutSeconds<5)throw new H(F.INVALID_ARGUMENT,`invalid long polling timeout: ${s.timeoutSeconds} (minimum allowed value is 5)`);if(s.timeoutSeconds>30)throw new H(F.INVALID_ARGUMENT,`invalid long polling timeout: ${s.timeoutSeconds} (maximum allowed value is 30)`)}}(this.experimentalLongPollingOptions),this.useFetchStreams=!!e.useFetchStreams}isEqual(e){return this.host===e.host&&this.ssl===e.ssl&&this.credentials===e.credentials&&this.cacheSizeBytes===e.cacheSizeBytes&&this.experimentalForceLongPolling===e.experimentalForceLongPolling&&this.experimentalAutoDetectLongPolling===e.experimentalAutoDetectLongPolling&&function(r,i){return r.timeoutSeconds===i.timeoutSeconds}(this.experimentalLongPollingOptions,e.experimentalLongPollingOptions)&&this.ignoreUndefinedProperties===e.ignoreUndefinedProperties&&this.useFetchStreams===e.useFetchStreams}}class Ih{constructor(e,n,r,i){this._authCredentials=e,this._appCheckCredentials=n,this._databaseId=r,this._app=i,this.type="firestore-lite",this._persistenceKey="(lite)",this._settings=new c0({}),this._settingsFrozen=!1,this._terminateTask="notTerminated"}get app(){if(!this._app)throw new H(F.FAILED_PRECONDITION,"Firestore was not initialized using the Firebase SDK. 'app' is not available");return this._app}get _initialized(){return this._settingsFrozen}get _terminated(){return this._terminateTask!=="notTerminated"}_setSettings(e){if(this._settingsFrozen)throw new H(F.FAILED_PRECONDITION,"Firestore has already been started and its settings can no longer be changed. You can only modify settings before calling any other methods on a Firestore object.");this._settings=new c0(e),e.credentials!==void 0&&(this._authCredentials=function(r){if(!r)return new I2;switch(r.type){case"firstParty":return new A2(r.sessionIndex||"0",r.iamToken||null,r.authTokenFactory||null);case"provider":return r.client;default:throw new H(F.INVALID_ARGUMENT,"makeAuthCredentialsProvider failed due to invalid credential type")}}(e.credentials))}_getSettings(){return this._settings}_freezeSettings(){return this._settingsFrozen=!0,this._settings}_delete(){return this._terminateTask==="notTerminated"&&(this._terminateTask=this._terminate()),this._terminateTask}async _restart(){this._terminateTask==="notTerminated"?await this._terminate():this._terminateTask="notTerminated"}toJSON(){return{app:this._app,databaseId:this._databaseId,settings:this._settings}}_terminate(){return function(n){const r=a0.get(n);r&&(G("ComponentProvider","Removing Datastore"),a0.delete(n),r.terminate())}(this),Promise.resolve()}}function aF(t,e,n,r={}){var i;const s=(t=an(t,Ih))._getSettings(),o=`${e}:${n}`;if(s.host!=="firestore.googleapis.com"&&s.host!==o&&xo("Host has been set in both settings() and connectFirestoreEmulator(), emulator host will be used."),t._setSettings(Object.assign(Object.assign({},s),{host:o,ssl:!1})),r.mockUserToken){let a,l;if(typeof r.mockUserToken=="string")a=r.mockUserToken,l=xt.MOCK_USER;else{a=lx(r.mockUserToken,(i=t._app)===null||i===void 0?void 0:i.options.projectId);const c=r.mockUserToken.sub||r.mockUserToken.user_id;if(!c)throw new H(F.INVALID_ARGUMENT,"mockUserToken must contain 'sub' or 'user_id' field!");l=new xt(c)}t._authCredentials=new x2(new sC(a,l))}}/**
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
 */class Vr{constructor(e,n,r){this.converter=n,this._query=r,this.type="query",this.firestore=e}withConverter(e){return new Vr(this.firestore,e,this._query)}}class Rt{constructor(e,n,r){this.converter=n,this._key=r,this.type="document",this.firestore=e}get _path(){return this._key.path}get id(){return this._key.path.lastSegment()}get path(){return this._key.path.canonicalString()}get parent(){return new vi(this.firestore,this.converter,this._key.path.popLast())}withConverter(e){return new Rt(this.firestore,e,this._key)}}class vi extends Vr{constructor(e,n,r){super(e,n,ph(r)),this._path=r,this.type="collection"}get id(){return this._query.path.lastSegment()}get path(){return this._query.path.canonicalString()}get parent(){const e=this._path.popLast();return e.isEmpty()?null:new Rt(this.firestore,null,new K(e))}withConverter(e){return new vi(this.firestore,e,this._path)}}function _e(t,e,...n){if(t=pe(t),lk("collection","path",e),t instanceof Ih){const r=be.fromString(e,...n);return u0(r),new vi(t,null,r)}{if(!(t instanceof Rt||t instanceof vi))throw new H(F.INVALID_ARGUMENT,"Expected first argument to collection() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const r=t._path.child(be.fromString(e,...n));return u0(r),new vi(t.firestore,null,r)}}function Le(t,e,...n){if(t=pe(t),arguments.length===1&&(e=oC.newId()),lk("doc","path",e),t instanceof Ih){const r=be.fromString(e,...n);return l0(r),new Rt(t,null,new K(r))}{if(!(t instanceof Rt||t instanceof vi))throw new H(F.INVALID_ARGUMENT,"Expected first argument to collection() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const r=t._path.child(be.fromString(e,...n));return l0(r),new Rt(t.firestore,t instanceof vi?t.converter:null,new K(r))}}/**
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
 */class d0{constructor(e=Promise.resolve()){this.Pu=[],this.Iu=!1,this.Tu=[],this.Eu=null,this.du=!1,this.Au=!1,this.Ru=[],this.t_=new $C(this,"async_queue_retry"),this.Vu=()=>{const r=Jf();r&&G("AsyncQueue","Visibility state changed to "+r.visibilityState),this.t_.jo()},this.mu=e;const n=Jf();n&&typeof n.addEventListener=="function"&&n.addEventListener("visibilitychange",this.Vu)}get isShuttingDown(){return this.Iu}enqueueAndForget(e){this.enqueue(e)}enqueueAndForgetEvenWhileRestricted(e){this.fu(),this.gu(e)}enterRestrictedMode(e){if(!this.Iu){this.Iu=!0,this.Au=e||!1;const n=Jf();n&&typeof n.removeEventListener=="function"&&n.removeEventListener("visibilitychange",this.Vu)}}enqueue(e){if(this.fu(),this.Iu)return new Promise(()=>{});const n=new Ir;return this.gu(()=>this.Iu&&this.Au?Promise.resolve():(e().then(n.resolve,n.reject),n.promise)).then(()=>n.promise)}enqueueRetryable(e){this.enqueueAndForget(()=>(this.Pu.push(e),this.pu()))}async pu(){if(this.Pu.length!==0){try{await this.Pu[0](),this.Pu.shift(),this.t_.reset()}catch(e){if(!tu(e))throw e;G("AsyncQueue","Operation failed with retryable error: "+e)}this.Pu.length>0&&this.t_.Go(()=>this.pu())}}gu(e){const n=this.mu.then(()=>(this.du=!0,e().catch(r=>{this.Eu=r,this.du=!1;const i=function(o){let a=o.message||"";return o.stack&&(a=o.stack.includes(o.message)?o.stack:o.message+`
`+o.stack),a}(r);throw Nr("INTERNAL UNHANDLED ERROR: ",i),r}).then(r=>(this.du=!1,r))));return this.mu=n,n}enqueueAfterDelay(e,n,r){this.fu(),this.Ru.indexOf(e)>-1&&(n=0);const i=xy.createAndSchedule(this,e,n,r,s=>this.yu(s));return this.Tu.push(i),i}fu(){this.Eu&&Z()}verifyOperationInProgress(){}async wu(){let e;do e=this.mu,await e;while(e!==this.mu)}Su(e){for(const n of this.Tu)if(n.timerId===e)return!0;return!1}bu(e){return this.wu().then(()=>{this.Tu.sort((n,r)=>n.targetTimeMs-r.targetTimeMs);for(const n of this.Tu)if(n.skipDelay(),e!=="all"&&n.timerId===e)break;return this.wu()})}Du(e){this.Ru.push(e)}yu(e){const n=this.Tu.indexOf(e);this.Tu.splice(n,1)}}function h0(t){return function(n,r){if(typeof n!="object"||n===null)return!1;const i=n;for(const s of r)if(s in i&&typeof i[s]=="function")return!0;return!1}(t,["next","error","complete"])}class Ci extends Ih{constructor(e,n,r,i){super(e,n,r,i),this.type="firestore",this._queue=new d0,this._persistenceKey=(i==null?void 0:i.name)||"[DEFAULT]"}async _terminate(){if(this._firestoreClient){const e=this._firestoreClient.terminate();this._queue=new d0(e),this._firestoreClient=void 0,await e}}}function lF(t,e){const n=typeof t=="object"?t:uh(),r=typeof t=="string"?t:"(default)",i=xs(n,"firestore").getImmediate({identifier:r});if(!i._initialized){const s=sx("firestore");s&&aF(i,...s)}return i}function xh(t){if(t._terminated)throw new H(F.FAILED_PRECONDITION,"The client has already been terminated.");return t._firestoreClient||uF(t),t._firestoreClient}function uF(t){var e,n,r;const i=t._freezeSettings(),s=function(a,l,c,h){return new B2(a,l,c,h.host,h.ssl,h.experimentalForceLongPolling,h.experimentalAutoDetectLongPolling,ak(h.experimentalLongPollingOptions),h.useFetchStreams)}(t._databaseId,((e=t._app)===null||e===void 0?void 0:e.options.appId)||"",t._persistenceKey,i);t._componentsProvider||!((n=i.localCache)===null||n===void 0)&&n._offlineComponentProvider&&(!((r=i.localCache)===null||r===void 0)&&r._onlineComponentProvider)&&(t._componentsProvider={_offline:i.localCache._offlineComponentProvider,_online:i.localCache._onlineComponentProvider}),t._firestoreClient=new eF(t._authCredentials,t._appCheckCredentials,t._queue,s,t._componentsProvider&&function(a){const l=a==null?void 0:a._online.build();return{_offline:a==null?void 0:a._offline.build(l),_online:l}}(t._componentsProvider))}/**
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
 */class Po{constructor(e){this._byteString=e}static fromBase64String(e){try{return new Po(yt.fromBase64String(e))}catch(n){throw new H(F.INVALID_ARGUMENT,"Failed to construct data from Base64 string: "+n)}}static fromUint8Array(e){return new Po(yt.fromUint8Array(e))}toBase64(){return this._byteString.toBase64()}toUint8Array(){return this._byteString.toUint8Array()}toString(){return"Bytes(base64: "+this.toBase64()+")"}isEqual(e){return this._byteString.isEqual(e._byteString)}}/**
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
 */class Ch{constructor(...e){for(let n=0;n<e.length;++n)if(e[n].length===0)throw new H(F.INVALID_ARGUMENT,"Invalid field name at argument $(i + 1). Field names must not be empty.");this._internalPath=new ft(e)}isEqual(e){return this._internalPath.isEqual(e._internalPath)}}/**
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
 */class ou{constructor(e){this._methodName=e}}/**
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
 */class Dy{constructor(e,n){if(!isFinite(e)||e<-90||e>90)throw new H(F.INVALID_ARGUMENT,"Latitude must be a number between -90 and 90, but was: "+e);if(!isFinite(n)||n<-180||n>180)throw new H(F.INVALID_ARGUMENT,"Longitude must be a number between -180 and 180, but was: "+n);this._lat=e,this._long=n}get latitude(){return this._lat}get longitude(){return this._long}isEqual(e){return this._lat===e._lat&&this._long===e._long}toJSON(){return{latitude:this._lat,longitude:this._long}}_compareTo(e){return he(this._lat,e._lat)||he(this._long,e._long)}}/**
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
 */class Oy{constructor(e){this._values=(e||[]).map(n=>n)}toArray(){return this._values.map(e=>e)}isEqual(e){return function(r,i){if(r.length!==i.length)return!1;for(let s=0;s<r.length;++s)if(r[s]!==i[s])return!1;return!0}(this._values,e._values)}}/**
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
 */const cF=/^__.*__$/;class dF{constructor(e,n,r){this.data=e,this.fieldMask=n,this.fieldTransforms=r}toMutation(e,n){return this.fieldMask!==null?new Mi(e,this.data,this.fieldMask,n,this.fieldTransforms):new nu(e,this.data,n,this.fieldTransforms)}}class uk{constructor(e,n,r){this.data=e,this.fieldMask=n,this.fieldTransforms=r}toMutation(e,n){return new Mi(e,this.data,this.fieldMask,n,this.fieldTransforms)}}function ck(t){switch(t){case 0:case 2:case 1:return!0;case 3:case 4:return!1;default:throw Z()}}class My{constructor(e,n,r,i,s,o){this.settings=e,this.databaseId=n,this.serializer=r,this.ignoreUndefinedProperties=i,s===void 0&&this.vu(),this.fieldTransforms=s||[],this.fieldMask=o||[]}get path(){return this.settings.path}get Cu(){return this.settings.Cu}Fu(e){return new My(Object.assign(Object.assign({},this.settings),e),this.databaseId,this.serializer,this.ignoreUndefinedProperties,this.fieldTransforms,this.fieldMask)}Mu(e){var n;const r=(n=this.path)===null||n===void 0?void 0:n.child(e),i=this.Fu({path:r,xu:!1});return i.Ou(e),i}Nu(e){var n;const r=(n=this.path)===null||n===void 0?void 0:n.child(e),i=this.Fu({path:r,xu:!1});return i.vu(),i}Lu(e){return this.Fu({path:void 0,xu:!0})}Bu(e){return Sd(e,this.settings.methodName,this.settings.ku||!1,this.path,this.settings.qu)}contains(e){return this.fieldMask.find(n=>e.isPrefixOf(n))!==void 0||this.fieldTransforms.find(n=>e.isPrefixOf(n.field))!==void 0}vu(){if(this.path)for(let e=0;e<this.path.length;e++)this.Ou(this.path.get(e))}Ou(e){if(e.length===0)throw this.Bu("Document fields must not be empty");if(ck(this.Cu)&&cF.test(e))throw this.Bu('Document fields cannot begin and end with "__"')}}class hF{constructor(e,n,r){this.databaseId=e,this.ignoreUndefinedProperties=n,this.serializer=r||wh(e)}Qu(e,n,r,i=!1){return new My({Cu:e,methodName:n,qu:r,path:ft.emptyPath(),xu:!1,ku:i},this.databaseId,this.serializer,this.ignoreUndefinedProperties)}}function kh(t){const e=t._freezeSettings(),n=wh(t._databaseId);return new hF(t._databaseId,!!e.ignoreUndefinedProperties,n)}function dk(t,e,n,r,i,s={}){const o=t.Qu(s.merge||s.mergeFields?2:0,e,n,i);Fy("Data must be an object, but it was:",o,r);const a=hk(r,o);let l,c;if(s.merge)l=new sn(o.fieldMask),c=o.fieldTransforms;else if(s.mergeFields){const h=[];for(const f of s.mergeFields){const m=Fm(e,f,n);if(!o.contains(m))throw new H(F.INVALID_ARGUMENT,`Field '${m}' is specified in your field mask but missing from your input data.`);pk(h,m)||h.push(m)}l=new sn(h),c=o.fieldTransforms.filter(f=>l.covers(f.field))}else l=null,c=o.fieldTransforms;return new dF(new zt(a),l,c)}class Ah extends ou{_toFieldTransform(e){if(e.Cu!==2)throw e.Cu===1?e.Bu(`${this._methodName}() can only appear at the top level of your update data`):e.Bu(`${this._methodName}() cannot be used with set() unless you pass {merge:true}`);return e.fieldMask.push(e.path),null}isEqual(e){return e instanceof Ah}}class Ly extends ou{_toFieldTransform(e){return new AC(e.path,new Al)}isEqual(e){return e instanceof Ly}}class jy extends ou{constructor(e,n){super(e),this.$u=n}_toFieldTransform(e){const n=new Pl(e.serializer,SC(e.serializer,this.$u));return new AC(e.path,n)}isEqual(e){return e instanceof jy&&this.$u===e.$u}}function fF(t,e,n,r){const i=t.Qu(1,e,n);Fy("Data must be an object, but it was:",i,r);const s=[],o=zt.empty();As(r,(l,c)=>{const h=Vy(e,l,n);c=pe(c);const f=i.Nu(h);if(c instanceof Ah)s.push(h);else{const m=au(c,f);m!=null&&(s.push(h),o.set(h,m))}});const a=new sn(s);return new uk(o,a,i.fieldTransforms)}function pF(t,e,n,r,i,s){const o=t.Qu(1,e,n),a=[Fm(e,r,n)],l=[i];if(s.length%2!=0)throw new H(F.INVALID_ARGUMENT,`Function ${e}() needs to be called with an even number of arguments that alternate between field names and values.`);for(let m=0;m<s.length;m+=2)a.push(Fm(e,s[m])),l.push(s[m+1]);const c=[],h=zt.empty();for(let m=a.length-1;m>=0;--m)if(!pk(c,a[m])){const y=a[m];let T=l[m];T=pe(T);const A=o.Nu(y);if(T instanceof Ah)c.push(y);else{const b=au(T,A);b!=null&&(c.push(y),h.set(y,b))}}const f=new sn(c);return new uk(h,f,o.fieldTransforms)}function mF(t,e,n,r=!1){return au(n,t.Qu(r?4:3,e))}function au(t,e){if(fk(t=pe(t)))return Fy("Unsupported field value:",e,t),hk(t,e);if(t instanceof ou)return function(r,i){if(!ck(i.Cu))throw i.Bu(`${r._methodName}() can only be used with update() and set()`);if(!i.path)throw i.Bu(`${r._methodName}() is not currently supported inside arrays`);const s=r._toFieldTransform(i);s&&i.fieldTransforms.push(s)}(t,e),null;if(t===void 0&&e.ignoreUndefinedProperties)return null;if(e.path&&e.fieldMask.push(e.path),t instanceof Array){if(e.settings.xu&&e.Cu!==4)throw e.Bu("Nested arrays are not supported");return function(r,i){const s=[];let o=0;for(const a of r){let l=au(a,i.Lu(o));l==null&&(l={nullValue:"NULL_VALUE"}),s.push(l),o++}return{arrayValue:{values:s}}}(t,e)}return function(r,i){if((r=pe(r))===null)return{nullValue:"NULL_VALUE"};if(typeof r=="number")return SC(i.serializer,r);if(typeof r=="boolean")return{booleanValue:r};if(typeof r=="string")return{stringValue:r};if(r instanceof Date){const s=tt.fromDate(r);return{timestampValue:vd(i.serializer,s)}}if(r instanceof tt){const s=new tt(r.seconds,1e3*Math.floor(r.nanoseconds/1e3));return{timestampValue:vd(i.serializer,s)}}if(r instanceof Dy)return{geoPointValue:{latitude:r.latitude,longitude:r.longitude}};if(r instanceof Po)return{bytesValue:MC(i.serializer,r._byteString)};if(r instanceof Rt){const s=i.databaseId,o=r.firestore._databaseId;if(!o.isEqual(s))throw i.Bu(`Document reference is for database ${o.projectId}/${o.database} but should be for database ${s.projectId}/${s.database}`);return{referenceValue:yy(r.firestore._databaseId||i.databaseId,r._key.path)}}if(r instanceof Oy)return function(o,a){return{mapValue:{fields:{__type__:{stringValue:"__vector__"},value:{arrayValue:{values:o.toArray().map(l=>{if(typeof l!="number")throw a.Bu("VectorValues must only contain numeric values.");return py(a.serializer,l)})}}}}}}(r,i);throw i.Bu(`Unsupported field value: ${Sh(r)}`)}(t,e)}function hk(t,e){const n={};return aC(t)?e.path&&e.path.length>0&&e.fieldMask.push(e.path):As(t,(r,i)=>{const s=au(i,e.Mu(r));s!=null&&(n[r]=s)}),{mapValue:{fields:n}}}function fk(t){return!(typeof t!="object"||t===null||t instanceof Array||t instanceof Date||t instanceof tt||t instanceof Dy||t instanceof Po||t instanceof Rt||t instanceof ou||t instanceof Oy)}function Fy(t,e,n){if(!fk(n)||!function(i){return typeof i=="object"&&i!==null&&(Object.getPrototypeOf(i)===Object.prototype||Object.getPrototypeOf(i)===null)}(n)){const r=Sh(n);throw r==="an object"?e.Bu(t+" a custom object"):e.Bu(t+" "+r)}}function Fm(t,e,n){if((e=pe(e))instanceof Ch)return e._internalPath;if(typeof e=="string")return Vy(t,e);throw Sd("Field path arguments must be of type string or ",t,!1,void 0,n)}const gF=new RegExp("[~\\*/\\[\\]]");function Vy(t,e,n){if(e.search(gF)>=0)throw Sd(`Invalid field path (${e}). Paths must not contain '~', '*', '/', '[', or ']'`,t,!1,void 0,n);try{return new Ch(...e.split("."))._internalPath}catch{throw Sd(`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`,t,!1,void 0,n)}}function Sd(t,e,n,r,i){const s=r&&!r.isEmpty(),o=i!==void 0;let a=`Function ${e}() called with invalid data`;n&&(a+=" (via `toFirestore()`)"),a+=". ";let l="";return(s||o)&&(l+=" (found",s&&(l+=` in field ${r}`),o&&(l+=` in document ${i}`),l+=")"),new H(F.INVALID_ARGUMENT,a+t+l)}function pk(t,e){return t.some(n=>n.isEqual(e))}/**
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
 */class mk{constructor(e,n,r,i,s){this._firestore=e,this._userDataWriter=n,this._key=r,this._document=i,this._converter=s}get id(){return this._key.path.lastSegment()}get ref(){return new Rt(this._firestore,this._converter,this._key)}exists(){return this._document!==null}data(){if(this._document){if(this._converter){const e=new yF(this._firestore,this._userDataWriter,this._key,this._document,null);return this._converter.fromFirestore(e)}return this._userDataWriter.convertValue(this._document.data.value)}}get(e){if(this._document){const n=this._document.data.field(Rh("DocumentSnapshot.get",e));if(n!==null)return this._userDataWriter.convertValue(n)}}}class yF extends mk{data(){return super.data()}}function Rh(t,e){return typeof e=="string"?Vy(t,e):e instanceof Ch?e._internalPath:e._delegate._internalPath}/**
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
 */function gk(t){if(t.limitType==="L"&&t.explicitOrderBy.length===0)throw new H(F.UNIMPLEMENTED,"limitToLast() queries require specifying at least one orderBy() clause")}class Uy{}let By=class extends Uy{};function We(t,e,...n){let r=[];e instanceof Uy&&r.push(e),r=r.concat(n),function(s){const o=s.filter(l=>l instanceof zy).length,a=s.filter(l=>l instanceof bh).length;if(o>1||o>0&&a>0)throw new H(F.INVALID_ARGUMENT,"InvalidQuery. When using composite filters, you cannot use more than one filter at the top level. Consider nesting the multiple filters within an `and(...)` statement. For example: change `query(query, where(...), or(...))` to `query(query, and(where(...), or(...)))`.")}(r);for(const i of r)t=i._apply(t);return t}class bh extends By{constructor(e,n,r){super(),this._field=e,this._op=n,this._value=r,this.type="where"}static _create(e,n,r){return new bh(e,n,r)}_apply(e){const n=this._parse(e);return yk(e._query,n),new Vr(e.firestore,e.converter,Rm(e._query,n))}_parse(e){const n=kh(e.firestore);return function(s,o,a,l,c,h,f){let m;if(c.isKeyField()){if(h==="array-contains"||h==="array-contains-any")throw new H(F.INVALID_ARGUMENT,`Invalid Query. You can't perform '${h}' queries on documentId().`);if(h==="in"||h==="not-in"){p0(f,h);const y=[];for(const T of f)y.push(f0(l,s,T));m={arrayValue:{values:y}}}else m=f0(l,s,f)}else h!=="in"&&h!=="not-in"&&h!=="array-contains-any"||p0(f,h),m=mF(a,o,f,h==="in"||h==="not-in");return Ke.create(c,h,m)}(e._query,"where",n,e.firestore._databaseId,this._field,this._op,this._value)}}function Ne(t,e,n){const r=e,i=Rh("where",t);return bh._create(i,r,n)}class zy extends Uy{constructor(e,n){super(),this.type=e,this._queryConstraints=n}static _create(e,n){return new zy(e,n)}_parse(e){const n=this._queryConstraints.map(r=>r._parse(e)).filter(r=>r.getFilters().length>0);return n.length===1?n[0]:Un.create(n,this._getOperator())}_apply(e){const n=this._parse(e);return n.getFilters().length===0?e:(function(i,s){let o=i;const a=s.getFlattenedFilters();for(const l of a)yk(o,l),o=Rm(o,l)}(e._query,n),new Vr(e.firestore,e.converter,Rm(e._query,n)))}_getQueryConstraints(){return this._queryConstraints}_getOperator(){return this.type==="and"?"and":"or"}}class Wy extends By{constructor(e,n){super(),this._field=e,this._direction=n,this.type="orderBy"}static _create(e,n){return new Wy(e,n)}_apply(e){const n=function(i,s,o){if(i.startAt!==null)throw new H(F.INVALID_ARGUMENT,"Invalid query. You must not call startAt() or startAfter() before calling orderBy().");if(i.endAt!==null)throw new H(F.INVALID_ARGUMENT,"Invalid query. You must not call endAt() or endBefore() before calling orderBy().");return new kl(s,o)}(e._query,this._field,this._direction);return new Vr(e.firestore,e.converter,function(i,s){const o=i.explicitOrderBy.concat([s]);return new zo(i.path,i.collectionGroup,o,i.filters.slice(),i.limit,i.limitType,i.startAt,i.endAt)}(e._query,n))}}function ai(t,e="asc"){const n=e,r=Rh("orderBy",t);return Wy._create(r,n)}class $y extends By{constructor(e,n,r){super(),this.type=e,this._limit=n,this._limitType=r}static _create(e,n,r){return new $y(e,n,r)}_apply(e){return new Vr(e.firestore,e.converter,_d(e._query,this._limit,this._limitType))}}function ga(t){return oF("limit",t),$y._create("limit",t,"F")}function f0(t,e,n){if(typeof(n=pe(n))=="string"){if(n==="")throw new H(F.INVALID_ARGUMENT,"Invalid query. When querying with documentId(), you must provide a valid document ID, but it was an empty string.");if(!gC(e)&&n.indexOf("/")!==-1)throw new H(F.INVALID_ARGUMENT,`Invalid query. When querying a collection by documentId(), you must provide a plain document ID, but '${n}' contains a '/' character.`);const r=e.path.child(be.fromString(n));if(!K.isDocumentKey(r))throw new H(F.INVALID_ARGUMENT,`Invalid query. When querying a collection group by documentId(), the value provided must result in a valid document path, but '${r}' is not because it has an odd number of segments (${r.length}).`);return OE(t,new K(r))}if(n instanceof Rt)return OE(t,n._key);throw new H(F.INVALID_ARGUMENT,`Invalid query. When querying with documentId(), you must provide a valid string or a DocumentReference, but it was: ${Sh(n)}.`)}function p0(t,e){if(!Array.isArray(t)||t.length===0)throw new H(F.INVALID_ARGUMENT,`Invalid Query. A non-empty array is required for '${e.toString()}' filters.`)}function yk(t,e){const n=function(i,s){for(const o of i)for(const a of o.getFlattenedFilters())if(s.indexOf(a.op)>=0)return a.op;return null}(t.filters,function(i){switch(i){case"!=":return["!=","not-in"];case"array-contains-any":case"in":return["not-in"];case"not-in":return["array-contains-any","in","not-in","!="];default:return[]}}(e.op));if(n!==null)throw n===e.op?new H(F.INVALID_ARGUMENT,`Invalid query. You cannot use more than one '${e.op.toString()}' filter.`):new H(F.INVALID_ARGUMENT,`Invalid query. You cannot use '${e.op.toString()}' filters with '${n.toString()}' filters.`)}class _F{convertValue(e,n="none"){switch(ms(e)){case 0:return null;case 1:return e.booleanValue;case 2:return $e(e.integerValue||e.doubleValue);case 3:return this.convertTimestamp(e.timestampValue);case 4:return this.convertServerTimestamp(e,n);case 5:return e.stringValue;case 6:return this.convertBytes(ps(e.bytesValue));case 7:return this.convertReference(e.referenceValue);case 8:return this.convertGeoPoint(e.geoPointValue);case 9:return this.convertArray(e.arrayValue,n);case 11:return this.convertObject(e.mapValue,n);case 10:return this.convertVectorValue(e.mapValue);default:throw Z()}}convertObject(e,n){return this.convertObjectMap(e.fields,n)}convertObjectMap(e,n="none"){const r={};return As(e,(i,s)=>{r[i]=this.convertValue(s,n)}),r}convertVectorValue(e){var n,r,i;const s=(i=(r=(n=e.fields)===null||n===void 0?void 0:n.value.arrayValue)===null||r===void 0?void 0:r.values)===null||i===void 0?void 0:i.map(o=>$e(o.doubleValue));return new Oy(s)}convertGeoPoint(e){return new Dy($e(e.latitude),$e(e.longitude))}convertArray(e,n){return(e.values||[]).map(r=>this.convertValue(r,n))}convertServerTimestamp(e,n){switch(n){case"previous":const r=cy(e);return r==null?null:this.convertValue(r,n);case"estimate":return this.convertTimestamp(Il(e));default:return null}}convertTimestamp(e){const n=Ii(e);return new tt(n.seconds,n.nanos)}convertDocumentKey(e,n){const r=be.fromString(e);we(BC(r));const i=new xl(r.get(1),r.get(3)),s=new K(r.popFirst(5));return i.isEqual(n)||Nr(`Document ${s} contains a document reference within a different database (${i.projectId}/${i.database}) which is not supported. It will be treated as a reference in the current database (${n.projectId}/${n.database}) instead.`),s}}/**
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
 */function _k(t,e,n){let r;return r=t?t.toFirestore(e):e,r}/**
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
 */class Ma{constructor(e,n){this.hasPendingWrites=e,this.fromCache=n}isEqual(e){return this.hasPendingWrites===e.hasPendingWrites&&this.fromCache===e.fromCache}}class vk extends mk{constructor(e,n,r,i,s,o){super(e,n,r,i,o),this._firestore=e,this._firestoreImpl=e,this.metadata=s}exists(){return super.exists()}data(e={}){if(this._document){if(this._converter){const n=new Nc(this._firestore,this._userDataWriter,this._key,this._document,this.metadata,null);return this._converter.fromFirestore(n,e)}return this._userDataWriter.convertValue(this._document.data.value,e.serverTimestamps)}}get(e,n={}){if(this._document){const r=this._document.data.field(Rh("DocumentSnapshot.get",e));if(r!==null)return this._userDataWriter.convertValue(r,n.serverTimestamps)}}}class Nc extends vk{data(e={}){return super.data(e)}}class wk{constructor(e,n,r,i){this._firestore=e,this._userDataWriter=n,this._snapshot=i,this.metadata=new Ma(i.hasPendingWrites,i.fromCache),this.query=r}get docs(){const e=[];return this.forEach(n=>e.push(n)),e}get size(){return this._snapshot.docs.size}get empty(){return this.size===0}forEach(e,n){this._snapshot.docs.forEach(r=>{e.call(n,new Nc(this._firestore,this._userDataWriter,r.key,r,new Ma(this._snapshot.mutatedKeys.has(r.key),this._snapshot.fromCache),this.query.converter))})}docChanges(e={}){const n=!!e.includeMetadataChanges;if(n&&this._snapshot.excludesMetadataChanges)throw new H(F.INVALID_ARGUMENT,"To include metadata changes with your document changes, you must also pass { includeMetadataChanges:true } to onSnapshot().");return this._cachedChanges&&this._cachedChangesIncludeMetadataChanges===n||(this._cachedChanges=function(i,s){if(i._snapshot.oldDocs.isEmpty()){let o=0;return i._snapshot.docChanges.map(a=>{const l=new Nc(i._firestore,i._userDataWriter,a.doc.key,a.doc,new Ma(i._snapshot.mutatedKeys.has(a.doc.key),i._snapshot.fromCache),i.query.converter);return a.doc,{type:"added",doc:l,oldIndex:-1,newIndex:o++}})}{let o=i._snapshot.oldDocs;return i._snapshot.docChanges.filter(a=>s||a.type!==3).map(a=>{const l=new Nc(i._firestore,i._userDataWriter,a.doc.key,a.doc,new Ma(i._snapshot.mutatedKeys.has(a.doc.key),i._snapshot.fromCache),i.query.converter);let c=-1,h=-1;return a.type!==0&&(c=o.indexOf(a.doc.key),o=o.delete(a.doc.key)),a.type!==1&&(o=o.add(a.doc),h=o.indexOf(a.doc.key)),{type:vF(a.type),doc:l,oldIndex:c,newIndex:h}})}}(this,n),this._cachedChangesIncludeMetadataChanges=n),this._cachedChanges}}function vF(t){switch(t){case 0:return"added";case 2:case 3:return"modified";case 1:return"removed";default:return Z()}}/**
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
 */function Nl(t){t=an(t,Rt);const e=an(t.firestore,Ci);return rF(xh(e),t._key).then(n=>Ek(e,t,n))}class Hy extends _F{constructor(e){super(),this.firestore=e}convertBytes(e){return new Po(e)}convertReference(e){const n=this.convertDocumentKey(e,this.firestore._databaseId);return new Rt(this.firestore,null,n)}}function mn(t){t=an(t,Vr);const e=an(t.firestore,Ci),n=xh(e),r=new Hy(e);return gk(t._query),iF(n,t._query).then(i=>new wk(e,r,t,i))}function lu(t,e,n){t=an(t,Rt);const r=an(t.firestore,Ci),i=_k(t.converter,e);return qy(r,[dk(kh(r),"setDoc",t._key,i,t.converter!==null,n).toMutation(t._key,Mn.none())])}function vn(t,e,n,...r){t=an(t,Rt);const i=an(t.firestore,Ci),s=kh(i);let o;return o=typeof(e=pe(e))=="string"||e instanceof Ch?pF(s,"updateDoc",t._key,e,n,r):fF(s,"updateDoc",t._key,e),qy(i,[o.toMutation(t._key,Mn.exists(!0))])}function Id(t,e){const n=an(t.firestore,Ci),r=Le(t),i=_k(t.converter,e);return qy(n,[dk(kh(t.firestore),"addDoc",r._key,i,t.converter!==null,{}).toMutation(r._key,Mn.exists(!1))]).then(()=>r)}function Bt(t,...e){var n,r,i;t=pe(t);let s={includeMetadataChanges:!1,source:"default"},o=0;typeof e[o]!="object"||h0(e[o])||(s=e[o],o++);const a={includeMetadataChanges:s.includeMetadataChanges,source:s.source};if(h0(e[o])){const f=e[o];e[o]=(n=f.next)===null||n===void 0?void 0:n.bind(f),e[o+1]=(r=f.error)===null||r===void 0?void 0:r.bind(f),e[o+2]=(i=f.complete)===null||i===void 0?void 0:i.bind(f)}let l,c,h;if(t instanceof Rt)c=an(t.firestore,Ci),h=ph(t._key.path),l={next:f=>{e[o]&&e[o](Ek(c,t,f))},error:e[o+1],complete:e[o+2]};else{const f=an(t,Vr);c=an(f.firestore,Ci),h=f._query;const m=new Hy(c);l={next:y=>{e[o]&&e[o](new wk(c,m,f,y))},error:e[o+1],complete:e[o+2]},gk(t._query)}return function(m,y,T,A){const b=new Ny(A),C=new by(y,b,T);return m.asyncQueue.enqueueAndForget(async()=>ky(await Td(m),C)),()=>{b.Za(),m.asyncQueue.enqueueAndForget(async()=>Ay(await Td(m),C))}}(xh(c),h,a,l)}function qy(t,e){return function(r,i){const s=new Ir;return r.asyncQueue.enqueueAndForget(async()=>qj(await nF(r),i,s)),s.promise}(xh(t),e)}function Ek(t,e,n){const r=n.docs.get(e._key),i=new Hy(t);return new vk(t,i,e._key,r,new Ma(n.hasPendingWrites,n.fromCache),e.converter)}function Wt(){return new Ly("serverTimestamp")}function wF(t){return new jy("increment",t)}(function(e,n=!0){(function(i){Bo=i})(Cs),Fn(new Tn("firestore",(r,{instanceIdentifier:i,options:s})=>{const o=r.getProvider("app").getImmediate(),a=new Ci(new C2(r.getProvider("auth-internal")),new b2(r.getProvider("app-check-internal")),function(c,h){if(!Object.prototype.hasOwnProperty.apply(c.options,["projectId"]))throw new H(F.INVALID_ARGUMENT,'"projectId" not provided in firebase.initializeApp.');return new xl(c.options.projectId,h)}(o,i),o);return s=Object.assign({useFetchStreams:n},s),a._setSettings(s),a},"PUBLIC").setMultipleInstances(!0)),Xt(RE,"4.7.3",e),Xt(RE,"4.7.3","esm2017")})();var EF="firebase",TF="10.14.1";/**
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
 */Xt(EF,TF,"app");var m0={};const g0="@firebase/database",y0="1.0.8";/**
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
 */let Tk="";function SF(t){Tk=t}/**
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
 */class IF{constructor(e){this.domStorage_=e,this.prefix_="firebase:"}set(e,n){n==null?this.domStorage_.removeItem(this.prefixedName_(e)):this.domStorage_.setItem(this.prefixedName_(e),lt(n))}get(e){const n=this.domStorage_.getItem(this.prefixedName_(e));return n==null?null:wl(n)}remove(e){this.domStorage_.removeItem(this.prefixedName_(e))}prefixedName_(e){return this.prefix_+e}toString(){return this.domStorage_.toString()}}/**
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
 */class xF{constructor(){this.cache_={},this.isInMemoryStorage=!0}set(e,n){n==null?delete this.cache_[e]:this.cache_[e]=n}get(e){return rr(this.cache_,e)?this.cache_[e]:null}remove(e){delete this.cache_[e]}}/**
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
 */const Sk=function(t){try{if(typeof window<"u"&&typeof window[t]<"u"){const e=window[t];return e.setItem("firebase:sentinel","cache"),e.removeItem("firebase:sentinel"),new IF(e)}}catch{}return new xF},Xi=Sk("localStorage"),CF=Sk("sessionStorage");/**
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
 */const po=new ah("@firebase/database"),kF=function(){let t=1;return function(){return t++}}(),Ik=function(t){const e=JN(t),n=new KN;n.update(e);const r=n.digest();return Kg.encodeByteArray(r)},uu=function(...t){let e="";for(let n=0;n<t.length;n++){const r=t[n];Array.isArray(r)||r&&typeof r=="object"&&typeof r.length=="number"?e+=uu.apply(null,r):typeof r=="object"?e+=lt(r):e+=r,e+=" "}return e};let Ya=null,_0=!0;const AF=function(t,e){B(!0,"Can't turn on custom loggers persistently."),po.logLevel=ae.VERBOSE,Ya=po.log.bind(po)},At=function(...t){if(_0===!0&&(_0=!1,Ya===null&&CF.get("logging_enabled")===!0&&AF()),Ya){const e=uu.apply(null,t);Ya(e)}},cu=function(t){return function(...e){At(t,...e)}},Vm=function(...t){const e="FIREBASE INTERNAL ERROR: "+uu(...t);po.error(e)},Or=function(...t){const e=`FIREBASE FATAL ERROR: ${uu(...t)}`;throw po.error(e),new Error(e)},Jt=function(...t){const e="FIREBASE WARNING: "+uu(...t);po.warn(e)},RF=function(){typeof window<"u"&&window.location&&window.location.protocol&&window.location.protocol.indexOf("https:")!==-1&&Jt("Insecure Firebase access from a secure page. Please use https in calls to new Firebase().")},Gy=function(t){return typeof t=="number"&&(t!==t||t===Number.POSITIVE_INFINITY||t===Number.NEGATIVE_INFINITY)},bF=function(t){if(document.readyState==="complete")t();else{let e=!1;const n=function(){if(!document.body){setTimeout(n,Math.floor(10));return}e||(e=!0,t())};document.addEventListener?(document.addEventListener("DOMContentLoaded",n,!1),window.addEventListener("load",n,!1)):document.attachEvent&&(document.attachEvent("onreadystatechange",()=>{document.readyState==="complete"&&n()}),window.attachEvent("onload",n))}},gs="[MIN_NAME]",ki="[MAX_NAME]",Ho=function(t,e){if(t===e)return 0;if(t===gs||e===ki)return-1;if(e===gs||t===ki)return 1;{const n=v0(t),r=v0(e);return n!==null?r!==null?n-r===0?t.length-e.length:n-r:-1:r!==null?1:t<e?-1:1}},PF=function(t,e){return t===e?0:t<e?-1:1},ya=function(t,e){if(e&&t in e)return e[t];throw new Error("Missing required key ("+t+") in object: "+lt(e))},Ky=function(t){if(typeof t!="object"||t===null)return lt(t);const e=[];for(const r in t)e.push(r);e.sort();let n="{";for(let r=0;r<e.length;r++)r!==0&&(n+=","),n+=lt(e[r]),n+=":",n+=Ky(t[e[r]]);return n+="}",n},xk=function(t,e){const n=t.length;if(n<=e)return[t];const r=[];for(let i=0;i<n;i+=e)i+e>n?r.push(t.substring(i,n)):r.push(t.substring(i,i+e));return r};function Zt(t,e){for(const n in t)t.hasOwnProperty(n)&&e(n,t[n])}const Ck=function(t){B(!Gy(t),"Invalid JSON number");const e=11,n=52,r=(1<<e-1)-1;let i,s,o,a,l;t===0?(s=0,o=0,i=1/t===-1/0?1:0):(i=t<0,t=Math.abs(t),t>=Math.pow(2,1-r)?(a=Math.min(Math.floor(Math.log(t)/Math.LN2),r),s=a+r,o=Math.round(t*Math.pow(2,n-a)-Math.pow(2,n))):(s=0,o=Math.round(t/Math.pow(2,1-r-n))));const c=[];for(l=n;l;l-=1)c.push(o%2?1:0),o=Math.floor(o/2);for(l=e;l;l-=1)c.push(s%2?1:0),s=Math.floor(s/2);c.push(i?1:0),c.reverse();const h=c.join("");let f="";for(l=0;l<64;l+=8){let m=parseInt(h.substr(l,8),2).toString(16);m.length===1&&(m="0"+m),f=f+m}return f.toLowerCase()},NF=function(){return!!(typeof window=="object"&&window.chrome&&window.chrome.extension&&!/^chrome/.test(window.location.href))},DF=function(){return typeof Windows=="object"&&typeof Windows.UI=="object"};function OF(t,e){let n="Unknown Error";t==="too_big"?n="The data requested exceeds the maximum size that can be accessed with a single request.":t==="permission_denied"?n="Client doesn't have permission to access the desired data.":t==="unavailable"&&(n="The service is unavailable");const r=new Error(t+" at "+e._path.toString()+": "+n);return r.code=t.toUpperCase(),r}const MF=new RegExp("^-?(0*)\\d{1,10}$"),LF=-2147483648,jF=2147483647,v0=function(t){if(MF.test(t)){const e=Number(t);if(e>=LF&&e<=jF)return e}return null},qo=function(t){try{t()}catch(e){setTimeout(()=>{const n=e.stack||"";throw Jt("Exception was thrown by user callback.",n),e},Math.floor(0))}},FF=function(){return(typeof window=="object"&&window.navigator&&window.navigator.userAgent||"").search(/googlebot|google webmaster tools|bingbot|yahoo! slurp|baiduspider|yandexbot|duckduckbot/i)>=0},Xa=function(t,e){const n=setTimeout(t,e);return typeof n=="number"&&typeof Deno<"u"&&Deno.unrefTimer?Deno.unrefTimer(n):typeof n=="object"&&n.unref&&n.unref(),n};/**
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
 */class VF{constructor(e,n){this.appName_=e,this.appCheckProvider=n,this.appCheck=n==null?void 0:n.getImmediate({optional:!0}),this.appCheck||n==null||n.get().then(r=>this.appCheck=r)}getToken(e){return this.appCheck?this.appCheck.getToken(e):new Promise((n,r)=>{setTimeout(()=>{this.appCheck?this.getToken(e).then(n,r):n(null)},0)})}addTokenChangeListener(e){var n;(n=this.appCheckProvider)===null||n===void 0||n.get().then(r=>r.addTokenListener(e))}notifyForInvalidToken(){Jt(`Provided AppCheck credentials for the app named "${this.appName_}" are invalid. This usually indicates your app was not initialized correctly.`)}}/**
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
 */class UF{constructor(e,n,r){this.appName_=e,this.firebaseOptions_=n,this.authProvider_=r,this.auth_=null,this.auth_=r.getImmediate({optional:!0}),this.auth_||r.onInit(i=>this.auth_=i)}getToken(e){return this.auth_?this.auth_.getToken(e).catch(n=>n&&n.code==="auth/token-not-initialized"?(At("Got auth/token-not-initialized error.  Treating as null token."),null):Promise.reject(n)):new Promise((n,r)=>{setTimeout(()=>{this.auth_?this.getToken(e).then(n,r):n(null)},0)})}addTokenChangeListener(e){this.auth_?this.auth_.addAuthTokenListener(e):this.authProvider_.get().then(n=>n.addAuthTokenListener(e))}removeTokenChangeListener(e){this.authProvider_.get().then(n=>n.removeAuthTokenListener(e))}notifyForInvalidToken(){let e='Provided authentication credentials for the app named "'+this.appName_+'" are invalid. This usually indicates your app was not initialized correctly. ';"credential"in this.firebaseOptions_?e+='Make sure the "credential" property provided to initializeApp() is authorized to access the specified "databaseURL" and is from the correct project.':"serviceAccount"in this.firebaseOptions_?e+='Make sure the "serviceAccount" property provided to initializeApp() is authorized to access the specified "databaseURL" and is from the correct project.':e+='Make sure the "apiKey" and "databaseURL" properties provided to initializeApp() match the values provided for your app at https://console.firebase.google.com/.',Jt(e)}}class Dc{constructor(e){this.accessToken=e}getToken(e){return Promise.resolve({accessToken:this.accessToken})}addTokenChangeListener(e){e(this.accessToken)}removeTokenChangeListener(e){}notifyForInvalidToken(){}}Dc.OWNER="owner";/**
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
 */const Qy="5",kk="v",Ak="s",Rk="r",bk="f",Pk=/(console\.firebase|firebase-console-\w+\.corp|firebase\.corp)\.google\.com/,Nk="ls",Dk="p",Um="ac",Ok="websocket",Mk="long_polling";/**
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
 */class Lk{constructor(e,n,r,i,s=!1,o="",a=!1,l=!1){this.secure=n,this.namespace=r,this.webSocketOnly=i,this.nodeAdmin=s,this.persistenceKey=o,this.includeNamespaceInQueryParams=a,this.isUsingEmulator=l,this._host=e.toLowerCase(),this._domain=this._host.substr(this._host.indexOf(".")+1),this.internalHost=Xi.get("host:"+e)||this._host}isCacheableHost(){return this.internalHost.substr(0,2)==="s-"}isCustomHost(){return this._domain!=="firebaseio.com"&&this._domain!=="firebaseio-demo.com"}get host(){return this._host}set host(e){e!==this.internalHost&&(this.internalHost=e,this.isCacheableHost()&&Xi.set("host:"+this._host,this.internalHost))}toString(){let e=this.toURLString();return this.persistenceKey&&(e+="<"+this.persistenceKey+">"),e}toURLString(){const e=this.secure?"https://":"http://",n=this.includeNamespaceInQueryParams?`?ns=${this.namespace}`:"";return`${e}${this.host}/${n}`}}function BF(t){return t.host!==t.internalHost||t.isCustomHost()||t.includeNamespaceInQueryParams}function jk(t,e,n){B(typeof e=="string","typeof type must == string"),B(typeof n=="object","typeof params must == object");let r;if(e===Ok)r=(t.secure?"wss://":"ws://")+t.internalHost+"/.ws?";else if(e===Mk)r=(t.secure?"https://":"http://")+t.internalHost+"/.lp?";else throw new Error("Unknown connection type: "+e);BF(t)&&(n.ns=t.namespace);const i=[];return Zt(n,(s,o)=>{i.push(s+"="+o)}),r+i.join("&")}/**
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
 */class zF{constructor(){this.counters_={}}incrementCounter(e,n=1){rr(this.counters_,e)||(this.counters_[e]=0),this.counters_[e]+=n}get(){return bN(this.counters_)}}/**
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
 */const ep={},tp={};function Yy(t){const e=t.toString();return ep[e]||(ep[e]=new zF),ep[e]}function WF(t,e){const n=t.toString();return tp[n]||(tp[n]=e()),tp[n]}/**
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
 */class $F{constructor(e){this.onMessage_=e,this.pendingResponses=[],this.currentResponseNum=0,this.closeAfterResponse=-1,this.onClose=null}closeAfter(e,n){this.closeAfterResponse=e,this.onClose=n,this.closeAfterResponse<this.currentResponseNum&&(this.onClose(),this.onClose=null)}handleResponse(e,n){for(this.pendingResponses[e]=n;this.pendingResponses[this.currentResponseNum];){const r=this.pendingResponses[this.currentResponseNum];delete this.pendingResponses[this.currentResponseNum];for(let i=0;i<r.length;++i)r[i]&&qo(()=>{this.onMessage_(r[i])});if(this.currentResponseNum===this.closeAfterResponse){this.onClose&&(this.onClose(),this.onClose=null);break}this.currentResponseNum++}}}/**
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
 */const w0="start",HF="close",qF="pLPCommand",GF="pRTLPCB",Fk="id",Vk="pw",Uk="ser",KF="cb",QF="seg",YF="ts",XF="d",JF="dframe",Bk=1870,zk=30,ZF=Bk-zk,eV=25e3,tV=3e4;class no{constructor(e,n,r,i,s,o,a){this.connId=e,this.repoInfo=n,this.applicationId=r,this.appCheckToken=i,this.authToken=s,this.transportSessionId=o,this.lastSessionId=a,this.bytesSent=0,this.bytesReceived=0,this.everConnected_=!1,this.log_=cu(e),this.stats_=Yy(n),this.urlFn=l=>(this.appCheckToken&&(l[Um]=this.appCheckToken),jk(n,Mk,l))}open(e,n){this.curSegmentNum=0,this.onDisconnect_=n,this.myPacketOrderer=new $F(e),this.isClosed_=!1,this.connectTimeoutTimer_=setTimeout(()=>{this.log_("Timed out trying to connect."),this.onClosed_(),this.connectTimeoutTimer_=null},Math.floor(tV)),bF(()=>{if(this.isClosed_)return;this.scriptTagHolder=new Xy((...s)=>{const[o,a,l,c,h]=s;if(this.incrementIncomingBytes_(s),!!this.scriptTagHolder)if(this.connectTimeoutTimer_&&(clearTimeout(this.connectTimeoutTimer_),this.connectTimeoutTimer_=null),this.everConnected_=!0,o===w0)this.id=a,this.password=l;else if(o===HF)a?(this.scriptTagHolder.sendNewPolls=!1,this.myPacketOrderer.closeAfter(a,()=>{this.onClosed_()})):this.onClosed_();else throw new Error("Unrecognized command received: "+o)},(...s)=>{const[o,a]=s;this.incrementIncomingBytes_(s),this.myPacketOrderer.handleResponse(o,a)},()=>{this.onClosed_()},this.urlFn);const r={};r[w0]="t",r[Uk]=Math.floor(Math.random()*1e8),this.scriptTagHolder.uniqueCallbackIdentifier&&(r[KF]=this.scriptTagHolder.uniqueCallbackIdentifier),r[kk]=Qy,this.transportSessionId&&(r[Ak]=this.transportSessionId),this.lastSessionId&&(r[Nk]=this.lastSessionId),this.applicationId&&(r[Dk]=this.applicationId),this.appCheckToken&&(r[Um]=this.appCheckToken),typeof location<"u"&&location.hostname&&Pk.test(location.hostname)&&(r[Rk]=bk);const i=this.urlFn(r);this.log_("Connecting via long-poll to "+i),this.scriptTagHolder.addTag(i,()=>{})})}start(){this.scriptTagHolder.startLongPoll(this.id,this.password),this.addDisconnectPingFrame(this.id,this.password)}static forceAllow(){no.forceAllow_=!0}static forceDisallow(){no.forceDisallow_=!0}static isAvailable(){return no.forceAllow_?!0:!no.forceDisallow_&&typeof document<"u"&&document.createElement!=null&&!NF()&&!DF()}markConnectionHealthy(){}shutdown_(){this.isClosed_=!0,this.scriptTagHolder&&(this.scriptTagHolder.close(),this.scriptTagHolder=null),this.myDisconnFrame&&(document.body.removeChild(this.myDisconnFrame),this.myDisconnFrame=null),this.connectTimeoutTimer_&&(clearTimeout(this.connectTimeoutTimer_),this.connectTimeoutTimer_=null)}onClosed_(){this.isClosed_||(this.log_("Longpoll is closing itself"),this.shutdown_(),this.onDisconnect_&&(this.onDisconnect_(this.everConnected_),this.onDisconnect_=null))}close(){this.isClosed_||(this.log_("Longpoll is being closed."),this.shutdown_())}send(e){const n=lt(e);this.bytesSent+=n.length,this.stats_.incrementCounter("bytes_sent",n.length);const r=nx(n),i=xk(r,ZF);for(let s=0;s<i.length;s++)this.scriptTagHolder.enqueueSegment(this.curSegmentNum,i.length,i[s]),this.curSegmentNum++}addDisconnectPingFrame(e,n){this.myDisconnFrame=document.createElement("iframe");const r={};r[JF]="t",r[Fk]=e,r[Vk]=n,this.myDisconnFrame.src=this.urlFn(r),this.myDisconnFrame.style.display="none",document.body.appendChild(this.myDisconnFrame)}incrementIncomingBytes_(e){const n=lt(e).length;this.bytesReceived+=n,this.stats_.incrementCounter("bytes_received",n)}}class Xy{constructor(e,n,r,i){this.onDisconnect=r,this.urlFn=i,this.outstandingRequests=new Set,this.pendingSegs=[],this.currentSerial=Math.floor(Math.random()*1e8),this.sendNewPolls=!0;{this.uniqueCallbackIdentifier=kF(),window[qF+this.uniqueCallbackIdentifier]=e,window[GF+this.uniqueCallbackIdentifier]=n,this.myIFrame=Xy.createIFrame_();let s="";this.myIFrame.src&&this.myIFrame.src.substr(0,11)==="javascript:"&&(s='<script>document.domain="'+document.domain+'";<\/script>');const o="<html><body>"+s+"</body></html>";try{this.myIFrame.doc.open(),this.myIFrame.doc.write(o),this.myIFrame.doc.close()}catch(a){At("frame writing exception"),a.stack&&At(a.stack),At(a)}}}static createIFrame_(){const e=document.createElement("iframe");if(e.style.display="none",document.body){document.body.appendChild(e);try{e.contentWindow.document||At("No IE domain setting required")}catch{const r=document.domain;e.src="javascript:void((function(){document.open();document.domain='"+r+"';document.close();})())"}}else throw"Document body has not initialized. Wait to initialize Firebase until after the document is ready.";return e.contentDocument?e.doc=e.contentDocument:e.contentWindow?e.doc=e.contentWindow.document:e.document&&(e.doc=e.document),e}close(){this.alive=!1,this.myIFrame&&(this.myIFrame.doc.body.textContent="",setTimeout(()=>{this.myIFrame!==null&&(document.body.removeChild(this.myIFrame),this.myIFrame=null)},Math.floor(0)));const e=this.onDisconnect;e&&(this.onDisconnect=null,e())}startLongPoll(e,n){for(this.myID=e,this.myPW=n,this.alive=!0;this.newRequest_(););}newRequest_(){if(this.alive&&this.sendNewPolls&&this.outstandingRequests.size<(this.pendingSegs.length>0?2:1)){this.currentSerial++;const e={};e[Fk]=this.myID,e[Vk]=this.myPW,e[Uk]=this.currentSerial;let n=this.urlFn(e),r="",i=0;for(;this.pendingSegs.length>0&&this.pendingSegs[0].d.length+zk+r.length<=Bk;){const o=this.pendingSegs.shift();r=r+"&"+QF+i+"="+o.seg+"&"+YF+i+"="+o.ts+"&"+XF+i+"="+o.d,i++}return n=n+r,this.addLongPollTag_(n,this.currentSerial),!0}else return!1}enqueueSegment(e,n,r){this.pendingSegs.push({seg:e,ts:n,d:r}),this.alive&&this.newRequest_()}addLongPollTag_(e,n){this.outstandingRequests.add(n);const r=()=>{this.outstandingRequests.delete(n),this.newRequest_()},i=setTimeout(r,Math.floor(eV)),s=()=>{clearTimeout(i),r()};this.addTag(e,s)}addTag(e,n){setTimeout(()=>{try{if(!this.sendNewPolls)return;const r=this.myIFrame.doc.createElement("script");r.type="text/javascript",r.async=!0,r.src=e,r.onload=r.onreadystatechange=function(){const i=r.readyState;(!i||i==="loaded"||i==="complete")&&(r.onload=r.onreadystatechange=null,r.parentNode&&r.parentNode.removeChild(r),n())},r.onerror=()=>{At("Long-poll script failed to load: "+e),this.sendNewPolls=!1,this.close()},this.myIFrame.doc.body.appendChild(r)}catch{}},Math.floor(1))}}/**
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
 */const nV=16384,rV=45e3;let xd=null;typeof MozWebSocket<"u"?xd=MozWebSocket:typeof WebSocket<"u"&&(xd=WebSocket);class bn{constructor(e,n,r,i,s,o,a){this.connId=e,this.applicationId=r,this.appCheckToken=i,this.authToken=s,this.keepaliveTimer=null,this.frames=null,this.totalFrames=0,this.bytesSent=0,this.bytesReceived=0,this.log_=cu(this.connId),this.stats_=Yy(n),this.connURL=bn.connectionURL_(n,o,a,i,r),this.nodeAdmin=n.nodeAdmin}static connectionURL_(e,n,r,i,s){const o={};return o[kk]=Qy,typeof location<"u"&&location.hostname&&Pk.test(location.hostname)&&(o[Rk]=bk),n&&(o[Ak]=n),r&&(o[Nk]=r),i&&(o[Um]=i),s&&(o[Dk]=s),jk(e,Ok,o)}open(e,n){this.onDisconnect=n,this.onMessage=e,this.log_("Websocket connecting to "+this.connURL),this.everConnected_=!1,Xi.set("previous_websocket_failure",!0);try{let r;UN(),this.mySock=new xd(this.connURL,[],r)}catch(r){this.log_("Error instantiating WebSocket.");const i=r.message||r.data;i&&this.log_(i),this.onClosed_();return}this.mySock.onopen=()=>{this.log_("Websocket connected."),this.everConnected_=!0},this.mySock.onclose=()=>{this.log_("Websocket connection was disconnected."),this.mySock=null,this.onClosed_()},this.mySock.onmessage=r=>{this.handleIncomingFrame(r)},this.mySock.onerror=r=>{this.log_("WebSocket error.  Closing connection.");const i=r.message||r.data;i&&this.log_(i),this.onClosed_()}}start(){}static forceDisallow(){bn.forceDisallow_=!0}static isAvailable(){let e=!1;if(typeof navigator<"u"&&navigator.userAgent){const n=/Android ([0-9]{0,}\.[0-9]{0,})/,r=navigator.userAgent.match(n);r&&r.length>1&&parseFloat(r[1])<4.4&&(e=!0)}return!e&&xd!==null&&!bn.forceDisallow_}static previouslyFailed(){return Xi.isInMemoryStorage||Xi.get("previous_websocket_failure")===!0}markConnectionHealthy(){Xi.remove("previous_websocket_failure")}appendFrame_(e){if(this.frames.push(e),this.frames.length===this.totalFrames){const n=this.frames.join("");this.frames=null;const r=wl(n);this.onMessage(r)}}handleNewFrameCount_(e){this.totalFrames=e,this.frames=[]}extractFrameCount_(e){if(B(this.frames===null,"We already have a frame buffer"),e.length<=6){const n=Number(e);if(!isNaN(n))return this.handleNewFrameCount_(n),null}return this.handleNewFrameCount_(1),e}handleIncomingFrame(e){if(this.mySock===null)return;const n=e.data;if(this.bytesReceived+=n.length,this.stats_.incrementCounter("bytes_received",n.length),this.resetKeepAlive(),this.frames!==null)this.appendFrame_(n);else{const r=this.extractFrameCount_(n);r!==null&&this.appendFrame_(r)}}send(e){this.resetKeepAlive();const n=lt(e);this.bytesSent+=n.length,this.stats_.incrementCounter("bytes_sent",n.length);const r=xk(n,nV);r.length>1&&this.sendString_(String(r.length));for(let i=0;i<r.length;i++)this.sendString_(r[i])}shutdown_(){this.isClosed_=!0,this.keepaliveTimer&&(clearInterval(this.keepaliveTimer),this.keepaliveTimer=null),this.mySock&&(this.mySock.close(),this.mySock=null)}onClosed_(){this.isClosed_||(this.log_("WebSocket is closing itself"),this.shutdown_(),this.onDisconnect&&(this.onDisconnect(this.everConnected_),this.onDisconnect=null))}close(){this.isClosed_||(this.log_("WebSocket is being closed"),this.shutdown_())}resetKeepAlive(){clearInterval(this.keepaliveTimer),this.keepaliveTimer=setInterval(()=>{this.mySock&&this.sendString_("0"),this.resetKeepAlive()},Math.floor(rV))}sendString_(e){try{this.mySock.send(e)}catch(n){this.log_("Exception thrown from WebSocket.send():",n.message||n.data,"Closing connection."),setTimeout(this.onClosed_.bind(this),0)}}}bn.responsesRequiredToBeHealthy=2;bn.healthyTimeout=3e4;/**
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
 */class Dl{constructor(e){this.initTransports_(e)}static get ALL_TRANSPORTS(){return[no,bn]}static get IS_TRANSPORT_INITIALIZED(){return this.globalTransportInitialized_}initTransports_(e){const n=bn&&bn.isAvailable();let r=n&&!bn.previouslyFailed();if(e.webSocketOnly&&(n||Jt("wss:// URL used, but browser isn't known to support websockets.  Trying anyway."),r=!0),r)this.transports_=[bn];else{const i=this.transports_=[];for(const s of Dl.ALL_TRANSPORTS)s&&s.isAvailable()&&i.push(s);Dl.globalTransportInitialized_=!0}}initialTransport(){if(this.transports_.length>0)return this.transports_[0];throw new Error("No transports available")}upgradeTransport(){return this.transports_.length>1?this.transports_[1]:null}}Dl.globalTransportInitialized_=!1;/**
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
 */const iV=6e4,sV=5e3,oV=10*1024,aV=100*1024,np="t",E0="d",lV="s",T0="r",uV="e",S0="o",I0="a",x0="n",C0="p",cV="h";class dV{constructor(e,n,r,i,s,o,a,l,c,h){this.id=e,this.repoInfo_=n,this.applicationId_=r,this.appCheckToken_=i,this.authToken_=s,this.onMessage_=o,this.onReady_=a,this.onDisconnect_=l,this.onKill_=c,this.lastSessionId=h,this.connectionCount=0,this.pendingDataMessages=[],this.state_=0,this.log_=cu("c:"+this.id+":"),this.transportManager_=new Dl(n),this.log_("Connection created"),this.start_()}start_(){const e=this.transportManager_.initialTransport();this.conn_=new e(this.nextTransportId_(),this.repoInfo_,this.applicationId_,this.appCheckToken_,this.authToken_,null,this.lastSessionId),this.primaryResponsesRequired_=e.responsesRequiredToBeHealthy||0;const n=this.connReceiver_(this.conn_),r=this.disconnReceiver_(this.conn_);this.tx_=this.conn_,this.rx_=this.conn_,this.secondaryConn_=null,this.isHealthy_=!1,setTimeout(()=>{this.conn_&&this.conn_.open(n,r)},Math.floor(0));const i=e.healthyTimeout||0;i>0&&(this.healthyTimeout_=Xa(()=>{this.healthyTimeout_=null,this.isHealthy_||(this.conn_&&this.conn_.bytesReceived>aV?(this.log_("Connection exceeded healthy timeout but has received "+this.conn_.bytesReceived+" bytes.  Marking connection healthy."),this.isHealthy_=!0,this.conn_.markConnectionHealthy()):this.conn_&&this.conn_.bytesSent>oV?this.log_("Connection exceeded healthy timeout but has sent "+this.conn_.bytesSent+" bytes.  Leaving connection alive."):(this.log_("Closing unhealthy connection after timeout."),this.close()))},Math.floor(i)))}nextTransportId_(){return"c:"+this.id+":"+this.connectionCount++}disconnReceiver_(e){return n=>{e===this.conn_?this.onConnectionLost_(n):e===this.secondaryConn_?(this.log_("Secondary connection lost."),this.onSecondaryConnectionLost_()):this.log_("closing an old connection")}}connReceiver_(e){return n=>{this.state_!==2&&(e===this.rx_?this.onPrimaryMessageReceived_(n):e===this.secondaryConn_?this.onSecondaryMessageReceived_(n):this.log_("message on old connection"))}}sendRequest(e){const n={t:"d",d:e};this.sendData_(n)}tryCleanupConnection(){this.tx_===this.secondaryConn_&&this.rx_===this.secondaryConn_&&(this.log_("cleaning up and promoting a connection: "+this.secondaryConn_.connId),this.conn_=this.secondaryConn_,this.secondaryConn_=null)}onSecondaryControl_(e){if(np in e){const n=e[np];n===I0?this.upgradeIfSecondaryHealthy_():n===T0?(this.log_("Got a reset on secondary, closing it"),this.secondaryConn_.close(),(this.tx_===this.secondaryConn_||this.rx_===this.secondaryConn_)&&this.close()):n===S0&&(this.log_("got pong on secondary."),this.secondaryResponsesRequired_--,this.upgradeIfSecondaryHealthy_())}}onSecondaryMessageReceived_(e){const n=ya("t",e),r=ya("d",e);if(n==="c")this.onSecondaryControl_(r);else if(n==="d")this.pendingDataMessages.push(r);else throw new Error("Unknown protocol layer: "+n)}upgradeIfSecondaryHealthy_(){this.secondaryResponsesRequired_<=0?(this.log_("Secondary connection is healthy."),this.isHealthy_=!0,this.secondaryConn_.markConnectionHealthy(),this.proceedWithUpgrade_()):(this.log_("sending ping on secondary."),this.secondaryConn_.send({t:"c",d:{t:C0,d:{}}}))}proceedWithUpgrade_(){this.secondaryConn_.start(),this.log_("sending client ack on secondary"),this.secondaryConn_.send({t:"c",d:{t:I0,d:{}}}),this.log_("Ending transmission on primary"),this.conn_.send({t:"c",d:{t:x0,d:{}}}),this.tx_=this.secondaryConn_,this.tryCleanupConnection()}onPrimaryMessageReceived_(e){const n=ya("t",e),r=ya("d",e);n==="c"?this.onControl_(r):n==="d"&&this.onDataMessage_(r)}onDataMessage_(e){this.onPrimaryResponse_(),this.onMessage_(e)}onPrimaryResponse_(){this.isHealthy_||(this.primaryResponsesRequired_--,this.primaryResponsesRequired_<=0&&(this.log_("Primary connection is healthy."),this.isHealthy_=!0,this.conn_.markConnectionHealthy()))}onControl_(e){const n=ya(np,e);if(E0 in e){const r=e[E0];if(n===cV){const i=Object.assign({},r);this.repoInfo_.isUsingEmulator&&(i.h=this.repoInfo_.host),this.onHandshake_(i)}else if(n===x0){this.log_("recvd end transmission on primary"),this.rx_=this.secondaryConn_;for(let i=0;i<this.pendingDataMessages.length;++i)this.onDataMessage_(this.pendingDataMessages[i]);this.pendingDataMessages=[],this.tryCleanupConnection()}else n===lV?this.onConnectionShutdown_(r):n===T0?this.onReset_(r):n===uV?Vm("Server Error: "+r):n===S0?(this.log_("got pong on primary."),this.onPrimaryResponse_(),this.sendPingOnPrimaryIfNecessary_()):Vm("Unknown control packet command: "+n)}}onHandshake_(e){const n=e.ts,r=e.v,i=e.h;this.sessionId=e.s,this.repoInfo_.host=i,this.state_===0&&(this.conn_.start(),this.onConnectionEstablished_(this.conn_,n),Qy!==r&&Jt("Protocol version mismatch detected"),this.tryStartUpgrade_())}tryStartUpgrade_(){const e=this.transportManager_.upgradeTransport();e&&this.startUpgrade_(e)}startUpgrade_(e){this.secondaryConn_=new e(this.nextTransportId_(),this.repoInfo_,this.applicationId_,this.appCheckToken_,this.authToken_,this.sessionId),this.secondaryResponsesRequired_=e.responsesRequiredToBeHealthy||0;const n=this.connReceiver_(this.secondaryConn_),r=this.disconnReceiver_(this.secondaryConn_);this.secondaryConn_.open(n,r),Xa(()=>{this.secondaryConn_&&(this.log_("Timed out trying to upgrade."),this.secondaryConn_.close())},Math.floor(iV))}onReset_(e){this.log_("Reset packet received.  New host: "+e),this.repoInfo_.host=e,this.state_===1?this.close():(this.closeConnections_(),this.start_())}onConnectionEstablished_(e,n){this.log_("Realtime connection established."),this.conn_=e,this.state_=1,this.onReady_&&(this.onReady_(n,this.sessionId),this.onReady_=null),this.primaryResponsesRequired_===0?(this.log_("Primary connection is healthy."),this.isHealthy_=!0):Xa(()=>{this.sendPingOnPrimaryIfNecessary_()},Math.floor(sV))}sendPingOnPrimaryIfNecessary_(){!this.isHealthy_&&this.state_===1&&(this.log_("sending ping on primary."),this.sendData_({t:"c",d:{t:C0,d:{}}}))}onSecondaryConnectionLost_(){const e=this.secondaryConn_;this.secondaryConn_=null,(this.tx_===e||this.rx_===e)&&this.close()}onConnectionLost_(e){this.conn_=null,!e&&this.state_===0?(this.log_("Realtime connection failed."),this.repoInfo_.isCacheableHost()&&(Xi.remove("host:"+this.repoInfo_.host),this.repoInfo_.internalHost=this.repoInfo_.host)):this.state_===1&&this.log_("Realtime connection lost."),this.close()}onConnectionShutdown_(e){this.log_("Connection shutdown command received. Shutting down..."),this.onKill_&&(this.onKill_(e),this.onKill_=null),this.onDisconnect_=null,this.close()}sendData_(e){if(this.state_!==1)throw"Connection is not connected";this.tx_.send(e)}close(){this.state_!==2&&(this.log_("Closing realtime connection."),this.state_=2,this.closeConnections_(),this.onDisconnect_&&(this.onDisconnect_(),this.onDisconnect_=null))}closeConnections_(){this.log_("Shutting down all connections"),this.conn_&&(this.conn_.close(),this.conn_=null),this.secondaryConn_&&(this.secondaryConn_.close(),this.secondaryConn_=null),this.healthyTimeout_&&(clearTimeout(this.healthyTimeout_),this.healthyTimeout_=null)}}/**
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
 */class Wk{put(e,n,r,i){}merge(e,n,r,i){}refreshAuthToken(e){}refreshAppCheckToken(e){}onDisconnectPut(e,n,r){}onDisconnectMerge(e,n,r){}onDisconnectCancel(e,n){}reportStats(e){}}/**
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
 */class $k{constructor(e){this.allowedEvents_=e,this.listeners_={},B(Array.isArray(e)&&e.length>0,"Requires a non-empty array")}trigger(e,...n){if(Array.isArray(this.listeners_[e])){const r=[...this.listeners_[e]];for(let i=0;i<r.length;i++)r[i].callback.apply(r[i].context,n)}}on(e,n,r){this.validateEventType_(e),this.listeners_[e]=this.listeners_[e]||[],this.listeners_[e].push({callback:n,context:r});const i=this.getInitialEvent(e);i&&n.apply(r,i)}off(e,n,r){this.validateEventType_(e);const i=this.listeners_[e]||[];for(let s=0;s<i.length;s++)if(i[s].callback===n&&(!r||r===i[s].context)){i.splice(s,1);return}}validateEventType_(e){B(this.allowedEvents_.find(n=>n===e),"Unknown event: "+e)}}/**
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
 */class Cd extends $k{constructor(){super(["online"]),this.online_=!0,typeof window<"u"&&typeof window.addEventListener<"u"&&!Qg()&&(window.addEventListener("online",()=>{this.online_||(this.online_=!0,this.trigger("online",!0))},!1),window.addEventListener("offline",()=>{this.online_&&(this.online_=!1,this.trigger("online",!1))},!1))}static getInstance(){return new Cd}getInitialEvent(e){return B(e==="online","Unknown event type: "+e),[this.online_]}currentlyOnline(){return this.online_}}/**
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
 */const k0=32,A0=768;class Ee{constructor(e,n){if(n===void 0){this.pieces_=e.split("/");let r=0;for(let i=0;i<this.pieces_.length;i++)this.pieces_[i].length>0&&(this.pieces_[r]=this.pieces_[i],r++);this.pieces_.length=r,this.pieceNum_=0}else this.pieces_=e,this.pieceNum_=n}toString(){let e="";for(let n=this.pieceNum_;n<this.pieces_.length;n++)this.pieces_[n]!==""&&(e+="/"+this.pieces_[n]);return e||"/"}}function fe(){return new Ee("")}function re(t){return t.pieceNum_>=t.pieces_.length?null:t.pieces_[t.pieceNum_]}function Ai(t){return t.pieces_.length-t.pieceNum_}function Se(t){let e=t.pieceNum_;return e<t.pieces_.length&&e++,new Ee(t.pieces_,e)}function Hk(t){return t.pieceNum_<t.pieces_.length?t.pieces_[t.pieces_.length-1]:null}function hV(t){let e="";for(let n=t.pieceNum_;n<t.pieces_.length;n++)t.pieces_[n]!==""&&(e+="/"+encodeURIComponent(String(t.pieces_[n])));return e||"/"}function qk(t,e=0){return t.pieces_.slice(t.pieceNum_+e)}function Gk(t){if(t.pieceNum_>=t.pieces_.length)return null;const e=[];for(let n=t.pieceNum_;n<t.pieces_.length-1;n++)e.push(t.pieces_[n]);return new Ee(e,0)}function Je(t,e){const n=[];for(let r=t.pieceNum_;r<t.pieces_.length;r++)n.push(t.pieces_[r]);if(e instanceof Ee)for(let r=e.pieceNum_;r<e.pieces_.length;r++)n.push(e.pieces_[r]);else{const r=e.split("/");for(let i=0;i<r.length;i++)r[i].length>0&&n.push(r[i])}return new Ee(n,0)}function ie(t){return t.pieceNum_>=t.pieces_.length}function qt(t,e){const n=re(t),r=re(e);if(n===null)return e;if(n===r)return qt(Se(t),Se(e));throw new Error("INTERNAL ERROR: innerPath ("+e+") is not within outerPath ("+t+")")}function Jy(t,e){if(Ai(t)!==Ai(e))return!1;for(let n=t.pieceNum_,r=e.pieceNum_;n<=t.pieces_.length;n++,r++)if(t.pieces_[n]!==e.pieces_[r])return!1;return!0}function Pn(t,e){let n=t.pieceNum_,r=e.pieceNum_;if(Ai(t)>Ai(e))return!1;for(;n<t.pieces_.length;){if(t.pieces_[n]!==e.pieces_[r])return!1;++n,++r}return!0}class fV{constructor(e,n){this.errorPrefix_=n,this.parts_=qk(e,0),this.byteLength_=Math.max(1,this.parts_.length);for(let r=0;r<this.parts_.length;r++)this.byteLength_+=oh(this.parts_[r]);Kk(this)}}function pV(t,e){t.parts_.length>0&&(t.byteLength_+=1),t.parts_.push(e),t.byteLength_+=oh(e),Kk(t)}function mV(t){const e=t.parts_.pop();t.byteLength_-=oh(e),t.parts_.length>0&&(t.byteLength_-=1)}function Kk(t){if(t.byteLength_>A0)throw new Error(t.errorPrefix_+"has a key path longer than "+A0+" bytes ("+t.byteLength_+").");if(t.parts_.length>k0)throw new Error(t.errorPrefix_+"path specified exceeds the maximum depth that can be written ("+k0+") or object contains a cycle "+Hi(t))}function Hi(t){return t.parts_.length===0?"":"in property '"+t.parts_.join(".")+"'"}/**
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
 */class Zy extends $k{constructor(){super(["visible"]);let e,n;typeof document<"u"&&typeof document.addEventListener<"u"&&(typeof document.hidden<"u"?(n="visibilitychange",e="hidden"):typeof document.mozHidden<"u"?(n="mozvisibilitychange",e="mozHidden"):typeof document.msHidden<"u"?(n="msvisibilitychange",e="msHidden"):typeof document.webkitHidden<"u"&&(n="webkitvisibilitychange",e="webkitHidden")),this.visible_=!0,n&&document.addEventListener(n,()=>{const r=!document[e];r!==this.visible_&&(this.visible_=r,this.trigger("visible",r))},!1)}static getInstance(){return new Zy}getInitialEvent(e){return B(e==="visible","Unknown event type: "+e),[this.visible_]}}/**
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
 */const _a=1e3,gV=60*5*1e3,R0=30*1e3,yV=1.3,_V=3e4,vV="server_kill",b0=3;class xr extends Wk{constructor(e,n,r,i,s,o,a,l){if(super(),this.repoInfo_=e,this.applicationId_=n,this.onDataUpdate_=r,this.onConnectStatus_=i,this.onServerInfoUpdate_=s,this.authTokenProvider_=o,this.appCheckTokenProvider_=a,this.authOverride_=l,this.id=xr.nextPersistentConnectionId_++,this.log_=cu("p:"+this.id+":"),this.interruptReasons_={},this.listens=new Map,this.outstandingPuts_=[],this.outstandingGets_=[],this.outstandingPutCount_=0,this.outstandingGetCount_=0,this.onDisconnectRequestQueue_=[],this.connected_=!1,this.reconnectDelay_=_a,this.maxReconnectDelay_=gV,this.securityDebugCallback_=null,this.lastSessionId=null,this.establishConnectionTimer_=null,this.visible_=!1,this.requestCBHash_={},this.requestNumber_=0,this.realtime_=null,this.authToken_=null,this.appCheckToken_=null,this.forceTokenRefresh_=!1,this.invalidAuthTokenCount_=0,this.invalidAppCheckTokenCount_=0,this.firstConnection_=!0,this.lastConnectionAttemptTime_=null,this.lastConnectionEstablishedTime_=null,l)throw new Error("Auth override specified in options, but not supported on non Node.js platforms");Zy.getInstance().on("visible",this.onVisible_,this),e.host.indexOf("fblocal")===-1&&Cd.getInstance().on("online",this.onOnline_,this)}sendRequest(e,n,r){const i=++this.requestNumber_,s={r:i,a:e,b:n};this.log_(lt(s)),B(this.connected_,"sendRequest call when we're not connected not allowed."),this.realtime_.sendRequest(s),r&&(this.requestCBHash_[i]=r)}get(e){this.initConnection_();const n=new sh,i={action:"g",request:{p:e._path.toString(),q:e._queryObject},onComplete:o=>{const a=o.d;o.s==="ok"?n.resolve(a):n.reject(a)}};this.outstandingGets_.push(i),this.outstandingGetCount_++;const s=this.outstandingGets_.length-1;return this.connected_&&this.sendGet_(s),n.promise}listen(e,n,r,i){this.initConnection_();const s=e._queryIdentifier,o=e._path.toString();this.log_("Listen called for "+o+" "+s),this.listens.has(o)||this.listens.set(o,new Map),B(e._queryParams.isDefault()||!e._queryParams.loadsAllData(),"listen() called for non-default but complete query"),B(!this.listens.get(o).has(s),"listen() called twice for same path/queryId.");const a={onComplete:i,hashFn:n,query:e,tag:r};this.listens.get(o).set(s,a),this.connected_&&this.sendListen_(a)}sendGet_(e){const n=this.outstandingGets_[e];this.sendRequest("g",n.request,r=>{delete this.outstandingGets_[e],this.outstandingGetCount_--,this.outstandingGetCount_===0&&(this.outstandingGets_=[]),n.onComplete&&n.onComplete(r)})}sendListen_(e){const n=e.query,r=n._path.toString(),i=n._queryIdentifier;this.log_("Listen on "+r+" for "+i);const s={p:r},o="q";e.tag&&(s.q=n._queryObject,s.t=e.tag),s.h=e.hashFn(),this.sendRequest(o,s,a=>{const l=a.d,c=a.s;xr.warnOnListenWarnings_(l,n),(this.listens.get(r)&&this.listens.get(r).get(i))===e&&(this.log_("listen response",a),c!=="ok"&&this.removeListen_(r,i),e.onComplete&&e.onComplete(c,l))})}static warnOnListenWarnings_(e,n){if(e&&typeof e=="object"&&rr(e,"w")){const r=So(e,"w");if(Array.isArray(r)&&~r.indexOf("no_index")){const i='".indexOn": "'+n._queryParams.getIndex().toString()+'"',s=n._path.toString();Jt(`Using an unspecified index. Your data will be downloaded and filtered on the client. Consider adding ${i} at ${s} to your security rules for better performance.`)}}}refreshAuthToken(e){this.authToken_=e,this.log_("Auth token refreshed"),this.authToken_?this.tryAuth():this.connected_&&this.sendRequest("unauth",{},()=>{}),this.reduceReconnectDelayIfAdminCredential_(e)}reduceReconnectDelayIfAdminCredential_(e){(e&&e.length===40||GN(e))&&(this.log_("Admin auth credential detected.  Reducing max reconnect time."),this.maxReconnectDelay_=R0)}refreshAppCheckToken(e){this.appCheckToken_=e,this.log_("App check token refreshed"),this.appCheckToken_?this.tryAppCheck():this.connected_&&this.sendRequest("unappeck",{},()=>{})}tryAuth(){if(this.connected_&&this.authToken_){const e=this.authToken_,n=qN(e)?"auth":"gauth",r={cred:e};this.authOverride_===null?r.noauth=!0:typeof this.authOverride_=="object"&&(r.authvar=this.authOverride_),this.sendRequest(n,r,i=>{const s=i.s,o=i.d||"error";this.authToken_===e&&(s==="ok"?this.invalidAuthTokenCount_=0:this.onAuthRevoked_(s,o))})}}tryAppCheck(){this.connected_&&this.appCheckToken_&&this.sendRequest("appcheck",{token:this.appCheckToken_},e=>{const n=e.s,r=e.d||"error";n==="ok"?this.invalidAppCheckTokenCount_=0:this.onAppCheckRevoked_(n,r)})}unlisten(e,n){const r=e._path.toString(),i=e._queryIdentifier;this.log_("Unlisten called for "+r+" "+i),B(e._queryParams.isDefault()||!e._queryParams.loadsAllData(),"unlisten() called for non-default but complete query"),this.removeListen_(r,i)&&this.connected_&&this.sendUnlisten_(r,i,e._queryObject,n)}sendUnlisten_(e,n,r,i){this.log_("Unlisten on "+e+" for "+n);const s={p:e},o="n";i&&(s.q=r,s.t=i),this.sendRequest(o,s)}onDisconnectPut(e,n,r){this.initConnection_(),this.connected_?this.sendOnDisconnect_("o",e,n,r):this.onDisconnectRequestQueue_.push({pathString:e,action:"o",data:n,onComplete:r})}onDisconnectMerge(e,n,r){this.initConnection_(),this.connected_?this.sendOnDisconnect_("om",e,n,r):this.onDisconnectRequestQueue_.push({pathString:e,action:"om",data:n,onComplete:r})}onDisconnectCancel(e,n){this.initConnection_(),this.connected_?this.sendOnDisconnect_("oc",e,null,n):this.onDisconnectRequestQueue_.push({pathString:e,action:"oc",data:null,onComplete:n})}sendOnDisconnect_(e,n,r,i){const s={p:n,d:r};this.log_("onDisconnect "+e,s),this.sendRequest(e,s,o=>{i&&setTimeout(()=>{i(o.s,o.d)},Math.floor(0))})}put(e,n,r,i){this.putInternal("p",e,n,r,i)}merge(e,n,r,i){this.putInternal("m",e,n,r,i)}putInternal(e,n,r,i,s){this.initConnection_();const o={p:n,d:r};s!==void 0&&(o.h=s),this.outstandingPuts_.push({action:e,request:o,onComplete:i}),this.outstandingPutCount_++;const a=this.outstandingPuts_.length-1;this.connected_?this.sendPut_(a):this.log_("Buffering put: "+n)}sendPut_(e){const n=this.outstandingPuts_[e].action,r=this.outstandingPuts_[e].request,i=this.outstandingPuts_[e].onComplete;this.outstandingPuts_[e].queued=this.connected_,this.sendRequest(n,r,s=>{this.log_(n+" response",s),delete this.outstandingPuts_[e],this.outstandingPutCount_--,this.outstandingPutCount_===0&&(this.outstandingPuts_=[]),i&&i(s.s,s.d)})}reportStats(e){if(this.connected_){const n={c:e};this.log_("reportStats",n),this.sendRequest("s",n,r=>{if(r.s!=="ok"){const s=r.d;this.log_("reportStats","Error sending stats: "+s)}})}}onDataMessage_(e){if("r"in e){this.log_("from server: "+lt(e));const n=e.r,r=this.requestCBHash_[n];r&&(delete this.requestCBHash_[n],r(e.b))}else{if("error"in e)throw"A server-side error has occurred: "+e.error;"a"in e&&this.onDataPush_(e.a,e.b)}}onDataPush_(e,n){this.log_("handleServerMessage",e,n),e==="d"?this.onDataUpdate_(n.p,n.d,!1,n.t):e==="m"?this.onDataUpdate_(n.p,n.d,!0,n.t):e==="c"?this.onListenRevoked_(n.p,n.q):e==="ac"?this.onAuthRevoked_(n.s,n.d):e==="apc"?this.onAppCheckRevoked_(n.s,n.d):e==="sd"?this.onSecurityDebugPacket_(n):Vm("Unrecognized action received from server: "+lt(e)+`
Are you using the latest client?`)}onReady_(e,n){this.log_("connection ready"),this.connected_=!0,this.lastConnectionEstablishedTime_=new Date().getTime(),this.handleTimestamp_(e),this.lastSessionId=n,this.firstConnection_&&this.sendConnectStats_(),this.restoreState_(),this.firstConnection_=!1,this.onConnectStatus_(!0)}scheduleConnect_(e){B(!this.realtime_,"Scheduling a connect when we're already connected/ing?"),this.establishConnectionTimer_&&clearTimeout(this.establishConnectionTimer_),this.establishConnectionTimer_=setTimeout(()=>{this.establishConnectionTimer_=null,this.establishConnection_()},Math.floor(e))}initConnection_(){!this.realtime_&&this.firstConnection_&&this.scheduleConnect_(0)}onVisible_(e){e&&!this.visible_&&this.reconnectDelay_===this.maxReconnectDelay_&&(this.log_("Window became visible.  Reducing delay."),this.reconnectDelay_=_a,this.realtime_||this.scheduleConnect_(0)),this.visible_=e}onOnline_(e){e?(this.log_("Browser went online."),this.reconnectDelay_=_a,this.realtime_||this.scheduleConnect_(0)):(this.log_("Browser went offline.  Killing connection."),this.realtime_&&this.realtime_.close())}onRealtimeDisconnect_(){if(this.log_("data client disconnected"),this.connected_=!1,this.realtime_=null,this.cancelSentTransactions_(),this.requestCBHash_={},this.shouldReconnect_()){this.visible_?this.lastConnectionEstablishedTime_&&(new Date().getTime()-this.lastConnectionEstablishedTime_>_V&&(this.reconnectDelay_=_a),this.lastConnectionEstablishedTime_=null):(this.log_("Window isn't visible.  Delaying reconnect."),this.reconnectDelay_=this.maxReconnectDelay_,this.lastConnectionAttemptTime_=new Date().getTime());const e=new Date().getTime()-this.lastConnectionAttemptTime_;let n=Math.max(0,this.reconnectDelay_-e);n=Math.random()*n,this.log_("Trying to reconnect in "+n+"ms"),this.scheduleConnect_(n),this.reconnectDelay_=Math.min(this.maxReconnectDelay_,this.reconnectDelay_*yV)}this.onConnectStatus_(!1)}async establishConnection_(){if(this.shouldReconnect_()){this.log_("Making a connection attempt"),this.lastConnectionAttemptTime_=new Date().getTime(),this.lastConnectionEstablishedTime_=null;const e=this.onDataMessage_.bind(this),n=this.onReady_.bind(this),r=this.onRealtimeDisconnect_.bind(this),i=this.id+":"+xr.nextConnectionId_++,s=this.lastSessionId;let o=!1,a=null;const l=function(){a?a.close():(o=!0,r())},c=function(f){B(a,"sendRequest call when we're not connected not allowed."),a.sendRequest(f)};this.realtime_={close:l,sendRequest:c};const h=this.forceTokenRefresh_;this.forceTokenRefresh_=!1;try{const[f,m]=await Promise.all([this.authTokenProvider_.getToken(h),this.appCheckTokenProvider_.getToken(h)]);o?At("getToken() completed but was canceled"):(At("getToken() completed. Creating connection."),this.authToken_=f&&f.accessToken,this.appCheckToken_=m&&m.token,a=new dV(i,this.repoInfo_,this.applicationId_,this.appCheckToken_,this.authToken_,e,n,r,y=>{Jt(y+" ("+this.repoInfo_.toString()+")"),this.interrupt(vV)},s))}catch(f){this.log_("Failed to get token: "+f),o||(this.repoInfo_.nodeAdmin&&Jt(f),l())}}}interrupt(e){At("Interrupting connection for reason: "+e),this.interruptReasons_[e]=!0,this.realtime_?this.realtime_.close():(this.establishConnectionTimer_&&(clearTimeout(this.establishConnectionTimer_),this.establishConnectionTimer_=null),this.connected_&&this.onRealtimeDisconnect_())}resume(e){At("Resuming connection for reason: "+e),delete this.interruptReasons_[e],pm(this.interruptReasons_)&&(this.reconnectDelay_=_a,this.realtime_||this.scheduleConnect_(0))}handleTimestamp_(e){const n=e-new Date().getTime();this.onServerInfoUpdate_({serverTimeOffset:n})}cancelSentTransactions_(){for(let e=0;e<this.outstandingPuts_.length;e++){const n=this.outstandingPuts_[e];n&&"h"in n.request&&n.queued&&(n.onComplete&&n.onComplete("disconnect"),delete this.outstandingPuts_[e],this.outstandingPutCount_--)}this.outstandingPutCount_===0&&(this.outstandingPuts_=[])}onListenRevoked_(e,n){let r;n?r=n.map(s=>Ky(s)).join("$"):r="default";const i=this.removeListen_(e,r);i&&i.onComplete&&i.onComplete("permission_denied")}removeListen_(e,n){const r=new Ee(e).toString();let i;if(this.listens.has(r)){const s=this.listens.get(r);i=s.get(n),s.delete(n),s.size===0&&this.listens.delete(r)}else i=void 0;return i}onAuthRevoked_(e,n){At("Auth token revoked: "+e+"/"+n),this.authToken_=null,this.forceTokenRefresh_=!0,this.realtime_.close(),(e==="invalid_token"||e==="permission_denied")&&(this.invalidAuthTokenCount_++,this.invalidAuthTokenCount_>=b0&&(this.reconnectDelay_=R0,this.authTokenProvider_.notifyForInvalidToken()))}onAppCheckRevoked_(e,n){At("App check token revoked: "+e+"/"+n),this.appCheckToken_=null,this.forceTokenRefresh_=!0,(e==="invalid_token"||e==="permission_denied")&&(this.invalidAppCheckTokenCount_++,this.invalidAppCheckTokenCount_>=b0&&this.appCheckTokenProvider_.notifyForInvalidToken())}onSecurityDebugPacket_(e){this.securityDebugCallback_?this.securityDebugCallback_(e):"msg"in e&&console.log("FIREBASE: "+e.msg.replace(`
`,`
FIREBASE: `))}restoreState_(){this.tryAuth(),this.tryAppCheck();for(const e of this.listens.values())for(const n of e.values())this.sendListen_(n);for(let e=0;e<this.outstandingPuts_.length;e++)this.outstandingPuts_[e]&&this.sendPut_(e);for(;this.onDisconnectRequestQueue_.length;){const e=this.onDisconnectRequestQueue_.shift();this.sendOnDisconnect_(e.action,e.pathString,e.data,e.onComplete)}for(let e=0;e<this.outstandingGets_.length;e++)this.outstandingGets_[e]&&this.sendGet_(e)}sendConnectStats_(){const e={};let n="js";e["sdk."+n+"."+Tk.replace(/\./g,"-")]=1,Qg()?e["framework.cordova"]=1:ux()&&(e["framework.reactnative"]=1),this.reportStats(e)}shouldReconnect_(){const e=Cd.getInstance().currentlyOnline();return pm(this.interruptReasons_)&&e}}xr.nextPersistentConnectionId_=0;xr.nextConnectionId_=0;/**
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
 */class Ph{getCompare(){return this.compare.bind(this)}indexedValueChanged(e,n){const r=new se(gs,e),i=new se(gs,n);return this.compare(r,i)!==0}minPost(){return se.MIN}}/**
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
 */let nc;class Qk extends Ph{static get __EMPTY_NODE(){return nc}static set __EMPTY_NODE(e){nc=e}compare(e,n){return Ho(e.name,n.name)}isDefinedOn(e){throw Vo("KeyIndex.isDefinedOn not expected to be called.")}indexedValueChanged(e,n){return!1}minPost(){return se.MIN}maxPost(){return new se(ki,nc)}makePost(e,n){return B(typeof e=="string","KeyIndex indexValue must always be a string."),new se(e,nc)}toString(){return".key"}}const ss=new Qk;/**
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
 */class rc{constructor(e,n,r,i,s=null){this.isReverse_=i,this.resultGenerator_=s,this.nodeStack_=[];let o=1;for(;!e.isEmpty();)if(e=e,o=n?r(e.key,n):1,i&&(o*=-1),o<0)this.isReverse_?e=e.left:e=e.right;else if(o===0){this.nodeStack_.push(e);break}else this.nodeStack_.push(e),this.isReverse_?e=e.right:e=e.left}getNext(){if(this.nodeStack_.length===0)return null;let e=this.nodeStack_.pop(),n;if(this.resultGenerator_?n=this.resultGenerator_(e.key,e.value):n={key:e.key,value:e.value},this.isReverse_)for(e=e.left;!e.isEmpty();)this.nodeStack_.push(e),e=e.right;else for(e=e.right;!e.isEmpty();)this.nodeStack_.push(e),e=e.left;return n}hasNext(){return this.nodeStack_.length>0}peek(){if(this.nodeStack_.length===0)return null;const e=this.nodeStack_[this.nodeStack_.length-1];return this.resultGenerator_?this.resultGenerator_(e.key,e.value):{key:e.key,value:e.value}}}class at{constructor(e,n,r,i,s){this.key=e,this.value=n,this.color=r??at.RED,this.left=i??Gt.EMPTY_NODE,this.right=s??Gt.EMPTY_NODE}copy(e,n,r,i,s){return new at(e??this.key,n??this.value,r??this.color,i??this.left,s??this.right)}count(){return this.left.count()+1+this.right.count()}isEmpty(){return!1}inorderTraversal(e){return this.left.inorderTraversal(e)||!!e(this.key,this.value)||this.right.inorderTraversal(e)}reverseTraversal(e){return this.right.reverseTraversal(e)||e(this.key,this.value)||this.left.reverseTraversal(e)}min_(){return this.left.isEmpty()?this:this.left.min_()}minKey(){return this.min_().key}maxKey(){return this.right.isEmpty()?this.key:this.right.maxKey()}insert(e,n,r){let i=this;const s=r(e,i.key);return s<0?i=i.copy(null,null,null,i.left.insert(e,n,r),null):s===0?i=i.copy(null,n,null,null,null):i=i.copy(null,null,null,null,i.right.insert(e,n,r)),i.fixUp_()}removeMin_(){if(this.left.isEmpty())return Gt.EMPTY_NODE;let e=this;return!e.left.isRed_()&&!e.left.left.isRed_()&&(e=e.moveRedLeft_()),e=e.copy(null,null,null,e.left.removeMin_(),null),e.fixUp_()}remove(e,n){let r,i;if(r=this,n(e,r.key)<0)!r.left.isEmpty()&&!r.left.isRed_()&&!r.left.left.isRed_()&&(r=r.moveRedLeft_()),r=r.copy(null,null,null,r.left.remove(e,n),null);else{if(r.left.isRed_()&&(r=r.rotateRight_()),!r.right.isEmpty()&&!r.right.isRed_()&&!r.right.left.isRed_()&&(r=r.moveRedRight_()),n(e,r.key)===0){if(r.right.isEmpty())return Gt.EMPTY_NODE;i=r.right.min_(),r=r.copy(i.key,i.value,null,null,r.right.removeMin_())}r=r.copy(null,null,null,null,r.right.remove(e,n))}return r.fixUp_()}isRed_(){return this.color}fixUp_(){let e=this;return e.right.isRed_()&&!e.left.isRed_()&&(e=e.rotateLeft_()),e.left.isRed_()&&e.left.left.isRed_()&&(e=e.rotateRight_()),e.left.isRed_()&&e.right.isRed_()&&(e=e.colorFlip_()),e}moveRedLeft_(){let e=this.colorFlip_();return e.right.left.isRed_()&&(e=e.copy(null,null,null,null,e.right.rotateRight_()),e=e.rotateLeft_(),e=e.colorFlip_()),e}moveRedRight_(){let e=this.colorFlip_();return e.left.left.isRed_()&&(e=e.rotateRight_(),e=e.colorFlip_()),e}rotateLeft_(){const e=this.copy(null,null,at.RED,null,this.right.left);return this.right.copy(null,null,this.color,e,null)}rotateRight_(){const e=this.copy(null,null,at.RED,this.left.right,null);return this.left.copy(null,null,this.color,null,e)}colorFlip_(){const e=this.left.copy(null,null,!this.left.color,null,null),n=this.right.copy(null,null,!this.right.color,null,null);return this.copy(null,null,!this.color,e,n)}checkMaxDepth_(){const e=this.check_();return Math.pow(2,e)<=this.count()+1}check_(){if(this.isRed_()&&this.left.isRed_())throw new Error("Red node has red child("+this.key+","+this.value+")");if(this.right.isRed_())throw new Error("Right child of ("+this.key+","+this.value+") is red");const e=this.left.check_();if(e!==this.right.check_())throw new Error("Black depths differ");return e+(this.isRed_()?0:1)}}at.RED=!0;at.BLACK=!1;class wV{copy(e,n,r,i,s){return this}insert(e,n,r){return new at(e,n,null)}remove(e,n){return this}count(){return 0}isEmpty(){return!0}inorderTraversal(e){return!1}reverseTraversal(e){return!1}minKey(){return null}maxKey(){return null}check_(){return 0}isRed_(){return!1}}class Gt{constructor(e,n=Gt.EMPTY_NODE){this.comparator_=e,this.root_=n}insert(e,n){return new Gt(this.comparator_,this.root_.insert(e,n,this.comparator_).copy(null,null,at.BLACK,null,null))}remove(e){return new Gt(this.comparator_,this.root_.remove(e,this.comparator_).copy(null,null,at.BLACK,null,null))}get(e){let n,r=this.root_;for(;!r.isEmpty();){if(n=this.comparator_(e,r.key),n===0)return r.value;n<0?r=r.left:n>0&&(r=r.right)}return null}getPredecessorKey(e){let n,r=this.root_,i=null;for(;!r.isEmpty();)if(n=this.comparator_(e,r.key),n===0){if(r.left.isEmpty())return i?i.key:null;for(r=r.left;!r.right.isEmpty();)r=r.right;return r.key}else n<0?r=r.left:n>0&&(i=r,r=r.right);throw new Error("Attempted to find predecessor key for a nonexistent key.  What gives?")}isEmpty(){return this.root_.isEmpty()}count(){return this.root_.count()}minKey(){return this.root_.minKey()}maxKey(){return this.root_.maxKey()}inorderTraversal(e){return this.root_.inorderTraversal(e)}reverseTraversal(e){return this.root_.reverseTraversal(e)}getIterator(e){return new rc(this.root_,null,this.comparator_,!1,e)}getIteratorFrom(e,n){return new rc(this.root_,e,this.comparator_,!1,n)}getReverseIteratorFrom(e,n){return new rc(this.root_,e,this.comparator_,!0,n)}getReverseIterator(e){return new rc(this.root_,null,this.comparator_,!0,e)}}Gt.EMPTY_NODE=new wV;/**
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
 */function EV(t,e){return Ho(t.name,e.name)}function e_(t,e){return Ho(t,e)}/**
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
 */let Bm;function TV(t){Bm=t}const Yk=function(t){return typeof t=="number"?"number:"+Ck(t):"string:"+t},Xk=function(t){if(t.isLeafNode()){const e=t.val();B(typeof e=="string"||typeof e=="number"||typeof e=="object"&&rr(e,".sv"),"Priority must be a string or number.")}else B(t===Bm||t.isEmpty(),"priority of unexpected type.");B(t===Bm||t.getPriority().isEmpty(),"Priority nodes can't have a priority of their own.")};/**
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
 */let P0;class it{constructor(e,n=it.__childrenNodeConstructor.EMPTY_NODE){this.value_=e,this.priorityNode_=n,this.lazyHash_=null,B(this.value_!==void 0&&this.value_!==null,"LeafNode shouldn't be created with null/undefined value."),Xk(this.priorityNode_)}static set __childrenNodeConstructor(e){P0=e}static get __childrenNodeConstructor(){return P0}isLeafNode(){return!0}getPriority(){return this.priorityNode_}updatePriority(e){return new it(this.value_,e)}getImmediateChild(e){return e===".priority"?this.priorityNode_:it.__childrenNodeConstructor.EMPTY_NODE}getChild(e){return ie(e)?this:re(e)===".priority"?this.priorityNode_:it.__childrenNodeConstructor.EMPTY_NODE}hasChild(){return!1}getPredecessorChildName(e,n){return null}updateImmediateChild(e,n){return e===".priority"?this.updatePriority(n):n.isEmpty()&&e!==".priority"?this:it.__childrenNodeConstructor.EMPTY_NODE.updateImmediateChild(e,n).updatePriority(this.priorityNode_)}updateChild(e,n){const r=re(e);return r===null?n:n.isEmpty()&&r!==".priority"?this:(B(r!==".priority"||Ai(e)===1,".priority must be the last token in a path"),this.updateImmediateChild(r,it.__childrenNodeConstructor.EMPTY_NODE.updateChild(Se(e),n)))}isEmpty(){return!1}numChildren(){return 0}forEachChild(e,n){return!1}val(e){return e&&!this.getPriority().isEmpty()?{".value":this.getValue(),".priority":this.getPriority().val()}:this.getValue()}hash(){if(this.lazyHash_===null){let e="";this.priorityNode_.isEmpty()||(e+="priority:"+Yk(this.priorityNode_.val())+":");const n=typeof this.value_;e+=n+":",n==="number"?e+=Ck(this.value_):e+=this.value_,this.lazyHash_=Ik(e)}return this.lazyHash_}getValue(){return this.value_}compareTo(e){return e===it.__childrenNodeConstructor.EMPTY_NODE?1:e instanceof it.__childrenNodeConstructor?-1:(B(e.isLeafNode(),"Unknown node type"),this.compareToLeafNode_(e))}compareToLeafNode_(e){const n=typeof e.value_,r=typeof this.value_,i=it.VALUE_TYPE_ORDER.indexOf(n),s=it.VALUE_TYPE_ORDER.indexOf(r);return B(i>=0,"Unknown leaf type: "+n),B(s>=0,"Unknown leaf type: "+r),i===s?r==="object"?0:this.value_<e.value_?-1:this.value_===e.value_?0:1:s-i}withIndex(){return this}isIndexed(){return!0}equals(e){if(e===this)return!0;if(e.isLeafNode()){const n=e;return this.value_===n.value_&&this.priorityNode_.equals(n.priorityNode_)}else return!1}}it.VALUE_TYPE_ORDER=["object","boolean","number","string"];/**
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
 */let Jk,Zk;function SV(t){Jk=t}function IV(t){Zk=t}class xV extends Ph{compare(e,n){const r=e.node.getPriority(),i=n.node.getPriority(),s=r.compareTo(i);return s===0?Ho(e.name,n.name):s}isDefinedOn(e){return!e.getPriority().isEmpty()}indexedValueChanged(e,n){return!e.getPriority().equals(n.getPriority())}minPost(){return se.MIN}maxPost(){return new se(ki,new it("[PRIORITY-POST]",Zk))}makePost(e,n){const r=Jk(e);return new se(n,new it("[PRIORITY-POST]",r))}toString(){return".priority"}}const je=new xV;/**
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
 */const CV=Math.log(2);class kV{constructor(e){const n=s=>parseInt(Math.log(s)/CV,10),r=s=>parseInt(Array(s+1).join("1"),2);this.count=n(e+1),this.current_=this.count-1;const i=r(this.count);this.bits_=e+1&i}nextBitIsOne(){const e=!(this.bits_&1<<this.current_);return this.current_--,e}}const kd=function(t,e,n,r){t.sort(e);const i=function(l,c){const h=c-l;let f,m;if(h===0)return null;if(h===1)return f=t[l],m=n?n(f):f,new at(m,f.node,at.BLACK,null,null);{const y=parseInt(h/2,10)+l,T=i(l,y),A=i(y+1,c);return f=t[y],m=n?n(f):f,new at(m,f.node,at.BLACK,T,A)}},s=function(l){let c=null,h=null,f=t.length;const m=function(T,A){const b=f-T,C=f;f-=T;const S=i(b+1,C),k=t[b],M=n?n(k):k;y(new at(M,k.node,A,null,S))},y=function(T){c?(c.left=T,c=T):(h=T,c=T)};for(let T=0;T<l.count;++T){const A=l.nextBitIsOne(),b=Math.pow(2,l.count-(T+1));A?m(b,at.BLACK):(m(b,at.BLACK),m(b,at.RED))}return h},o=new kV(t.length),a=s(o);return new Gt(r||e,a)};/**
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
 */let rp;const Ls={};class wr{constructor(e,n){this.indexes_=e,this.indexSet_=n}static get Default(){return B(Ls&&je,"ChildrenNode.ts has not been loaded"),rp=rp||new wr({".priority":Ls},{".priority":je}),rp}get(e){const n=So(this.indexes_,e);if(!n)throw new Error("No index defined for "+e);return n instanceof Gt?n:null}hasIndex(e){return rr(this.indexSet_,e.toString())}addIndex(e,n){B(e!==ss,"KeyIndex always exists and isn't meant to be added to the IndexMap.");const r=[];let i=!1;const s=n.getIterator(se.Wrap);let o=s.getNext();for(;o;)i=i||e.isDefinedOn(o.node),r.push(o),o=s.getNext();let a;i?a=kd(r,e.getCompare()):a=Ls;const l=e.toString(),c=Object.assign({},this.indexSet_);c[l]=e;const h=Object.assign({},this.indexes_);return h[l]=a,new wr(h,c)}addToIndexes(e,n){const r=ad(this.indexes_,(i,s)=>{const o=So(this.indexSet_,s);if(B(o,"Missing index implementation for "+s),i===Ls)if(o.isDefinedOn(e.node)){const a=[],l=n.getIterator(se.Wrap);let c=l.getNext();for(;c;)c.name!==e.name&&a.push(c),c=l.getNext();return a.push(e),kd(a,o.getCompare())}else return Ls;else{const a=n.get(e.name);let l=i;return a&&(l=l.remove(new se(e.name,a))),l.insert(e,e.node)}});return new wr(r,this.indexSet_)}removeFromIndexes(e,n){const r=ad(this.indexes_,i=>{if(i===Ls)return i;{const s=n.get(e.name);return s?i.remove(new se(e.name,s)):i}});return new wr(r,this.indexSet_)}}/**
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
 */let va;class X{constructor(e,n,r){this.children_=e,this.priorityNode_=n,this.indexMap_=r,this.lazyHash_=null,this.priorityNode_&&Xk(this.priorityNode_),this.children_.isEmpty()&&B(!this.priorityNode_||this.priorityNode_.isEmpty(),"An empty node cannot have a priority")}static get EMPTY_NODE(){return va||(va=new X(new Gt(e_),null,wr.Default))}isLeafNode(){return!1}getPriority(){return this.priorityNode_||va}updatePriority(e){return this.children_.isEmpty()?this:new X(this.children_,e,this.indexMap_)}getImmediateChild(e){if(e===".priority")return this.getPriority();{const n=this.children_.get(e);return n===null?va:n}}getChild(e){const n=re(e);return n===null?this:this.getImmediateChild(n).getChild(Se(e))}hasChild(e){return this.children_.get(e)!==null}updateImmediateChild(e,n){if(B(n,"We should always be passing snapshot nodes"),e===".priority")return this.updatePriority(n);{const r=new se(e,n);let i,s;n.isEmpty()?(i=this.children_.remove(e),s=this.indexMap_.removeFromIndexes(r,this.children_)):(i=this.children_.insert(e,n),s=this.indexMap_.addToIndexes(r,this.children_));const o=i.isEmpty()?va:this.priorityNode_;return new X(i,o,s)}}updateChild(e,n){const r=re(e);if(r===null)return n;{B(re(e)!==".priority"||Ai(e)===1,".priority must be the last token in a path");const i=this.getImmediateChild(r).updateChild(Se(e),n);return this.updateImmediateChild(r,i)}}isEmpty(){return this.children_.isEmpty()}numChildren(){return this.children_.count()}val(e){if(this.isEmpty())return null;const n={};let r=0,i=0,s=!0;if(this.forEachChild(je,(o,a)=>{n[o]=a.val(e),r++,s&&X.INTEGER_REGEXP_.test(o)?i=Math.max(i,Number(o)):s=!1}),!e&&s&&i<2*r){const o=[];for(const a in n)o[a]=n[a];return o}else return e&&!this.getPriority().isEmpty()&&(n[".priority"]=this.getPriority().val()),n}hash(){if(this.lazyHash_===null){let e="";this.getPriority().isEmpty()||(e+="priority:"+Yk(this.getPriority().val())+":"),this.forEachChild(je,(n,r)=>{const i=r.hash();i!==""&&(e+=":"+n+":"+i)}),this.lazyHash_=e===""?"":Ik(e)}return this.lazyHash_}getPredecessorChildName(e,n,r){const i=this.resolveIndex_(r);if(i){const s=i.getPredecessorKey(new se(e,n));return s?s.name:null}else return this.children_.getPredecessorKey(e)}getFirstChildName(e){const n=this.resolveIndex_(e);if(n){const r=n.minKey();return r&&r.name}else return this.children_.minKey()}getFirstChild(e){const n=this.getFirstChildName(e);return n?new se(n,this.children_.get(n)):null}getLastChildName(e){const n=this.resolveIndex_(e);if(n){const r=n.maxKey();return r&&r.name}else return this.children_.maxKey()}getLastChild(e){const n=this.getLastChildName(e);return n?new se(n,this.children_.get(n)):null}forEachChild(e,n){const r=this.resolveIndex_(e);return r?r.inorderTraversal(i=>n(i.name,i.node)):this.children_.inorderTraversal(n)}getIterator(e){return this.getIteratorFrom(e.minPost(),e)}getIteratorFrom(e,n){const r=this.resolveIndex_(n);if(r)return r.getIteratorFrom(e,i=>i);{const i=this.children_.getIteratorFrom(e.name,se.Wrap);let s=i.peek();for(;s!=null&&n.compare(s,e)<0;)i.getNext(),s=i.peek();return i}}getReverseIterator(e){return this.getReverseIteratorFrom(e.maxPost(),e)}getReverseIteratorFrom(e,n){const r=this.resolveIndex_(n);if(r)return r.getReverseIteratorFrom(e,i=>i);{const i=this.children_.getReverseIteratorFrom(e.name,se.Wrap);let s=i.peek();for(;s!=null&&n.compare(s,e)>0;)i.getNext(),s=i.peek();return i}}compareTo(e){return this.isEmpty()?e.isEmpty()?0:-1:e.isLeafNode()||e.isEmpty()?1:e===du?-1:0}withIndex(e){if(e===ss||this.indexMap_.hasIndex(e))return this;{const n=this.indexMap_.addIndex(e,this.children_);return new X(this.children_,this.priorityNode_,n)}}isIndexed(e){return e===ss||this.indexMap_.hasIndex(e)}equals(e){if(e===this)return!0;if(e.isLeafNode())return!1;{const n=e;if(this.getPriority().equals(n.getPriority()))if(this.children_.count()===n.children_.count()){const r=this.getIterator(je),i=n.getIterator(je);let s=r.getNext(),o=i.getNext();for(;s&&o;){if(s.name!==o.name||!s.node.equals(o.node))return!1;s=r.getNext(),o=i.getNext()}return s===null&&o===null}else return!1;else return!1}}resolveIndex_(e){return e===ss?null:this.indexMap_.get(e.toString())}}X.INTEGER_REGEXP_=/^(0|[1-9]\d*)$/;class AV extends X{constructor(){super(new Gt(e_),X.EMPTY_NODE,wr.Default)}compareTo(e){return e===this?0:1}equals(e){return e===this}getPriority(){return this}getImmediateChild(e){return X.EMPTY_NODE}isEmpty(){return!1}}const du=new AV;Object.defineProperties(se,{MIN:{value:new se(gs,X.EMPTY_NODE)},MAX:{value:new se(ki,du)}});Qk.__EMPTY_NODE=X.EMPTY_NODE;it.__childrenNodeConstructor=X;TV(du);IV(du);/**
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
 */const RV=!0;function ht(t,e=null){if(t===null)return X.EMPTY_NODE;if(typeof t=="object"&&".priority"in t&&(e=t[".priority"]),B(e===null||typeof e=="string"||typeof e=="number"||typeof e=="object"&&".sv"in e,"Invalid priority type found: "+typeof e),typeof t=="object"&&".value"in t&&t[".value"]!==null&&(t=t[".value"]),typeof t!="object"||".sv"in t){const n=t;return new it(n,ht(e))}if(!(t instanceof Array)&&RV){const n=[];let r=!1;if(Zt(t,(o,a)=>{if(o.substring(0,1)!=="."){const l=ht(a);l.isEmpty()||(r=r||!l.getPriority().isEmpty(),n.push(new se(o,l)))}}),n.length===0)return X.EMPTY_NODE;const s=kd(n,EV,o=>o.name,e_);if(r){const o=kd(n,je.getCompare());return new X(s,ht(e),new wr({".priority":o},{".priority":je}))}else return new X(s,ht(e),wr.Default)}else{let n=X.EMPTY_NODE;return Zt(t,(r,i)=>{if(rr(t,r)&&r.substring(0,1)!=="."){const s=ht(i);(s.isLeafNode()||!s.isEmpty())&&(n=n.updateImmediateChild(r,s))}}),n.updatePriority(ht(e))}}SV(ht);/**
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
 */class t_ extends Ph{constructor(e){super(),this.indexPath_=e,B(!ie(e)&&re(e)!==".priority","Can't create PathIndex with empty path or .priority key")}extractChild(e){return e.getChild(this.indexPath_)}isDefinedOn(e){return!e.getChild(this.indexPath_).isEmpty()}compare(e,n){const r=this.extractChild(e.node),i=this.extractChild(n.node),s=r.compareTo(i);return s===0?Ho(e.name,n.name):s}makePost(e,n){const r=ht(e),i=X.EMPTY_NODE.updateChild(this.indexPath_,r);return new se(n,i)}maxPost(){const e=X.EMPTY_NODE.updateChild(this.indexPath_,du);return new se(ki,e)}toString(){return qk(this.indexPath_,0).join("/")}}/**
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
 */class bV extends Ph{compare(e,n){const r=e.node.compareTo(n.node);return r===0?Ho(e.name,n.name):r}isDefinedOn(e){return!0}indexedValueChanged(e,n){return!e.equals(n)}minPost(){return se.MIN}maxPost(){return se.MAX}makePost(e,n){const r=ht(e);return new se(n,r)}toString(){return".value"}}const e1=new bV;/**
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
 */function t1(t){return{type:"value",snapshotNode:t}}function No(t,e){return{type:"child_added",snapshotNode:e,childName:t}}function Ol(t,e){return{type:"child_removed",snapshotNode:e,childName:t}}function Ml(t,e,n){return{type:"child_changed",snapshotNode:e,childName:t,oldSnap:n}}function PV(t,e){return{type:"child_moved",snapshotNode:e,childName:t}}/**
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
 */class n_{constructor(e){this.index_=e}updateChild(e,n,r,i,s,o){B(e.isIndexed(this.index_),"A node must be indexed if only a child is updated");const a=e.getImmediateChild(n);return a.getChild(i).equals(r.getChild(i))&&a.isEmpty()===r.isEmpty()||(o!=null&&(r.isEmpty()?e.hasChild(n)?o.trackChildChange(Ol(n,a)):B(e.isLeafNode(),"A child remove without an old child only makes sense on a leaf node"):a.isEmpty()?o.trackChildChange(No(n,r)):o.trackChildChange(Ml(n,r,a))),e.isLeafNode()&&r.isEmpty())?e:e.updateImmediateChild(n,r).withIndex(this.index_)}updateFullNode(e,n,r){return r!=null&&(e.isLeafNode()||e.forEachChild(je,(i,s)=>{n.hasChild(i)||r.trackChildChange(Ol(i,s))}),n.isLeafNode()||n.forEachChild(je,(i,s)=>{if(e.hasChild(i)){const o=e.getImmediateChild(i);o.equals(s)||r.trackChildChange(Ml(i,s,o))}else r.trackChildChange(No(i,s))})),n.withIndex(this.index_)}updatePriority(e,n){return e.isEmpty()?X.EMPTY_NODE:e.updatePriority(n)}filtersNodes(){return!1}getIndexedFilter(){return this}getIndex(){return this.index_}}/**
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
 */class Ll{constructor(e){this.indexedFilter_=new n_(e.getIndex()),this.index_=e.getIndex(),this.startPost_=Ll.getStartPost_(e),this.endPost_=Ll.getEndPost_(e),this.startIsInclusive_=!e.startAfterSet_,this.endIsInclusive_=!e.endBeforeSet_}getStartPost(){return this.startPost_}getEndPost(){return this.endPost_}matches(e){const n=this.startIsInclusive_?this.index_.compare(this.getStartPost(),e)<=0:this.index_.compare(this.getStartPost(),e)<0,r=this.endIsInclusive_?this.index_.compare(e,this.getEndPost())<=0:this.index_.compare(e,this.getEndPost())<0;return n&&r}updateChild(e,n,r,i,s,o){return this.matches(new se(n,r))||(r=X.EMPTY_NODE),this.indexedFilter_.updateChild(e,n,r,i,s,o)}updateFullNode(e,n,r){n.isLeafNode()&&(n=X.EMPTY_NODE);let i=n.withIndex(this.index_);i=i.updatePriority(X.EMPTY_NODE);const s=this;return n.forEachChild(je,(o,a)=>{s.matches(new se(o,a))||(i=i.updateImmediateChild(o,X.EMPTY_NODE))}),this.indexedFilter_.updateFullNode(e,i,r)}updatePriority(e,n){return e}filtersNodes(){return!0}getIndexedFilter(){return this.indexedFilter_}getIndex(){return this.index_}static getStartPost_(e){if(e.hasStart()){const n=e.getIndexStartName();return e.getIndex().makePost(e.getIndexStartValue(),n)}else return e.getIndex().minPost()}static getEndPost_(e){if(e.hasEnd()){const n=e.getIndexEndName();return e.getIndex().makePost(e.getIndexEndValue(),n)}else return e.getIndex().maxPost()}}/**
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
 */class NV{constructor(e){this.withinDirectionalStart=n=>this.reverse_?this.withinEndPost(n):this.withinStartPost(n),this.withinDirectionalEnd=n=>this.reverse_?this.withinStartPost(n):this.withinEndPost(n),this.withinStartPost=n=>{const r=this.index_.compare(this.rangedFilter_.getStartPost(),n);return this.startIsInclusive_?r<=0:r<0},this.withinEndPost=n=>{const r=this.index_.compare(n,this.rangedFilter_.getEndPost());return this.endIsInclusive_?r<=0:r<0},this.rangedFilter_=new Ll(e),this.index_=e.getIndex(),this.limit_=e.getLimit(),this.reverse_=!e.isViewFromLeft(),this.startIsInclusive_=!e.startAfterSet_,this.endIsInclusive_=!e.endBeforeSet_}updateChild(e,n,r,i,s,o){return this.rangedFilter_.matches(new se(n,r))||(r=X.EMPTY_NODE),e.getImmediateChild(n).equals(r)?e:e.numChildren()<this.limit_?this.rangedFilter_.getIndexedFilter().updateChild(e,n,r,i,s,o):this.fullLimitUpdateChild_(e,n,r,s,o)}updateFullNode(e,n,r){let i;if(n.isLeafNode()||n.isEmpty())i=X.EMPTY_NODE.withIndex(this.index_);else if(this.limit_*2<n.numChildren()&&n.isIndexed(this.index_)){i=X.EMPTY_NODE.withIndex(this.index_);let s;this.reverse_?s=n.getReverseIteratorFrom(this.rangedFilter_.getEndPost(),this.index_):s=n.getIteratorFrom(this.rangedFilter_.getStartPost(),this.index_);let o=0;for(;s.hasNext()&&o<this.limit_;){const a=s.getNext();if(this.withinDirectionalStart(a))if(this.withinDirectionalEnd(a))i=i.updateImmediateChild(a.name,a.node),o++;else break;else continue}}else{i=n.withIndex(this.index_),i=i.updatePriority(X.EMPTY_NODE);let s;this.reverse_?s=i.getReverseIterator(this.index_):s=i.getIterator(this.index_);let o=0;for(;s.hasNext();){const a=s.getNext();o<this.limit_&&this.withinDirectionalStart(a)&&this.withinDirectionalEnd(a)?o++:i=i.updateImmediateChild(a.name,X.EMPTY_NODE)}}return this.rangedFilter_.getIndexedFilter().updateFullNode(e,i,r)}updatePriority(e,n){return e}filtersNodes(){return!0}getIndexedFilter(){return this.rangedFilter_.getIndexedFilter()}getIndex(){return this.index_}fullLimitUpdateChild_(e,n,r,i,s){let o;if(this.reverse_){const f=this.index_.getCompare();o=(m,y)=>f(y,m)}else o=this.index_.getCompare();const a=e;B(a.numChildren()===this.limit_,"");const l=new se(n,r),c=this.reverse_?a.getFirstChild(this.index_):a.getLastChild(this.index_),h=this.rangedFilter_.matches(l);if(a.hasChild(n)){const f=a.getImmediateChild(n);let m=i.getChildAfterChild(this.index_,c,this.reverse_);for(;m!=null&&(m.name===n||a.hasChild(m.name));)m=i.getChildAfterChild(this.index_,m,this.reverse_);const y=m==null?1:o(m,l);if(h&&!r.isEmpty()&&y>=0)return s!=null&&s.trackChildChange(Ml(n,r,f)),a.updateImmediateChild(n,r);{s!=null&&s.trackChildChange(Ol(n,f));const A=a.updateImmediateChild(n,X.EMPTY_NODE);return m!=null&&this.rangedFilter_.matches(m)?(s!=null&&s.trackChildChange(No(m.name,m.node)),A.updateImmediateChild(m.name,m.node)):A}}else return r.isEmpty()?e:h&&o(c,l)>=0?(s!=null&&(s.trackChildChange(Ol(c.name,c.node)),s.trackChildChange(No(n,r))),a.updateImmediateChild(n,r).updateImmediateChild(c.name,X.EMPTY_NODE)):e}}/**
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
 */class r_{constructor(){this.limitSet_=!1,this.startSet_=!1,this.startNameSet_=!1,this.startAfterSet_=!1,this.endSet_=!1,this.endNameSet_=!1,this.endBeforeSet_=!1,this.limit_=0,this.viewFrom_="",this.indexStartValue_=null,this.indexStartName_="",this.indexEndValue_=null,this.indexEndName_="",this.index_=je}hasStart(){return this.startSet_}isViewFromLeft(){return this.viewFrom_===""?this.startSet_:this.viewFrom_==="l"}getIndexStartValue(){return B(this.startSet_,"Only valid if start has been set"),this.indexStartValue_}getIndexStartName(){return B(this.startSet_,"Only valid if start has been set"),this.startNameSet_?this.indexStartName_:gs}hasEnd(){return this.endSet_}getIndexEndValue(){return B(this.endSet_,"Only valid if end has been set"),this.indexEndValue_}getIndexEndName(){return B(this.endSet_,"Only valid if end has been set"),this.endNameSet_?this.indexEndName_:ki}hasLimit(){return this.limitSet_}hasAnchoredLimit(){return this.limitSet_&&this.viewFrom_!==""}getLimit(){return B(this.limitSet_,"Only valid if limit has been set"),this.limit_}getIndex(){return this.index_}loadsAllData(){return!(this.startSet_||this.endSet_||this.limitSet_)}isDefault(){return this.loadsAllData()&&this.index_===je}copy(){const e=new r_;return e.limitSet_=this.limitSet_,e.limit_=this.limit_,e.startSet_=this.startSet_,e.startAfterSet_=this.startAfterSet_,e.indexStartValue_=this.indexStartValue_,e.startNameSet_=this.startNameSet_,e.indexStartName_=this.indexStartName_,e.endSet_=this.endSet_,e.endBeforeSet_=this.endBeforeSet_,e.indexEndValue_=this.indexEndValue_,e.endNameSet_=this.endNameSet_,e.indexEndName_=this.indexEndName_,e.index_=this.index_,e.viewFrom_=this.viewFrom_,e}}function DV(t){return t.loadsAllData()?new n_(t.getIndex()):t.hasLimit()?new NV(t):new Ll(t)}function OV(t,e){const n=t.copy();return n.limitSet_=!0,n.limit_=e,n.viewFrom_="r",n}function MV(t,e){const n=t.copy();return n.index_=e,n}function N0(t){const e={};if(t.isDefault())return e;let n;if(t.index_===je?n="$priority":t.index_===e1?n="$value":t.index_===ss?n="$key":(B(t.index_ instanceof t_,"Unrecognized index type!"),n=t.index_.toString()),e.orderBy=lt(n),t.startSet_){const r=t.startAfterSet_?"startAfter":"startAt";e[r]=lt(t.indexStartValue_),t.startNameSet_&&(e[r]+=","+lt(t.indexStartName_))}if(t.endSet_){const r=t.endBeforeSet_?"endBefore":"endAt";e[r]=lt(t.indexEndValue_),t.endNameSet_&&(e[r]+=","+lt(t.indexEndName_))}return t.limitSet_&&(t.isViewFromLeft()?e.limitToFirst=t.limit_:e.limitToLast=t.limit_),e}function D0(t){const e={};if(t.startSet_&&(e.sp=t.indexStartValue_,t.startNameSet_&&(e.sn=t.indexStartName_),e.sin=!t.startAfterSet_),t.endSet_&&(e.ep=t.indexEndValue_,t.endNameSet_&&(e.en=t.indexEndName_),e.ein=!t.endBeforeSet_),t.limitSet_){e.l=t.limit_;let n=t.viewFrom_;n===""&&(t.isViewFromLeft()?n="l":n="r"),e.vf=n}return t.index_!==je&&(e.i=t.index_.toString()),e}/**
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
 */class Ad extends Wk{constructor(e,n,r,i){super(),this.repoInfo_=e,this.onDataUpdate_=n,this.authTokenProvider_=r,this.appCheckTokenProvider_=i,this.log_=cu("p:rest:"),this.listens_={}}reportStats(e){throw new Error("Method not implemented.")}static getListenId_(e,n){return n!==void 0?"tag$"+n:(B(e._queryParams.isDefault(),"should have a tag if it's not a default query."),e._path.toString())}listen(e,n,r,i){const s=e._path.toString();this.log_("Listen called for "+s+" "+e._queryIdentifier);const o=Ad.getListenId_(e,r),a={};this.listens_[o]=a;const l=N0(e._queryParams);this.restRequest_(s+".json",l,(c,h)=>{let f=h;if(c===404&&(f=null,c=null),c===null&&this.onDataUpdate_(s,f,!1,r),So(this.listens_,o)===a){let m;c?c===401?m="permission_denied":m="rest_error:"+c:m="ok",i(m,null)}})}unlisten(e,n){const r=Ad.getListenId_(e,n);delete this.listens_[r]}get(e){const n=N0(e._queryParams),r=e._path.toString(),i=new sh;return this.restRequest_(r+".json",n,(s,o)=>{let a=o;s===404&&(a=null,s=null),s===null?(this.onDataUpdate_(r,a,!1,null),i.resolve(a)):i.reject(new Error(a))}),i.promise}refreshAuthToken(e){}restRequest_(e,n={},r){return n.format="export",Promise.all([this.authTokenProvider_.getToken(!1),this.appCheckTokenProvider_.getToken(!1)]).then(([i,s])=>{i&&i.accessToken&&(n.auth=i.accessToken),s&&s.token&&(n.ac=s.token);const o=(this.repoInfo_.secure?"https://":"http://")+this.repoInfo_.host+e+"?ns="+this.repoInfo_.namespace+Uo(n);this.log_("Sending REST request for "+o);const a=new XMLHttpRequest;a.onreadystatechange=()=>{if(r&&a.readyState===4){this.log_("REST Response for "+o+" received. status:",a.status,"response:",a.responseText);let l=null;if(a.status>=200&&a.status<300){try{l=wl(a.responseText)}catch{Jt("Failed to parse JSON response for "+o+": "+a.responseText)}r(null,l)}else a.status!==401&&a.status!==404&&Jt("Got unsuccessful REST response for "+o+" Status: "+a.status),r(a.status);r=null}},a.open("GET",o,!0),a.send()})}}/**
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
 */class LV{constructor(){this.rootNode_=X.EMPTY_NODE}getNode(e){return this.rootNode_.getChild(e)}updateSnapshot(e,n){this.rootNode_=this.rootNode_.updateChild(e,n)}}/**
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
 */function Rd(){return{value:null,children:new Map}}function n1(t,e,n){if(ie(e))t.value=n,t.children.clear();else if(t.value!==null)t.value=t.value.updateChild(e,n);else{const r=re(e);t.children.has(r)||t.children.set(r,Rd());const i=t.children.get(r);e=Se(e),n1(i,e,n)}}function zm(t,e,n){t.value!==null?n(e,t.value):jV(t,(r,i)=>{const s=new Ee(e.toString()+"/"+r);zm(i,s,n)})}function jV(t,e){t.children.forEach((n,r)=>{e(r,n)})}/**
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
 */class FV{constructor(e){this.collection_=e,this.last_=null}get(){const e=this.collection_.get(),n=Object.assign({},e);return this.last_&&Zt(this.last_,(r,i)=>{n[r]=n[r]-i}),this.last_=e,n}}/**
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
 */const O0=10*1e3,VV=30*1e3,UV=5*60*1e3;class BV{constructor(e,n){this.server_=n,this.statsToReport_={},this.statsListener_=new FV(e);const r=O0+(VV-O0)*Math.random();Xa(this.reportStats_.bind(this),Math.floor(r))}reportStats_(){const e=this.statsListener_.get(),n={};let r=!1;Zt(e,(i,s)=>{s>0&&rr(this.statsToReport_,i)&&(n[i]=s,r=!0)}),r&&this.server_.reportStats(n),Xa(this.reportStats_.bind(this),Math.floor(Math.random()*2*UV))}}/**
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
 */var Nn;(function(t){t[t.OVERWRITE=0]="OVERWRITE",t[t.MERGE=1]="MERGE",t[t.ACK_USER_WRITE=2]="ACK_USER_WRITE",t[t.LISTEN_COMPLETE=3]="LISTEN_COMPLETE"})(Nn||(Nn={}));function r1(){return{fromUser:!0,fromServer:!1,queryId:null,tagged:!1}}function i_(){return{fromUser:!1,fromServer:!0,queryId:null,tagged:!1}}function s_(t){return{fromUser:!1,fromServer:!0,queryId:t,tagged:!0}}/**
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
 */class bd{constructor(e,n,r){this.path=e,this.affectedTree=n,this.revert=r,this.type=Nn.ACK_USER_WRITE,this.source=r1()}operationForChild(e){if(ie(this.path)){if(this.affectedTree.value!=null)return B(this.affectedTree.children.isEmpty(),"affectedTree should not have overlapping affected paths."),this;{const n=this.affectedTree.subtree(new Ee(e));return new bd(fe(),n,this.revert)}}else return B(re(this.path)===e,"operationForChild called for unrelated child."),new bd(Se(this.path),this.affectedTree,this.revert)}}/**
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
 */class jl{constructor(e,n){this.source=e,this.path=n,this.type=Nn.LISTEN_COMPLETE}operationForChild(e){return ie(this.path)?new jl(this.source,fe()):new jl(this.source,Se(this.path))}}/**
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
 */class ys{constructor(e,n,r){this.source=e,this.path=n,this.snap=r,this.type=Nn.OVERWRITE}operationForChild(e){return ie(this.path)?new ys(this.source,fe(),this.snap.getImmediateChild(e)):new ys(this.source,Se(this.path),this.snap)}}/**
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
 */class Fl{constructor(e,n,r){this.source=e,this.path=n,this.children=r,this.type=Nn.MERGE}operationForChild(e){if(ie(this.path)){const n=this.children.subtree(new Ee(e));return n.isEmpty()?null:n.value?new ys(this.source,fe(),n.value):new Fl(this.source,fe(),n)}else return B(re(this.path)===e,"Can't get a merge for a child not on the path of the operation"),new Fl(this.source,Se(this.path),this.children)}toString(){return"Operation("+this.path+": "+this.source.toString()+" merge: "+this.children.toString()+")"}}/**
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
 */class _s{constructor(e,n,r){this.node_=e,this.fullyInitialized_=n,this.filtered_=r}isFullyInitialized(){return this.fullyInitialized_}isFiltered(){return this.filtered_}isCompleteForPath(e){if(ie(e))return this.isFullyInitialized()&&!this.filtered_;const n=re(e);return this.isCompleteForChild(n)}isCompleteForChild(e){return this.isFullyInitialized()&&!this.filtered_||this.node_.hasChild(e)}getNode(){return this.node_}}/**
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
 */class zV{constructor(e){this.query_=e,this.index_=this.query_._queryParams.getIndex()}}function WV(t,e,n,r){const i=[],s=[];return e.forEach(o=>{o.type==="child_changed"&&t.index_.indexedValueChanged(o.oldSnap,o.snapshotNode)&&s.push(PV(o.childName,o.snapshotNode))}),wa(t,i,"child_removed",e,r,n),wa(t,i,"child_added",e,r,n),wa(t,i,"child_moved",s,r,n),wa(t,i,"child_changed",e,r,n),wa(t,i,"value",e,r,n),i}function wa(t,e,n,r,i,s){const o=r.filter(a=>a.type===n);o.sort((a,l)=>HV(t,a,l)),o.forEach(a=>{const l=$V(t,a,s);i.forEach(c=>{c.respondsTo(a.type)&&e.push(c.createEvent(l,t.query_))})})}function $V(t,e,n){return e.type==="value"||e.type==="child_removed"||(e.prevName=n.getPredecessorChildName(e.childName,e.snapshotNode,t.index_)),e}function HV(t,e,n){if(e.childName==null||n.childName==null)throw Vo("Should only compare child_ events.");const r=new se(e.childName,e.snapshotNode),i=new se(n.childName,n.snapshotNode);return t.index_.compare(r,i)}/**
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
 */function Nh(t,e){return{eventCache:t,serverCache:e}}function Ja(t,e,n,r){return Nh(new _s(e,n,r),t.serverCache)}function i1(t,e,n,r){return Nh(t.eventCache,new _s(e,n,r))}function Wm(t){return t.eventCache.isFullyInitialized()?t.eventCache.getNode():null}function vs(t){return t.serverCache.isFullyInitialized()?t.serverCache.getNode():null}/**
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
 */let ip;const qV=()=>(ip||(ip=new Gt(PF)),ip);class Re{constructor(e,n=qV()){this.value=e,this.children=n}static fromObject(e){let n=new Re(null);return Zt(e,(r,i)=>{n=n.set(new Ee(r),i)}),n}isEmpty(){return this.value===null&&this.children.isEmpty()}findRootMostMatchingPathAndValue(e,n){if(this.value!=null&&n(this.value))return{path:fe(),value:this.value};if(ie(e))return null;{const r=re(e),i=this.children.get(r);if(i!==null){const s=i.findRootMostMatchingPathAndValue(Se(e),n);return s!=null?{path:Je(new Ee(r),s.path),value:s.value}:null}else return null}}findRootMostValueAndPath(e){return this.findRootMostMatchingPathAndValue(e,()=>!0)}subtree(e){if(ie(e))return this;{const n=re(e),r=this.children.get(n);return r!==null?r.subtree(Se(e)):new Re(null)}}set(e,n){if(ie(e))return new Re(n,this.children);{const r=re(e),s=(this.children.get(r)||new Re(null)).set(Se(e),n),o=this.children.insert(r,s);return new Re(this.value,o)}}remove(e){if(ie(e))return this.children.isEmpty()?new Re(null):new Re(null,this.children);{const n=re(e),r=this.children.get(n);if(r){const i=r.remove(Se(e));let s;return i.isEmpty()?s=this.children.remove(n):s=this.children.insert(n,i),this.value===null&&s.isEmpty()?new Re(null):new Re(this.value,s)}else return this}}get(e){if(ie(e))return this.value;{const n=re(e),r=this.children.get(n);return r?r.get(Se(e)):null}}setTree(e,n){if(ie(e))return n;{const r=re(e),s=(this.children.get(r)||new Re(null)).setTree(Se(e),n);let o;return s.isEmpty()?o=this.children.remove(r):o=this.children.insert(r,s),new Re(this.value,o)}}fold(e){return this.fold_(fe(),e)}fold_(e,n){const r={};return this.children.inorderTraversal((i,s)=>{r[i]=s.fold_(Je(e,i),n)}),n(e,this.value,r)}findOnPath(e,n){return this.findOnPath_(e,fe(),n)}findOnPath_(e,n,r){const i=this.value?r(n,this.value):!1;if(i)return i;if(ie(e))return null;{const s=re(e),o=this.children.get(s);return o?o.findOnPath_(Se(e),Je(n,s),r):null}}foreachOnPath(e,n){return this.foreachOnPath_(e,fe(),n)}foreachOnPath_(e,n,r){if(ie(e))return this;{this.value&&r(n,this.value);const i=re(e),s=this.children.get(i);return s?s.foreachOnPath_(Se(e),Je(n,i),r):new Re(null)}}foreach(e){this.foreach_(fe(),e)}foreach_(e,n){this.children.inorderTraversal((r,i)=>{i.foreach_(Je(e,r),n)}),this.value&&n(e,this.value)}foreachChild(e){this.children.inorderTraversal((n,r)=>{r.value&&e(n,r.value)})}}/**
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
 */class Ln{constructor(e){this.writeTree_=e}static empty(){return new Ln(new Re(null))}}function Za(t,e,n){if(ie(e))return new Ln(new Re(n));{const r=t.writeTree_.findRootMostValueAndPath(e);if(r!=null){const i=r.path;let s=r.value;const o=qt(i,e);return s=s.updateChild(o,n),new Ln(t.writeTree_.set(i,s))}else{const i=new Re(n),s=t.writeTree_.setTree(e,i);return new Ln(s)}}}function M0(t,e,n){let r=t;return Zt(n,(i,s)=>{r=Za(r,Je(e,i),s)}),r}function L0(t,e){if(ie(e))return Ln.empty();{const n=t.writeTree_.setTree(e,new Re(null));return new Ln(n)}}function $m(t,e){return bs(t,e)!=null}function bs(t,e){const n=t.writeTree_.findRootMostValueAndPath(e);return n!=null?t.writeTree_.get(n.path).getChild(qt(n.path,e)):null}function j0(t){const e=[],n=t.writeTree_.value;return n!=null?n.isLeafNode()||n.forEachChild(je,(r,i)=>{e.push(new se(r,i))}):t.writeTree_.children.inorderTraversal((r,i)=>{i.value!=null&&e.push(new se(r,i.value))}),e}function wi(t,e){if(ie(e))return t;{const n=bs(t,e);return n!=null?new Ln(new Re(n)):new Ln(t.writeTree_.subtree(e))}}function Hm(t){return t.writeTree_.isEmpty()}function Do(t,e){return s1(fe(),t.writeTree_,e)}function s1(t,e,n){if(e.value!=null)return n.updateChild(t,e.value);{let r=null;return e.children.inorderTraversal((i,s)=>{i===".priority"?(B(s.value!==null,"Priority writes must always be leaf nodes"),r=s.value):n=s1(Je(t,i),s,n)}),!n.getChild(t).isEmpty()&&r!==null&&(n=n.updateChild(Je(t,".priority"),r)),n}}/**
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
 */function o_(t,e){return u1(e,t)}function GV(t,e,n,r,i){B(r>t.lastWriteId,"Stacking an older write on top of newer ones"),i===void 0&&(i=!0),t.allWrites.push({path:e,snap:n,writeId:r,visible:i}),i&&(t.visibleWrites=Za(t.visibleWrites,e,n)),t.lastWriteId=r}function KV(t,e){for(let n=0;n<t.allWrites.length;n++){const r=t.allWrites[n];if(r.writeId===e)return r}return null}function QV(t,e){const n=t.allWrites.findIndex(a=>a.writeId===e);B(n>=0,"removeWrite called with nonexistent writeId.");const r=t.allWrites[n];t.allWrites.splice(n,1);let i=r.visible,s=!1,o=t.allWrites.length-1;for(;i&&o>=0;){const a=t.allWrites[o];a.visible&&(o>=n&&YV(a,r.path)?i=!1:Pn(r.path,a.path)&&(s=!0)),o--}if(i){if(s)return XV(t),!0;if(r.snap)t.visibleWrites=L0(t.visibleWrites,r.path);else{const a=r.children;Zt(a,l=>{t.visibleWrites=L0(t.visibleWrites,Je(r.path,l))})}return!0}else return!1}function YV(t,e){if(t.snap)return Pn(t.path,e);for(const n in t.children)if(t.children.hasOwnProperty(n)&&Pn(Je(t.path,n),e))return!0;return!1}function XV(t){t.visibleWrites=o1(t.allWrites,JV,fe()),t.allWrites.length>0?t.lastWriteId=t.allWrites[t.allWrites.length-1].writeId:t.lastWriteId=-1}function JV(t){return t.visible}function o1(t,e,n){let r=Ln.empty();for(let i=0;i<t.length;++i){const s=t[i];if(e(s)){const o=s.path;let a;if(s.snap)Pn(n,o)?(a=qt(n,o),r=Za(r,a,s.snap)):Pn(o,n)&&(a=qt(o,n),r=Za(r,fe(),s.snap.getChild(a)));else if(s.children){if(Pn(n,o))a=qt(n,o),r=M0(r,a,s.children);else if(Pn(o,n))if(a=qt(o,n),ie(a))r=M0(r,fe(),s.children);else{const l=So(s.children,re(a));if(l){const c=l.getChild(Se(a));r=Za(r,fe(),c)}}}else throw Vo("WriteRecord should have .snap or .children")}}return r}function a1(t,e,n,r,i){if(!r&&!i){const s=bs(t.visibleWrites,e);if(s!=null)return s;{const o=wi(t.visibleWrites,e);if(Hm(o))return n;if(n==null&&!$m(o,fe()))return null;{const a=n||X.EMPTY_NODE;return Do(o,a)}}}else{const s=wi(t.visibleWrites,e);if(!i&&Hm(s))return n;if(!i&&n==null&&!$m(s,fe()))return null;{const o=function(c){return(c.visible||i)&&(!r||!~r.indexOf(c.writeId))&&(Pn(c.path,e)||Pn(e,c.path))},a=o1(t.allWrites,o,e),l=n||X.EMPTY_NODE;return Do(a,l)}}}function ZV(t,e,n){let r=X.EMPTY_NODE;const i=bs(t.visibleWrites,e);if(i)return i.isLeafNode()||i.forEachChild(je,(s,o)=>{r=r.updateImmediateChild(s,o)}),r;if(n){const s=wi(t.visibleWrites,e);return n.forEachChild(je,(o,a)=>{const l=Do(wi(s,new Ee(o)),a);r=r.updateImmediateChild(o,l)}),j0(s).forEach(o=>{r=r.updateImmediateChild(o.name,o.node)}),r}else{const s=wi(t.visibleWrites,e);return j0(s).forEach(o=>{r=r.updateImmediateChild(o.name,o.node)}),r}}function e4(t,e,n,r,i){B(r||i,"Either existingEventSnap or existingServerSnap must exist");const s=Je(e,n);if($m(t.visibleWrites,s))return null;{const o=wi(t.visibleWrites,s);return Hm(o)?i.getChild(n):Do(o,i.getChild(n))}}function t4(t,e,n,r){const i=Je(e,n),s=bs(t.visibleWrites,i);if(s!=null)return s;if(r.isCompleteForChild(n)){const o=wi(t.visibleWrites,i);return Do(o,r.getNode().getImmediateChild(n))}else return null}function n4(t,e){return bs(t.visibleWrites,e)}function r4(t,e,n,r,i,s,o){let a;const l=wi(t.visibleWrites,e),c=bs(l,fe());if(c!=null)a=c;else if(n!=null)a=Do(l,n);else return[];if(a=a.withIndex(o),!a.isEmpty()&&!a.isLeafNode()){const h=[],f=o.getCompare(),m=s?a.getReverseIteratorFrom(r,o):a.getIteratorFrom(r,o);let y=m.getNext();for(;y&&h.length<i;)f(y,r)!==0&&h.push(y),y=m.getNext();return h}else return[]}function i4(){return{visibleWrites:Ln.empty(),allWrites:[],lastWriteId:-1}}function Pd(t,e,n,r){return a1(t.writeTree,t.treePath,e,n,r)}function a_(t,e){return ZV(t.writeTree,t.treePath,e)}function F0(t,e,n,r){return e4(t.writeTree,t.treePath,e,n,r)}function Nd(t,e){return n4(t.writeTree,Je(t.treePath,e))}function s4(t,e,n,r,i,s){return r4(t.writeTree,t.treePath,e,n,r,i,s)}function l_(t,e,n){return t4(t.writeTree,t.treePath,e,n)}function l1(t,e){return u1(Je(t.treePath,e),t.writeTree)}function u1(t,e){return{treePath:t,writeTree:e}}/**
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
 */class o4{constructor(){this.changeMap=new Map}trackChildChange(e){const n=e.type,r=e.childName;B(n==="child_added"||n==="child_changed"||n==="child_removed","Only child changes supported for tracking"),B(r!==".priority","Only non-priority child changes can be tracked.");const i=this.changeMap.get(r);if(i){const s=i.type;if(n==="child_added"&&s==="child_removed")this.changeMap.set(r,Ml(r,e.snapshotNode,i.snapshotNode));else if(n==="child_removed"&&s==="child_added")this.changeMap.delete(r);else if(n==="child_removed"&&s==="child_changed")this.changeMap.set(r,Ol(r,i.oldSnap));else if(n==="child_changed"&&s==="child_added")this.changeMap.set(r,No(r,e.snapshotNode));else if(n==="child_changed"&&s==="child_changed")this.changeMap.set(r,Ml(r,e.snapshotNode,i.oldSnap));else throw Vo("Illegal combination of changes: "+e+" occurred after "+i)}else this.changeMap.set(r,e)}getChanges(){return Array.from(this.changeMap.values())}}/**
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
 */class a4{getCompleteChild(e){return null}getChildAfterChild(e,n,r){return null}}const c1=new a4;class u_{constructor(e,n,r=null){this.writes_=e,this.viewCache_=n,this.optCompleteServerCache_=r}getCompleteChild(e){const n=this.viewCache_.eventCache;if(n.isCompleteForChild(e))return n.getNode().getImmediateChild(e);{const r=this.optCompleteServerCache_!=null?new _s(this.optCompleteServerCache_,!0,!1):this.viewCache_.serverCache;return l_(this.writes_,e,r)}}getChildAfterChild(e,n,r){const i=this.optCompleteServerCache_!=null?this.optCompleteServerCache_:vs(this.viewCache_),s=s4(this.writes_,i,n,1,r,e);return s.length===0?null:s[0]}}/**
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
 */function l4(t){return{filter:t}}function u4(t,e){B(e.eventCache.getNode().isIndexed(t.filter.getIndex()),"Event snap not indexed"),B(e.serverCache.getNode().isIndexed(t.filter.getIndex()),"Server snap not indexed")}function c4(t,e,n,r,i){const s=new o4;let o,a;if(n.type===Nn.OVERWRITE){const c=n;c.source.fromUser?o=qm(t,e,c.path,c.snap,r,i,s):(B(c.source.fromServer,"Unknown source."),a=c.source.tagged||e.serverCache.isFiltered()&&!ie(c.path),o=Dd(t,e,c.path,c.snap,r,i,a,s))}else if(n.type===Nn.MERGE){const c=n;c.source.fromUser?o=h4(t,e,c.path,c.children,r,i,s):(B(c.source.fromServer,"Unknown source."),a=c.source.tagged||e.serverCache.isFiltered(),o=Gm(t,e,c.path,c.children,r,i,a,s))}else if(n.type===Nn.ACK_USER_WRITE){const c=n;c.revert?o=m4(t,e,c.path,r,i,s):o=f4(t,e,c.path,c.affectedTree,r,i,s)}else if(n.type===Nn.LISTEN_COMPLETE)o=p4(t,e,n.path,r,s);else throw Vo("Unknown operation type: "+n.type);const l=s.getChanges();return d4(e,o,l),{viewCache:o,changes:l}}function d4(t,e,n){const r=e.eventCache;if(r.isFullyInitialized()){const i=r.getNode().isLeafNode()||r.getNode().isEmpty(),s=Wm(t);(n.length>0||!t.eventCache.isFullyInitialized()||i&&!r.getNode().equals(s)||!r.getNode().getPriority().equals(s.getPriority()))&&n.push(t1(Wm(e)))}}function d1(t,e,n,r,i,s){const o=e.eventCache;if(Nd(r,n)!=null)return e;{let a,l;if(ie(n))if(B(e.serverCache.isFullyInitialized(),"If change path is empty, we must have complete server data"),e.serverCache.isFiltered()){const c=vs(e),h=c instanceof X?c:X.EMPTY_NODE,f=a_(r,h);a=t.filter.updateFullNode(e.eventCache.getNode(),f,s)}else{const c=Pd(r,vs(e));a=t.filter.updateFullNode(e.eventCache.getNode(),c,s)}else{const c=re(n);if(c===".priority"){B(Ai(n)===1,"Can't have a priority with additional path components");const h=o.getNode();l=e.serverCache.getNode();const f=F0(r,n,h,l);f!=null?a=t.filter.updatePriority(h,f):a=o.getNode()}else{const h=Se(n);let f;if(o.isCompleteForChild(c)){l=e.serverCache.getNode();const m=F0(r,n,o.getNode(),l);m!=null?f=o.getNode().getImmediateChild(c).updateChild(h,m):f=o.getNode().getImmediateChild(c)}else f=l_(r,c,e.serverCache);f!=null?a=t.filter.updateChild(o.getNode(),c,f,h,i,s):a=o.getNode()}}return Ja(e,a,o.isFullyInitialized()||ie(n),t.filter.filtersNodes())}}function Dd(t,e,n,r,i,s,o,a){const l=e.serverCache;let c;const h=o?t.filter:t.filter.getIndexedFilter();if(ie(n))c=h.updateFullNode(l.getNode(),r,null);else if(h.filtersNodes()&&!l.isFiltered()){const y=l.getNode().updateChild(n,r);c=h.updateFullNode(l.getNode(),y,null)}else{const y=re(n);if(!l.isCompleteForPath(n)&&Ai(n)>1)return e;const T=Se(n),b=l.getNode().getImmediateChild(y).updateChild(T,r);y===".priority"?c=h.updatePriority(l.getNode(),b):c=h.updateChild(l.getNode(),y,b,T,c1,null)}const f=i1(e,c,l.isFullyInitialized()||ie(n),h.filtersNodes()),m=new u_(i,f,s);return d1(t,f,n,i,m,a)}function qm(t,e,n,r,i,s,o){const a=e.eventCache;let l,c;const h=new u_(i,e,s);if(ie(n))c=t.filter.updateFullNode(e.eventCache.getNode(),r,o),l=Ja(e,c,!0,t.filter.filtersNodes());else{const f=re(n);if(f===".priority")c=t.filter.updatePriority(e.eventCache.getNode(),r),l=Ja(e,c,a.isFullyInitialized(),a.isFiltered());else{const m=Se(n),y=a.getNode().getImmediateChild(f);let T;if(ie(m))T=r;else{const A=h.getCompleteChild(f);A!=null?Hk(m)===".priority"&&A.getChild(Gk(m)).isEmpty()?T=A:T=A.updateChild(m,r):T=X.EMPTY_NODE}if(y.equals(T))l=e;else{const A=t.filter.updateChild(a.getNode(),f,T,m,h,o);l=Ja(e,A,a.isFullyInitialized(),t.filter.filtersNodes())}}}return l}function V0(t,e){return t.eventCache.isCompleteForChild(e)}function h4(t,e,n,r,i,s,o){let a=e;return r.foreach((l,c)=>{const h=Je(n,l);V0(e,re(h))&&(a=qm(t,a,h,c,i,s,o))}),r.foreach((l,c)=>{const h=Je(n,l);V0(e,re(h))||(a=qm(t,a,h,c,i,s,o))}),a}function U0(t,e,n){return n.foreach((r,i)=>{e=e.updateChild(r,i)}),e}function Gm(t,e,n,r,i,s,o,a){if(e.serverCache.getNode().isEmpty()&&!e.serverCache.isFullyInitialized())return e;let l=e,c;ie(n)?c=r:c=new Re(null).setTree(n,r);const h=e.serverCache.getNode();return c.children.inorderTraversal((f,m)=>{if(h.hasChild(f)){const y=e.serverCache.getNode().getImmediateChild(f),T=U0(t,y,m);l=Dd(t,l,new Ee(f),T,i,s,o,a)}}),c.children.inorderTraversal((f,m)=>{const y=!e.serverCache.isCompleteForChild(f)&&m.value===null;if(!h.hasChild(f)&&!y){const T=e.serverCache.getNode().getImmediateChild(f),A=U0(t,T,m);l=Dd(t,l,new Ee(f),A,i,s,o,a)}}),l}function f4(t,e,n,r,i,s,o){if(Nd(i,n)!=null)return e;const a=e.serverCache.isFiltered(),l=e.serverCache;if(r.value!=null){if(ie(n)&&l.isFullyInitialized()||l.isCompleteForPath(n))return Dd(t,e,n,l.getNode().getChild(n),i,s,a,o);if(ie(n)){let c=new Re(null);return l.getNode().forEachChild(ss,(h,f)=>{c=c.set(new Ee(h),f)}),Gm(t,e,n,c,i,s,a,o)}else return e}else{let c=new Re(null);return r.foreach((h,f)=>{const m=Je(n,h);l.isCompleteForPath(m)&&(c=c.set(h,l.getNode().getChild(m)))}),Gm(t,e,n,c,i,s,a,o)}}function p4(t,e,n,r,i){const s=e.serverCache,o=i1(e,s.getNode(),s.isFullyInitialized()||ie(n),s.isFiltered());return d1(t,o,n,r,c1,i)}function m4(t,e,n,r,i,s){let o;if(Nd(r,n)!=null)return e;{const a=new u_(r,e,i),l=e.eventCache.getNode();let c;if(ie(n)||re(n)===".priority"){let h;if(e.serverCache.isFullyInitialized())h=Pd(r,vs(e));else{const f=e.serverCache.getNode();B(f instanceof X,"serverChildren would be complete if leaf node"),h=a_(r,f)}h=h,c=t.filter.updateFullNode(l,h,s)}else{const h=re(n);let f=l_(r,h,e.serverCache);f==null&&e.serverCache.isCompleteForChild(h)&&(f=l.getImmediateChild(h)),f!=null?c=t.filter.updateChild(l,h,f,Se(n),a,s):e.eventCache.getNode().hasChild(h)?c=t.filter.updateChild(l,h,X.EMPTY_NODE,Se(n),a,s):c=l,c.isEmpty()&&e.serverCache.isFullyInitialized()&&(o=Pd(r,vs(e)),o.isLeafNode()&&(c=t.filter.updateFullNode(c,o,s)))}return o=e.serverCache.isFullyInitialized()||Nd(r,fe())!=null,Ja(e,c,o,t.filter.filtersNodes())}}/**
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
 */class g4{constructor(e,n){this.query_=e,this.eventRegistrations_=[];const r=this.query_._queryParams,i=new n_(r.getIndex()),s=DV(r);this.processor_=l4(s);const o=n.serverCache,a=n.eventCache,l=i.updateFullNode(X.EMPTY_NODE,o.getNode(),null),c=s.updateFullNode(X.EMPTY_NODE,a.getNode(),null),h=new _s(l,o.isFullyInitialized(),i.filtersNodes()),f=new _s(c,a.isFullyInitialized(),s.filtersNodes());this.viewCache_=Nh(f,h),this.eventGenerator_=new zV(this.query_)}get query(){return this.query_}}function y4(t){return t.viewCache_.serverCache.getNode()}function _4(t,e){const n=vs(t.viewCache_);return n&&(t.query._queryParams.loadsAllData()||!ie(e)&&!n.getImmediateChild(re(e)).isEmpty())?n.getChild(e):null}function B0(t){return t.eventRegistrations_.length===0}function v4(t,e){t.eventRegistrations_.push(e)}function z0(t,e,n){const r=[];if(n){B(e==null,"A cancel should cancel all event registrations.");const i=t.query._path;t.eventRegistrations_.forEach(s=>{const o=s.createCancelEvent(n,i);o&&r.push(o)})}if(e){let i=[];for(let s=0;s<t.eventRegistrations_.length;++s){const o=t.eventRegistrations_[s];if(!o.matches(e))i.push(o);else if(e.hasAnyCallback()){i=i.concat(t.eventRegistrations_.slice(s+1));break}}t.eventRegistrations_=i}else t.eventRegistrations_=[];return r}function W0(t,e,n,r){e.type===Nn.MERGE&&e.source.queryId!==null&&(B(vs(t.viewCache_),"We should always have a full cache before handling merges"),B(Wm(t.viewCache_),"Missing event cache, even though we have a server cache"));const i=t.viewCache_,s=c4(t.processor_,i,e,n,r);return u4(t.processor_,s.viewCache),B(s.viewCache.serverCache.isFullyInitialized()||!i.serverCache.isFullyInitialized(),"Once a server snap is complete, it should never go back"),t.viewCache_=s.viewCache,h1(t,s.changes,s.viewCache.eventCache.getNode(),null)}function w4(t,e){const n=t.viewCache_.eventCache,r=[];return n.getNode().isLeafNode()||n.getNode().forEachChild(je,(s,o)=>{r.push(No(s,o))}),n.isFullyInitialized()&&r.push(t1(n.getNode())),h1(t,r,n.getNode(),e)}function h1(t,e,n,r){const i=r?[r]:t.eventRegistrations_;return WV(t.eventGenerator_,e,n,i)}/**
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
 */let Od;class E4{constructor(){this.views=new Map}}function T4(t){B(!Od,"__referenceConstructor has already been defined"),Od=t}function S4(){return B(Od,"Reference.ts has not been loaded"),Od}function I4(t){return t.views.size===0}function c_(t,e,n,r){const i=e.source.queryId;if(i!==null){const s=t.views.get(i);return B(s!=null,"SyncTree gave us an op for an invalid query."),W0(s,e,n,r)}else{let s=[];for(const o of t.views.values())s=s.concat(W0(o,e,n,r));return s}}function x4(t,e,n,r,i){const s=e._queryIdentifier,o=t.views.get(s);if(!o){let a=Pd(n,i?r:null),l=!1;a?l=!0:r instanceof X?(a=a_(n,r),l=!1):(a=X.EMPTY_NODE,l=!1);const c=Nh(new _s(a,l,!1),new _s(r,i,!1));return new g4(e,c)}return o}function C4(t,e,n,r,i,s){const o=x4(t,e,r,i,s);return t.views.has(e._queryIdentifier)||t.views.set(e._queryIdentifier,o),v4(o,n),w4(o,n)}function k4(t,e,n,r){const i=e._queryIdentifier,s=[];let o=[];const a=Ri(t);if(i==="default")for(const[l,c]of t.views.entries())o=o.concat(z0(c,n,r)),B0(c)&&(t.views.delete(l),c.query._queryParams.loadsAllData()||s.push(c.query));else{const l=t.views.get(i);l&&(o=o.concat(z0(l,n,r)),B0(l)&&(t.views.delete(i),l.query._queryParams.loadsAllData()||s.push(l.query)))}return a&&!Ri(t)&&s.push(new(S4())(e._repo,e._path)),{removed:s,events:o}}function f1(t){const e=[];for(const n of t.views.values())n.query._queryParams.loadsAllData()||e.push(n);return e}function mo(t,e){let n=null;for(const r of t.views.values())n=n||_4(r,e);return n}function p1(t,e){if(e._queryParams.loadsAllData())return Dh(t);{const r=e._queryIdentifier;return t.views.get(r)}}function m1(t,e){return p1(t,e)!=null}function Ri(t){return Dh(t)!=null}function Dh(t){for(const e of t.views.values())if(e.query._queryParams.loadsAllData())return e;return null}/**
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
 */let Md;function A4(t){B(!Md,"__referenceConstructor has already been defined"),Md=t}function R4(){return B(Md,"Reference.ts has not been loaded"),Md}let b4=1;class $0{constructor(e){this.listenProvider_=e,this.syncPointTree_=new Re(null),this.pendingWriteTree_=i4(),this.tagToQueryMap=new Map,this.queryToTagMap=new Map}}function g1(t,e,n,r,i){return GV(t.pendingWriteTree_,e,n,r,i),i?hu(t,new ys(r1(),e,n)):[]}function Ji(t,e,n=!1){const r=KV(t.pendingWriteTree_,e);if(QV(t.pendingWriteTree_,e)){let s=new Re(null);return r.snap!=null?s=s.set(fe(),!0):Zt(r.children,o=>{s=s.set(new Ee(o),!0)}),hu(t,new bd(r.path,s,n))}else return[]}function Oh(t,e,n){return hu(t,new ys(i_(),e,n))}function P4(t,e,n){const r=Re.fromObject(n);return hu(t,new Fl(i_(),e,r))}function N4(t,e){return hu(t,new jl(i_(),e))}function D4(t,e,n){const r=h_(t,n);if(r){const i=f_(r),s=i.path,o=i.queryId,a=qt(s,e),l=new jl(s_(o),a);return p_(t,s,l)}else return[]}function Km(t,e,n,r,i=!1){const s=e._path,o=t.syncPointTree_.get(s);let a=[];if(o&&(e._queryIdentifier==="default"||m1(o,e))){const l=k4(o,e,n,r);I4(o)&&(t.syncPointTree_=t.syncPointTree_.remove(s));const c=l.removed;if(a=l.events,!i){const h=c.findIndex(m=>m._queryParams.loadsAllData())!==-1,f=t.syncPointTree_.findOnPath(s,(m,y)=>Ri(y));if(h&&!f){const m=t.syncPointTree_.subtree(s);if(!m.isEmpty()){const y=L4(m);for(let T=0;T<y.length;++T){const A=y[T],b=A.query,C=v1(t,A);t.listenProvider_.startListening(el(b),Ld(t,b),C.hashFn,C.onComplete)}}}!f&&c.length>0&&!r&&(h?t.listenProvider_.stopListening(el(e),null):c.forEach(m=>{const y=t.queryToTagMap.get(Mh(m));t.listenProvider_.stopListening(el(m),y)}))}j4(t,c)}return a}function O4(t,e,n,r){const i=h_(t,r);if(i!=null){const s=f_(i),o=s.path,a=s.queryId,l=qt(o,e),c=new ys(s_(a),l,n);return p_(t,o,c)}else return[]}function M4(t,e,n,r){const i=h_(t,r);if(i){const s=f_(i),o=s.path,a=s.queryId,l=qt(o,e),c=Re.fromObject(n),h=new Fl(s_(a),l,c);return p_(t,o,h)}else return[]}function H0(t,e,n,r=!1){const i=e._path;let s=null,o=!1;t.syncPointTree_.foreachOnPath(i,(m,y)=>{const T=qt(m,i);s=s||mo(y,T),o=o||Ri(y)});let a=t.syncPointTree_.get(i);a?(o=o||Ri(a),s=s||mo(a,fe())):(a=new E4,t.syncPointTree_=t.syncPointTree_.set(i,a));let l;s!=null?l=!0:(l=!1,s=X.EMPTY_NODE,t.syncPointTree_.subtree(i).foreachChild((y,T)=>{const A=mo(T,fe());A&&(s=s.updateImmediateChild(y,A))}));const c=m1(a,e);if(!c&&!e._queryParams.loadsAllData()){const m=Mh(e);B(!t.queryToTagMap.has(m),"View does not exist, but we have a tag");const y=F4();t.queryToTagMap.set(m,y),t.tagToQueryMap.set(y,m)}const h=o_(t.pendingWriteTree_,i);let f=C4(a,e,n,h,s,l);if(!c&&!o&&!r){const m=p1(a,e);f=f.concat(V4(t,e,m))}return f}function d_(t,e,n){const i=t.pendingWriteTree_,s=t.syncPointTree_.findOnPath(e,(o,a)=>{const l=qt(o,e),c=mo(a,l);if(c)return c});return a1(i,e,s,n,!0)}function hu(t,e){return y1(e,t.syncPointTree_,null,o_(t.pendingWriteTree_,fe()))}function y1(t,e,n,r){if(ie(t.path))return _1(t,e,n,r);{const i=e.get(fe());n==null&&i!=null&&(n=mo(i,fe()));let s=[];const o=re(t.path),a=t.operationForChild(o),l=e.children.get(o);if(l&&a){const c=n?n.getImmediateChild(o):null,h=l1(r,o);s=s.concat(y1(a,l,c,h))}return i&&(s=s.concat(c_(i,t,r,n))),s}}function _1(t,e,n,r){const i=e.get(fe());n==null&&i!=null&&(n=mo(i,fe()));let s=[];return e.children.inorderTraversal((o,a)=>{const l=n?n.getImmediateChild(o):null,c=l1(r,o),h=t.operationForChild(o);h&&(s=s.concat(_1(h,a,l,c)))}),i&&(s=s.concat(c_(i,t,r,n))),s}function v1(t,e){const n=e.query,r=Ld(t,n);return{hashFn:()=>(y4(e)||X.EMPTY_NODE).hash(),onComplete:i=>{if(i==="ok")return r?D4(t,n._path,r):N4(t,n._path);{const s=OF(i,n);return Km(t,n,null,s)}}}}function Ld(t,e){const n=Mh(e);return t.queryToTagMap.get(n)}function Mh(t){return t._path.toString()+"$"+t._queryIdentifier}function h_(t,e){return t.tagToQueryMap.get(e)}function f_(t){const e=t.indexOf("$");return B(e!==-1&&e<t.length-1,"Bad queryKey."),{queryId:t.substr(e+1),path:new Ee(t.substr(0,e))}}function p_(t,e,n){const r=t.syncPointTree_.get(e);B(r,"Missing sync point for query tag that we're tracking");const i=o_(t.pendingWriteTree_,e);return c_(r,n,i,null)}function L4(t){return t.fold((e,n,r)=>{if(n&&Ri(n))return[Dh(n)];{let i=[];return n&&(i=f1(n)),Zt(r,(s,o)=>{i=i.concat(o)}),i}})}function el(t){return t._queryParams.loadsAllData()&&!t._queryParams.isDefault()?new(R4())(t._repo,t._path):t}function j4(t,e){for(let n=0;n<e.length;++n){const r=e[n];if(!r._queryParams.loadsAllData()){const i=Mh(r),s=t.queryToTagMap.get(i);t.queryToTagMap.delete(i),t.tagToQueryMap.delete(s)}}}function F4(){return b4++}function V4(t,e,n){const r=e._path,i=Ld(t,e),s=v1(t,n),o=t.listenProvider_.startListening(el(e),i,s.hashFn,s.onComplete),a=t.syncPointTree_.subtree(r);if(i)B(!Ri(a.value),"If we're adding a query, it shouldn't be shadowed");else{const l=a.fold((c,h,f)=>{if(!ie(c)&&h&&Ri(h))return[Dh(h).query];{let m=[];return h&&(m=m.concat(f1(h).map(y=>y.query))),Zt(f,(y,T)=>{m=m.concat(T)}),m}});for(let c=0;c<l.length;++c){const h=l[c];t.listenProvider_.stopListening(el(h),Ld(t,h))}}return o}/**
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
 */class m_{constructor(e){this.node_=e}getImmediateChild(e){const n=this.node_.getImmediateChild(e);return new m_(n)}node(){return this.node_}}class g_{constructor(e,n){this.syncTree_=e,this.path_=n}getImmediateChild(e){const n=Je(this.path_,e);return new g_(this.syncTree_,n)}node(){return d_(this.syncTree_,this.path_)}}const U4=function(t){return t=t||{},t.timestamp=t.timestamp||new Date().getTime(),t},q0=function(t,e,n){if(!t||typeof t!="object")return t;if(B(".sv"in t,"Unexpected leaf node or priority contents"),typeof t[".sv"]=="string")return B4(t[".sv"],e,n);if(typeof t[".sv"]=="object")return z4(t[".sv"],e);B(!1,"Unexpected server value: "+JSON.stringify(t,null,2))},B4=function(t,e,n){switch(t){case"timestamp":return n.timestamp;default:B(!1,"Unexpected server value: "+t)}},z4=function(t,e,n){t.hasOwnProperty("increment")||B(!1,"Unexpected server value: "+JSON.stringify(t,null,2));const r=t.increment;typeof r!="number"&&B(!1,"Unexpected increment value: "+r);const i=e.node();if(B(i!==null&&typeof i<"u","Expected ChildrenNode.EMPTY_NODE for nulls"),!i.isLeafNode())return r;const o=i.getValue();return typeof o!="number"?r:o+r},W4=function(t,e,n,r){return y_(e,new g_(n,t),r)},w1=function(t,e,n){return y_(t,new m_(e),n)};function y_(t,e,n){const r=t.getPriority().val(),i=q0(r,e.getImmediateChild(".priority"),n);let s;if(t.isLeafNode()){const o=t,a=q0(o.getValue(),e,n);return a!==o.getValue()||i!==o.getPriority().val()?new it(a,ht(i)):t}else{const o=t;return s=o,i!==o.getPriority().val()&&(s=s.updatePriority(new it(i))),o.forEachChild(je,(a,l)=>{const c=y_(l,e.getImmediateChild(a),n);c!==l&&(s=s.updateImmediateChild(a,c))}),s}}/**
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
 */class __{constructor(e="",n=null,r={children:{},childCount:0}){this.name=e,this.parent=n,this.node=r}}function v_(t,e){let n=e instanceof Ee?e:new Ee(e),r=t,i=re(n);for(;i!==null;){const s=So(r.node.children,i)||{children:{},childCount:0};r=new __(i,r,s),n=Se(n),i=re(n)}return r}function Go(t){return t.node.value}function E1(t,e){t.node.value=e,Qm(t)}function T1(t){return t.node.childCount>0}function $4(t){return Go(t)===void 0&&!T1(t)}function Lh(t,e){Zt(t.node.children,(n,r)=>{e(new __(n,t,r))})}function S1(t,e,n,r){n&&e(t),Lh(t,i=>{S1(i,e,!0)})}function H4(t,e,n){let r=t.parent;for(;r!==null;){if(e(r))return!0;r=r.parent}return!1}function fu(t){return new Ee(t.parent===null?t.name:fu(t.parent)+"/"+t.name)}function Qm(t){t.parent!==null&&q4(t.parent,t.name,t)}function q4(t,e,n){const r=$4(n),i=rr(t.node.children,e);r&&i?(delete t.node.children[e],t.node.childCount--,Qm(t)):!r&&!i&&(t.node.children[e]=n.node,t.node.childCount++,Qm(t))}/**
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
 */const G4=/[\[\].#$\/\u0000-\u001F\u007F]/,K4=/[\[\].#$\u0000-\u001F\u007F]/,sp=10*1024*1024,I1=function(t){return typeof t=="string"&&t.length!==0&&!G4.test(t)},x1=function(t){return typeof t=="string"&&t.length!==0&&!K4.test(t)},Q4=function(t){return t&&(t=t.replace(/^\/*\.info(\/|$)/,"/")),x1(t)},G0=function(t){return t===null||typeof t=="string"||typeof t=="number"&&!Gy(t)||t&&typeof t=="object"&&rr(t,".sv")},C1=function(t,e,n,r){r&&e===void 0||w_(Yg(t,"value"),e,n)},w_=function(t,e,n){const r=n instanceof Ee?new fV(n,t):n;if(e===void 0)throw new Error(t+"contains undefined "+Hi(r));if(typeof e=="function")throw new Error(t+"contains a function "+Hi(r)+" with contents = "+e.toString());if(Gy(e))throw new Error(t+"contains "+e.toString()+" "+Hi(r));if(typeof e=="string"&&e.length>sp/3&&oh(e)>sp)throw new Error(t+"contains a string greater than "+sp+" utf8 bytes "+Hi(r)+" ('"+e.substring(0,50)+"...')");if(e&&typeof e=="object"){let i=!1,s=!1;if(Zt(e,(o,a)=>{if(o===".value")i=!0;else if(o!==".priority"&&o!==".sv"&&(s=!0,!I1(o)))throw new Error(t+" contains an invalid key ("+o+") "+Hi(r)+`.  Keys must be non-empty strings and can't contain ".", "#", "$", "/", "[", or "]"`);pV(r,o),w_(t,a,r),mV(r)}),i&&s)throw new Error(t+' contains ".value" child '+Hi(r)+" in addition to actual children.")}},E_=function(t,e,n,r){if(!x1(n))throw new Error(Yg(t,e)+'was an invalid path = "'+n+`". Paths must be non-empty strings and can't contain ".", "#", "$", "[", or "]"`)},Y4=function(t,e,n,r){n&&(n=n.replace(/^\/*\.info(\/|$)/,"/")),E_(t,e,n)},k1=function(t,e){if(re(e)===".info")throw new Error(t+" failed = Can't modify data under /.info/")},X4=function(t,e){const n=e.path.toString();if(typeof e.repoInfo.host!="string"||e.repoInfo.host.length===0||!I1(e.repoInfo.namespace)&&e.repoInfo.host.split(":")[0]!=="localhost"||n.length!==0&&!Q4(n))throw new Error(Yg(t,"url")+`must be a valid firebase URL and the path can't contain ".", "#", "$", "[", or "]".`)};/**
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
 */class J4{constructor(){this.eventLists_=[],this.recursionDepth_=0}}function T_(t,e){let n=null;for(let r=0;r<e.length;r++){const i=e[r],s=i.getPath();n!==null&&!Jy(s,n.path)&&(t.eventLists_.push(n),n=null),n===null&&(n={events:[],path:s}),n.events.push(i)}n&&t.eventLists_.push(n)}function A1(t,e,n){T_(t,n),R1(t,r=>Jy(r,e))}function Mr(t,e,n){T_(t,n),R1(t,r=>Pn(r,e)||Pn(e,r))}function R1(t,e){t.recursionDepth_++;let n=!0;for(let r=0;r<t.eventLists_.length;r++){const i=t.eventLists_[r];if(i){const s=i.path;e(s)?(Z4(t.eventLists_[r]),t.eventLists_[r]=null):n=!1}}n&&(t.eventLists_=[]),t.recursionDepth_--}function Z4(t){for(let e=0;e<t.events.length;e++){const n=t.events[e];if(n!==null){t.events[e]=null;const r=n.getEventRunner();Ya&&At("event: "+n.toString()),qo(r)}}}/**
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
 */const e6="repo_interrupt",t6=25;class n6{constructor(e,n,r,i){this.repoInfo_=e,this.forceRestClient_=n,this.authTokenProvider_=r,this.appCheckProvider_=i,this.dataUpdateCount=0,this.statsListener_=null,this.eventQueue_=new J4,this.nextWriteId_=1,this.interceptServerDataCallback_=null,this.onDisconnect_=Rd(),this.transactionQueueTree_=new __,this.persistentConnection_=null,this.key=this.repoInfo_.toURLString()}toString(){return(this.repoInfo_.secure?"https://":"http://")+this.repoInfo_.host}}function r6(t,e,n){if(t.stats_=Yy(t.repoInfo_),t.forceRestClient_||FF())t.server_=new Ad(t.repoInfo_,(r,i,s,o)=>{K0(t,r,i,s,o)},t.authTokenProvider_,t.appCheckProvider_),setTimeout(()=>Q0(t,!0),0);else{if(typeof n<"u"&&n!==null){if(typeof n!="object")throw new Error("Only objects are supported for option databaseAuthVariableOverride");try{lt(n)}catch(r){throw new Error("Invalid authOverride provided: "+r)}}t.persistentConnection_=new xr(t.repoInfo_,e,(r,i,s,o)=>{K0(t,r,i,s,o)},r=>{Q0(t,r)},r=>{i6(t,r)},t.authTokenProvider_,t.appCheckProvider_,n),t.server_=t.persistentConnection_}t.authTokenProvider_.addTokenChangeListener(r=>{t.server_.refreshAuthToken(r)}),t.appCheckProvider_.addTokenChangeListener(r=>{t.server_.refreshAppCheckToken(r.token)}),t.statsReporter_=WF(t.repoInfo_,()=>new BV(t.stats_,t.server_)),t.infoData_=new LV,t.infoSyncTree_=new $0({startListening:(r,i,s,o)=>{let a=[];const l=t.infoData_.getNode(r._path);return l.isEmpty()||(a=Oh(t.infoSyncTree_,r._path,l),setTimeout(()=>{o("ok")},0)),a},stopListening:()=>{}}),I_(t,"connected",!1),t.serverSyncTree_=new $0({startListening:(r,i,s,o)=>(t.server_.listen(r,s,i,(a,l)=>{const c=o(a,l);Mr(t.eventQueue_,r._path,c)}),[]),stopListening:(r,i)=>{t.server_.unlisten(r,i)}})}function b1(t){const n=t.infoData_.getNode(new Ee(".info/serverTimeOffset")).val()||0;return new Date().getTime()+n}function S_(t){return U4({timestamp:b1(t)})}function K0(t,e,n,r,i){t.dataUpdateCount++;const s=new Ee(e);n=t.interceptServerDataCallback_?t.interceptServerDataCallback_(e,n):n;let o=[];if(i)if(r){const l=ad(n,c=>ht(c));o=M4(t.serverSyncTree_,s,l,i)}else{const l=ht(n);o=O4(t.serverSyncTree_,s,l,i)}else if(r){const l=ad(n,c=>ht(c));o=P4(t.serverSyncTree_,s,l)}else{const l=ht(n);o=Oh(t.serverSyncTree_,s,l)}let a=s;o.length>0&&(a=jh(t,s)),Mr(t.eventQueue_,a,o)}function Q0(t,e){I_(t,"connected",e),e===!1&&o6(t)}function i6(t,e){Zt(e,(n,r)=>{I_(t,n,r)})}function I_(t,e,n){const r=new Ee("/.info/"+e),i=ht(n);t.infoData_.updateSnapshot(r,i);const s=Oh(t.infoSyncTree_,r,i);Mr(t.eventQueue_,r,s)}function P1(t){return t.nextWriteId_++}function s6(t,e,n,r,i){x_(t,"set",{path:e.toString(),value:n,priority:r});const s=S_(t),o=ht(n,r),a=d_(t.serverSyncTree_,e),l=w1(o,a,s),c=P1(t),h=g1(t.serverSyncTree_,e,l,c,!0);T_(t.eventQueue_,h),t.server_.put(e.toString(),o.val(!0),(m,y)=>{const T=m==="ok";T||Jt("set at "+e+" failed: "+m);const A=Ji(t.serverSyncTree_,c,!T);Mr(t.eventQueue_,e,A),u6(t,i,m,y)});const f=j1(t,e);jh(t,f),Mr(t.eventQueue_,f,[])}function o6(t){x_(t,"onDisconnectEvents");const e=S_(t),n=Rd();zm(t.onDisconnect_,fe(),(i,s)=>{const o=W4(i,s,t.serverSyncTree_,e);n1(n,i,o)});let r=[];zm(n,fe(),(i,s)=>{r=r.concat(Oh(t.serverSyncTree_,i,s));const o=j1(t,i);jh(t,o)}),t.onDisconnect_=Rd(),Mr(t.eventQueue_,fe(),r)}function a6(t,e,n){let r;re(e._path)===".info"?r=H0(t.infoSyncTree_,e,n):r=H0(t.serverSyncTree_,e,n),A1(t.eventQueue_,e._path,r)}function N1(t,e,n){let r;re(e._path)===".info"?r=Km(t.infoSyncTree_,e,n):r=Km(t.serverSyncTree_,e,n),A1(t.eventQueue_,e._path,r)}function l6(t){t.persistentConnection_&&t.persistentConnection_.interrupt(e6)}function x_(t,...e){let n="";t.persistentConnection_&&(n=t.persistentConnection_.id+":"),At(n,...e)}function u6(t,e,n,r){e&&qo(()=>{if(n==="ok")e(null);else{const i=(n||"error").toUpperCase();let s=i;r&&(s+=": "+r);const o=new Error(s);o.code=i,e(o)}})}function D1(t,e,n){return d_(t.serverSyncTree_,e,n)||X.EMPTY_NODE}function C_(t,e=t.transactionQueueTree_){if(e||Fh(t,e),Go(e)){const n=M1(t,e);B(n.length>0,"Sending zero length transaction queue"),n.every(i=>i.status===0)&&c6(t,fu(e),n)}else T1(e)&&Lh(e,n=>{C_(t,n)})}function c6(t,e,n){const r=n.map(c=>c.currentWriteId),i=D1(t,e,r);let s=i;const o=i.hash();for(let c=0;c<n.length;c++){const h=n[c];B(h.status===0,"tryToSendTransactionQueue_: items in queue should all be run."),h.status=1,h.retryCount++;const f=qt(e,h.path);s=s.updateChild(f,h.currentOutputSnapshotRaw)}const a=s.val(!0),l=e;t.server_.put(l.toString(),a,c=>{x_(t,"transaction put response",{path:l.toString(),status:c});let h=[];if(c==="ok"){const f=[];for(let m=0;m<n.length;m++)n[m].status=2,h=h.concat(Ji(t.serverSyncTree_,n[m].currentWriteId)),n[m].onComplete&&f.push(()=>n[m].onComplete(null,!0,n[m].currentOutputSnapshotResolved)),n[m].unwatcher();Fh(t,v_(t.transactionQueueTree_,e)),C_(t,t.transactionQueueTree_),Mr(t.eventQueue_,e,h);for(let m=0;m<f.length;m++)qo(f[m])}else{if(c==="datastale")for(let f=0;f<n.length;f++)n[f].status===3?n[f].status=4:n[f].status=0;else{Jt("transaction at "+l.toString()+" failed: "+c);for(let f=0;f<n.length;f++)n[f].status=4,n[f].abortReason=c}jh(t,e)}},o)}function jh(t,e){const n=O1(t,e),r=fu(n),i=M1(t,n);return d6(t,i,r),r}function d6(t,e,n){if(e.length===0)return;const r=[];let i=[];const o=e.filter(a=>a.status===0).map(a=>a.currentWriteId);for(let a=0;a<e.length;a++){const l=e[a],c=qt(n,l.path);let h=!1,f;if(B(c!==null,"rerunTransactionsUnderNode_: relativePath should not be null."),l.status===4)h=!0,f=l.abortReason,i=i.concat(Ji(t.serverSyncTree_,l.currentWriteId,!0));else if(l.status===0)if(l.retryCount>=t6)h=!0,f="maxretry",i=i.concat(Ji(t.serverSyncTree_,l.currentWriteId,!0));else{const m=D1(t,l.path,o);l.currentInputSnapshot=m;const y=e[a].update(m.val());if(y!==void 0){w_("transaction failed: Data returned ",y,l.path);let T=ht(y);typeof y=="object"&&y!=null&&rr(y,".priority")||(T=T.updatePriority(m.getPriority()));const b=l.currentWriteId,C=S_(t),S=w1(T,m,C);l.currentOutputSnapshotRaw=T,l.currentOutputSnapshotResolved=S,l.currentWriteId=P1(t),o.splice(o.indexOf(b),1),i=i.concat(g1(t.serverSyncTree_,l.path,S,l.currentWriteId,l.applyLocally)),i=i.concat(Ji(t.serverSyncTree_,b,!0))}else h=!0,f="nodata",i=i.concat(Ji(t.serverSyncTree_,l.currentWriteId,!0))}Mr(t.eventQueue_,n,i),i=[],h&&(e[a].status=2,function(m){setTimeout(m,Math.floor(0))}(e[a].unwatcher),e[a].onComplete&&(f==="nodata"?r.push(()=>e[a].onComplete(null,!1,e[a].currentInputSnapshot)):r.push(()=>e[a].onComplete(new Error(f),!1,null))))}Fh(t,t.transactionQueueTree_);for(let a=0;a<r.length;a++)qo(r[a]);C_(t,t.transactionQueueTree_)}function O1(t,e){let n,r=t.transactionQueueTree_;for(n=re(e);n!==null&&Go(r)===void 0;)r=v_(r,n),e=Se(e),n=re(e);return r}function M1(t,e){const n=[];return L1(t,e,n),n.sort((r,i)=>r.order-i.order),n}function L1(t,e,n){const r=Go(e);if(r)for(let i=0;i<r.length;i++)n.push(r[i]);Lh(e,i=>{L1(t,i,n)})}function Fh(t,e){const n=Go(e);if(n){let r=0;for(let i=0;i<n.length;i++)n[i].status!==2&&(n[r]=n[i],r++);n.length=r,E1(e,n.length>0?n:void 0)}Lh(e,r=>{Fh(t,r)})}function j1(t,e){const n=fu(O1(t,e)),r=v_(t.transactionQueueTree_,e);return H4(r,i=>{op(t,i)}),op(t,r),S1(r,i=>{op(t,i)}),n}function op(t,e){const n=Go(e);if(n){const r=[];let i=[],s=-1;for(let o=0;o<n.length;o++)n[o].status===3||(n[o].status===1?(B(s===o-1,"All SENT items should be at beginning of queue."),s=o,n[o].status=3,n[o].abortReason="set"):(B(n[o].status===0,"Unexpected transaction status in abort"),n[o].unwatcher(),i=i.concat(Ji(t.serverSyncTree_,n[o].currentWriteId,!0)),n[o].onComplete&&r.push(n[o].onComplete.bind(null,new Error("set"),!1,null))));s===-1?E1(e,void 0):n.length=s+1,Mr(t.eventQueue_,fu(e),i);for(let o=0;o<r.length;o++)qo(r[o])}}/**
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
 */function h6(t){let e="";const n=t.split("/");for(let r=0;r<n.length;r++)if(n[r].length>0){let i=n[r];try{i=decodeURIComponent(i.replace(/\+/g," "))}catch{}e+="/"+i}return e}function f6(t){const e={};t.charAt(0)==="?"&&(t=t.substring(1));for(const n of t.split("&")){if(n.length===0)continue;const r=n.split("=");r.length===2?e[decodeURIComponent(r[0])]=decodeURIComponent(r[1]):Jt(`Invalid query segment '${n}' in query '${t}'`)}return e}const Y0=function(t,e){const n=p6(t),r=n.namespace;n.domain==="firebase.com"&&Or(n.host+" is no longer supported. Please use <YOUR FIREBASE>.firebaseio.com instead"),(!r||r==="undefined")&&n.domain!=="localhost"&&Or("Cannot parse Firebase url. Please use https://<YOUR FIREBASE>.firebaseio.com"),n.secure||RF();const i=n.scheme==="ws"||n.scheme==="wss";return{repoInfo:new Lk(n.host,n.secure,r,i,e,"",r!==n.subdomain),path:new Ee(n.pathString)}},p6=function(t){let e="",n="",r="",i="",s="",o=!0,a="https",l=443;if(typeof t=="string"){let c=t.indexOf("//");c>=0&&(a=t.substring(0,c-1),t=t.substring(c+2));let h=t.indexOf("/");h===-1&&(h=t.length);let f=t.indexOf("?");f===-1&&(f=t.length),e=t.substring(0,Math.min(h,f)),h<f&&(i=h6(t.substring(h,f)));const m=f6(t.substring(Math.min(t.length,f)));c=e.indexOf(":"),c>=0?(o=a==="https"||a==="wss",l=parseInt(e.substring(c+1),10)):c=e.length;const y=e.slice(0,c);if(y.toLowerCase()==="localhost")n="localhost";else if(y.split(".").length<=2)n=y;else{const T=e.indexOf(".");r=e.substring(0,T).toLowerCase(),n=e.substring(T+1),s=r}"ns"in m&&(s=m.ns)}return{host:e,port:l,domain:n,subdomain:r,secure:o,scheme:a,pathString:i,namespace:s}};/**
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
 */const X0="-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz",m6=function(){let t=0;const e=[];return function(n){const r=n===t;t=n;let i;const s=new Array(8);for(i=7;i>=0;i--)s[i]=X0.charAt(n%64),n=Math.floor(n/64);B(n===0,"Cannot push at time == 0");let o=s.join("");if(r){for(i=11;i>=0&&e[i]===63;i--)e[i]=0;e[i]++}else for(i=0;i<12;i++)e[i]=Math.floor(Math.random()*64);for(i=0;i<12;i++)o+=X0.charAt(e[i]);return B(o.length===20,"nextPushId: Length should be 20."),o}}();/**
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
 */class g6{constructor(e,n,r,i){this.eventType=e,this.eventRegistration=n,this.snapshot=r,this.prevName=i}getPath(){const e=this.snapshot.ref;return this.eventType==="value"?e._path:e.parent._path}getEventType(){return this.eventType}getEventRunner(){return this.eventRegistration.getEventRunner(this)}toString(){return this.getPath().toString()+":"+this.eventType+":"+lt(this.snapshot.exportVal())}}class y6{constructor(e,n,r){this.eventRegistration=e,this.error=n,this.path=r}getPath(){return this.path}getEventType(){return"cancel"}getEventRunner(){return this.eventRegistration.getEventRunner(this)}toString(){return this.path.toString()+":cancel"}}/**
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
 */class F1{constructor(e,n){this.snapshotCallback=e,this.cancelCallback=n}onValue(e,n){this.snapshotCallback.call(null,e,n)}onCancel(e){return B(this.hasCancelCallback,"Raising a cancel event on a listener with no cancel callback"),this.cancelCallback.call(null,e)}get hasCancelCallback(){return!!this.cancelCallback}matches(e){return this.snapshotCallback===e.snapshotCallback||this.snapshotCallback.userCallback!==void 0&&this.snapshotCallback.userCallback===e.snapshotCallback.userCallback&&this.snapshotCallback.context===e.snapshotCallback.context}}/**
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
 */class pu{constructor(e,n,r,i){this._repo=e,this._path=n,this._queryParams=r,this._orderByCalled=i}get key(){return ie(this._path)?null:Hk(this._path)}get ref(){return new Li(this._repo,this._path)}get _queryIdentifier(){const e=D0(this._queryParams),n=Ky(e);return n==="{}"?"default":n}get _queryObject(){return D0(this._queryParams)}isEqual(e){if(e=pe(e),!(e instanceof pu))return!1;const n=this._repo===e._repo,r=Jy(this._path,e._path),i=this._queryIdentifier===e._queryIdentifier;return n&&r&&i}toJSON(){return this.toString()}toString(){return this._repo.toString()+hV(this._path)}}function _6(t,e){if(t._orderByCalled===!0)throw new Error(e+": You can't combine multiple orderBy calls.")}function v6(t){let e=null,n=null;if(t.hasStart()&&(e=t.getIndexStartValue()),t.hasEnd()&&(n=t.getIndexEndValue()),t.getIndex()===ss){const r="Query: When ordering by key, you may only pass one argument to startAt(), endAt(), or equalTo().",i="Query: When ordering by key, the argument passed to startAt(), startAfter(), endAt(), endBefore(), or equalTo() must be a string.";if(t.hasStart()){if(t.getIndexStartName()!==gs)throw new Error(r);if(typeof e!="string")throw new Error(i)}if(t.hasEnd()){if(t.getIndexEndName()!==ki)throw new Error(r);if(typeof n!="string")throw new Error(i)}}else if(t.getIndex()===je){if(e!=null&&!G0(e)||n!=null&&!G0(n))throw new Error("Query: When ordering by priority, the first argument passed to startAt(), startAfter() endAt(), endBefore(), or equalTo() must be a valid priority value (null, a number, or a string).")}else if(B(t.getIndex()instanceof t_||t.getIndex()===e1,"unknown index type."),e!=null&&typeof e=="object"||n!=null&&typeof n=="object")throw new Error("Query: First argument passed to startAt(), startAfter(), endAt(), endBefore(), or equalTo() cannot be an object.")}class Li extends pu{constructor(e,n){super(e,n,new r_,!1)}get parent(){const e=Gk(this._path);return e===null?null:new Li(this._repo,e)}get root(){let e=this;for(;e.parent!==null;)e=e.parent;return e}}class jd{constructor(e,n,r){this._node=e,this.ref=n,this._index=r}get priority(){return this._node.getPriority().val()}get key(){return this.ref.key}get size(){return this._node.numChildren()}child(e){const n=new Ee(e),r=Vl(this.ref,e);return new jd(this._node.getChild(n),r,je)}exists(){return!this._node.isEmpty()}exportVal(){return this._node.val(!0)}forEach(e){return this._node.isLeafNode()?!1:!!this._node.forEachChild(this._index,(r,i)=>e(new jd(i,Vl(this.ref,r),je)))}hasChild(e){const n=new Ee(e);return!this._node.getChild(n).isEmpty()}hasChildren(){return this._node.isLeafNode()?!1:!this._node.isEmpty()}toJSON(){return this.exportVal()}val(){return this._node.val()}}function J0(t,e){return t=pe(t),t._checkNotDeleted("ref"),e!==void 0?Vl(t._root,e):t._root}function Vl(t,e){return t=pe(t),re(t._path)===null?Y4("child","path",e):E_("child","path",e),new Li(t._repo,Je(t._path,e))}function w6(t,e){t=pe(t),k1("push",t._path),C1("push",e,t._path,!0);const n=b1(t._repo),r=m6(n),i=Vl(t,r),s=Vl(t,r);let o;return e!=null?o=E6(s,e).then(()=>s):o=Promise.resolve(s),i.then=o.then.bind(o),i.catch=o.then.bind(o,void 0),i}function E6(t,e){t=pe(t),k1("set",t._path),C1("set",e,t._path,!1);const n=new sh;return s6(t._repo,t._path,e,null,n.wrapCallback(()=>{})),n.promise}class Vh{constructor(e){this.callbackContext=e}respondsTo(e){return e==="value"}createEvent(e,n){const r=n._queryParams.getIndex();return new g6("value",this,new jd(e.snapshotNode,new Li(n._repo,n._path),r))}getEventRunner(e){return e.getEventType()==="cancel"?()=>this.callbackContext.onCancel(e.error):()=>this.callbackContext.onValue(e.snapshot,null)}createCancelEvent(e,n){return this.callbackContext.hasCancelCallback?new y6(this,e,n):null}matches(e){return e instanceof Vh?!e.callbackContext||!this.callbackContext?!0:e.callbackContext.matches(this.callbackContext):!1}hasAnyCallback(){return this.callbackContext!==null}}function T6(t,e,n,r,i){const s=new F1(n,void 0),o=new Vh(s);return a6(t._repo,t,o),()=>N1(t._repo,t,o)}function S6(t,e,n,r){return T6(t,"value",e)}function I6(t,e,n){let r=null;const i=n?new F1(n):null;r=new Vh(i),N1(t._repo,t,r)}class V1{}class x6 extends V1{constructor(e){super(),this._limit=e,this.type="limitToLast"}_apply(e){if(e._queryParams.hasLimit())throw new Error("limitToLast: Limit was already set (by another call to limitToFirst or limitToLast).");return new pu(e._repo,e._path,OV(e._queryParams,this._limit),e._orderByCalled)}}function C6(t){if(Math.floor(t)!==t||t<=0)throw new Error("limitToLast: First argument must be a positive integer.");return new x6(t)}class k6 extends V1{constructor(e){super(),this._path=e,this.type="orderByChild"}_apply(e){_6(e,"orderByChild");const n=new Ee(this._path);if(ie(n))throw new Error("orderByChild: cannot pass in empty path. Use orderByValue() instead.");const r=new t_(n),i=MV(e._queryParams,r);return v6(i),new pu(e._repo,e._path,i,!0)}}function A6(t){return E_("orderByChild","path",t),new k6(t)}function R6(t,...e){let n=pe(t);for(const r of e)n=r._apply(n);return n}T4(Li);A4(Li);/**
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
 */const b6="FIREBASE_DATABASE_EMULATOR_HOST",Ym={};let P6=!1;function N6(t,e,n,r){t.repoInfo_=new Lk(`${e}:${n}`,!1,t.repoInfo_.namespace,t.repoInfo_.webSocketOnly,t.repoInfo_.nodeAdmin,t.repoInfo_.persistenceKey,t.repoInfo_.includeNamespaceInQueryParams,!0),r&&(t.authTokenProvider_=r)}function D6(t,e,n,r,i){let s=r||t.options.databaseURL;s===void 0&&(t.options.projectId||Or("Can't determine Firebase Database URL. Be sure to include  a Project ID when calling firebase.initializeApp()."),At("Using default host for project ",t.options.projectId),s=`${t.options.projectId}-default-rtdb.firebaseio.com`);let o=Y0(s,i),a=o.repoInfo,l;typeof process<"u"&&m0&&(l=m0[b6]),l?(s=`http://${l}?ns=${a.namespace}`,o=Y0(s,i),a=o.repoInfo):o.repoInfo.secure;const c=new UF(t.name,t.options,e);X4("Invalid Firebase Database URL",o),ie(o.path)||Or("Database URL must point to the root of a Firebase Database (not including a child path).");const h=M6(a,t,c,new VF(t.name,n));return new L6(h,t)}function O6(t,e){const n=Ym[e];(!n||n[t.key]!==t)&&Or(`Database ${e}(${t.repoInfo_}) has already been deleted.`),l6(t),delete n[t.key]}function M6(t,e,n,r){let i=Ym[e.name];i||(i={},Ym[e.name]=i);let s=i[t.toURLString()];return s&&Or("Database initialized multiple times. Please make sure the format of the database URL matches with each database() call."),s=new n6(t,P6,n,r),i[t.toURLString()]=s,s}class L6{constructor(e,n){this._repoInternal=e,this.app=n,this.type="database",this._instanceStarted=!1}get _repo(){return this._instanceStarted||(r6(this._repoInternal,this.app.options.appId,this.app.options.databaseAuthVariableOverride),this._instanceStarted=!0),this._repoInternal}get _root(){return this._rootInternal||(this._rootInternal=new Li(this._repo,fe())),this._rootInternal}_delete(){return this._rootInternal!==null&&(O6(this._repo,this.app.name),this._repoInternal=null,this._rootInternal=null),Promise.resolve()}_checkNotDeleted(e){this._rootInternal===null&&Or("Cannot call "+e+" on a deleted database.")}}function j6(t=uh(),e){const n=xs(t,"database").getImmediate({identifier:e});if(!n._instanceStarted){const r=sx("database");r&&F6(n,...r)}return n}function F6(t,e,n,r={}){t=pe(t),t._checkNotDeleted("useEmulator"),t._instanceStarted&&Or("Cannot call useEmulator() after instance has already been initialized.");const i=t._repoInternal;let s;if(i.repoInfo_.nodeAdmin)r.mockUserToken&&Or('mockUserToken is not supported by the Admin SDK. For client access with mock users, please use the "firebase" package instead of "firebase-admin".'),s=new Dc(Dc.OWNER);else if(r.mockUserToken){const o=typeof r.mockUserToken=="string"?r.mockUserToken:lx(r.mockUserToken,t.app.options.projectId);s=new Dc(o)}N6(i,e,n,s)}/**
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
 */function V6(t){SF(Cs),Fn(new Tn("database",(e,{instanceIdentifier:n})=>{const r=e.getProvider("app").getImmediate(),i=e.getProvider("auth-internal"),s=e.getProvider("app-check-internal");return D6(r,i,s,n)},"PUBLIC").setMultipleInstances(!0)),Xt(g0,y0,t),Xt(g0,y0,"esm2017")}/**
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
 */const U6={".sv":"timestamp"};function B6(){return U6}xr.prototype.simpleListen=function(t,e){this.sendRequest("q",{p:t},e)};xr.prototype.echo=function(t,e){this.sendRequest("echo",{d:t},e)};V6();const U1="@firebase/installations",k_="0.6.9";/**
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
 */const B1=1e4,z1=`w:${k_}`,W1="FIS_v2",z6="https://firebaseinstallations.googleapis.com/v1",W6=60*60*1e3,$6="installations",H6="Installations";/**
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
 */const q6={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"not-registered":"Firebase Installation is not registered.","installation-not-found":"Firebase Installation not found.","request-failed":'{$requestName} request failed with error "{$serverCode} {$serverStatus}: {$serverMessage}"',"app-offline":"Could not process request. Application offline.","delete-pending-registration":"Can't delete installation while there is a pending registration request."},ws=new Is($6,H6,q6);function $1(t){return t instanceof nr&&t.code.includes("request-failed")}/**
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
 */function H1({projectId:t}){return`${z6}/projects/${t}/installations`}function q1(t){return{token:t.token,requestStatus:2,expiresIn:K6(t.expiresIn),creationTime:Date.now()}}async function G1(t,e){const r=(await e.json()).error;return ws.create("request-failed",{requestName:t,serverCode:r.code,serverMessage:r.message,serverStatus:r.status})}function K1({apiKey:t}){return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":t})}function G6(t,{refreshToken:e}){const n=K1(t);return n.append("Authorization",Q6(e)),n}async function Q1(t){const e=await t();return e.status>=500&&e.status<600?t():e}function K6(t){return Number(t.replace("s","000"))}function Q6(t){return`${W1} ${t}`}/**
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
 */async function Y6({appConfig:t,heartbeatServiceProvider:e},{fid:n}){const r=H1(t),i=K1(t),s=e.getImmediate({optional:!0});if(s){const c=await s.getHeartbeatsHeader();c&&i.append("x-firebase-client",c)}const o={fid:n,authVersion:W1,appId:t.appId,sdkVersion:z1},a={method:"POST",headers:i,body:JSON.stringify(o)},l=await Q1(()=>fetch(r,a));if(l.ok){const c=await l.json();return{fid:c.fid||n,registrationStatus:2,refreshToken:c.refreshToken,authToken:q1(c.authToken)}}else throw await G1("Create Installation",l)}/**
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
 */function Y1(t){return new Promise(e=>{setTimeout(e,t)})}/**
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
 */function X6(t){return btoa(String.fromCharCode(...t)).replace(/\+/g,"-").replace(/\//g,"_")}/**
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
 */const J6=/^[cdef][\w-]{21}$/,Xm="";function Z6(){try{const t=new Uint8Array(17);(self.crypto||self.msCrypto).getRandomValues(t),t[0]=112+t[0]%16;const n=eU(t);return J6.test(n)?n:Xm}catch{return Xm}}function eU(t){return X6(t).substr(0,22)}/**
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
 */const X1=new Map;function J1(t,e){const n=Uh(t);Z1(n,e),tU(n,e)}function Z1(t,e){const n=X1.get(t);if(n)for(const r of n)r(e)}function tU(t,e){const n=nU();n&&n.postMessage({key:t,fid:e}),rU()}let Zi=null;function nU(){return!Zi&&"BroadcastChannel"in self&&(Zi=new BroadcastChannel("[Firebase] FID Change"),Zi.onmessage=t=>{Z1(t.data.key,t.data.fid)}),Zi}function rU(){X1.size===0&&Zi&&(Zi.close(),Zi=null)}/**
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
 */const iU="firebase-installations-database",sU=1,Es="firebase-installations-store";let ap=null;function A_(){return ap||(ap=lh(iU,sU,{upgrade:(t,e)=>{switch(e){case 0:t.createObjectStore(Es)}}})),ap}async function Fd(t,e){const n=Uh(t),i=(await A_()).transaction(Es,"readwrite"),s=i.objectStore(Es),o=await s.get(n);return await s.put(e,n),await i.done,(!o||o.fid!==e.fid)&&J1(t,e.fid),e}async function eA(t){const e=Uh(t),r=(await A_()).transaction(Es,"readwrite");await r.objectStore(Es).delete(e),await r.done}async function Bh(t,e){const n=Uh(t),i=(await A_()).transaction(Es,"readwrite"),s=i.objectStore(Es),o=await s.get(n),a=e(o);return a===void 0?await s.delete(n):await s.put(a,n),await i.done,a&&(!o||o.fid!==a.fid)&&J1(t,a.fid),a}/**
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
 */async function R_(t){let e;const n=await Bh(t.appConfig,r=>{const i=oU(r),s=aU(t,i);return e=s.registrationPromise,s.installationEntry});return n.fid===Xm?{installationEntry:await e}:{installationEntry:n,registrationPromise:e}}function oU(t){const e=t||{fid:Z6(),registrationStatus:0};return tA(e)}function aU(t,e){if(e.registrationStatus===0){if(!navigator.onLine){const i=Promise.reject(ws.create("app-offline"));return{installationEntry:e,registrationPromise:i}}const n={fid:e.fid,registrationStatus:1,registrationTime:Date.now()},r=lU(t,n);return{installationEntry:n,registrationPromise:r}}else return e.registrationStatus===1?{installationEntry:e,registrationPromise:uU(t)}:{installationEntry:e}}async function lU(t,e){try{const n=await Y6(t,e);return Fd(t.appConfig,n)}catch(n){throw $1(n)&&n.customData.serverCode===409?await eA(t.appConfig):await Fd(t.appConfig,{fid:e.fid,registrationStatus:0}),n}}async function uU(t){let e=await Z0(t.appConfig);for(;e.registrationStatus===1;)await Y1(100),e=await Z0(t.appConfig);if(e.registrationStatus===0){const{installationEntry:n,registrationPromise:r}=await R_(t);return r||n}return e}function Z0(t){return Bh(t,e=>{if(!e)throw ws.create("installation-not-found");return tA(e)})}function tA(t){return cU(t)?{fid:t.fid,registrationStatus:0}:t}function cU(t){return t.registrationStatus===1&&t.registrationTime+B1<Date.now()}/**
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
 */async function dU({appConfig:t,heartbeatServiceProvider:e},n){const r=hU(t,n),i=G6(t,n),s=e.getImmediate({optional:!0});if(s){const c=await s.getHeartbeatsHeader();c&&i.append("x-firebase-client",c)}const o={installation:{sdkVersion:z1,appId:t.appId}},a={method:"POST",headers:i,body:JSON.stringify(o)},l=await Q1(()=>fetch(r,a));if(l.ok){const c=await l.json();return q1(c)}else throw await G1("Generate Auth Token",l)}function hU(t,{fid:e}){return`${H1(t)}/${e}/authTokens:generate`}/**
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
 */async function b_(t,e=!1){let n;const r=await Bh(t.appConfig,s=>{if(!nA(s))throw ws.create("not-registered");const o=s.authToken;if(!e&&mU(o))return s;if(o.requestStatus===1)return n=fU(t,e),s;{if(!navigator.onLine)throw ws.create("app-offline");const a=yU(s);return n=pU(t,a),a}});return n?await n:r.authToken}async function fU(t,e){let n=await eT(t.appConfig);for(;n.authToken.requestStatus===1;)await Y1(100),n=await eT(t.appConfig);const r=n.authToken;return r.requestStatus===0?b_(t,e):r}function eT(t){return Bh(t,e=>{if(!nA(e))throw ws.create("not-registered");const n=e.authToken;return _U(n)?Object.assign(Object.assign({},e),{authToken:{requestStatus:0}}):e})}async function pU(t,e){try{const n=await dU(t,e),r=Object.assign(Object.assign({},e),{authToken:n});return await Fd(t.appConfig,r),n}catch(n){if($1(n)&&(n.customData.serverCode===401||n.customData.serverCode===404))await eA(t.appConfig);else{const r=Object.assign(Object.assign({},e),{authToken:{requestStatus:0}});await Fd(t.appConfig,r)}throw n}}function nA(t){return t!==void 0&&t.registrationStatus===2}function mU(t){return t.requestStatus===2&&!gU(t)}function gU(t){const e=Date.now();return e<t.creationTime||t.creationTime+t.expiresIn<e+W6}function yU(t){const e={requestStatus:1,requestTime:Date.now()};return Object.assign(Object.assign({},t),{authToken:e})}function _U(t){return t.requestStatus===1&&t.requestTime+B1<Date.now()}/**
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
 */async function vU(t){const e=t,{installationEntry:n,registrationPromise:r}=await R_(e);return r?r.catch(console.error):b_(e).catch(console.error),n.fid}/**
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
 */async function wU(t,e=!1){const n=t;return await EU(n),(await b_(n,e)).token}async function EU(t){const{registrationPromise:e}=await R_(t);e&&await e}/**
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
 */function TU(t){if(!t||!t.options)throw lp("App Configuration");if(!t.name)throw lp("App Name");const e=["projectId","apiKey","appId"];for(const n of e)if(!t.options[n])throw lp(n);return{appName:t.name,projectId:t.options.projectId,apiKey:t.options.apiKey,appId:t.options.appId}}function lp(t){return ws.create("missing-app-config-values",{valueName:t})}/**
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
 */const rA="installations",SU="installations-internal",IU=t=>{const e=t.getProvider("app").getImmediate(),n=TU(e),r=xs(e,"heartbeat");return{app:e,appConfig:n,heartbeatServiceProvider:r,_delete:()=>Promise.resolve()}},xU=t=>{const e=t.getProvider("app").getImmediate(),n=xs(e,rA).getImmediate();return{getId:()=>vU(n),getToken:i=>wU(n,i)}};function CU(){Fn(new Tn(rA,IU,"PUBLIC")),Fn(new Tn(SU,xU,"PRIVATE"))}CU();Xt(U1,k_);Xt(U1,k_,"esm2017");/**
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
 */const kU="/firebase-messaging-sw.js",AU="/firebase-cloud-messaging-push-scope",iA="BDOU99-h67HcA6JeFXHbSNMu7e2yNNu3RzoMj8TM4W88jITfq7ZmPvIM1Iv-4_l2LxQcYwhqby2xGpWwzjfAnG4",RU="https://fcmregistrations.googleapis.com/v1",sA="google.c.a.c_id",bU="google.c.a.c_l",PU="google.c.a.ts",NU="google.c.a.e";var tT;(function(t){t[t.DATA_MESSAGE=1]="DATA_MESSAGE",t[t.DISPLAY_NOTIFICATION=3]="DISPLAY_NOTIFICATION"})(tT||(tT={}));/**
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
 */var Ul;(function(t){t.PUSH_RECEIVED="push-received",t.NOTIFICATION_CLICKED="notification-clicked"})(Ul||(Ul={}));/**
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
 */function fr(t){const e=new Uint8Array(t);return btoa(String.fromCharCode(...e)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_")}function DU(t){const e="=".repeat((4-t.length%4)%4),n=(t+e).replace(/\-/g,"+").replace(/_/g,"/"),r=atob(n),i=new Uint8Array(r.length);for(let s=0;s<r.length;++s)i[s]=r.charCodeAt(s);return i}/**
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
 */const up="fcm_token_details_db",OU=5,nT="fcm_token_object_Store";async function MU(t){if("databases"in indexedDB&&!(await indexedDB.databases()).map(s=>s.name).includes(up))return null;let e=null;return(await lh(up,OU,{upgrade:async(r,i,s,o)=>{var a;if(i<2||!r.objectStoreNames.contains(nT))return;const l=o.objectStore(nT),c=await l.index("fcmSenderId").get(t);if(await l.clear(),!!c){if(i===2){const h=c;if(!h.auth||!h.p256dh||!h.endpoint)return;e={token:h.fcmToken,createTime:(a=h.createTime)!==null&&a!==void 0?a:Date.now(),subscriptionOptions:{auth:h.auth,p256dh:h.p256dh,endpoint:h.endpoint,swScope:h.swScope,vapidKey:typeof h.vapidKey=="string"?h.vapidKey:fr(h.vapidKey)}}}else if(i===3){const h=c;e={token:h.fcmToken,createTime:h.createTime,subscriptionOptions:{auth:fr(h.auth),p256dh:fr(h.p256dh),endpoint:h.endpoint,swScope:h.swScope,vapidKey:fr(h.vapidKey)}}}else if(i===4){const h=c;e={token:h.fcmToken,createTime:h.createTime,subscriptionOptions:{auth:fr(h.auth),p256dh:fr(h.p256dh),endpoint:h.endpoint,swScope:h.swScope,vapidKey:fr(h.vapidKey)}}}}}})).close(),await Hf(up),await Hf("fcm_vapid_details_db"),await Hf("undefined"),LU(e)?e:null}function LU(t){if(!t||!t.subscriptionOptions)return!1;const{subscriptionOptions:e}=t;return typeof t.createTime=="number"&&t.createTime>0&&typeof t.token=="string"&&t.token.length>0&&typeof e.auth=="string"&&e.auth.length>0&&typeof e.p256dh=="string"&&e.p256dh.length>0&&typeof e.endpoint=="string"&&e.endpoint.length>0&&typeof e.swScope=="string"&&e.swScope.length>0&&typeof e.vapidKey=="string"&&e.vapidKey.length>0}/**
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
 */const jU="firebase-messaging-database",FU=1,Bl="firebase-messaging-store";let cp=null;function oA(){return cp||(cp=lh(jU,FU,{upgrade:(t,e)=>{switch(e){case 0:t.createObjectStore(Bl)}}})),cp}async function VU(t){const e=aA(t),r=await(await oA()).transaction(Bl).objectStore(Bl).get(e);if(r)return r;{const i=await MU(t.appConfig.senderId);if(i)return await P_(t,i),i}}async function P_(t,e){const n=aA(t),i=(await oA()).transaction(Bl,"readwrite");return await i.objectStore(Bl).put(e,n),await i.done,e}function aA({appConfig:t}){return t.appId}/**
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
 */const UU={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"only-available-in-window":"This method is available in a Window context.","only-available-in-sw":"This method is available in a service worker context.","permission-default":"The notification permission was not granted and dismissed instead.","permission-blocked":"The notification permission was not granted and blocked instead.","unsupported-browser":"This browser doesn't support the API's required to use the Firebase SDK.","indexed-db-unsupported":"This browser doesn't support indexedDb.open() (ex. Safari iFrame, Firefox Private Browsing, etc)","failed-service-worker-registration":"We are unable to register the default service worker. {$browserErrorMessage}","token-subscribe-failed":"A problem occurred while subscribing the user to FCM: {$errorInfo}","token-subscribe-no-token":"FCM returned no token when subscribing the user to push.","token-unsubscribe-failed":"A problem occurred while unsubscribing the user from FCM: {$errorInfo}","token-update-failed":"A problem occurred while updating the user from FCM: {$errorInfo}","token-update-no-token":"FCM returned no token when updating the user to push.","use-sw-after-get-token":"The useServiceWorker() method may only be called once and must be called before calling getToken() to ensure your service worker is used.","invalid-sw-registration":"The input to useServiceWorker() must be a ServiceWorkerRegistration.","invalid-bg-handler":"The input to setBackgroundMessageHandler() must be a function.","invalid-vapid-key":"The public VAPID key must be a string.","use-vapid-key-after-get-token":"The usePublicVapidKey() method may only be called once and must be called before calling getToken() to ensure your VAPID key is used."},bt=new Is("messaging","Messaging",UU);/**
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
 */async function BU(t,e){const n=await D_(t),r=lA(e),i={method:"POST",headers:n,body:JSON.stringify(r)};let s;try{s=await(await fetch(N_(t.appConfig),i)).json()}catch(o){throw bt.create("token-subscribe-failed",{errorInfo:o==null?void 0:o.toString()})}if(s.error){const o=s.error.message;throw bt.create("token-subscribe-failed",{errorInfo:o})}if(!s.token)throw bt.create("token-subscribe-no-token");return s.token}async function zU(t,e){const n=await D_(t),r=lA(e.subscriptionOptions),i={method:"PATCH",headers:n,body:JSON.stringify(r)};let s;try{s=await(await fetch(`${N_(t.appConfig)}/${e.token}`,i)).json()}catch(o){throw bt.create("token-update-failed",{errorInfo:o==null?void 0:o.toString()})}if(s.error){const o=s.error.message;throw bt.create("token-update-failed",{errorInfo:o})}if(!s.token)throw bt.create("token-update-no-token");return s.token}async function WU(t,e){const r={method:"DELETE",headers:await D_(t)};try{const s=await(await fetch(`${N_(t.appConfig)}/${e}`,r)).json();if(s.error){const o=s.error.message;throw bt.create("token-unsubscribe-failed",{errorInfo:o})}}catch(i){throw bt.create("token-unsubscribe-failed",{errorInfo:i==null?void 0:i.toString()})}}function N_({projectId:t}){return`${RU}/projects/${t}/registrations`}async function D_({appConfig:t,installations:e}){const n=await e.getToken();return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":t.apiKey,"x-goog-firebase-installations-auth":`FIS ${n}`})}function lA({p256dh:t,auth:e,endpoint:n,vapidKey:r}){const i={web:{endpoint:n,auth:e,p256dh:t}};return r!==iA&&(i.web.applicationPubKey=r),i}/**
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
 */const $U=7*24*60*60*1e3;async function HU(t){const e=await GU(t.swRegistration,t.vapidKey),n={vapidKey:t.vapidKey,swScope:t.swRegistration.scope,endpoint:e.endpoint,auth:fr(e.getKey("auth")),p256dh:fr(e.getKey("p256dh"))},r=await VU(t.firebaseDependencies);if(r){if(KU(r.subscriptionOptions,n))return Date.now()>=r.createTime+$U?qU(t,{token:r.token,createTime:Date.now(),subscriptionOptions:n}):r.token;try{await WU(t.firebaseDependencies,r.token)}catch(i){console.warn(i)}return rT(t.firebaseDependencies,n)}else return rT(t.firebaseDependencies,n)}async function qU(t,e){try{const n=await zU(t.firebaseDependencies,e),r=Object.assign(Object.assign({},e),{token:n,createTime:Date.now()});return await P_(t.firebaseDependencies,r),n}catch(n){throw n}}async function rT(t,e){const r={token:await BU(t,e),createTime:Date.now(),subscriptionOptions:e};return await P_(t,r),r.token}async function GU(t,e){const n=await t.pushManager.getSubscription();return n||t.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:DU(e)})}function KU(t,e){const n=e.vapidKey===t.vapidKey,r=e.endpoint===t.endpoint,i=e.auth===t.auth,s=e.p256dh===t.p256dh;return n&&r&&i&&s}/**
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
 */function iT(t){const e={from:t.from,collapseKey:t.collapse_key,messageId:t.fcmMessageId};return QU(e,t),YU(e,t),XU(e,t),e}function QU(t,e){if(!e.notification)return;t.notification={};const n=e.notification.title;n&&(t.notification.title=n);const r=e.notification.body;r&&(t.notification.body=r);const i=e.notification.image;i&&(t.notification.image=i);const s=e.notification.icon;s&&(t.notification.icon=s)}function YU(t,e){e.data&&(t.data=e.data)}function XU(t,e){var n,r,i,s,o;if(!e.fcmOptions&&!(!((n=e.notification)===null||n===void 0)&&n.click_action))return;t.fcmOptions={};const a=(i=(r=e.fcmOptions)===null||r===void 0?void 0:r.link)!==null&&i!==void 0?i:(s=e.notification)===null||s===void 0?void 0:s.click_action;a&&(t.fcmOptions.link=a);const l=(o=e.fcmOptions)===null||o===void 0?void 0:o.analytics_label;l&&(t.fcmOptions.analyticsLabel=l)}/**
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
 */function JU(t){return typeof t=="object"&&!!t&&sA in t}/**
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
 */function ZU(t){if(!t||!t.options)throw dp("App Configuration Object");if(!t.name)throw dp("App Name");const e=["projectId","apiKey","appId","messagingSenderId"],{options:n}=t;for(const r of e)if(!n[r])throw dp(r);return{appName:t.name,projectId:n.projectId,apiKey:n.apiKey,appId:n.appId,senderId:n.messagingSenderId}}function dp(t){return bt.create("missing-app-config-values",{valueName:t})}/**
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
 */class eB{constructor(e,n,r){this.deliveryMetricsExportedToBigQueryEnabled=!1,this.onBackgroundMessageHandler=null,this.onMessageHandler=null,this.logEvents=[],this.isLogServiceStarted=!1;const i=ZU(e);this.firebaseDependencies={app:e,appConfig:i,installations:n,analyticsProvider:r}}_delete(){return Promise.resolve()}}/**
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
 */async function tB(t){try{t.swRegistration=await navigator.serviceWorker.register(kU,{scope:AU}),t.swRegistration.update().catch(()=>{})}catch(e){throw bt.create("failed-service-worker-registration",{browserErrorMessage:e==null?void 0:e.message})}}/**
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
 */async function nB(t,e){if(!e&&!t.swRegistration&&await tB(t),!(!e&&t.swRegistration)){if(!(e instanceof ServiceWorkerRegistration))throw bt.create("invalid-sw-registration");t.swRegistration=e}}/**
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
 */async function rB(t,e){e?t.vapidKey=e:t.vapidKey||(t.vapidKey=iA)}/**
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
 */async function uA(t,e){if(!navigator)throw bt.create("only-available-in-window");if(Notification.permission==="default"&&await Notification.requestPermission(),Notification.permission!=="granted")throw bt.create("permission-blocked");return await rB(t,e==null?void 0:e.vapidKey),await nB(t,e==null?void 0:e.serviceWorkerRegistration),HU(t)}/**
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
 */async function iB(t,e,n){const r=sB(e);(await t.firebaseDependencies.analyticsProvider.get()).logEvent(r,{message_id:n[sA],message_name:n[bU],message_time:n[PU],message_device_time:Math.floor(Date.now()/1e3)})}function sB(t){switch(t){case Ul.NOTIFICATION_CLICKED:return"notification_open";case Ul.PUSH_RECEIVED:return"notification_foreground";default:throw new Error}}/**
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
 */async function oB(t,e){const n=e.data;if(!n.isFirebaseMessaging)return;t.onMessageHandler&&n.messageType===Ul.PUSH_RECEIVED&&(typeof t.onMessageHandler=="function"?t.onMessageHandler(iT(n)):t.onMessageHandler.next(iT(n)));const r=n.data;JU(r)&&r[NU]==="1"&&await iB(t,n.messageType,r)}const sT="@firebase/messaging",oT="0.12.12";/**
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
 */const aB=t=>{const e=new eB(t.getProvider("app").getImmediate(),t.getProvider("installations-internal").getImmediate(),t.getProvider("analytics-internal"));return navigator.serviceWorker.addEventListener("message",n=>oB(e,n)),e},lB=t=>{const e=t.getProvider("messaging").getImmediate();return{getToken:r=>uA(e,r)}};function uB(){Fn(new Tn("messaging",aB,"PUBLIC")),Fn(new Tn("messaging-internal",lB,"PRIVATE")),Xt(sT,oT),Xt(sT,oT,"esm2017")}/**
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
 */async function cA(){try{await dx()}catch{return!1}return typeof window<"u"&&cx()&&zN()&&"serviceWorker"in navigator&&"PushManager"in window&&"Notification"in window&&"fetch"in window&&ServiceWorkerRegistration.prototype.hasOwnProperty("showNotification")&&PushSubscription.prototype.hasOwnProperty("getKey")}/**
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
 */function cB(t,e){if(!navigator)throw bt.create("only-available-in-window");return t.onMessageHandler=e,()=>{t.onMessageHandler=null}}/**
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
 */function dB(t=uh()){return cA().then(e=>{if(!e)throw bt.create("unsupported-browser")},e=>{throw bt.create("indexed-db-unsupported")}),xs(pe(t),"messaging").getImmediate()}async function hB(t,e){return t=pe(t),uA(t,e)}function fB(t,e){return t=pe(t),cB(t,e)}uB();const pB={apiKey:"AIzaSy8NCh-srEPeruNzhAqkz_IrxzsbcBgQuLI",authDomain:"attendance-app-982d8.firebaseapp.com",projectId:"attendance-app-982d8",storageBucket:"attendance-app-982d8.firebasestorage.app",messagingSenderId:"157352217728",appId:"1:157352217728:web:8a45cc4da67c904bf6ea65",databaseURL:"https://attendance-app-982d8-default-rtdb.firebaseio.com"},mB="BHQZ1ZN1O5cHNWYBUoAwaCSkZkfABSSbVZwoefwq8WMbzWasipr4WsijQib9ZvXw43vwYmHGjUsxVg8eE5x8wKk",zh=mx(pB),ni=T2(zh),Q=lF(zh),aT=j6(zh);let ic=null;const gB=async()=>ic||(await cA()&&(ic=dB(zh)),ic),Oe={USERS:"users",ATTENDANCE:"attendance",BEACONS:"beacons"},yB={EMPLOYEE:"employee"},lT={PRESENT:"present",LATE:"late"},_B={PENDING:"pending"},li={WORKING:"working",ON_BREAK:"on_break",OVERTIME:"overtime",CLIENT_VISIT:"client_visit",OFFLINE:"offline"};class vB{constructor(){pf(this,"_foregroundUnsub",null);pf(this,"_initialized",!1)}async init(e){if(!this._initialized){this._initialized=!0;try{const n=await gB();if(!n){console.info("[NotificationService] FCM not supported in this browser.");return}if(await Notification.requestPermission()!=="granted"){console.warn("[NotificationService] Notification permission denied."),this._initialized=!1;return}const i=await navigator.serviceWorker.ready,s=await hB(n,{vapidKey:mB,serviceWorkerRegistration:i});s&&e&&await this._saveToken(e,s),this._foregroundUnsub=fB(n,o=>{this._handleForegroundMessage(o)})}catch(n){console.warn("[NotificationService] init error:",n),this._initialized=!1}}}async _saveToken(e,n){try{await lu(Le(_e(Q,Oe.USERS,e,"fcmTokens"),n),{token:n,platform:"web",lastSeen:Wt()}),await vn(Le(Q,Oe.USERS,e),{fcmTokenWeb:n})}catch(r){console.warn("[NotificationService] Failed to save FCM token:",r)}}_handleForegroundMessage(e){const{title:n,body:r}=e.notification||{},i={title:n||"Attendance App",body:r||"",data:e.data||{}};window.dispatchEvent(new CustomEvent("fcm-foreground-message",{detail:i}))}destroy(){this._foregroundUnsub&&(this._foregroundUnsub(),this._foregroundUnsub=null),this._initialized=!1}}const wB=new vB,dA=P.createContext(null),EB=({children:t})=>{const[e,n]=P.useState(null),[r,i]=P.useState(null),[s,o]=P.useState(!0),a=P.useRef(null),l=P.useRef(null);P.useEffect(()=>{const y=cM(ni,T=>{if(l.current&&clearTimeout(l.current),a.current&&(a.current(),a.current=null),T){n(T);let A=!1;a.current=Bt(Le(Q,Oe.USERS,T.uid),b=>{if(b.exists())l.current&&clearTimeout(l.current),A||wB.init(T.uid).catch(()=>{}),A=!0,i({id:b.id,...b.data()}),o(!1);else{if(l.current)return;l.current=setTimeout(()=>{l.current=null,i(null),o(!1)},1e4)}},()=>{A||(i(null),o(!1))})}else n(null),i(null),o(!1)});return()=>{y(),a.current&&a.current(),l.current&&clearTimeout(l.current)}},[]);const c=(y,T)=>sM(ni,y.trim().toLowerCase(),T),h=()=>dM(ni),f=y=>rM(ni,y.trim().toLowerCase()),m=async({name:y,email:T,password:A,phone:b,jobTitle:C,department:S,isAdmin:k,adminCode:M})=>{if(k&&M!=="ADMIN2024")throw new Error("Invalid admin registration code.");const E=(await iM(ni,T.trim().toLowerCase(),A)).user.uid;await lu(Le(Q,Oe.USERS,E),{name:y.trim(),email:T.trim().toLowerCase(),phone:(b==null?void 0:b.trim())??"",jobTitle:(C==null?void 0:C.trim())??"",department:(S==null?void 0:S.trim())??"",role:k?"admin":"employee",createdAt:Wt()})};return d.jsx(dA.Provider,{value:{user:e,profile:r,loading:s,login:c,logout:h,resetPassword:f,register:m},children:t})},dn=()=>{const t=P.useContext(dA);if(!t)throw new Error("useAuth must be used within AuthProvider");return t};let Vt=null;const ne={show:(t,e="default")=>Vt==null?void 0:Vt({msg:t,type:e}),success:t=>Vt==null?void 0:Vt({msg:t,type:"success"}),error:t=>Vt==null?void 0:Vt({msg:t,type:"error"}),info:t=>Vt==null?void 0:Vt({msg:t,type:"info"})};function TB(){const[t,e]=P.useState([]),n=P.useCallback(({msg:r,type:i})=>{const s=Date.now();e(o=>[...o,{id:s,msg:r,type:i}]),setTimeout(()=>e(o=>o.filter(a=>a.id!==s)),3500)},[]);return P.useEffect(()=>(Vt=n,()=>{Vt=null}),[n]),P.useEffect(()=>{const r=i=>{const{title:s,body:o}=i.detail;ne.info(`${s}: ${o}`)};return window.addEventListener("fcm-foreground-message",r),()=>window.removeEventListener("fcm-foreground-message",r)},[]),t.length?d.jsx("div",{className:"toast-container",children:t.map(r=>d.jsx("div",{className:`toast toast-${r.type}`,children:r.msg},r.id))}):null}const js="leaveRequests",Ea="adminAlerts";class SB{async submitRequest(e,n,{startDate:r,endDate:i,reason:s,type:o,date:a}){return(await Id(_e(Q,js),{employeeId:e,employeeName:n,userId:e,userName:n,startDate:r||a,endDate:i||a,date:a||r,reason:s,type:o||"annual",status:_B.PENDING,createdAt:Wt(),adminRemark:null})).id}subscribeToMyRequests(e,n){const r=We(_e(Q,js),Ne("userId","==",e),ai("createdAt","desc"));return Bt(r,i=>{n(i.docs.map(s=>({id:s.id,...s.data()})))})}subscribeEmployeeDateRequest(e,n,r){const i=We(_e(Q,js),Ne("userId","==",e),Ne("date","==",n));return Bt(i,s=>{if(s.empty){r(null);return}const o=s.docs[0];r({id:o.id,...o.data()})})}subscribeToAllRequests(e){const n=We(_e(Q,js),ai("createdAt","desc"));return Bt(n,r=>{e(r.docs.map(i=>({id:i.id,...i.data()})))})}subscribeAllRequests(e){return this.subscribeToAllRequests(e)}subscribePendingCount(e){const n=We(_e(Q,js),Ne("status","==","pending"));return Bt(n,r=>e(r.size))}async resolveRequest(e,n,r=""){await vn(Le(Q,js,e),{status:n,adminRemark:r||null,reviewedAt:Wt()})}async updateStatus(e,n,r=""){return this.resolveRequest(e,n,r)}subscribeUnreadAlerts(e){const n=We(_e(Q,Ea),Ne("read","==",!1),ai("createdAt","desc"));return Bt(n,r=>{e(r.docs.map(i=>({id:i.id,...i.data()})))})}subscribeUnreadAlertsCount(e){const n=We(_e(Q,Ea),Ne("read","==",!1));return Bt(n,r=>e(r.size))}async dismissAlert(e){await vn(Le(Q,Ea,e),{read:!0})}async dismissAllAlerts(){const e=We(_e(Q,Ea),Ne("read","==",!1)),r=(await mn(e)).docs.map(i=>vn(i.ref,{read:!0}));await Promise.all(r)}async createAdminAlert({type:e,employeeId:n,employeeName:r,date:i,message:s}){await Id(_e(Q,Ea),{type:e,employeeId:n,employeeName:r,date:i,message:s,read:!1,createdAt:Wt()})}}const nn=new SB,Wn="conversations",uT="messages",Fs="broadcast";class IB{async getOrCreateConversation(e,n,r,i){const s=We(_e(Q,Wn),Ne("participants","array-contains",e)),o=await mn(s);for(const l of o.docs){const c=l.data();if(c.participants&&c.participants.includes(r))return{id:l.id,...c}}return{id:(await Id(_e(Q,Wn),{participants:[e,r],participantNames:{[e]:n,[r]:i},lastMessage:"",lastMessageTime:Wt(),unreadCount:{[e]:0,[r]:0}})).id,participants:[e,r]}}subscribeToConversations(e,n){const r=We(_e(Q,Wn),Ne("participants","array-contains",e),ai("lastMessageTime","desc"));return Bt(r,i=>{n(i.docs.map(s=>({id:s.id,...s.data()})))})}subscribeToMessages(e,n){const r=R6(J0(aT,`${uT}/${e}`),A6("timestamp"),C6(100)),i=s=>{const o=[];s.forEach(a=>{o.push({id:a.key,...a.val()})}),n(o)};return S6(r,i),()=>I6(r,"value",i)}async getOrCreateBroadcastChannel(e,n){const r=Le(Q,Wn,Fs),i=await Nl(r);return i.exists()||await lu(r,{id:Fs,isBroadcast:!0,adminId:e,adminName:n,participants:[e],lastMessage:"",lastMessageTime:Wt(),createdAt:Wt()}),{id:Fs,isBroadcast:!0,...i.data()}}getBroadcastChannelId(){return Fs}subscribeToBroadcastChannel(e){const n=Le(Q,Wn,Fs);return Bt(n,r=>{r.exists()?e({id:r.id,...r.data()}):e(null)})}async sendMessage(e,n,r,i){var c;await w6(J0(aT,`${uT}/${e}`),{senderId:n,senderName:r,text:i,timestamp:B6()});const s=await Nl(Le(Q,Wn,e)),o=s.exists()?s.data():null,a=(c=(o==null?void 0:o.participants)||(o==null?void 0:o.participantIds))==null?void 0:c.find(h=>h!==n),l={lastMessage:i.length>80?i.slice(0,77)+"...":i,lastMessageTime:Wt()};a&&!(o!=null&&o.isBroadcast)&&(l[`unreadCount.${a}`]=wF(1)),await vn(Le(Q,Wn,e),l)}async markBroadcastSeen(e,n){try{await vn(Le(Q,Wn,Fs),{[`lastSeenAt.${e}`]:{name:n,readAt:Wt()}})}catch{}}async markAsRead(e,n){try{await vn(Le(Q,Wn,e),{[`unreadCount.${n}`]:0})}catch{}}subscribeTotalUnreadCount(e,n){const r=We(_e(Q,Wn),Ne("participants","array-contains",e));return Bt(r,i=>{let s=0;i.docs.forEach(o=>{var a;s+=((a=o.data().unreadCount)==null?void 0:a[e])||0}),n(s)})}}const gn=new IB,xB=[{path:"/dashboard",icon:"🏠",label:"Home"},{path:"/history",icon:"📅",label:"History"},{path:"/leave",icon:"🌴",label:"Leave"},{path:"/conversations",icon:"💬",label:"Chat",chatBadge:!0},{path:"/profile",icon:"👤",label:"Profile"}],CB=[{path:"/admin",icon:"📊",label:"Dashboard"},{path:"/employees",icon:"👥",label:"Team"},{path:"/reports",icon:"📈",label:"Reports"},{path:"/requests",icon:"📋",label:"Requests",badge:!0},{path:"/conversations",icon:"💬",label:"Chat",chatBadge:!0},{path:"/profile",icon:"👤",label:"Profile"}];function kB(){const{profile:t}=dn(),e=Fo(),n=tr(),[r,i]=P.useState(0),[s,o]=P.useState(0);P.useEffect(()=>{if((t==null?void 0:t.role)!=="admin")return;let l=0,c=0;const h=()=>i(l+c),f=nn.subscribePendingCount(y=>{l=y,h()}),m=nn.subscribeUnreadAlertsCount(y=>{c=y,h()});return()=>{f(),m()}},[t==null?void 0:t.role]),P.useEffect(()=>{if(t!=null&&t.id)return gn.subscribeTotalUnreadCount(t.id,o)},[t==null?void 0:t.id]);const a=(t==null?void 0:t.role)==="admin"?CB:xB;return d.jsx("nav",{style:Hr.nav,children:a.map(l=>{const c=e.pathname===l.path||l.path!=="/"&&e.pathname.startsWith(l.path);return d.jsxs("button",{onClick:()=>n(l.path),style:{...Hr.tab,...c?Hr.tabActive:{}},children:[d.jsxs("div",{style:{position:"relative",display:"inline-flex"},children:[d.jsx("span",{style:Hr.icon,children:l.icon}),l.badge&&r>0&&d.jsx("span",{style:Hr.badge,children:r>9?"9+":r}),l.chatBadge&&s>0&&d.jsx("span",{style:Hr.badge,children:s>9?"9+":s})]}),d.jsx("span",{style:{...Hr.label,...c?Hr.labelActive:{}},children:l.label})]},l.path)})})}const Hr={nav:{position:"fixed",bottom:0,left:0,right:0,height:"var(--bottom-nav-h)",background:"var(--surface)",borderTop:"1px solid var(--border)",display:"flex",alignItems:"center",zIndex:200,paddingBottom:"env(safe-area-inset-bottom)"},tab:{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"2px",background:"none",border:"none",cursor:"pointer",padding:"6px 2px",WebkitTapHighlightColor:"transparent",minWidth:0},tabActive:{},icon:{fontSize:"20px",lineHeight:1},label:{fontSize:"10px",fontWeight:600,color:"var(--text-muted)",whiteSpace:"nowrap"},labelActive:{color:"var(--primary)"},badge:{position:"absolute",top:-4,right:-6,background:"#DC2626",color:"#fff",borderRadius:"50%",width:14,height:14,fontSize:8,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",border:"1.5px solid var(--surface)"}},AB=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.navigator.standalone,cT=()=>window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===!0;function RB(){const[t,e]=P.useState(null),[n,r]=P.useState(!1),[i,s]=P.useState(!1);P.useEffect(()=>{if(cT()||i)return;const a=l=>{l.preventDefault(),e(l)};if(window.addEventListener("beforeinstallprompt",a),AB()){const l=setTimeout(()=>r(!0),3e3);return()=>{window.removeEventListener("beforeinstallprompt",a),clearTimeout(l)}}return()=>window.removeEventListener("beforeinstallprompt",a)},[i]);const o=async()=>{if(!t)return;t.prompt();const{outcome:a}=await t.userChoice;a==="accepted"&&e(null),s(!0)};return i||cT()?null:n?d.jsxs("div",{className:"install-banner",children:[d.jsx("span",{style:{fontSize:28},children:"📲"}),d.jsxs("div",{style:{flex:1},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:"Install Attendance App"}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-secondary)",marginTop:2},children:["Tap ",d.jsx("strong",{children:"Share"})," → ",d.jsx("strong",{children:"Add to Home Screen"})," to enable push notifications on iOS."]})]}),d.jsx("button",{className:"btn btn-ghost",onClick:()=>s(!0),style:{padding:"6px 10px",fontSize:13},children:"✕"})]}):t?d.jsxs("div",{className:"install-banner",children:[d.jsx("span",{style:{fontSize:28},children:"📲"}),d.jsxs("div",{style:{flex:1},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:"Install Attendance App"}),d.jsx("div",{style:{fontSize:12,color:"var(--text-secondary)",marginTop:2},children:"Install for offline access and push notifications."})]}),d.jsx("button",{className:"btn btn-primary",onClick:o,style:{padding:"8px 14px",fontSize:13},children:"Install"}),d.jsx("button",{className:"btn btn-ghost",onClick:()=>s(!0),style:{padding:"6px 10px",fontSize:13},children:"✕"})]}):null}function bB({onBack:t}){const{register:e}=dn(),[n,r]=P.useState(""),[i,s]=P.useState(""),[o,a]=P.useState(""),[l,c]=P.useState(""),[h,f]=P.useState(""),[m,y]=P.useState(""),[T,A]=P.useState(!1),[b,C]=P.useState(""),[S,k]=P.useState(!1),[M,N]=P.useState(!1),[L,E]=P.useState(!1),_=async v=>{if(v.preventDefault(),!n.trim()||!i.trim()||!o){ne.error("Please fill in your name, email and password.");return}if(o.length<6){ne.error("Password must be at least 6 characters.");return}E(!0);try{await e({name:n,email:i,password:o,phone:l,jobTitle:h,department:m,isAdmin:T,adminCode:b})}catch(I){ne.error(I.message||"Registration failed.")}finally{E(!1)}};return d.jsx("div",{style:rt.root,children:d.jsxs("div",{style:rt.inner,children:[d.jsx("button",{type:"button",onClick:t,style:rt.back,children:"← Back"}),d.jsxs("div",{className:"card",style:rt.card,children:[d.jsx("h2",{style:rt.title,children:"Create Account"}),d.jsx("p",{style:{color:"var(--text-secondary)",fontSize:14,marginBottom:20},children:"Fill in your details below"}),d.jsxs("form",{onSubmit:_,children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Full Name *"}),d.jsx("input",{className:"input",type:"text",placeholder:"John Doe",value:n,onChange:v=>r(v.target.value)})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Email *"}),d.jsx("input",{className:"input",type:"email",placeholder:"you@company.com",value:i,onChange:v=>s(v.target.value),autoCapitalize:"none",autoComplete:"email"})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Password *"}),d.jsxs("div",{style:rt.pwWrap,children:[d.jsx("input",{className:"input",type:S?"text":"password",placeholder:"Min. 6 characters",value:o,onChange:v=>a(v.target.value),style:{paddingRight:48}}),d.jsx("button",{type:"button",onClick:()=>k(!S),style:rt.eyeBtn,tabIndex:-1,children:S?"👁️":"🔒"})]})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Phone Number"}),d.jsx("input",{className:"input",type:"tel",placeholder:"+1 234 567 8900",value:l,onChange:v=>c(v.target.value)})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Job Title / Role"}),d.jsx("input",{className:"input",type:"text",placeholder:"e.g. Software Engineer",value:h,onChange:v=>f(v.target.value)})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Department"}),d.jsx("input",{className:"input",type:"text",placeholder:"e.g. Engineering",value:m,onChange:v=>y(v.target.value)})]}),d.jsxs("div",{style:rt.toggleRow,children:[d.jsx("span",{style:rt.toggleLabel,children:"Register as Admin"}),d.jsxs("label",{style:rt.switch,children:[d.jsx("input",{type:"checkbox",checked:T,onChange:v=>A(v.target.checked),style:{display:"none"}}),d.jsx("span",{style:{...rt.slider,...T?rt.sliderOn:{}},children:d.jsx("span",{style:{...rt.thumb,...T?rt.thumbOn:{}}})})]})]}),T&&d.jsxs(d.Fragment,{children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Admin Registration Code"}),d.jsxs("div",{style:rt.pwWrap,children:[d.jsx("input",{className:"input",type:M?"text":"password",placeholder:"Enter admin code",value:b,onChange:v=>C(v.target.value),style:{paddingRight:48}}),d.jsx("button",{type:"button",onClick:()=>N(!M),style:rt.eyeBtn,tabIndex:-1,children:M?"👁️":"🔒"})]})]}),d.jsx("p",{style:{fontSize:12,color:"var(--text-secondary)",marginTop:-8,marginBottom:16},children:"Contact your IT department for the admin registration code."})]}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:L,style:{marginTop:4},children:L?d.jsx("span",{className:"spinner"}):"Create Account"})]})]}),d.jsxs("div",{style:rt.footer,children:[d.jsx("span",{style:{fontSize:14,color:"var(--text-secondary)"},children:"Already have an account? "}),d.jsx("button",{type:"button",onClick:t,style:rt.link,children:"Sign In"})]})]})})}const rt={root:{minHeight:"100vh",background:"var(--bg)",display:"flex",alignItems:"flex-start",justifyContent:"center",padding:24,overflowY:"auto"},inner:{width:"100%",maxWidth:420,paddingTop:48},back:{background:"none",border:"none",color:"var(--primary)",fontSize:15,fontWeight:600,cursor:"pointer",marginBottom:20,padding:0},card:{padding:28,marginBottom:16},title:{fontSize:22,fontWeight:700,marginBottom:4},pwWrap:{position:"relative"},eyeBtn:{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",fontSize:18,padding:"4px 6px"},toggleRow:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16},toggleLabel:{fontSize:13,fontWeight:600,color:"var(--text)"},switch:{cursor:"pointer",display:"inline-flex"},slider:{width:48,height:28,borderRadius:14,background:"var(--border)",display:"flex",alignItems:"center",padding:3,transition:"background .2s"},sliderOn:{background:"var(--primary)"},thumb:{width:22,height:22,borderRadius:"50%",background:"#fff",boxShadow:"0 1px 4px rgba(0,0,0,.2)",transition:"transform .2s"},thumbOn:{transform:"translateX(20px)"},footer:{display:"flex",justifyContent:"center",gap:4,marginTop:16,paddingBottom:24},link:{background:"none",border:"none",color:"var(--primary)",fontSize:14,fontWeight:700,cursor:"pointer"}};function PB(){const{login:t,resetPassword:e}=dn(),[n,r]=P.useState(!1),[i,s]=P.useState(""),[o,a]=P.useState(""),[l,c]=P.useState(!1),[h,f]=P.useState(!1),[m,y]=P.useState(!1),[T,A]=P.useState(""),[b,C]=P.useState(!1),[S,k]=P.useState(!1);if(n)return d.jsx(bB,{onBack:()=>r(!1)});const M=async L=>{if(L.preventDefault(),!i.trim()||!o){ne.error("Please enter your email and password.");return}f(!0);try{await t(i,o)}catch(E){ne.error(E.message||"Login failed.")}finally{f(!1)}},N=async L=>{if(L.preventDefault(),!T.trim()){ne.error("Enter your email address.");return}C(!0);try{await e(T),k(!0)}catch(E){ne.error(E.message||"Failed to send reset email.")}finally{C(!1)}};return d.jsxs("div",{style:hn.root,children:[d.jsxs("div",{style:hn.inner,children:[d.jsxs("div",{style:hn.header,children:[d.jsx("div",{style:hn.logoBox,children:d.jsx("span",{style:hn.logoText,children:"A"})}),d.jsx("h1",{style:hn.appName,children:"Attendance App"}),d.jsx("p",{style:hn.tagline,children:"Track presence. Effortlessly."})]}),d.jsxs("div",{className:"card",style:hn.card,children:[d.jsx("h2",{style:hn.title,children:"Welcome back"}),d.jsx("p",{style:{color:"var(--text-secondary)",fontSize:14,marginBottom:24},children:"Sign in to your account"}),d.jsxs("form",{onSubmit:M,children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Email"}),d.jsx("input",{className:"input",type:"email",placeholder:"you@example.com",value:i,onChange:L=>s(L.target.value),autoComplete:"email"})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Password"}),d.jsxs("div",{style:hn.pwWrap,children:[d.jsx("input",{className:"input",type:l?"text":"password",placeholder:"••••••••",value:o,onChange:L=>a(L.target.value),style:{paddingRight:48},autoComplete:"current-password"}),d.jsx("button",{type:"button",onClick:()=>c(!l),style:hn.eyeBtn,tabIndex:-1,children:l?"👁️":"🔒"})]})]}),d.jsx("div",{style:{textAlign:"right",marginTop:-8,marginBottom:20},children:d.jsx("button",{type:"button",onClick:()=>{A(i.trim()),k(!1),y(!0)},style:hn.forgotLink,children:"Forgot password?"})}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:h,children:h?d.jsx("span",{className:"spinner"}):"Sign In"})]})]}),d.jsxs("div",{style:{display:"flex",justifyContent:"center",gap:4,marginTop:8},children:[d.jsx("span",{style:{fontSize:14,color:"var(--text-secondary)"},children:"Don't have an account?"}),d.jsx("button",{type:"button",onClick:()=>r(!0),style:{background:"none",border:"none",color:"var(--primary)",fontSize:14,fontWeight:700,cursor:"pointer"},children:"Register"})]})]}),m&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>y(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:L=>L.stopPropagation(),children:[d.jsx("div",{style:{textAlign:"center",marginBottom:20},children:d.jsx("div",{style:{fontSize:40},children:"🔑"})}),S?d.jsxs("div",{style:{textAlign:"center"},children:[d.jsx("div",{style:{fontSize:44,marginBottom:8},children:"✅"}),d.jsx("h3",{style:{fontSize:20,fontWeight:800,marginBottom:8},children:"Email Sent!"}),d.jsxs("p",{style:{fontSize:14,color:"var(--text-secondary)",marginBottom:24},children:["A password reset link has been sent to ",d.jsx("strong",{children:T}),". Check your inbox and spam folder."]}),d.jsx("button",{className:"btn btn-primary btn-lg btn-full",onClick:()=>y(!1),children:"Back to Sign In"})]}):d.jsxs("form",{onSubmit:N,children:[d.jsx("h3",{style:{fontSize:20,fontWeight:800,marginBottom:8,textAlign:"center"},children:"Reset Password"}),d.jsx("p",{style:{fontSize:14,color:"var(--text-secondary)",textAlign:"center",marginBottom:24},children:"Enter the email linked to your account and we'll send a reset link."}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Email Address"}),d.jsx("input",{className:"input",type:"email",placeholder:"you@example.com",value:T,onChange:L=>A(L.target.value)})]}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:b,children:b?d.jsx("span",{className:"spinner"}):"Send Reset Link"}),d.jsx("button",{type:"button",className:"btn btn-ghost btn-full",style:{marginTop:12},onClick:()=>y(!1),children:"Cancel"})]})]})})]})}const hn={root:{minHeight:"100vh",background:"var(--bg)",display:"flex",alignItems:"center",justifyContent:"center",padding:24,overflowY:"auto"},inner:{width:"100%",maxWidth:420},header:{textAlign:"center",marginBottom:32},logoBox:{width:68,height:68,borderRadius:20,background:"var(--primary)",display:"inline-flex",alignItems:"center",justifyContent:"center",marginBottom:12},logoText:{fontSize:34,fontWeight:800,color:"#fff"},appName:{fontSize:24,fontWeight:800,marginBottom:4},tagline:{fontSize:14,color:"var(--text-secondary)"},card:{padding:28,marginBottom:16},title:{fontSize:20,fontWeight:700,marginBottom:4},pwWrap:{position:"relative"},eyeBtn:{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",fontSize:18,padding:"4px 6px"},forgotLink:{background:"none",border:"none",color:"var(--primary)",fontSize:13,fontWeight:600,cursor:"pointer"}};function Sn(t){const e=Object.prototype.toString.call(t);return t instanceof Date||typeof t=="object"&&e==="[object Date]"?new t.constructor(+t):typeof t=="number"||e==="[object Number]"||typeof t=="string"||e==="[object String]"?new Date(t):new Date(NaN)}function Lr(t,e){return t instanceof Date?new t.constructor(e):new Date(e)}function hA(t,e){const n=Sn(t);return isNaN(e)?Lr(t,NaN):(e&&n.setDate(n.getDate()+e),n)}const fA=6048e5,NB=864e5,pA=6e4,mA=36e5;let DB={};function Wh(){return DB}function zl(t,e){var a,l,c,h;const n=Wh(),r=(e==null?void 0:e.weekStartsOn)??((l=(a=e==null?void 0:e.locale)==null?void 0:a.options)==null?void 0:l.weekStartsOn)??n.weekStartsOn??((h=(c=n.locale)==null?void 0:c.options)==null?void 0:h.weekStartsOn)??0,i=Sn(t),s=i.getDay(),o=(s<r?7:0)+s-r;return i.setDate(i.getDate()-o),i.setHours(0,0,0,0),i}function Vd(t){return zl(t,{weekStartsOn:1})}function gA(t){const e=Sn(t),n=e.getFullYear(),r=Lr(t,0);r.setFullYear(n+1,0,4),r.setHours(0,0,0,0);const i=Vd(r),s=Lr(t,0);s.setFullYear(n,0,4),s.setHours(0,0,0,0);const o=Vd(s);return e.getTime()>=i.getTime()?n+1:e.getTime()>=o.getTime()?n:n-1}function Ud(t){const e=Sn(t);return e.setHours(0,0,0,0),e}function dT(t){const e=Sn(t),n=new Date(Date.UTC(e.getFullYear(),e.getMonth(),e.getDate(),e.getHours(),e.getMinutes(),e.getSeconds(),e.getMilliseconds()));return n.setUTCFullYear(e.getFullYear()),+t-+n}function OB(t,e){const n=Ud(t),r=Ud(e),i=+n-dT(n),s=+r-dT(r);return Math.round((i-s)/NB)}function MB(t){const e=gA(t),n=Lr(t,0);return n.setFullYear(e,0,4),n.setHours(0,0,0,0),Vd(n)}function yA(t){return Lr(t,Date.now())}function _A(t,e){const n=Ud(t),r=Ud(e);return+n==+r}function LB(t){return t instanceof Date||typeof t=="object"&&Object.prototype.toString.call(t)==="[object Date]"}function jB(t){if(!LB(t)&&typeof t!="number")return!1;const e=Sn(t);return!isNaN(Number(e))}function FB(t){const e=Sn(t),n=Lr(t,0);return n.setFullYear(e.getFullYear(),0,1),n.setHours(0,0,0,0),n}const VB={lessThanXSeconds:{one:"less than a second",other:"less than {{count}} seconds"},xSeconds:{one:"1 second",other:"{{count}} seconds"},halfAMinute:"half a minute",lessThanXMinutes:{one:"less than a minute",other:"less than {{count}} minutes"},xMinutes:{one:"1 minute",other:"{{count}} minutes"},aboutXHours:{one:"about 1 hour",other:"about {{count}} hours"},xHours:{one:"1 hour",other:"{{count}} hours"},xDays:{one:"1 day",other:"{{count}} days"},aboutXWeeks:{one:"about 1 week",other:"about {{count}} weeks"},xWeeks:{one:"1 week",other:"{{count}} weeks"},aboutXMonths:{one:"about 1 month",other:"about {{count}} months"},xMonths:{one:"1 month",other:"{{count}} months"},aboutXYears:{one:"about 1 year",other:"about {{count}} years"},xYears:{one:"1 year",other:"{{count}} years"},overXYears:{one:"over 1 year",other:"over {{count}} years"},almostXYears:{one:"almost 1 year",other:"almost {{count}} years"}},UB=(t,e,n)=>{let r;const i=VB[t];return typeof i=="string"?r=i:e===1?r=i.one:r=i.other.replace("{{count}}",e.toString()),n!=null&&n.addSuffix?n.comparison&&n.comparison>0?"in "+r:r+" ago":r};function hp(t){return(e={})=>{const n=e.width?String(e.width):t.defaultWidth;return t.formats[n]||t.formats[t.defaultWidth]}}const BB={full:"EEEE, MMMM do, y",long:"MMMM do, y",medium:"MMM d, y",short:"MM/dd/yyyy"},zB={full:"h:mm:ss a zzzz",long:"h:mm:ss a z",medium:"h:mm:ss a",short:"h:mm a"},WB={full:"{{date}} 'at' {{time}}",long:"{{date}} 'at' {{time}}",medium:"{{date}}, {{time}}",short:"{{date}}, {{time}}"},$B={date:hp({formats:BB,defaultWidth:"full"}),time:hp({formats:zB,defaultWidth:"full"}),dateTime:hp({formats:WB,defaultWidth:"full"})},HB={lastWeek:"'last' eeee 'at' p",yesterday:"'yesterday at' p",today:"'today at' p",tomorrow:"'tomorrow at' p",nextWeek:"eeee 'at' p",other:"P"},qB=(t,e,n,r)=>HB[t];function Ta(t){return(e,n)=>{const r=n!=null&&n.context?String(n.context):"standalone";let i;if(r==="formatting"&&t.formattingValues){const o=t.defaultFormattingWidth||t.defaultWidth,a=n!=null&&n.width?String(n.width):o;i=t.formattingValues[a]||t.formattingValues[o]}else{const o=t.defaultWidth,a=n!=null&&n.width?String(n.width):t.defaultWidth;i=t.values[a]||t.values[o]}const s=t.argumentCallback?t.argumentCallback(e):e;return i[s]}}const GB={narrow:["B","A"],abbreviated:["BC","AD"],wide:["Before Christ","Anno Domini"]},KB={narrow:["1","2","3","4"],abbreviated:["Q1","Q2","Q3","Q4"],wide:["1st quarter","2nd quarter","3rd quarter","4th quarter"]},QB={narrow:["J","F","M","A","M","J","J","A","S","O","N","D"],abbreviated:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],wide:["January","February","March","April","May","June","July","August","September","October","November","December"]},YB={narrow:["S","M","T","W","T","F","S"],short:["Su","Mo","Tu","We","Th","Fr","Sa"],abbreviated:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],wide:["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]},XB={narrow:{am:"a",pm:"p",midnight:"mi",noon:"n",morning:"morning",afternoon:"afternoon",evening:"evening",night:"night"},abbreviated:{am:"AM",pm:"PM",midnight:"midnight",noon:"noon",morning:"morning",afternoon:"afternoon",evening:"evening",night:"night"},wide:{am:"a.m.",pm:"p.m.",midnight:"midnight",noon:"noon",morning:"morning",afternoon:"afternoon",evening:"evening",night:"night"}},JB={narrow:{am:"a",pm:"p",midnight:"mi",noon:"n",morning:"in the morning",afternoon:"in the afternoon",evening:"in the evening",night:"at night"},abbreviated:{am:"AM",pm:"PM",midnight:"midnight",noon:"noon",morning:"in the morning",afternoon:"in the afternoon",evening:"in the evening",night:"at night"},wide:{am:"a.m.",pm:"p.m.",midnight:"midnight",noon:"noon",morning:"in the morning",afternoon:"in the afternoon",evening:"in the evening",night:"at night"}},ZB=(t,e)=>{const n=Number(t),r=n%100;if(r>20||r<10)switch(r%10){case 1:return n+"st";case 2:return n+"nd";case 3:return n+"rd"}return n+"th"},ez={ordinalNumber:ZB,era:Ta({values:GB,defaultWidth:"wide"}),quarter:Ta({values:KB,defaultWidth:"wide",argumentCallback:t=>t-1}),month:Ta({values:QB,defaultWidth:"wide"}),day:Ta({values:YB,defaultWidth:"wide"}),dayPeriod:Ta({values:XB,defaultWidth:"wide",formattingValues:JB,defaultFormattingWidth:"wide"})};function Sa(t){return(e,n={})=>{const r=n.width,i=r&&t.matchPatterns[r]||t.matchPatterns[t.defaultMatchWidth],s=e.match(i);if(!s)return null;const o=s[0],a=r&&t.parsePatterns[r]||t.parsePatterns[t.defaultParseWidth],l=Array.isArray(a)?nz(a,f=>f.test(o)):tz(a,f=>f.test(o));let c;c=t.valueCallback?t.valueCallback(l):l,c=n.valueCallback?n.valueCallback(c):c;const h=e.slice(o.length);return{value:c,rest:h}}}function tz(t,e){for(const n in t)if(Object.prototype.hasOwnProperty.call(t,n)&&e(t[n]))return n}function nz(t,e){for(let n=0;n<t.length;n++)if(e(t[n]))return n}function rz(t){return(e,n={})=>{const r=e.match(t.matchPattern);if(!r)return null;const i=r[0],s=e.match(t.parsePattern);if(!s)return null;let o=t.valueCallback?t.valueCallback(s[0]):s[0];o=n.valueCallback?n.valueCallback(o):o;const a=e.slice(i.length);return{value:o,rest:a}}}const iz=/^(\d+)(th|st|nd|rd)?/i,sz=/\d+/i,oz={narrow:/^(b|a)/i,abbreviated:/^(b\.?\s?c\.?|b\.?\s?c\.?\s?e\.?|a\.?\s?d\.?|c\.?\s?e\.?)/i,wide:/^(before christ|before common era|anno domini|common era)/i},az={any:[/^b/i,/^(a|c)/i]},lz={narrow:/^[1234]/i,abbreviated:/^q[1234]/i,wide:/^[1234](th|st|nd|rd)? quarter/i},uz={any:[/1/i,/2/i,/3/i,/4/i]},cz={narrow:/^[jfmasond]/i,abbreviated:/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i,wide:/^(january|february|march|april|may|june|july|august|september|october|november|december)/i},dz={narrow:[/^j/i,/^f/i,/^m/i,/^a/i,/^m/i,/^j/i,/^j/i,/^a/i,/^s/i,/^o/i,/^n/i,/^d/i],any:[/^ja/i,/^f/i,/^mar/i,/^ap/i,/^may/i,/^jun/i,/^jul/i,/^au/i,/^s/i,/^o/i,/^n/i,/^d/i]},hz={narrow:/^[smtwf]/i,short:/^(su|mo|tu|we|th|fr|sa)/i,abbreviated:/^(sun|mon|tue|wed|thu|fri|sat)/i,wide:/^(sunday|monday|tuesday|wednesday|thursday|friday|saturday)/i},fz={narrow:[/^s/i,/^m/i,/^t/i,/^w/i,/^t/i,/^f/i,/^s/i],any:[/^su/i,/^m/i,/^tu/i,/^w/i,/^th/i,/^f/i,/^sa/i]},pz={narrow:/^(a|p|mi|n|(in the|at) (morning|afternoon|evening|night))/i,any:/^([ap]\.?\s?m\.?|midnight|noon|(in the|at) (morning|afternoon|evening|night))/i},mz={any:{am:/^a/i,pm:/^p/i,midnight:/^mi/i,noon:/^no/i,morning:/morning/i,afternoon:/afternoon/i,evening:/evening/i,night:/night/i}},gz={ordinalNumber:rz({matchPattern:iz,parsePattern:sz,valueCallback:t=>parseInt(t,10)}),era:Sa({matchPatterns:oz,defaultMatchWidth:"wide",parsePatterns:az,defaultParseWidth:"any"}),quarter:Sa({matchPatterns:lz,defaultMatchWidth:"wide",parsePatterns:uz,defaultParseWidth:"any",valueCallback:t=>t+1}),month:Sa({matchPatterns:cz,defaultMatchWidth:"wide",parsePatterns:dz,defaultParseWidth:"any"}),day:Sa({matchPatterns:hz,defaultMatchWidth:"wide",parsePatterns:fz,defaultParseWidth:"any"}),dayPeriod:Sa({matchPatterns:pz,defaultMatchWidth:"any",parsePatterns:mz,defaultParseWidth:"any"})},yz={code:"en-US",formatDistance:UB,formatLong:$B,formatRelative:qB,localize:ez,match:gz,options:{weekStartsOn:0,firstWeekContainsDate:1}};function _z(t){const e=Sn(t);return OB(e,FB(e))+1}function vz(t){const e=Sn(t),n=+Vd(e)-+MB(e);return Math.round(n/fA)+1}function vA(t,e){var h,f,m,y;const n=Sn(t),r=n.getFullYear(),i=Wh(),s=(e==null?void 0:e.firstWeekContainsDate)??((f=(h=e==null?void 0:e.locale)==null?void 0:h.options)==null?void 0:f.firstWeekContainsDate)??i.firstWeekContainsDate??((y=(m=i.locale)==null?void 0:m.options)==null?void 0:y.firstWeekContainsDate)??1,o=Lr(t,0);o.setFullYear(r+1,0,s),o.setHours(0,0,0,0);const a=zl(o,e),l=Lr(t,0);l.setFullYear(r,0,s),l.setHours(0,0,0,0);const c=zl(l,e);return n.getTime()>=a.getTime()?r+1:n.getTime()>=c.getTime()?r:r-1}function wz(t,e){var a,l,c,h;const n=Wh(),r=(e==null?void 0:e.firstWeekContainsDate)??((l=(a=e==null?void 0:e.locale)==null?void 0:a.options)==null?void 0:l.firstWeekContainsDate)??n.firstWeekContainsDate??((h=(c=n.locale)==null?void 0:c.options)==null?void 0:h.firstWeekContainsDate)??1,i=vA(t,e),s=Lr(t,0);return s.setFullYear(i,0,r),s.setHours(0,0,0,0),zl(s,e)}function Ez(t,e){const n=Sn(t),r=+zl(n,e)-+wz(n,e);return Math.round(r/fA)+1}function ye(t,e){const n=t<0?"-":"",r=Math.abs(t).toString().padStart(e,"0");return n+r}const qr={y(t,e){const n=t.getFullYear(),r=n>0?n:1-n;return ye(e==="yy"?r%100:r,e.length)},M(t,e){const n=t.getMonth();return e==="M"?String(n+1):ye(n+1,2)},d(t,e){return ye(t.getDate(),e.length)},a(t,e){const n=t.getHours()/12>=1?"pm":"am";switch(e){case"a":case"aa":return n.toUpperCase();case"aaa":return n;case"aaaaa":return n[0];case"aaaa":default:return n==="am"?"a.m.":"p.m."}},h(t,e){return ye(t.getHours()%12||12,e.length)},H(t,e){return ye(t.getHours(),e.length)},m(t,e){return ye(t.getMinutes(),e.length)},s(t,e){return ye(t.getSeconds(),e.length)},S(t,e){const n=e.length,r=t.getMilliseconds(),i=Math.trunc(r*Math.pow(10,n-3));return ye(i,e.length)}},Vs={midnight:"midnight",noon:"noon",morning:"morning",afternoon:"afternoon",evening:"evening",night:"night"},hT={G:function(t,e,n){const r=t.getFullYear()>0?1:0;switch(e){case"G":case"GG":case"GGG":return n.era(r,{width:"abbreviated"});case"GGGGG":return n.era(r,{width:"narrow"});case"GGGG":default:return n.era(r,{width:"wide"})}},y:function(t,e,n){if(e==="yo"){const r=t.getFullYear(),i=r>0?r:1-r;return n.ordinalNumber(i,{unit:"year"})}return qr.y(t,e)},Y:function(t,e,n,r){const i=vA(t,r),s=i>0?i:1-i;if(e==="YY"){const o=s%100;return ye(o,2)}return e==="Yo"?n.ordinalNumber(s,{unit:"year"}):ye(s,e.length)},R:function(t,e){const n=gA(t);return ye(n,e.length)},u:function(t,e){const n=t.getFullYear();return ye(n,e.length)},Q:function(t,e,n){const r=Math.ceil((t.getMonth()+1)/3);switch(e){case"Q":return String(r);case"QQ":return ye(r,2);case"Qo":return n.ordinalNumber(r,{unit:"quarter"});case"QQQ":return n.quarter(r,{width:"abbreviated",context:"formatting"});case"QQQQQ":return n.quarter(r,{width:"narrow",context:"formatting"});case"QQQQ":default:return n.quarter(r,{width:"wide",context:"formatting"})}},q:function(t,e,n){const r=Math.ceil((t.getMonth()+1)/3);switch(e){case"q":return String(r);case"qq":return ye(r,2);case"qo":return n.ordinalNumber(r,{unit:"quarter"});case"qqq":return n.quarter(r,{width:"abbreviated",context:"standalone"});case"qqqqq":return n.quarter(r,{width:"narrow",context:"standalone"});case"qqqq":default:return n.quarter(r,{width:"wide",context:"standalone"})}},M:function(t,e,n){const r=t.getMonth();switch(e){case"M":case"MM":return qr.M(t,e);case"Mo":return n.ordinalNumber(r+1,{unit:"month"});case"MMM":return n.month(r,{width:"abbreviated",context:"formatting"});case"MMMMM":return n.month(r,{width:"narrow",context:"formatting"});case"MMMM":default:return n.month(r,{width:"wide",context:"formatting"})}},L:function(t,e,n){const r=t.getMonth();switch(e){case"L":return String(r+1);case"LL":return ye(r+1,2);case"Lo":return n.ordinalNumber(r+1,{unit:"month"});case"LLL":return n.month(r,{width:"abbreviated",context:"standalone"});case"LLLLL":return n.month(r,{width:"narrow",context:"standalone"});case"LLLL":default:return n.month(r,{width:"wide",context:"standalone"})}},w:function(t,e,n,r){const i=Ez(t,r);return e==="wo"?n.ordinalNumber(i,{unit:"week"}):ye(i,e.length)},I:function(t,e,n){const r=vz(t);return e==="Io"?n.ordinalNumber(r,{unit:"week"}):ye(r,e.length)},d:function(t,e,n){return e==="do"?n.ordinalNumber(t.getDate(),{unit:"date"}):qr.d(t,e)},D:function(t,e,n){const r=_z(t);return e==="Do"?n.ordinalNumber(r,{unit:"dayOfYear"}):ye(r,e.length)},E:function(t,e,n){const r=t.getDay();switch(e){case"E":case"EE":case"EEE":return n.day(r,{width:"abbreviated",context:"formatting"});case"EEEEE":return n.day(r,{width:"narrow",context:"formatting"});case"EEEEEE":return n.day(r,{width:"short",context:"formatting"});case"EEEE":default:return n.day(r,{width:"wide",context:"formatting"})}},e:function(t,e,n,r){const i=t.getDay(),s=(i-r.weekStartsOn+8)%7||7;switch(e){case"e":return String(s);case"ee":return ye(s,2);case"eo":return n.ordinalNumber(s,{unit:"day"});case"eee":return n.day(i,{width:"abbreviated",context:"formatting"});case"eeeee":return n.day(i,{width:"narrow",context:"formatting"});case"eeeeee":return n.day(i,{width:"short",context:"formatting"});case"eeee":default:return n.day(i,{width:"wide",context:"formatting"})}},c:function(t,e,n,r){const i=t.getDay(),s=(i-r.weekStartsOn+8)%7||7;switch(e){case"c":return String(s);case"cc":return ye(s,e.length);case"co":return n.ordinalNumber(s,{unit:"day"});case"ccc":return n.day(i,{width:"abbreviated",context:"standalone"});case"ccccc":return n.day(i,{width:"narrow",context:"standalone"});case"cccccc":return n.day(i,{width:"short",context:"standalone"});case"cccc":default:return n.day(i,{width:"wide",context:"standalone"})}},i:function(t,e,n){const r=t.getDay(),i=r===0?7:r;switch(e){case"i":return String(i);case"ii":return ye(i,e.length);case"io":return n.ordinalNumber(i,{unit:"day"});case"iii":return n.day(r,{width:"abbreviated",context:"formatting"});case"iiiii":return n.day(r,{width:"narrow",context:"formatting"});case"iiiiii":return n.day(r,{width:"short",context:"formatting"});case"iiii":default:return n.day(r,{width:"wide",context:"formatting"})}},a:function(t,e,n){const i=t.getHours()/12>=1?"pm":"am";switch(e){case"a":case"aa":return n.dayPeriod(i,{width:"abbreviated",context:"formatting"});case"aaa":return n.dayPeriod(i,{width:"abbreviated",context:"formatting"}).toLowerCase();case"aaaaa":return n.dayPeriod(i,{width:"narrow",context:"formatting"});case"aaaa":default:return n.dayPeriod(i,{width:"wide",context:"formatting"})}},b:function(t,e,n){const r=t.getHours();let i;switch(r===12?i=Vs.noon:r===0?i=Vs.midnight:i=r/12>=1?"pm":"am",e){case"b":case"bb":return n.dayPeriod(i,{width:"abbreviated",context:"formatting"});case"bbb":return n.dayPeriod(i,{width:"abbreviated",context:"formatting"}).toLowerCase();case"bbbbb":return n.dayPeriod(i,{width:"narrow",context:"formatting"});case"bbbb":default:return n.dayPeriod(i,{width:"wide",context:"formatting"})}},B:function(t,e,n){const r=t.getHours();let i;switch(r>=17?i=Vs.evening:r>=12?i=Vs.afternoon:r>=4?i=Vs.morning:i=Vs.night,e){case"B":case"BB":case"BBB":return n.dayPeriod(i,{width:"abbreviated",context:"formatting"});case"BBBBB":return n.dayPeriod(i,{width:"narrow",context:"formatting"});case"BBBB":default:return n.dayPeriod(i,{width:"wide",context:"formatting"})}},h:function(t,e,n){if(e==="ho"){let r=t.getHours()%12;return r===0&&(r=12),n.ordinalNumber(r,{unit:"hour"})}return qr.h(t,e)},H:function(t,e,n){return e==="Ho"?n.ordinalNumber(t.getHours(),{unit:"hour"}):qr.H(t,e)},K:function(t,e,n){const r=t.getHours()%12;return e==="Ko"?n.ordinalNumber(r,{unit:"hour"}):ye(r,e.length)},k:function(t,e,n){let r=t.getHours();return r===0&&(r=24),e==="ko"?n.ordinalNumber(r,{unit:"hour"}):ye(r,e.length)},m:function(t,e,n){return e==="mo"?n.ordinalNumber(t.getMinutes(),{unit:"minute"}):qr.m(t,e)},s:function(t,e,n){return e==="so"?n.ordinalNumber(t.getSeconds(),{unit:"second"}):qr.s(t,e)},S:function(t,e){return qr.S(t,e)},X:function(t,e,n){const r=t.getTimezoneOffset();if(r===0)return"Z";switch(e){case"X":return pT(r);case"XXXX":case"XX":return qi(r);case"XXXXX":case"XXX":default:return qi(r,":")}},x:function(t,e,n){const r=t.getTimezoneOffset();switch(e){case"x":return pT(r);case"xxxx":case"xx":return qi(r);case"xxxxx":case"xxx":default:return qi(r,":")}},O:function(t,e,n){const r=t.getTimezoneOffset();switch(e){case"O":case"OO":case"OOO":return"GMT"+fT(r,":");case"OOOO":default:return"GMT"+qi(r,":")}},z:function(t,e,n){const r=t.getTimezoneOffset();switch(e){case"z":case"zz":case"zzz":return"GMT"+fT(r,":");case"zzzz":default:return"GMT"+qi(r,":")}},t:function(t,e,n){const r=Math.trunc(t.getTime()/1e3);return ye(r,e.length)},T:function(t,e,n){const r=t.getTime();return ye(r,e.length)}};function fT(t,e=""){const n=t>0?"-":"+",r=Math.abs(t),i=Math.trunc(r/60),s=r%60;return s===0?n+String(i):n+String(i)+e+ye(s,2)}function pT(t,e){return t%60===0?(t>0?"-":"+")+ye(Math.abs(t)/60,2):qi(t,e)}function qi(t,e=""){const n=t>0?"-":"+",r=Math.abs(t),i=ye(Math.trunc(r/60),2),s=ye(r%60,2);return n+i+e+s}const mT=(t,e)=>{switch(t){case"P":return e.date({width:"short"});case"PP":return e.date({width:"medium"});case"PPP":return e.date({width:"long"});case"PPPP":default:return e.date({width:"full"})}},wA=(t,e)=>{switch(t){case"p":return e.time({width:"short"});case"pp":return e.time({width:"medium"});case"ppp":return e.time({width:"long"});case"pppp":default:return e.time({width:"full"})}},Tz=(t,e)=>{const n=t.match(/(P+)(p+)?/)||[],r=n[1],i=n[2];if(!i)return mT(t,e);let s;switch(r){case"P":s=e.dateTime({width:"short"});break;case"PP":s=e.dateTime({width:"medium"});break;case"PPP":s=e.dateTime({width:"long"});break;case"PPPP":default:s=e.dateTime({width:"full"});break}return s.replace("{{date}}",mT(r,e)).replace("{{time}}",wA(i,e))},Sz={p:wA,P:Tz},Iz=/^D+$/,xz=/^Y+$/,Cz=["D","DD","YY","YYYY"];function kz(t){return Iz.test(t)}function Az(t){return xz.test(t)}function Rz(t,e,n){const r=bz(t,e,n);if(console.warn(r),Cz.includes(t))throw new RangeError(r)}function bz(t,e,n){const r=t[0]==="Y"?"years":"days of the month";return`Use \`${t.toLowerCase()}\` instead of \`${t}\` (in \`${e}\`) for formatting ${r} to the input \`${n}\`; see: https://github.com/date-fns/date-fns/blob/master/docs/unicodeTokens.md`}const Pz=/[yYQqMLwIdDecihHKkms]o|(\w)\1*|''|'(''|[^'])+('|$)|./g,Nz=/P+p+|P+|p+|''|'(''|[^'])+('|$)|./g,Dz=/^'([^]*?)'?$/,Oz=/''/g,Mz=/[a-zA-Z]/;function et(t,e,n){var h,f,m,y;const r=Wh(),i=r.locale??yz,s=r.firstWeekContainsDate??((f=(h=r.locale)==null?void 0:h.options)==null?void 0:f.firstWeekContainsDate)??1,o=r.weekStartsOn??((y=(m=r.locale)==null?void 0:m.options)==null?void 0:y.weekStartsOn)??0,a=Sn(t);if(!jB(a))throw new RangeError("Invalid time value");let l=e.match(Nz).map(T=>{const A=T[0];if(A==="p"||A==="P"){const b=Sz[A];return b(T,i.formatLong)}return T}).join("").match(Pz).map(T=>{if(T==="''")return{isToken:!1,value:"'"};const A=T[0];if(A==="'")return{isToken:!1,value:Lz(T)};if(hT[A])return{isToken:!0,value:T};if(A.match(Mz))throw new RangeError("Format string contains an unescaped latin alphabet character `"+A+"`");return{isToken:!1,value:T}});i.localize.preprocessor&&(l=i.localize.preprocessor(a,l));const c={firstWeekContainsDate:s,weekStartsOn:o,locale:i};return l.map(T=>{if(!T.isToken)return T.value;const A=T.value;(Az(A)||kz(A))&&Rz(A,e,String(t));const b=hT[A[0]];return b(a,A,i.localize,c)}).join("")}function Lz(t){const e=t.match(Dz);return e?e[1].replace(Oz,"'"):t}function jz(t){return _A(t,yA(t))}function EA(t,e){return hA(t,-1)}function Fz(t){return _A(t,EA(yA(t)))}function TA(t,e){const r=zz(t);let i;if(r.date){const l=Wz(r.date,2);i=$z(l.restDateString,l.year)}if(!i||isNaN(i.getTime()))return new Date(NaN);const s=i.getTime();let o=0,a;if(r.time&&(o=Hz(r.time),isNaN(o)))return new Date(NaN);if(r.timezone){if(a=qz(r.timezone),isNaN(a))return new Date(NaN)}else{const l=new Date(s+o),c=new Date(0);return c.setFullYear(l.getUTCFullYear(),l.getUTCMonth(),l.getUTCDate()),c.setHours(l.getUTCHours(),l.getUTCMinutes(),l.getUTCSeconds(),l.getUTCMilliseconds()),c}return new Date(s+o+a)}const sc={dateTimeDelimiter:/[T ]/,timeZoneDelimiter:/[Z ]/i,timezone:/([Z+-].*)$/},Vz=/^-?(?:(\d{3})|(\d{2})(?:-?(\d{2}))?|W(\d{2})(?:-?(\d{1}))?|)$/,Uz=/^(\d{2}(?:[.,]\d*)?)(?::?(\d{2}(?:[.,]\d*)?))?(?::?(\d{2}(?:[.,]\d*)?))?$/,Bz=/^([+-])(\d{2})(?::?(\d{2}))?$/;function zz(t){const e={},n=t.split(sc.dateTimeDelimiter);let r;if(n.length>2)return e;if(/:/.test(n[0])?r=n[0]:(e.date=n[0],r=n[1],sc.timeZoneDelimiter.test(e.date)&&(e.date=t.split(sc.timeZoneDelimiter)[0],r=t.substr(e.date.length,t.length))),r){const i=sc.timezone.exec(r);i?(e.time=r.replace(i[1],""),e.timezone=i[1]):e.time=r}return e}function Wz(t,e){const n=new RegExp("^(?:(\\d{4}|[+-]\\d{"+(4+e)+"})|(\\d{2}|[+-]\\d{"+(2+e)+"})$)"),r=t.match(n);if(!r)return{year:NaN,restDateString:""};const i=r[1]?parseInt(r[1]):null,s=r[2]?parseInt(r[2]):null;return{year:s===null?i:s*100,restDateString:t.slice((r[1]||r[2]).length)}}function $z(t,e){if(e===null)return new Date(NaN);const n=t.match(Vz);if(!n)return new Date(NaN);const r=!!n[4],i=Ia(n[1]),s=Ia(n[2])-1,o=Ia(n[3]),a=Ia(n[4]),l=Ia(n[5])-1;if(r)return Xz(e,a,l)?Gz(e,a,l):new Date(NaN);{const c=new Date(0);return!Qz(e,s,o)||!Yz(e,i)?new Date(NaN):(c.setUTCFullYear(e,s,Math.max(i,o)),c)}}function Ia(t){return t?parseInt(t):1}function Hz(t){const e=t.match(Uz);if(!e)return NaN;const n=fp(e[1]),r=fp(e[2]),i=fp(e[3]);return Jz(n,r,i)?n*mA+r*pA+i*1e3:NaN}function fp(t){return t&&parseFloat(t.replace(",","."))||0}function qz(t){if(t==="Z")return 0;const e=t.match(Bz);if(!e)return 0;const n=e[1]==="+"?-1:1,r=parseInt(e[2]),i=e[3]&&parseInt(e[3])||0;return Zz(r,i)?n*(r*mA+i*pA):NaN}function Gz(t,e,n){const r=new Date(0);r.setUTCFullYear(t,0,4);const i=r.getUTCDay()||7,s=(e-1)*7+n+1-i;return r.setUTCDate(r.getUTCDate()+s),r}const Kz=[31,null,31,30,31,30,31,31,30,31,30,31];function SA(t){return t%400===0||t%4===0&&t%100!==0}function Qz(t,e,n){return e>=0&&e<=11&&n>=1&&n<=(Kz[e]||(SA(t)?29:28))}function Yz(t,e){return e>=1&&e<=(SA(t)?366:365)}function Xz(t,e,n){return e>=1&&e<=53&&n>=0&&n<=6}function Jz(t,e,n){return t===24?e===0&&n===0:n>=0&&n<60&&e>=0&&e<60&&t>=0&&t<25}function Zz(t,e){return e>=0&&e<=59}const es=()=>et(new Date,"yyyy-MM-dd");function Zn(t){if(!t||t<=0)return"—";const e=Math.floor(t/60),n=t%60;return e>0?`${e}h ${n}m`:`${n}m`}function mu(t){var a,l;const e=t.sessions??[],n=t.statusHistory??[],r=new Date;let i=0;if(e.length>0)for(const c of e){if(!c.checkInTime)continue;const h=new Date(c.checkInTime),f=c.checkOutTime?new Date(c.checkOutTime):t.checkOutTime?null:r;if(!f)continue;const m=Math.floor((f-h)/6e4);m>0&&(i+=m)}else if(t.checkInTimeMs||t.checkInTime){const c=t.checkInTimeMs||((a=t.checkInTime)!=null&&a.toDate?t.checkInTime.toDate().getTime():new Date(t.checkInTime).getTime()),h=t.checkOutTimeMs||((l=t.checkOutTime)!=null&&l.toDate?t.checkOutTime.toDate().getTime():t.checkOutTime?new Date(t.checkOutTime).getTime():null),f=h||r.getTime();i=Math.max(0,Math.floor((f-c)/6e4))}let s=0;if(n.length>1){const c=[...n].sort((h,f)=>new Date(h.timestamp)-new Date(f.timestamp));for(let h=0;h<c.length;h++)if(c[h].status==="on_break"){const f=new Date(c[h].timestamp),m=c[h+1]?new Date(c[h+1].timestamp):r,y=Math.floor((m-f)/6e4);y>0&&(s+=y)}}s=Math.max(0,Math.min(s,i));const o=Math.max(0,i-s);return{totalMins:i,breakMins:s,workMins:o}}function O_(t){var c,h;const e=[],n=t.status==="late",r=!!(t.checkOutTimeMs||t.checkOutTime),{totalMins:i}=mu(t),s=i>0?Zn(i):null,o=f=>f?(f!=null&&f.toDate?f.toDate():new Date(f)).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):null,a=t.checkInTimeMs?new Date(t.checkInTimeMs):(c=t.checkInTime)!=null&&c.toDate?t.checkInTime.toDate():t.checkInTime?new Date(t.checkInTime):null,l=t.checkOutTimeMs?new Date(t.checkOutTimeMs):(h=t.checkOutTime)!=null&&h.toDate?t.checkOutTime.toDate():t.checkOutTime?new Date(t.checkOutTime):null;if(t.sessions&&t.sessions.length>1)t.sessions.forEach((f,m)=>{e.push({key:`si_${m}`,time:f.checkInTime?o(f.checkInTime):null,label:m===0?n?"Checked In · Late":"Checked In":`Re-checked In (Session ${m+1})`,color:m===0?n?"#D97706":"#059669":"#2563EB",filled:!0}),f.checkOutTime?e.push({key:`so_${m}`,time:o(f.checkOutTime),label:m<t.sessions.length-1?`Checked Out (Session ${m+1})`:s?`Checked Out · ${s}`:"Checked Out",color:"#2563EB",filled:!0}):e.push({key:`sa_${m}`,time:null,label:"Still Working",color:"#94A3B8",filled:!1})});else{if(a&&e.push({key:"checkin",time:o(a),label:n?"Checked In · Late":"Checked In",color:n?"#D97706":"#059669",filled:!0}),t.statusHistory&&Array.isArray(t.statusHistory)&&t.statusHistory.length>0){const f=[...t.statusHistory].sort((y,T)=>new Date(y.timestamp)-new Date(T.timestamp));let m=!1;f.forEach(y=>{if(y.status!=="offline"){if(y.status==="working"&&!m){m=!0;return}e.push({key:`sh_${y.timestamp}`,time:o(new Date(y.timestamp)),label:y.status==="working"?"Resumed Working":yT(y.status),color:gT(y.status),filled:y.status==="working"})}})}else!r&&t.workStatus&&t.workStatus!=="working"&&t.workStatus!=="offline"&&e.push({key:"wstatus",time:null,label:yT(t.workStatus),color:gT(t.workStatus),filled:!1});if(r)e.push({key:"checkout",time:o(l),label:s?`Checked Out · ${s}`:"Checked Out",color:"#2563EB",filled:!0});else if(a){const f=t.workStatus??"working",m=e.some(y=>y.key==="wstatus");e.push({key:"stillin",time:null,label:f==="overtime"?"Overtime (Still In)":m?"Still In":"Still Working",color:f==="overtime"?"#7C3AED":"#94A3B8",filled:!1})}}return e}function gT(t){return{working:"#059669",on_break:"#D97706",overtime:"#7C3AED",client_visit:"#DC2626",on_leave:"#2563EB",offline:"#64748B"}[t]??"#64748B"}function yT(t){return{working:"Working",on_break:"On Break",overtime:"Overtime",client_visit:"Client Visit",on_leave:"On Leave",offline:"Offline"}[t]??"Active"}class e3{async checkIn(e,n,r={startHour:9,startMinute:0,gracePeriod:15}){const i=es(),s=new Date;if(await this.getTodayRecord(e))throw new Error("Already checked in today.");const a=new Date;a.setHours(r.startHour,r.startMinute+(r.gracePeriod||15),0,0);const l=s>a?lT.LATE:lT.PRESENT,c={userId:e,employeeId:e,userName:n,date:i,checkInTime:Wt(),checkInTimeMs:s.getTime(),status:l,workStatus:li.WORKING,checkOutTime:null,checkOutTimeMs:null,totalHours:null,platform:"web"};return{id:(await Id(_e(Q,Oe.ATTENDANCE),c)).id,...c}}async checkOut(e){const n=await this.getTodayRecord(e);if(!n)throw new Error("No check-in found for today.");if(n.checkOutTime)throw new Error("Already checked out today.");const r=new Date,i=new Date(n.checkInTimeMs),s=r.getTime()-i.getTime(),o=parseFloat((s/(1e3*60*60)).toFixed(2));return await vn(Le(Q,Oe.ATTENDANCE,n.id),{checkOutTime:Wt(),checkOutTimeMs:r.getTime(),totalHours:o,workStatus:li.OFFLINE}),{...n,checkOutTimeMs:r.getTime(),totalHours:o}}async updateWorkStatus(e,n){await vn(Le(Q,Oe.ATTENDANCE,e),{workStatus:n})}async getTodayRecord(e){const n=es(),r=We(_e(Q,Oe.ATTENDANCE),Ne("userId","==",e),Ne("date","==",n),ga(1)),i=await mn(r);if(i.empty)return null;const s=i.docs[0];return{id:s.id,...s.data()}}subscribeToTodayRecord(e,n){const r=es(),i=We(_e(Q,Oe.ATTENDANCE),Ne("userId","==",e),Ne("date","==",r),ga(1));return Bt(i,s=>{if(s.empty){n(null);return}const o=s.docs[0];n({id:o.id,...o.data()})})}subscribeTodayRecord(e,n){return this.subscribeToTodayRecord(e,n)}async getHistory(e,n=30){const r=We(_e(Q,Oe.ATTENDANCE),Ne("userId","==",e),ai("date","desc"),ga(n));return(await mn(r)).docs.map(s=>({id:s.id,...s.data()}))}async getEmployeeHistory(e,n=60){const r=We(_e(Q,Oe.ATTENDANCE),Ne("userId","==",e),ai("date","desc"),ga(n)),i=await mn(r);if(!i.empty)return i.docs.map(a=>({id:a.id,...a.data()}));const s=We(_e(Q,Oe.ATTENDANCE),Ne("employeeId","==",e),ai("date","desc"),ga(n));return(await mn(s)).docs.map(a=>({id:a.id,...a.data()}))}subscribeToTodayAll(e){const n=es(),r=We(_e(Q,Oe.ATTENDANCE),Ne("date","==",n),ai("checkInTimeMs","asc"));return Bt(r,i=>{e(i.docs.map(s=>({id:s.id,...s.data()})))})}subscribeToDate(e,n){const r=We(_e(Q,Oe.ATTENDANCE),Ne("date","==",e));return Bt(r,i=>{n(i.docs.map(s=>({id:s.id,...s.data()})))})}async getDateRecords(e){const n=We(_e(Q,Oe.ATTENDANCE),Ne("date","==",e));return(await mn(n)).docs.map(i=>({id:i.id,...i.data()}))}async getOfficeSettings(){try{const e=await Nl(Le(Q,"config","officeSettings"));if(e.exists())return e.data()}catch{}return{startHour:9,startMinute:0,endHour:18,endMinute:0,lateGraceMinutes:15,minWorkHours:8}}async saveOfficeSettings(e){await lu(Le(Q,"config","officeSettings"),e)}async getOpenCheckoutRecords(e){const n=We(_e(Q,Oe.ATTENDANCE),Ne("date","==",e),Ne("checkOutTime","==",null));return(await mn(n)).docs.map(i=>({id:i.id,...i.data()}))}async forceCheckoutEmployees(e){const n=new Date,r=e.map(i=>vn(Le(Q,Oe.ATTENDANCE,i),{checkOutTime:Wt(),checkOutTimeMs:n.getTime(),workStatus:li.OFFLINE,closeReason:"admin_force_checkout",totalHours:null}));await Promise.all(r)}getDuration(e,n){if(!e)return null;const r=new Date(e),i=n?new Date(n):new Date,s=Math.floor((i-r)/6e4);return Zn(s)}}const $t=new e3,_T={working:{bg:"#ECFDF5",color:"#059669",dot:"#059669"},overtime:{bg:"#F5F3FF",color:"#7C3AED",dot:"#7C3AED"},on_break:{bg:"#FFFBEB",color:"#D97706",dot:"#D97706"},client_visit:{bg:"#FEF2F2",color:"#DC2626",dot:"#DC2626"},on_leave:{bg:"#F0F9FF",color:"#0284C7",dot:"#0284C7"},offline:{bg:"#F1F5F9",color:"#64748B",dot:"#94A3B8"}},t3=[{key:li.WORKING,label:"Working",emoji:"💼"},{key:li.ON_BREAK,label:"On Break",emoji:"☕"},{key:li.CLIENT_VISIT,label:"Client Visit",emoji:"🏢"},{key:li.OVERTIME,label:"Overtime",emoji:"🌙"}],n3=[{key:"annual",label:"Annual Leave"},{key:"sick",label:"Sick Leave"},{key:"emergency",label:"Emergency Leave"},{key:"unpaid",label:"Unpaid Leave"}];function Oc(t){return String(t).padStart(2,"0")}function pp(t,e){const n=t>=12?"PM":"AM";return`${t%12||12}:${Oc(e)} ${n}`}function r3(){var $;const{profile:t}=dn(),[e,n]=P.useState(null),[r,i]=P.useState(!0),[s,o]=P.useState(!1),[a,l]=P.useState(new Date),[c,h]=P.useState({startHour:9,startMinute:0,endHour:18,endMinute:0,lateGraceMinutes:15}),[f,m]=P.useState(null),[y,T]=P.useState(!1),[A,b]=P.useState(""),[C,S]=P.useState("annual"),[k,M]=P.useState(!1);P.useEffect(()=>{const W=setInterval(()=>l(new Date),1e3);return()=>clearInterval(W)},[]),P.useEffect(()=>{$t.getOfficeSettings().then(h).catch(()=>{})},[]),P.useEffect(()=>t!=null&&t.id?$t.subscribeToTodayRecord(t.id,J=>{n(J),i(!1)}):void 0,[t==null?void 0:t.id]),P.useEffect(()=>t!=null&&t.id?nn.subscribeEmployeeDateRequest(t.id,es(),m):void 0,[t==null?void 0:t.id]);const N=async()=>{o(!0);try{await $t.checkIn(t.id,t.name,{startHour:c.startHour,startMinute:c.startMinute,gracePeriod:c.lateGraceMinutes}),ne.success(`Welcome ${t.name}! Attendance marked.`)}catch(W){ne.error(W.message)}finally{o(!1)}},L=async()=>{o(!0);try{const W=await $t.checkOut(t.id);ne.success(`Goodbye ${t.name}! Worked ${W.totalHours} hrs today.`)}catch(W){ne.error(W.message)}finally{o(!1)}},E=async W=>{if(e)try{await $t.updateWorkStatus(e.id,W)}catch{ne.error("Failed to update status.")}},_=async W=>{if(W.preventDefault(),!A.trim()){ne.error("Please enter a reason.");return}M(!0);try{await nn.submitRequest(t.id,t.name,{date:es(),reason:A.trim(),type:C}),ne.success("Leave request submitted."),T(!1),b("")}catch(J){ne.error(J.message||"Failed to submit leave request.")}finally{M(!1)}},v=!!(e!=null&&e.checkInTimeMs),I=!!(e!=null&&e.checkOutTimeMs),x=(e==null?void 0:e.workStatus)||li.OFFLINE,D=_T[x]||_T.offline;let R="";if(v&&!I){const W=a.getTime()-e.checkInTimeMs,J=Math.floor(W/36e5),xe=Math.floor(W%36e5/6e4),me=Math.floor(W%6e4/1e3);R=`${Oc(J)}:${Oc(xe)}:${Oc(me)}`}const nt=c.startHour,Bn=c.startMinute+(c.lateGraceMinutes||15),ji=nt+Math.floor(Bn/60),In=Bn%60;return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:ke.header,children:[d.jsxs("div",{children:[d.jsxs("div",{style:ke.greeting,children:["Good ",i3(),", 👋"]}),d.jsx("div",{style:ke.name,children:t==null?void 0:t.name})]}),d.jsxs("div",{style:{textAlign:"right"},children:[d.jsx("div",{style:ke.date,children:et(a,"EEE, d MMM")}),d.jsx("div",{style:ke.time,children:et(a,"HH:mm")})]})]}),d.jsxs("div",{className:"page-scroll",style:{padding:"16px 16px 0"},children:[d.jsxs("div",{style:ke.officeCard,children:[d.jsx("span",{style:{fontSize:14},children:"🏢"}),d.jsxs("div",{style:{flex:1},children:[d.jsxs("div",{style:{fontSize:13,fontWeight:600,color:"var(--text)"},children:["Office Hours: ",pp(c.startHour,c.startMinute)," — ",pp(c.endHour,c.endMinute)]}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:["Late after ",pp(ji,In)," · Min ",c.minWorkHours||8,"h work"]})]})]}),f&&d.jsxs("div",{style:{...ke.leaveBanner,background:f.status==="approved"?"var(--success-light)":f.status==="rejected"?"var(--error-light)":"var(--warning-light)"},children:[d.jsx("span",{style:{fontSize:16},children:f.status==="approved"?"✅":f.status==="rejected"?"❌":"⏳"}),d.jsxs("div",{style:{flex:1},children:[d.jsxs("div",{style:{fontSize:13,fontWeight:700,color:f.status==="approved"?"var(--success)":f.status==="rejected"?"var(--error)":"var(--warning)"},children:["Leave ",f.status==="approved"?"Approved":f.status==="rejected"?"Not Approved":"Pending Approval"]}),f.adminRemark&&d.jsxs("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:['Admin: "',f.adminRemark,'"']})]})]}),d.jsx("div",{className:"card",style:{padding:20,marginBottom:16},children:r?d.jsx("div",{style:{textAlign:"center",padding:24},children:d.jsx("span",{className:"spinner spinner-dark"})}):d.jsxs(d.Fragment,{children:[d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:10,marginBottom:16},children:[d.jsx("div",{style:{...ke.statusDot,background:D.dot}}),d.jsx("span",{style:{fontWeight:600,color:D.color},children:s3(x)}),(e==null?void 0:e.status)&&d.jsx("span",{className:`badge ${e.status==="late"?"badge-warning":"badge-success"}`,style:{marginLeft:"auto"},children:e.status==="late"?"Late":"On Time"})]}),v&&d.jsxs("div",{style:ke.timeRow,children:[d.jsxs("div",{style:ke.timeCol,children:[d.jsx("div",{style:ke.timeLabel,children:"Checked In"}),d.jsx("div",{style:ke.timeValue,children:et(new Date(e.checkInTimeMs),"HH:mm")})]}),I?d.jsxs("div",{style:ke.timeCol,children:[d.jsx("div",{style:ke.timeLabel,children:"Checked Out"}),d.jsx("div",{style:ke.timeValue,children:et(new Date(e.checkOutTimeMs),"HH:mm")})]}):d.jsxs("div",{style:ke.timeCol,children:[d.jsx("div",{style:ke.timeLabel,children:"Duration"}),d.jsx("div",{style:{...ke.timeValue,fontVariantNumeric:"tabular-nums",fontSize:18},children:R})]}),I&&d.jsxs("div",{style:ke.timeCol,children:[d.jsx("div",{style:ke.timeLabel,children:"Total Hours"}),d.jsxs("div",{style:ke.timeValue,children:[e.totalHours,"h"]})]})]}),v?I?d.jsxs("div",{style:ke.doneBox,children:[d.jsx("span",{style:{fontSize:20},children:"🎉"}),d.jsx("span",{children:"Day complete! See you tomorrow."})]}):d.jsx("button",{className:"btn btn-error btn-lg btn-full",onClick:L,disabled:s,style:{marginTop:16},children:s?d.jsx("span",{className:"spinner"}):"🏁 Check Out"}):d.jsx("button",{className:"btn btn-success btn-lg btn-full",onClick:N,disabled:s,style:{marginTop:16},children:s?d.jsx("span",{className:"spinner"}):"✅ Check In"})]})}),v&&!I&&d.jsxs("div",{className:"card",style:{padding:"16px 20px",marginBottom:16},children:[d.jsx("div",{style:{fontSize:13,fontWeight:600,color:"var(--text-secondary)",marginBottom:12},children:"Update Status"}),d.jsx("div",{style:ke.statusGrid,children:t3.map(W=>d.jsxs("button",{onClick:()=>E(W.key),style:{...ke.statusBtn,...x===W.key?ke.statusBtnActive:{}},children:[d.jsx("span",{children:W.emoji}),d.jsx("span",{style:{fontSize:12,fontWeight:600},children:W.label})]},W.key))})]}),!f&&d.jsx("div",{className:"card",style:{padding:16,marginBottom:16},children:d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center"},children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontWeight:700,fontSize:15},children:"🌴 Request Leave"}),d.jsx("div",{style:{fontSize:13,color:"var(--text-secondary)"},children:"For today or upcoming dates"})]}),d.jsx("button",{onClick:()=>T(!0),style:{background:"var(--primary-light)",color:"var(--primary)",border:"none",borderRadius:8,padding:"8px 14px",fontWeight:700,fontSize:13,cursor:"pointer"},children:"Request"})]})}),d.jsxs("div",{className:"card",style:{padding:16,marginBottom:16},children:[d.jsx("div",{style:{fontSize:12,color:"var(--text-muted)",marginBottom:10,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"},children:"Employee Details"}),d.jsx(oc,{label:"Employee ID",value:(t==null?void 0:t.employeeId)||(($=t==null?void 0:t.id)==null?void 0:$.slice(0,8).toUpperCase())||"—"}),d.jsx(oc,{label:"Department",value:(t==null?void 0:t.department)||"—"}),d.jsx(oc,{label:"Job Title",value:(t==null?void 0:t.jobTitle)||"—"}),(t==null?void 0:t.phone)&&d.jsx(oc,{label:"Phone",value:t.phone})]})]}),y&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>T(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:W=>W.stopPropagation(),children:[d.jsxs("div",{style:{textAlign:"center",marginBottom:16},children:[d.jsx("div",{style:{width:56,height:56,borderRadius:"50%",background:"var(--success-light)",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:26,marginBottom:8},children:"🌴"}),d.jsx("h3",{style:{fontSize:18,fontWeight:800},children:"Request Leave"}),d.jsx("p",{style:{fontSize:13,color:"var(--text-secondary)",marginTop:4},children:"Submit a leave request for approval"})]}),d.jsxs("form",{onSubmit:_,children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Leave Type"}),d.jsx("select",{className:"input",value:C,onChange:W=>S(W.target.value),children:n3.map(W=>d.jsx("option",{value:W.key,children:W.label},W.key))})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Reason *"}),d.jsx("textarea",{className:"input",value:A,onChange:W=>b(W.target.value),placeholder:"Briefly describe the reason for your leave...",rows:3,style:{resize:"none"}})]}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:k,children:k?d.jsx("span",{className:"spinner"}):"Submit Request"}),d.jsx("button",{type:"button",className:"btn btn-ghost btn-full",style:{marginTop:10},onClick:()=>T(!1),children:"Cancel"})]})]})})]})}function oc({label:t,value:e}){return d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid var(--border)"},children:[d.jsx("span",{style:{fontSize:13,color:"var(--text-secondary)"},children:t}),d.jsx("span",{style:{fontSize:13,fontWeight:600},children:e})]})}function i3(){const t=new Date().getHours();return t<12?"Morning":t<17?"Afternoon":"Evening"}function s3(t){return{working:"Working",on_break:"On Break",overtime:"Overtime",client_visit:"Client Visit",on_leave:"On Leave",offline:"Not Checked In"}[t]||t}const ke={header:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"20px 16px 14px",background:"var(--primary)",color:"#fff"},greeting:{fontSize:14,opacity:.85},name:{fontSize:22,fontWeight:800,marginTop:2},date:{fontSize:13,opacity:.85},time:{fontSize:22,fontWeight:700},officeCard:{display:"flex",gap:10,alignItems:"flex-start",background:"var(--info-light)",borderRadius:12,padding:"12px 14px",marginBottom:12},leaveBanner:{display:"flex",gap:10,alignItems:"flex-start",borderRadius:12,padding:"12px 14px",marginBottom:12},statusDot:{width:10,height:10,borderRadius:"50%"},timeRow:{display:"flex",gap:16,flexWrap:"wrap"},timeCol:{flex:1,minWidth:80},timeLabel:{fontSize:12,color:"var(--text-muted)",marginBottom:2},timeValue:{fontSize:20,fontWeight:700},statusGrid:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8},statusBtn:{display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"12px 8px",background:"var(--bg)",border:"1.5px solid var(--border)",borderRadius:12,cursor:"pointer",fontSize:18,WebkitTapHighlightColor:"transparent"},statusBtnActive:{background:"var(--primary-light)",borderColor:"var(--primary)"},doneBox:{display:"flex",gap:10,alignItems:"center",justifyContent:"center",background:"var(--success-light)",borderRadius:12,padding:"14px 16px",marginTop:16,fontWeight:600,color:"var(--success)"}},o3={present:{bg:"#ECFDF5",color:"#059669"},late:{bg:"#FFFBEB",color:"#D97706"},absent:{bg:"#FEF2F2",color:"#DC2626"}};function a3(){const{profile:t}=dn(),[e,n]=P.useState([]),[r,i]=P.useState(!0),[s,o]=P.useState(null);P.useEffect(()=>{t!=null&&t.id&&$t.getHistory(t.id,90).then(l=>{n(l),i(!1)}).catch(()=>i(!1))},[t==null?void 0:t.id]);const a=P.useMemo(()=>{const l=e.filter(T=>T.checkInTimeMs||T.checkInTime),c=e.filter(T=>T.status==="present").length,h=e.filter(T=>T.status==="late").length,f=e.filter(T=>T.status==="on_leave").length,m=l.length,y=m>0?Math.round((c+h)/m*100):0;return{present:c,late:h,onLeave:f,rate:y,total:m}},[e]);return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"20px 16px 16px"},children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Attendance"}),d.jsx("div",{style:{fontSize:22,fontWeight:800},children:"History"})]}),d.jsxs("div",{className:"page-scroll",children:[!r&&e.length>0&&d.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:8,padding:"14px 16px 0"},children:[d.jsx(lc,{value:a.present,label:"Present",color:"#059669"}),d.jsx(lc,{value:a.late,label:"Late",color:"#D97706"}),d.jsx(lc,{value:a.onLeave,label:"Leave",color:"#2563EB"}),d.jsx(lc,{value:`${a.rate}%`,label:"Rate",color:a.rate>=80?"#059669":"#D97706"})]}),r?d.jsx("div",{style:{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:40},children:d.jsx("span",{className:"spinner spinner-dark"})}):e.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"📅"}),d.jsx("div",{className:"title",children:"No attendance records"}),d.jsx("div",{className:"sub",children:"Your attendance history will appear here."})]}):d.jsx("div",{style:{padding:"12px 16px 0"},children:e.map(l=>d.jsx(l3,{record:l,expanded:s===l.id,onToggle:()=>o(s===l.id?null:l.id)},l.id))})]})]})}function l3({record:t,expanded:e,onToggle:n}){var f,m;const r=t.checkInTimeMs?new Date(t.checkInTimeMs):(f=t.checkInTime)!=null&&f.toDate?t.checkInTime.toDate():t.checkInTime?new Date(t.checkInTime):null,i=t.checkOutTimeMs?new Date(t.checkOutTimeMs):(m=t.checkOutTime)!=null&&m.toDate?t.checkOutTime.toDate():t.checkOutTime?new Date(t.checkOutTime):null;let s=t.date;try{s=et(TA(t.date),"EEEE, d MMMM yyyy")}catch{}const{workMins:o,breakMins:a}=mu(t),l=O_(t),c=o3[t.status]||{bg:"#F1F5F9",color:"#94A3B8"},h=t.status?t.status.charAt(0).toUpperCase()+t.status.slice(1):"Unknown";return d.jsxs("div",{className:"card",style:{marginBottom:10,overflow:"hidden"},children:[d.jsxs("div",{onClick:n,style:{padding:"14px 16px",cursor:"pointer"},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:s}),d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8},children:[d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:99,background:c.bg,color:c.color},children:h}),d.jsx("span",{style:{fontSize:14,color:"var(--text-muted)"},children:e?"▲":"▼"})]})]}),d.jsxs("div",{style:{display:"flex",gap:16,flexWrap:"wrap"},children:[d.jsx(ac,{label:"Check In",value:r?r.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}),d.jsx(ac,{label:"Check Out",value:i?i.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}),d.jsx(ac,{label:"Work",value:Zn(o)}),a>0&&d.jsx(ac,{label:"Break",value:Zn(a)})]})]}),e&&d.jsxs("div",{style:{borderTop:"1px solid var(--border)",padding:"14px 16px"},children:[d.jsx("div",{style:{fontSize:12,fontWeight:700,color:"var(--text-muted)",letterSpacing:1,marginBottom:12,textTransform:"uppercase"},children:"Timeline"}),l.length===0?d.jsx("div",{style:{fontSize:13,color:"var(--text-secondary)"},children:"No timeline data available."}):l.map((y,T)=>d.jsxs("div",{style:{display:"flex",gap:12},children:[d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center"},children:[d.jsx("div",{style:{width:12,height:12,borderRadius:"50%",background:y.filled?y.color:"transparent",border:`2px solid ${y.color}`,marginTop:3,flexShrink:0}}),T<l.length-1&&d.jsx("div",{style:{width:2,flex:1,background:"var(--border)",minHeight:18}})]}),d.jsxs("div",{style:{paddingBottom:12},children:[y.time&&d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",fontWeight:600},children:y.time}),d.jsx("div",{style:{fontSize:13,fontWeight:600,color:y.color},children:y.label})]})]},y.key)),(t.missedCheckoutStatus==="pending"||t.missedCheckoutStatus==="pending_admin")&&d.jsx("div",{style:{marginTop:8,padding:"8px 12px",background:"#FFFBEB",borderRadius:8,fontSize:13,color:"#D97706",fontWeight:600},children:"⚠️ Missed checkout — pending admin verification"}),t.missedCheckoutStatus==="approved"&&d.jsxs("div",{style:{marginTop:8,padding:"8px 12px",background:"#ECFDF5",borderRadius:8,fontSize:13,color:"#059669",fontWeight:600},children:["✅ Checkout verified by admin",t.adminRemark?` · "${t.adminRemark}"`:""]}),t.closeReason==="missed_checkout"&&!t.missedCheckoutStatus&&d.jsx("div",{style:{marginTop:8,padding:"8px 12px",background:"#FEF2F2",borderRadius:8,fontSize:13,color:"#DC2626",fontWeight:600},children:"⚠️ Checkout not recorded — auto-closed"})]})]})}function ac({label:t,value:e}){return d.jsxs("div",{style:{minWidth:70},children:[d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",marginBottom:2,fontWeight:600},children:t}),d.jsx("div",{style:{fontSize:15,fontWeight:700},children:e})]})}function lc({value:t,label:e,color:n}){return d.jsxs("div",{className:"card",style:{padding:"10px 6px",textAlign:"center"},children:[d.jsx("div",{style:{fontSize:18,fontWeight:800,color:n},children:t}),d.jsx("div",{style:{fontSize:10,color:"var(--text-secondary)",fontWeight:600,marginTop:2},children:e})]})}const u3={pending:"badge-warning",approved:"badge-success",rejected:"badge-error"};function c3(){const{profile:t}=dn(),[e,n]=P.useState([]),[r,i]=P.useState(!0),[s,o]=P.useState(!1),[a,l]=P.useState({startDate:"",endDate:"",type:"annual",reason:""}),[c,h]=P.useState(!1);P.useEffect(()=>t!=null&&t.id?nn.subscribeToMyRequests(t.id,y=>{n(y),i(!1)}):void 0,[t==null?void 0:t.id]);const f=async m=>{if(m.preventDefault(),!a.startDate||!a.endDate||!a.reason.trim()){ne.error("Please fill in all required fields.");return}h(!0);try{await nn.submitRequest(t.id,t.name,a),ne.success("Leave request submitted successfully."),o(!1),l({startDate:"",endDate:"",type:"annual",reason:""})}catch(y){ne.error(y.message||"Failed to submit request.")}finally{h(!1)}};return d.jsxs("div",{className:"page",children:[d.jsxs("div",{className:"page-header",children:[d.jsx("h1",{children:"Leave Requests"}),d.jsx("button",{className:"btn btn-primary",onClick:()=>o(!0),style:{padding:"8px 16px",fontSize:14},children:"+ New"})]}),d.jsx("div",{className:"page-scroll",children:r?d.jsx("div",{style:{padding:40,textAlign:"center"},children:d.jsx("span",{className:"spinner spinner-dark"})}):e.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"🌴"}),d.jsx("div",{className:"title",children:"No leave requests"}),d.jsx("div",{className:"sub",children:'Tap "New" to submit your first request.'})]}):d.jsx("div",{style:{padding:"16px 16px 0"},children:e.map(m=>d.jsx(d3,{request:m},m.id))})}),s&&d.jsx("div",{className:"modal-overlay",onClick:()=>o(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:m=>m.stopPropagation(),children:[d.jsx("h3",{style:{fontSize:18,fontWeight:800,marginBottom:20},children:"New Leave Request"}),d.jsxs("form",{onSubmit:f,children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Leave Type"}),d.jsxs("select",{className:"input",value:a.type,onChange:m=>l({...a,type:m.target.value}),children:[d.jsx("option",{value:"annual",children:"Annual Leave"}),d.jsx("option",{value:"sick",children:"Sick Leave"}),d.jsx("option",{value:"emergency",children:"Emergency Leave"}),d.jsx("option",{value:"unpaid",children:"Unpaid Leave"})]})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Start Date *"}),d.jsx("input",{className:"input",type:"date",value:a.startDate,onChange:m=>l({...a,startDate:m.target.value}),required:!0})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"End Date *"}),d.jsx("input",{className:"input",type:"date",value:a.endDate,onChange:m=>l({...a,endDate:m.target.value}),required:!0})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Reason *"}),d.jsx("textarea",{className:"input",value:a.reason,onChange:m=>l({...a,reason:m.target.value}),placeholder:"Describe your reason...",required:!0})]}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:c,children:c?d.jsx("span",{className:"spinner"}):"Submit Request"}),d.jsx("button",{type:"button",className:"btn btn-ghost btn-full",style:{marginTop:10},onClick:()=>o(!1),children:"Cancel"})]})]})})]})}function d3({request:t}){return d.jsxs("div",{className:"card",style:{padding:16,marginBottom:12},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8},children:[d.jsx("div",{style:{fontWeight:700,textTransform:"capitalize"},children:t.type||"Leave"}),d.jsx("span",{className:`badge ${u3[t.status]||"badge-neutral"}`,children:t.status})]}),d.jsxs("div",{style:{fontSize:13,color:"var(--text-secondary)"},children:[t.startDate," → ",t.endDate]}),t.reason&&d.jsx("div",{style:{fontSize:13,color:"var(--text-secondary)",marginTop:6},children:t.reason}),t.adminRemark&&d.jsxs("div",{style:{marginTop:8,background:"var(--bg)",borderRadius:8,padding:"8px 12px",fontSize:13},children:[d.jsx("strong",{children:"Admin:"})," ",t.adminRemark]})]})}const vT={working:{label:"Working",color:"#059669",bg:"#ECFDF5",dot:"#059669"},on_break:{label:"On Break",color:"#D97706",bg:"#FFFBEB",dot:"#D97706"},overtime:{label:"Overtime",color:"#7C3AED",bg:"#F5F3FF",dot:"#7C3AED"},client_visit:{label:"Client Visit",color:"#DC2626",bg:"#FEF2F2",dot:"#DC2626"},on_leave:{label:"On Leave",color:"#0284C7",bg:"#F0F9FF",dot:"#0284C7"},offline:{label:"Left",color:"#64748B",bg:"#F1F5F9",dot:"#94A3B8"}},h3=[{key:"all",label:"All"},{key:"working",label:"Working"},{key:"on_break",label:"On Break"},{key:"client_visit",label:"Client Visit"},{key:"on_leave",label:"On Leave"},{key:"overtime",label:"Overtime"},{key:"offline",label:"Left"}];function f3(){const{profile:t,logout:e}=dn(),n=tr(),[r,i]=P.useState([]),[s,o]=P.useState({}),[a,l]=P.useState(0),[c,h]=P.useState(!0),[f,m]=P.useState("all"),[y,T]=P.useState(new Date),[A,b]=P.useState(0);P.useEffect(()=>{const E=setInterval(()=>T(new Date),6e4);return()=>clearInterval(E)},[]),P.useEffect(()=>{let E=0,_=0;const v=()=>b(E+_),I=nn.subscribePendingCount(D=>{E=D,v()}),x=nn.subscribeUnreadAlertsCount(D=>{_=D,v()});return()=>{I(),x()}},[]),P.useEffect(()=>{const E=_e(Q,Oe.USERS);return mn(E).then(v=>{const I={};v.forEach(x=>{I[x.id]=x.data()}),o(I)}),Bt(We(_e(Q,Oe.USERS),Ne("role","==","employee")),v=>l(v.size))},[]),P.useEffect(()=>$t.subscribeToTodayAll(_=>{i(_),h(!1)}),[]);const C=f==="all"?r:r.filter(E=>E.workStatus===f),S=r.filter(E=>E.status!=="absent").length,k=r.filter(E=>E.status==="late").length,M=r.filter(E=>E.checkOutTimeMs).length,N=a>0?Math.round(S/a*100):0,L=E=>{const _=s[E.userId]||s[E.employeeId]||{};n("/employee-detail",{state:{employee:{id:E.userId||E.employeeId,name:E.userName||_.name||"—",email:_.email||"",phone:_.phone||"",jobTitle:_.jobTitle||"",department:_.department||"",role:_.role||"employee"}}})};return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:m3.header,children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Admin Dashboard"}),d.jsx("div",{style:{fontSize:20,fontWeight:800},children:t==null?void 0:t.name})]}),d.jsxs("div",{style:{display:"flex",alignItems:"flex-start",gap:10},children:[d.jsxs("div",{style:{textAlign:"right"},children:[d.jsx("div",{style:{fontSize:13,opacity:.85},children:et(y,"EEE, d MMM")}),d.jsx("button",{onClick:e,style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:8,color:"#fff",fontSize:12,fontWeight:600,padding:"4px 10px",cursor:"pointer",marginTop:4},children:"Sign Out"})]}),d.jsxs("div",{style:{position:"relative"},onClick:()=>n("/requests"),children:[d.jsx("button",{style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:10,color:"#fff",fontSize:20,width:38,height:38,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"},children:"🔔"}),A>0&&d.jsx("div",{style:{position:"absolute",top:-4,right:-4,background:"#DC2626",color:"#fff",borderRadius:"50%",width:18,height:18,fontSize:10,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",border:"2px solid var(--primary)"},children:A>9?"9+":A})]})]})]}),d.jsxs("div",{className:"page-scroll",children:[d.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,padding:"16px 16px 0"},children:[d.jsx(uc,{value:`${S}/${a}`,label:"Present Today",color:"#059669"}),d.jsx(uc,{value:`${N}%`,label:"Attendance Rate",color:"#2563EB"}),d.jsx(uc,{value:k,label:"Late Arrivals",color:"#D97706"}),d.jsx(uc,{value:M,label:"Checked Out",color:"#7C3AED"})]}),d.jsxs("div",{className:"card",style:{margin:"12px 16px 0",padding:"14px 16px"},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",marginBottom:8},children:[d.jsx("span",{style:{fontSize:13,fontWeight:600},children:"Today's Attendance"}),d.jsxs("span",{style:{fontSize:13,fontWeight:700,color:"var(--primary)"},children:[N,"%"]})]}),d.jsx("div",{style:{height:8,background:"var(--bg)",borderRadius:99,overflow:"hidden"},children:d.jsx("div",{style:{height:"100%",width:`${N}%`,background:"var(--primary)",borderRadius:99,transition:"width .6s ease"}})})]}),d.jsx("div",{style:{display:"flex",gap:8,padding:"14px 16px 0",overflowX:"auto",WebkitOverflowScrolling:"touch"},children:h3.map(E=>d.jsx("button",{onClick:()=>m(E.key),style:{padding:"6px 14px",borderRadius:20,border:"none",fontWeight:600,fontSize:13,background:f===E.key?"var(--primary)":"var(--surface)",color:f===E.key?"#fff":"var(--text-secondary)",boxShadow:"var(--shadow-sm)",cursor:"pointer",whiteSpace:"nowrap"},children:E.label},E.key))}),d.jsx("div",{style:{padding:"12px 16px 0"},children:c?d.jsx("div",{style:{textAlign:"center",padding:32},children:d.jsx("span",{className:"spinner spinner-dark"})}):C.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"📋"}),d.jsx("div",{className:"title",children:"No records"}),d.jsx("div",{className:"sub",children:f!=="all"?"Try a different filter.":"No attendance records for today."})]}):C.map(E=>d.jsx(p3,{record:E,empData:s[E.userId]||s[E.employeeId]||{},onClick:()=>L(E)},E.id))})]})]})}function p3({record:t,empData:e,onClick:n}){const r=vT[t.workStatus]||vT.offline,i=t.checkInTimeMs?et(new Date(t.checkInTimeMs),"HH:mm"):"—",s=t.checkOutTimeMs?et(new Date(t.checkOutTimeMs),"HH:mm"):t.checkInTimeMs?"Active":"—",o=t.userName||(e==null?void 0:e.name)||"—",a=o.split(" ").map(l=>l[0]).join("").toUpperCase().slice(0,2);return d.jsxs("div",{className:"card",onClick:n,style:{padding:14,marginBottom:10,display:"flex",alignItems:"center",gap:12,cursor:"pointer"},children:[d.jsx("div",{className:"avatar",children:a}),d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},children:o}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-muted)",marginTop:1},children:[e!=null&&e.jobTitle?`${e.jobTitle} · `:"",(e==null?void 0:e.department)||""]}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-muted)",marginTop:1},children:["In: ",i," · Out: ",s]})]}),d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4},children:[d.jsx("span",{style:{fontSize:11,fontWeight:600,color:r.color,background:r.bg,borderRadius:99,padding:"2px 8px"},children:r.label}),t.status==="late"&&d.jsx("span",{className:"badge badge-warning",style:{fontSize:10,padding:"2px 6px"},children:"Late"}),d.jsx("span",{style:{fontSize:14,color:"var(--text-muted)"},children:"›"})]})]})}function uc({value:t,label:e,color:n}){return d.jsxs("div",{className:"stat-card",children:[d.jsx("div",{className:"stat-value",style:{color:n},children:t}),d.jsx("div",{className:"stat-label",children:e})]})}const m3={header:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"20px 16px 14px",background:"var(--primary)",color:"#fff"}},wT=["#2563EB","#7C3AED","#059669","#D97706","#DC2626","#0284C7","#DB2777","#65A30D"],g3=(t="")=>wT[(t.charCodeAt(0)||0)%wT.length];function y3(){const[t,e]=P.useState([]),[n,r]=P.useState(!0),[i,s]=P.useState(""),o=tr();P.useEffect(()=>{const c=We(_e(Q,Oe.USERS),Ne("role","==",yB.EMPLOYEE));mn(c).then(h=>{e(h.docs.map(f=>({id:f.id,...f.data()}))),r(!1)})},[]);const a=t.filter(c=>{var f,m,y,T;const h=i.toLowerCase();return!h||((f=c.name)==null?void 0:f.toLowerCase().includes(h))||((m=c.employeeId)==null?void 0:m.toLowerCase().includes(h))||((y=c.department)==null?void 0:y.toLowerCase().includes(h))||((T=c.jobTitle)==null?void 0:T.toLowerCase().includes(h))}),l=c=>{o("/employee-detail",{state:{employee:c}})};return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"20px 16px 16px",display:"flex",justifyContent:"space-between",alignItems:"flex-end"},children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Admin"}),d.jsxs("div",{style:{fontSize:20,fontWeight:800},children:["Team · ",t.length]})]}),d.jsx("button",{onClick:()=>o("/settings"),style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:10,color:"#fff",fontSize:20,width:38,height:38,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"},title:"System Settings",children:"⚙️"})]}),d.jsx("div",{style:{padding:"12px 16px 0"},children:d.jsx("input",{className:"input",placeholder:"🔍  Search by name, ID, department…",value:i,onChange:c=>s(c.target.value)})}),d.jsx("div",{className:"page-scroll",style:{paddingTop:12},children:n?d.jsx("div",{style:{textAlign:"center",padding:40},children:d.jsx("span",{className:"spinner spinner-dark"})}):a.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"👥"}),d.jsx("div",{className:"title",children:"No employees found"}),d.jsx("div",{className:"sub",children:i?"Try a different search.":"No employees registered yet."})]}):d.jsx("div",{style:{padding:"0 16px"},children:a.map(c=>d.jsx(_3,{employee:c,onClick:()=>l(c)},c.id))})})]})}function _3({employee:t,onClick:e}){const n=(t.name||"?").split(" ").map(i=>i[0]).join("").toUpperCase().slice(0,2),r=g3(t.name||"");return d.jsxs("div",{className:"card",style:{padding:"12px 14px",marginBottom:8,display:"flex",alignItems:"center",gap:12,cursor:"pointer"},onClick:e,children:[d.jsx("div",{style:{width:44,height:44,borderRadius:"50%",background:r,color:"#fff",fontSize:16,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:n}),d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:t.name}),d.jsx("div",{style:{fontSize:12,color:"var(--text-secondary)",marginTop:1},children:[t.jobTitle,t.department].filter(Boolean).join(" · ")||t.email||"—"}),t.employeeId&&d.jsxs("div",{style:{fontSize:11,color:"var(--text-muted)",marginTop:1},children:["ID: ",t.employeeId]})]}),d.jsx("span",{style:{color:"var(--text-muted)",fontSize:18},children:"›"})]})}const v3=[{key:"pending",label:"Pending"},{key:"approved",label:"Approved"},{key:"rejected",label:"Rejected"},{key:"all",label:"All"}],w3={check_in:"✅",check_out:"🏁",leave_request:"📋",checkout_reminder:"⏰",late_arrival:"🕐",early_checkout:"🚪",client_visit:"🏢",absent:"❌",missed_checkout_reason:"⚠️"},E3={check_in:"#ECFDF5",check_out:"#EFF6FF",leave_request:"#EFF6FF",checkout_reminder:"#FFFBEB",late_arrival:"#FFFBEB",early_checkout:"#FFFBEB",client_visit:"#F0F9FF",absent:"#FEF2F2",missed_checkout_reason:"#FFFBEB"},T3={check_in:"Employee Checked In",check_out:"Employee Checked Out",leave_request:"New Leave Request",checkout_reminder:"Overtime — No Checkout",late_arrival:"Late Arrival",early_checkout:"Early Checkout",client_visit:"Employee on Client Visit",absent:"Employee Absent",missed_checkout_reason:"Missed Checkout Reason Submitted"};function S3(t){if(!t)return"—";try{const e=t!=null&&t.toDate?t.toDate():new Date(t!=null&&t.seconds?t.seconds*1e3:t);return e.toLocaleDateString([],{month:"short",day:"numeric"})+" "+e.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}catch{return"—"}}function mp(t){if(!t)return"—";try{return new Date(t).toLocaleDateString([],{weekday:"short",month:"short",day:"numeric"})}catch{return t}}const I3={pending:"#D97706",approved:"#059669",rejected:"#DC2626"},x3={pending:"#FFFBEB",approved:"#ECFDF5",rejected:"#FEF2F2"};function C3(){const t=tr(),[e,n]=P.useState("alerts"),[r,i]=P.useState([]),[s,o]=P.useState([]),[a,l]=P.useState(!0),[c,h]=P.useState("pending"),[f,m]=P.useState(null),[y,T]=P.useState({}),[A,b]=P.useState(null),[C,S]=P.useState(null);P.useEffect(()=>{const v=nn.subscribeAllRequests(x=>{i(x),l(!1)}),I=nn.subscribeUnreadAlerts(x=>o(x));return()=>{v(),I()}},[]);const k=r.filter(v=>c==="all"?!0:v.status===c),M=r.filter(v=>v.status==="pending").length,N=async(v,I)=>{const x=y[v]??"";b(v+I);try{await nn.resolveRequest(v,I,x),m(null),ne.success(`Request ${I}.`)}catch(D){ne.error((D==null?void 0:D.message)||"Could not update request.")}finally{b(null)}},L=async v=>{S(v);try{await nn.dismissAlert(v)}catch{ne.error("Failed to dismiss.")}finally{S(null)}},E=async()=>{if(window.confirm("Mark all alerts as read?"))try{await nn.dismissAllAlerts(),ne.success("All alerts dismissed.")}catch{ne.error("Failed to dismiss all.")}},_=v=>{t("/employee-detail",{state:{employee:{id:v.employeeId||v.userId,name:v.employeeName||v.userName||"—"}}})};return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"20px 16px 0"},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14},children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Admin"}),d.jsx("div",{style:{fontSize:20,fontWeight:800},children:"Requests & Alerts"})]}),e==="alerts"&&s.length>0&&d.jsx("button",{onClick:E,style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:8,color:"#fff",fontSize:12,fontWeight:600,padding:"6px 12px",cursor:"pointer"},children:"Dismiss All"})]}),d.jsx("div",{style:{display:"flex",background:"rgba(255,255,255,.15)",borderRadius:10,padding:3},children:[{key:"alerts",label:`Alerts${s.length>0?` (${s.length})`:""}`},{key:"requests",label:`Leave Requests${M>0?` (${M})`:""}`}].map(v=>d.jsx("button",{onClick:()=>n(v.key),style:{flex:1,padding:"8px 0",border:"none",borderRadius:8,cursor:"pointer",background:e===v.key?"#fff":"transparent",color:e===v.key?"var(--primary)":"rgba(255,255,255,.85)",fontWeight:700,fontSize:13},children:v.label},v.key))})]}),d.jsxs("div",{className:"page-scroll",children:[e==="alerts"&&d.jsx("div",{style:{padding:"14px 16px 0"},children:s.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"🔔"}),d.jsx("div",{className:"title",children:"No unread alerts"}),d.jsx("div",{className:"sub",children:"All clear! Alerts will appear here."})]}):s.map(v=>d.jsx(k3,{alert:v,dismissing:C===v.id,onDismiss:()=>L(v.id)},v.id))}),e==="requests"&&d.jsxs(d.Fragment,{children:[d.jsx("div",{style:{display:"flex",gap:8,padding:"12px 16px 0",overflowX:"auto"},children:v3.map(v=>{const I=v.key==="all"?r.length:r.filter(x=>x.status===v.key).length;return d.jsxs("button",{onClick:()=>h(v.key),style:{padding:"6px 14px",borderRadius:20,border:"none",fontWeight:600,fontSize:13,background:c===v.key?"var(--primary)":"var(--surface)",color:c===v.key?"#fff":"var(--text-secondary)",boxShadow:"var(--shadow-sm)",cursor:"pointer",whiteSpace:"nowrap"},children:[v.label," ",I>0&&d.jsxs("span",{style:{opacity:.7},children:["(",I,")"]})]},v.key)})}),d.jsx("div",{style:{padding:"12px 16px 0"},children:a?d.jsx("div",{style:{textAlign:"center",padding:32},children:d.jsx("span",{className:"spinner spinner-dark"})}):k.length===0?d.jsxs("div",{className:"empty-state",children:[d.jsx("div",{className:"icon",children:"📋"}),d.jsxs("div",{className:"title",children:["No ",c," requests"]}),d.jsx("div",{className:"sub",children:"No leave requests match this filter."})]}):k.map(v=>d.jsx(A3,{req:v,expanded:f===v.id,remark:y[v.id]??"",onRemark:I=>T(x=>({...x,[v.id]:I})),onToggle:()=>m(f===v.id?null:v.id),onApprove:()=>N(v.id,"approved"),onReject:()=>N(v.id,"rejected"),resolving:A,onViewEmployee:()=>_(v)},v.id))})]})]})]})}function k3({alert:t,onDismiss:e,dismissing:n}){const r=w3[t.type]??"🔔",i=E3[t.type]??"#FFFBEB",s=T3[t.type]??"Alert";return d.jsxs("div",{className:"card",style:{padding:"14px 16px",marginBottom:10,display:"flex",alignItems:"flex-start",gap:12},children:[d.jsx("div",{style:{width:40,height:40,borderRadius:12,background:i,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0},children:r}),d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:s}),d.jsx("div",{style:{fontSize:13,color:"var(--text-secondary)",marginTop:2},children:t.message||t.employeeName}),d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",marginTop:4},children:S3(t.createdAt)})]}),d.jsx("button",{onClick:e,disabled:n,style:{background:"none",border:"none",fontSize:18,cursor:"pointer",color:"var(--text-muted)",padding:"2px 4px",flexShrink:0},children:n?d.jsx("span",{className:"spinner",style:{width:14,height:14}}):"✕"})]})}function A3({req:t,expanded:e,remark:n,onRemark:r,onToggle:i,onApprove:s,onReject:o,resolving:a,onViewEmployee:l}){const c=t.status==="pending",h=I3[t.status]??"#94A3B8",f=x3[t.status]??"#F1F5F9",m=t.date?mp(t.date):t.startDate?`${mp(t.startDate)}${t.endDate&&t.endDate!==t.startDate?` — ${mp(t.endDate)}`:""}`:"—";return d.jsx("div",{className:"card",style:{marginBottom:10,overflow:"hidden",borderLeft:`4px solid ${h}`},children:d.jsxs("div",{style:{padding:"14px 16px"},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8},children:[d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("button",{onClick:l,style:{background:"none",border:"none",color:"var(--primary)",fontWeight:700,fontSize:15,cursor:"pointer",padding:0,textAlign:"left"},children:t.employeeName||t.userName||"—"}),d.jsxs("div",{style:{fontSize:13,color:"var(--text-secondary)",marginTop:2},children:[m,t.type&&d.jsx("span",{style:{marginLeft:6,fontSize:11,fontWeight:600,background:"#EFF6FF",color:"#2563EB",borderRadius:6,padding:"1px 6px"},children:t.type})]})]}),d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"3px 10px",borderRadius:99,background:f,color:h,whiteSpace:"nowrap"},children:t.status?t.status.charAt(0).toUpperCase()+t.status.slice(1):"—"})]}),t.reason&&d.jsxs("div",{style:{fontSize:13,color:"var(--text)",background:"var(--bg)",borderRadius:8,padding:"8px 10px",marginBottom:c?12:0},children:['"',t.reason,'"']}),!c&&t.adminRemark&&d.jsxs("div",{style:{fontSize:12,color:"var(--text-secondary)",marginTop:4},children:["Admin note: ",d.jsxs("em",{children:['"',t.adminRemark,'"']})]}),c&&d.jsxs(d.Fragment,{children:[e?d.jsxs("div",{style:{marginBottom:10},children:[d.jsx("textarea",{className:"input",value:n,onChange:y=>r(y.target.value),placeholder:"Admin remark (optional)...",rows:2,style:{resize:"none",fontSize:13},onClick:y=>y.stopPropagation()}),d.jsx("button",{onClick:i,style:{background:"none",border:"none",color:"var(--text-muted)",fontSize:12,fontWeight:600,cursor:"pointer",padding:"4px 0"},children:"Hide remark"})]}):d.jsx("button",{onClick:i,style:{background:"none",border:"none",color:"var(--text-muted)",fontSize:12,fontWeight:600,cursor:"pointer",padding:0,marginBottom:10},children:"+ Add remark (optional)"}),d.jsxs("div",{style:{display:"flex",gap:10},children:[d.jsx("button",{onClick:o,disabled:!!a,style:{flex:1,padding:"10px 0",background:"#FEF2F2",color:"#DC2626",border:"none",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer"},children:a===t.id+"rejected"?d.jsx("span",{className:"spinner",style:{width:14,height:14}}):"✕ Reject"}),d.jsx("button",{onClick:s,disabled:!!a,style:{flex:1,padding:"10px 0",background:"#059669",color:"#fff",border:"none",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer"},children:a===t.id+"approved"?d.jsx("span",{className:"spinner"}):"✓ Approve"})]})]})]})})}const R3=[{key:"all",label:"All"},{key:"present",label:"Present"},{key:"late",label:"Late"}];function b3(t){return{present:"#059669",late:"#D97706",absent:"#DC2626"}[t]??"#94A3B8"}function P3(t){return{present:"#ECFDF5",late:"#FFFBEB",absent:"#FEF2F2"}[t]??"#F1F5F9"}function N3({onBack:t}){const[e,n]=P.useState(new Date),[r,i]=P.useState([]),[s,o]=P.useState({}),[a,l]=P.useState(!1),[c,h]=P.useState("all"),[f,m]=P.useState(null);P.useEffect(()=>{mn(_e(Q,Oe.USERS)).then(N=>{const L={};N.forEach(E=>{L[E.id]=E.data()}),o(L)}).catch(()=>{})},[]),P.useEffect(()=>{const N=et(e,"yyyy-MM-dd");l(!0),m(null),$t.getDateRecords(N).then(i).catch(()=>i([])).finally(()=>l(!1))},[e]);const y=P.useMemo(()=>r.map(N=>{const L=s[N.userId]||s[N.employeeId]||{};return{...N,empData:L}}),[r,s]),T=c==="all"?y:y.filter(N=>N.status===c),A=y.length,b=y.filter(N=>N.status==="present").length,C=y.filter(N=>N.status==="late").length,S=P.useMemo(()=>{const N=y.filter(E=>E.checkOutTimeMs||E.checkOutTime);if(N.length===0)return 0;const L=N.reduce((E,_)=>{const{totalMins:v}=mu(_);return E+v},0);return Math.round(L/N.length)},[y]),k=et(e,"EEEE, d MMMM yyyy"),M=et(e,"yyyy-MM-dd")===et(new Date,"yyyy-MM-dd");return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"16px 16px 16px"},children:[d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:12,marginBottom:14},children:[t&&d.jsx("button",{onClick:t,style:{background:"none",border:"none",color:"#fff",fontSize:22,cursor:"pointer",padding:0},children:"←"}),d.jsx("div",{style:{fontSize:18,fontWeight:700},children:"Reports"})]}),d.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",background:"rgba(255,255,255,.15)",borderRadius:12,padding:"8px 14px"},children:[d.jsx("button",{onClick:()=>n(EA(e)),style:{background:"none",border:"none",color:"#fff",fontSize:20,cursor:"pointer",padding:"0 6px"},children:"‹"}),d.jsxs("div",{style:{textAlign:"center"},children:[d.jsx("div",{style:{fontSize:15,fontWeight:700},children:k}),M&&d.jsx("div",{style:{fontSize:11,opacity:.8,marginTop:2},children:"Today"})]}),d.jsx("button",{onClick:()=>n(hA(e,1)),style:{background:"none",border:"none",color:"#fff",fontSize:20,padding:"0 6px",opacity:M?.3:1,cursor:M?"default":"pointer"},disabled:M,children:"›"})]})]}),d.jsxs("div",{className:"page-scroll",children:[d.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:8,padding:"14px 16px 0"},children:[d.jsx(cc,{value:A,label:"Total",color:"#2563EB"}),d.jsx(cc,{value:b,label:"Present",color:"#059669"}),d.jsx(cc,{value:C,label:"Late",color:"#D97706"}),d.jsx(cc,{value:Zn(S),label:"Avg Time",color:"#7C3AED"})]}),d.jsx("div",{style:{display:"flex",gap:8,padding:"12px 16px 0",overflowX:"auto"},children:R3.map(N=>d.jsx("button",{onClick:()=>h(N.key),style:{padding:"6px 16px",borderRadius:20,border:"none",fontWeight:600,fontSize:13,background:c===N.key?"var(--primary)":"var(--surface)",color:c===N.key?"#fff":"var(--text-secondary)",boxShadow:"var(--shadow-sm)",cursor:"pointer",whiteSpace:"nowrap"},children:N.label},N.key))}),d.jsx("div",{style:{padding:"10px 16px 0"},children:a?d.jsx("div",{style:{textAlign:"center",padding:40},children:d.jsx("span",{className:"spinner spinner-dark"})}):T.length===0?d.jsxs("div",{style:{textAlign:"center",padding:40,color:"var(--text-secondary)"},children:[d.jsx("div",{style:{fontSize:36,marginBottom:8},children:"📅"}),d.jsxs("div",{style:{fontWeight:600},children:["No records ",c!=="all"?`for "${c}"`:"for this date"]})]}):T.map(N=>d.jsx(D3,{record:N,expanded:f===N.id,onToggle:()=>m(f===N.id?null:N.id)},N.id))})]})]})}function D3({record:t,expanded:e,onToggle:n}){var m,y,T,A,b,C;const{workMins:r,breakMins:i}=mu(t),s=O_(t),o=t.checkInTimeMs?new Date(t.checkInTimeMs):(m=t.checkInTime)!=null&&m.toDate?t.checkInTime.toDate():t.checkInTime?new Date(t.checkInTime):null,a=t.checkOutTimeMs?new Date(t.checkOutTimeMs):(y=t.checkOutTime)!=null&&y.toDate?t.checkOutTime.toDate():t.checkOutTime?new Date(t.checkOutTime):null,l=((T=t.empData)==null?void 0:T.name)||t.userName||"—",c=((A=t.empData)==null?void 0:A.phone)||"",h=((b=t.empData)==null?void 0:b.department)||"",f=((C=t.empData)==null?void 0:C.jobTitle)||"";return d.jsxs("div",{className:"card",style:{marginBottom:10,overflow:"hidden"},children:[d.jsxs("div",{onClick:n,style:{padding:"14px 16px",cursor:"pointer"},children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8},children:[d.jsxs("div",{style:{flex:1},children:[d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8,marginBottom:4},children:[d.jsx("span",{style:{fontWeight:700,fontSize:15},children:l}),d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:99,background:P3(t.status),color:b3(t.status)},children:t.status?t.status.charAt(0).toUpperCase()+t.status.slice(1):"—"})]}),(h||f)&&d.jsx("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:[f,h].filter(Boolean).join(" · ")})]}),d.jsx("span",{style:{fontSize:14,color:"var(--text-muted)"},children:e?"▲":"▼"})]}),d.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8},children:[d.jsx(gp,{label:"Check In",value:o?o.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}),d.jsx(gp,{label:"Check Out",value:a?a.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}),d.jsx(gp,{label:"Work Time",value:Zn(r)})]}),i>0&&d.jsxs("div",{style:{marginTop:6,fontSize:12,color:"var(--text-muted)"},children:["Break: ",Zn(i)," · Total: ",Zn(r+i)]})]}),e&&d.jsxs("div",{style:{borderTop:"1px solid var(--border)",padding:"14px 16px"},children:[c&&d.jsxs("div",{style:{fontSize:13,color:"var(--text-secondary)",marginBottom:12},children:["📞 ",c]}),s.map((S,k)=>d.jsxs("div",{style:{display:"flex",gap:12},children:[d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center"},children:[d.jsx("div",{style:{width:12,height:12,borderRadius:"50%",background:S.filled?S.color:"transparent",border:`2px solid ${S.color}`,marginTop:3,flexShrink:0}}),k<s.length-1&&d.jsx("div",{style:{width:2,flex:1,background:"var(--border)",minHeight:18}})]}),d.jsxs("div",{style:{paddingBottom:12},children:[S.time&&d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",fontWeight:600},children:S.time}),d.jsx("div",{style:{fontSize:13,fontWeight:600,color:S.color},children:S.label})]})]},S.key))]})]})}function cc({value:t,label:e,color:n}){return d.jsxs("div",{className:"card",style:{padding:"10px 6px",textAlign:"center"},children:[d.jsx("div",{style:{fontSize:17,fontWeight:800,color:n},children:t}),d.jsx("div",{style:{fontSize:10,color:"var(--text-secondary)",fontWeight:600,marginTop:2},children:e})]})}function gp({label:t,value:e}){return d.jsxs("div",{style:{background:"var(--bg)",borderRadius:8,padding:"6px 8px"},children:[d.jsx("div",{style:{fontSize:10,color:"var(--text-muted)",fontWeight:600,marginBottom:2},children:t}),d.jsx("div",{style:{fontSize:14,fontWeight:700,color:"var(--text)"},children:e})]})}const yp={startHour:9,startMinute:0,endHour:18,endMinute:0,lateGraceMinutes:15,minWorkHours:8},O3=[0,5,10,15,20,30],M3=[4,5,6,7,8,9,10];function L3(t){return String(t).padStart(2,"0")}function ET(t,e){const n=t>=12?"PM":"AM";return`${t%12||12}:${L3(e)} ${n}`}function j3({onBack:t}){const{profile:e}=dn(),[n,r]=P.useState(yp),[i,s]=P.useState(yp),[o,a]=P.useState(!0),[l,c]=P.useState(!1),[h,f]=P.useState(!1),[m,y]=P.useState(!1),[T,A]=P.useState(!1),[b,C]=P.useState([]),[S,k]=P.useState(new Set),[M,N]=P.useState(!1);P.useEffect(()=>{(async()=>{try{const x=await Nl(Le(Q,"config","officeSettings"));if(x.exists()){const D={...yp,...x.data()};r(D),s(D)}}catch{}a(!1)})()},[]);const L=async()=>{if(i.endHour*60+i.endMinute<=i.startHour*60+i.startMinute){ne.error("Work end time must be after start time.");return}c(!0);try{const x={startHour:+i.startHour,startMinute:+i.startMinute,endHour:+i.endHour,endMinute:+i.endMinute,lateGraceMinutes:+i.lateGraceMinutes,minWorkHours:+i.minWorkHours};await lu(Le(Q,"config","officeSettings"),x),r(x),f(!1),ne.success("Office configuration saved.")}catch(x){ne.error(x.message||"Could not save settings.")}finally{c(!1)}},E=()=>{s({...n}),f(!1)},_=(x,D)=>s(R=>({...R,[x]:D})),v=async()=>{y(!0);try{const x=await $t.getOpenCheckoutRecords(es());C(x),k(new Set(x.map(D=>D.id))),A(!0)}catch{ne.error("Could not load records.")}finally{y(!1)}},I=async()=>{if(S.size!==0&&window.confirm(`Force checkout ${S.size} employee(s)? This cannot be undone.`)){N(!0);try{await $t.forceCheckoutEmployees([...S]),ne.success(`${S.size} employee(s) checked out.`),A(!1)}catch{ne.error("Force checkout failed.")}finally{N(!1)}}};return o?d.jsxs("div",{className:"page",children:[d.jsx(TT,{onBack:t}),d.jsx("div",{style:{flex:1,display:"flex",alignItems:"center",justifyContent:"center"},children:d.jsx("span",{className:"spinner spinner-dark"})})]}):d.jsxs("div",{className:"page",children:[d.jsx(TT,{onBack:t}),d.jsx("div",{className:"page-scroll",children:d.jsxs("div",{style:{padding:16},children:[d.jsxs("div",{className:"card",style:ge.section,children:[d.jsxs("div",{style:ge.sectionHead,children:[d.jsxs("div",{children:[d.jsx("div",{style:ge.sectionTitle,children:"OFFICE HOURS"}),d.jsx("div",{style:ge.sectionDesc,children:"Operational timings for employee attendance."})]}),d.jsxs("div",{style:{display:"flex",gap:8},children:[h&&d.jsx("button",{onClick:E,style:ge.cancelBtn,children:"Cancel"}),d.jsx("button",{onClick:h?L:()=>{s({...n}),f(!0)},style:{...ge.editBtn,...h?ge.saveBtn:{}},disabled:l,children:l?d.jsx("span",{className:"spinner",style:{width:14,height:14}}):h?"Save":"Edit Rule"})]})]}),d.jsxs("div",{style:ge.timeRow,children:[d.jsx(ST,{label:"Starts At",hour:i.startHour,minute:i.startMinute,onHour:x=>_("startHour",x),onMin:x=>_("startMinute",x),disabled:!h}),d.jsx(ST,{label:"Ends At",hour:i.endHour,minute:i.endMinute,onHour:x=>_("endHour",x),onMin:x=>_("endMinute",x),disabled:!h})]}),!h&&d.jsxs("div",{style:ge.timeDisplay,children:["🕘 ",ET(n.startHour,n.startMinute)," — ",ET(n.endHour,n.endMinute)]}),d.jsxs("div",{style:{marginTop:16},children:[d.jsx("div",{style:ge.fieldLabel,children:"Late Grace Period (minutes)"}),d.jsx("div",{style:ge.pillRow,children:O3.map(x=>d.jsxs("button",{onClick:()=>h&&_("lateGraceMinutes",x),style:{...ge.pill,...i.lateGraceMinutes===x?ge.pillActive:{},cursor:h?"pointer":"default"},children:[x," min"]},x))})]}),d.jsxs("div",{style:{marginTop:16},children:[d.jsx("div",{style:ge.fieldLabel,children:"Minimum Work Hours"}),d.jsx("div",{style:ge.pillRow,children:M3.map(x=>d.jsxs("button",{onClick:()=>h&&_("minWorkHours",x),style:{...ge.pill,...i.minWorkHours===x?ge.pillActive:{},cursor:h?"pointer":"default"},children:[x,"h"]},x))})]})]}),d.jsxs("div",{className:"card",style:ge.section,children:[d.jsx("div",{style:ge.sectionTitle,children:"MANUAL CHECKOUT"}),d.jsx("div",{style:ge.sectionDesc,children:"Force checkout employees who are still checked in, or revert an auto-system checkout."}),d.jsx("button",{onClick:v,disabled:m,style:{...ge.editBtn,marginTop:16,width:"100%",justifyContent:"center"},children:m?d.jsx("span",{className:"spinner",style:{width:14,height:14}}):"Manage Checkouts"})]})]})}),T&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>!M&&A(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:x=>x.stopPropagation(),style:{maxHeight:"80vh",overflowY:"auto"},children:[d.jsx("h3",{style:{fontSize:17,fontWeight:800,marginBottom:4},children:"Manage Checkouts"}),d.jsxs("p",{style:{fontSize:13,color:"var(--text-secondary)",marginBottom:16},children:[b.length," employee(s) still checked in today."]}),b.length===0?d.jsxs("div",{style:{textAlign:"center",padding:24,color:"var(--text-secondary)"},children:[d.jsx("div",{style:{fontSize:32,marginBottom:8},children:"✅"}),"All employees have been checked out."]}):d.jsxs(d.Fragment,{children:[d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",marginBottom:8},children:[d.jsxs("span",{style:{fontSize:13,color:"var(--text-secondary)"},children:[S.size," selected"]}),d.jsx("button",{onClick:()=>k(S.size===b.length?new Set:new Set(b.map(x=>x.id))),style:{background:"none",border:"none",color:"var(--primary)",fontSize:13,fontWeight:600,cursor:"pointer"},children:S.size===b.length?"Deselect All":"Select All"})]}),b.map(x=>{const D=S.has(x.id);return d.jsxs("div",{onClick:()=>k(R=>{const nt=new Set(R);return D?nt.delete(x.id):nt.add(x.id),nt}),style:{...ge.empRow,...D?ge.empRowSel:{}},children:[d.jsx("div",{style:{...ge.checkbox,...D?ge.checkboxSel:{}},children:D&&d.jsx("span",{style:{color:"#fff",fontSize:12},children:"✓"})}),d.jsxs("div",{style:{flex:1},children:[d.jsx("div",{style:{fontWeight:600,fontSize:14},children:x.userName||x.employeeName||"—"}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:["Checked in ",x.checkInTimeMs?new Date(x.checkInTimeMs).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"]})]})]},x.id)}),d.jsxs("div",{style:{display:"flex",gap:10,marginTop:20},children:[d.jsx("button",{onClick:()=>A(!1),style:{...ge.cancelBtn,flex:1,padding:"11px 0"},children:"Cancel"}),d.jsx("button",{onClick:I,disabled:M||S.size===0,style:{flex:2,background:"var(--error)",color:"#fff",border:"none",borderRadius:10,padding:"11px 0",fontWeight:700,fontSize:14,cursor:"pointer",opacity:S.size===0?.5:1},children:M?d.jsx("span",{className:"spinner"}):`Force Checkout (${S.size})`})]})]})]})})]})}function TT({onBack:t}){return d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"16px 16px 16px",display:"flex",alignItems:"center",gap:12},children:[d.jsx("button",{onClick:t,style:{background:"none",border:"none",color:"#fff",fontSize:22,cursor:"pointer",padding:0},children:"←"}),d.jsx("div",{style:{fontSize:18,fontWeight:700},children:"System Settings"})]})}function ST({label:t,hour:e,minute:n,onHour:r,onMin:i,disabled:s}){return d.jsxs("div",{style:{flex:1},children:[d.jsx("div",{style:ge.fieldLabel,children:t}),d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:4},children:[d.jsx("input",{type:"number",min:0,max:23,value:e,onChange:o=>r(+o.target.value),disabled:s,style:{...ge.timeInput,opacity:s?.6:1}}),d.jsx("span",{style:{fontWeight:700,fontSize:18},children:":"}),d.jsx("input",{type:"number",min:0,max:59,value:String(n).padStart(2,"0"),onChange:o=>i(+o.target.value),disabled:s,style:{...ge.timeInput,opacity:s?.6:1}})]})]})}const ge={section:{padding:20,marginBottom:14},sectionHead:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16},sectionTitle:{fontSize:12,fontWeight:800,color:"var(--text-muted)",letterSpacing:1.2,marginBottom:4},sectionDesc:{fontSize:13,color:"var(--text-secondary)"},timeRow:{display:"flex",gap:16},timeDisplay:{marginTop:12,fontSize:15,fontWeight:600,color:"var(--text)",background:"var(--bg)",borderRadius:10,padding:"10px 14px",textAlign:"center"},fieldLabel:{fontSize:12,fontWeight:600,color:"var(--text-secondary)",marginBottom:6},timeInput:{width:56,border:"1.5px solid var(--border)",borderRadius:8,padding:"8px 10px",fontSize:16,fontWeight:700,textAlign:"center",background:"var(--bg)"},pillRow:{display:"flex",flexWrap:"wrap",gap:8},pill:{padding:"6px 14px",borderRadius:20,border:"1.5px solid var(--border)",background:"var(--bg)",fontSize:13,fontWeight:600,color:"var(--text-secondary)",cursor:"pointer"},pillActive:{background:"var(--primary)",borderColor:"var(--primary)",color:"#fff"},editBtn:{display:"inline-flex",alignItems:"center",justifyContent:"center",padding:"8px 16px",background:"var(--primary-light)",color:"var(--primary)",border:"none",borderRadius:8,fontWeight:700,fontSize:13,cursor:"pointer"},saveBtn:{background:"var(--primary)",color:"#fff"},cancelBtn:{padding:"8px 14px",background:"var(--bg)",color:"var(--text-secondary)",border:"1.5px solid var(--border)",borderRadius:8,fontWeight:600,fontSize:13,cursor:"pointer"},empRow:{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",borderRadius:10,border:"1.5px solid var(--border)",marginBottom:8,cursor:"pointer"},empRowSel:{borderColor:"var(--primary)",background:"var(--primary-light)"},checkbox:{width:22,height:22,borderRadius:6,border:"2px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"center"},checkboxSel:{background:"var(--primary)",borderColor:"var(--primary)"}},IT=["#2563EB","#7C3AED","#059669","#D97706","#DC2626","#0284C7","#DB2777","#65A30D"],F3=(t="")=>IT[(t.charCodeAt(0)||0)%IT.length];function V3(t){return{present:"#059669",late:"#D97706",absent:"#DC2626"}[t]??"#94A3B8"}function U3(t){return{present:"#ECFDF5",late:"#FFFBEB",absent:"#FEF2F2"}[t]??"#F1F5F9"}function B3(t){return t?t.charAt(0).toUpperCase()+t.slice(1):"Unknown"}function z3({employee:t,onBack:e}){const{profile:n}=dn(),[r,i]=P.useState([]),[s,o]=P.useState(!0),[a,l]=P.useState(null),[c,h]=P.useState({startHour:9,startMinute:0,endHour:18,endMinute:0,lateGraceMinutes:15,minWorkHours:8}),[f,m]=P.useState(null),[y,T]=P.useState(""),[A,b]=P.useState(!1);P.useEffect(()=>{$t.getOfficeSettings().then(h).catch(()=>{})},[]),P.useEffect(()=>{t!=null&&t.id&&$t.getEmployeeHistory(t.id,90).then(N=>{i(N),o(!1)}).catch(()=>o(!1))},[t==null?void 0:t.id]);const C=P.useMemo(()=>{const N=r.filter(I=>I.status==="present").length,L=r.filter(I=>I.status==="late").length,E=r.filter(I=>I.status==="on_leave").length,_=r.filter(I=>I.checkInTimeMs||I.checkInTime).length,v=_>0?Math.round((N+L)/_*100):0;return{present:N,late:L,onLeave:E,rate:v}},[r]),S=async N=>{if(f){b(!0);try{const L=Le(Q,"attendance",f.id);await vn(L,{missedCheckoutStatus:N==="approve"?"approved":"corrected",missedCheckoutAction:N,adminRemark:y||null,verifiedAt:Wt(),verifiedBy:n==null?void 0:n.id}),ne.success(N==="approve"?"Checkout time approved.":"Checkout time corrected."),m(null),T(""),$t.getEmployeeHistory(t.id,90).then(i).catch(()=>{})}catch(L){ne.error(L.message||"Verification failed.")}finally{b(!1)}}},k=((t==null?void 0:t.name)||"?").split(" ").map(N=>N[0]).join("").toUpperCase().slice(0,2),M=F3((t==null?void 0:t.name)||"");return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"16px 16px 20px"},children:[d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:12,marginBottom:16},children:[d.jsx("button",{onClick:e,style:{background:"none",border:"none",color:"#fff",fontSize:22,cursor:"pointer",padding:0},children:"←"}),d.jsx("div",{style:{fontSize:17,fontWeight:700},children:"Employee Details"})]}),d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:14},children:[d.jsx("div",{style:{width:56,height:56,borderRadius:"50%",background:M,border:"3px solid rgba(255,255,255,.4)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:800,color:"#fff",flexShrink:0},children:k}),d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:18,fontWeight:700},children:t==null?void 0:t.name}),d.jsx("div",{style:{fontSize:13,opacity:.85},children:(t==null?void 0:t.jobTitle)||(t==null?void 0:t.department)||(t==null?void 0:t.email)}),(t==null?void 0:t.department)&&(t==null?void 0:t.jobTitle)&&d.jsx("div",{style:{fontSize:12,opacity:.7},children:t.department})]})]})]}),d.jsxs("div",{className:"page-scroll",children:[d.jsxs("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:8,padding:"14px 16px 0"},children:[d.jsx(dc,{value:C.present,label:"Present",color:"#059669"}),d.jsx(dc,{value:C.late,label:"Late",color:"#D97706"}),d.jsx(dc,{value:C.onLeave,label:"Leave",color:"#2563EB"}),d.jsx(dc,{value:`${C.rate}%`,label:"Rate",color:C.rate>=80?"#059669":"#D97706"})]}),((t==null?void 0:t.phone)||(t==null?void 0:t.email))&&d.jsxs("div",{className:"card",style:{margin:"14px 16px 0",padding:16,display:"flex",flexWrap:"wrap",gap:12},children:[(t==null?void 0:t.email)&&d.jsx(_p,{label:"Email",value:t.email}),(t==null?void 0:t.phone)&&d.jsx(_p,{label:"Phone",value:t.phone}),(t==null?void 0:t.department)&&d.jsx(_p,{label:"Dept",value:t.department})]}),d.jsx("div",{style:{padding:"14px 16px 0"},children:s?d.jsx("div",{style:{textAlign:"center",padding:32},children:d.jsx("span",{className:"spinner spinner-dark"})}):r.length===0?d.jsxs("div",{style:{textAlign:"center",padding:40,color:"var(--text-secondary)"},children:[d.jsx("div",{style:{fontSize:36,marginBottom:8},children:"📅"}),"No attendance records found."]}):r.map(N=>d.jsx(W3,{record:N,expanded:a===N.id,onToggle:()=>l(a===N.id?null:N.id),onVerify:()=>{m(N),T("")}},N.id))})]}),f&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>!A&&m(null),children:d.jsxs("div",{className:"modal-sheet",onClick:N=>N.stopPropagation(),children:[d.jsx("h3",{style:{fontSize:17,fontWeight:800,marginBottom:8},children:"Verify Missed Checkout"}),d.jsxs("p",{style:{fontSize:13,color:"var(--text-secondary)",marginBottom:4},children:["Employee: ",d.jsx("strong",{children:t==null?void 0:t.name})]}),d.jsxs("p",{style:{fontSize:13,color:"var(--text-secondary)",marginBottom:16},children:["Claimed checkout: ",d.jsx("strong",{children:f.claimedCheckoutTime?new Date(f.claimedCheckoutTime).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"}),f.missedCheckoutReason&&d.jsxs("span",{children:[" · Reason: ",d.jsx("em",{children:f.missedCheckoutReason})]})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Admin Remark (optional)"}),d.jsx("textarea",{className:"input",value:y,onChange:N=>T(N.target.value),placeholder:"Add a note...",rows:3,style:{resize:"none"}})]}),d.jsxs("div",{style:{display:"flex",gap:10,marginTop:16},children:[d.jsx("button",{onClick:()=>S("reject"),disabled:A,style:{flex:1,padding:"11px 0",background:"var(--error-light)",color:"var(--error)",border:"none",borderRadius:10,fontWeight:700,cursor:"pointer"},children:"Correct Time"}),d.jsx("button",{onClick:()=>S("approve"),disabled:A,style:{flex:1,padding:"11px 0",background:"var(--success)",color:"#fff",border:"none",borderRadius:10,fontWeight:700,cursor:"pointer"},children:A?d.jsx("span",{className:"spinner"}):"Approve"})]})]})})]})}function W3({record:t,expanded:e,onToggle:n,onVerify:r}){var f,m;const i=t.checkInTimeMs?new Date(t.checkInTimeMs):(f=t.checkInTime)!=null&&f.toDate?t.checkInTime.toDate():t.checkInTime?new Date(t.checkInTime):null,s=t.checkOutTimeMs?new Date(t.checkOutTimeMs):(m=t.checkOutTime)!=null&&m.toDate?t.checkOutTime.toDate():t.checkOutTime?new Date(t.checkOutTime):null;let o=t.date;try{o=et(TA(t.date),"EEE, d MMM yyyy")}catch{}const{workMins:a,breakMins:l}=mu(t),c=O_(t),h=t.missedCheckoutStatus==="pending_admin"||t.missedCheckoutStatus==="pending";return d.jsxs("div",{className:"card",style:{marginBottom:10,overflow:"hidden"},children:[d.jsxs("div",{onClick:n,style:{padding:"14px 16px",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"flex-start"},children:[d.jsxs("div",{style:{flex:1},children:[d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8,marginBottom:6},children:[d.jsx("span",{style:{fontWeight:700,fontSize:14},children:o}),d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:99,background:U3(t.status),color:V3(t.status)},children:B3(t.status)}),h&&d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:99,background:"#FFFBEB",color:"#D97706"},children:"⚠️ Missed"})]}),d.jsxs("div",{style:{display:"flex",gap:16,fontSize:13,color:"var(--text-secondary)"},children:[d.jsxs("span",{children:["In: ",i?i.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"]}),d.jsxs("span",{children:["Out: ",s?s.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"—"]})]}),(a>0||l>0)&&d.jsxs("div",{style:{fontSize:12,color:"var(--text-muted)",marginTop:4},children:["Working: ",Zn(a),l>0?` · Break: ${Zn(l)}`:""]})]}),d.jsx("span",{style:{fontSize:16,color:"var(--text-muted)",marginLeft:8,marginTop:2},children:e?"▲":"▼"})]}),e&&d.jsxs("div",{style:{borderTop:"1px solid var(--border)",padding:"14px 16px"},children:[c.map((y,T)=>d.jsxs("div",{style:{display:"flex",gap:12,marginBottom:(T<c.length-1,0)},children:[d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center"},children:[d.jsx("div",{style:{width:12,height:12,borderRadius:"50%",background:y.filled?y.color:"transparent",border:`2px solid ${y.color}`,marginTop:3,flexShrink:0}}),T<c.length-1&&d.jsx("div",{style:{width:2,flex:1,background:"var(--border)",minHeight:20}})]}),d.jsxs("div",{style:{paddingBottom:12},children:[y.time&&d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",fontWeight:600},children:y.time}),d.jsx("div",{style:{fontSize:13,fontWeight:600,color:y.color},children:y.label})]})]},y.key)),h&&d.jsx("button",{onClick:r,style:{marginTop:8,width:"100%",padding:"10px 0",background:"#FFFBEB",color:"#D97706",border:"1.5px solid #FDE68A",borderRadius:10,fontWeight:700,fontSize:13,cursor:"pointer"},children:"⚠️ Verify Missed Checkout"}),t.missedCheckoutStatus==="approved"&&d.jsxs("div",{style:{marginTop:8,padding:"8px 12px",background:"#ECFDF5",borderRadius:8,fontSize:13,color:"#059669",fontWeight:600},children:["✅ Checkout time verified by admin",t.adminRemark?` · "${t.adminRemark}"`:""]}),t.missedCheckoutStatus==="corrected"&&d.jsxs("div",{style:{marginTop:8,padding:"8px 12px",background:"#FEF2F2",borderRadius:8,fontSize:13,color:"#DC2626",fontWeight:600},children:["🔄 Checkout time corrected by admin",t.adminRemark?` · "${t.adminRemark}"`:""]})]})]})}function dc({value:t,label:e,color:n}){return d.jsxs("div",{className:"card",style:{padding:"10px 8px",textAlign:"center"},children:[d.jsx("div",{style:{fontSize:18,fontWeight:800,color:n},children:t}),d.jsx("div",{style:{fontSize:11,color:"var(--text-secondary)",fontWeight:600},children:e})]})}function _p({label:t,value:e}){return d.jsxs("div",{style:{minWidth:0},children:[d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",fontWeight:600},children:t}),d.jsx("div",{style:{fontSize:13,fontWeight:600,color:"var(--text)",wordBreak:"break-all"},children:e})]})}const xT=["#2563EB","#7C3AED","#059669","#D97706","#DC2626","#0284C7","#DB2777","#65A30D"],IA=(t="")=>xT[(t.charCodeAt(0)||0)%xT.length];function xA(t){if(!t)return"";try{const e=t!=null&&t.toDate?t.toDate():new Date(t!=null&&t.seconds?t.seconds*1e3:t),r=new Date-e;return r<6e4?"now":r<36e5?`${Math.floor(r/6e4)}m`:r<864e5?e.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):e.toLocaleDateString([],{month:"short",day:"numeric"})}catch{return""}}function $3(){const{profile:t}=dn(),e=tr(),n=(t==null?void 0:t.role)==="admin",[r,i]=P.useState([]),[s,o]=P.useState(null),[a,l]=P.useState(!0),[c,h]=P.useState([]),[f,m]=P.useState(!1),[y,T]=P.useState(!1),[A,b]=P.useState("");P.useEffect(()=>t!=null&&t.id?gn.subscribeToConversations(t.id,L=>{i(L.filter(E=>E.id!==gn.getBroadcastChannelId())),l(!1)}):void 0,[t==null?void 0:t.id]),P.useEffect(()=>gn.subscribeToBroadcastChannel(L=>o(L)),[]);const C=async()=>{const N=await mn(_e(Q,Oe.USERS));h(N.docs.map(L=>({id:L.id,...L.data()})).filter(L=>L.id!==(t==null?void 0:t.id))),m(!0)},S=async N=>{T(!0);try{const L=await gn.getOrCreateConversation(t.id,t.name,N.id,N.name);e(`/chat/${L.id}`)}catch{ne.error("Failed to open chat.")}finally{T(!1),m(!1)}},k=async()=>{n&&!s&&await gn.getOrCreateBroadcastChannel(t.id,t.name),e(`/chat/${gn.getBroadcastChannelId()}`)},M=c.filter(N=>{var E,_;const L=A.toLowerCase();return!L||((E=N.name)==null?void 0:E.toLowerCase().includes(L))||((_=N.role)==null?void 0:_.toLowerCase().includes(L))});return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"20px 16px 16px",display:"flex",justifyContent:"space-between",alignItems:"flex-end"},children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Team"}),d.jsx("div",{style:{fontSize:20,fontWeight:800},children:"Messages"})]}),d.jsx("button",{onClick:C,style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:8,color:"#fff",fontSize:13,fontWeight:700,padding:"7px 14px",cursor:"pointer"},children:"+ New Chat"})]}),d.jsxs("div",{className:"page-scroll",children:[(n||s)&&d.jsx("div",{style:{padding:"12px 16px 0"},children:d.jsx(H3,{conv:s,isAdmin:n,userId:t==null?void 0:t.id,onClick:k})}),a?d.jsx("div",{style:{textAlign:"center",padding:40},children:d.jsx("span",{className:"spinner spinner-dark"})}):r.length===0?d.jsxs("div",{className:"empty-state",style:{paddingTop:32},children:[d.jsx("div",{className:"icon",children:"💬"}),d.jsx("div",{className:"title",children:"No direct messages"}),d.jsx("div",{className:"sub",children:"Start a conversation with a teammate."})]}):d.jsx("div",{style:{padding:"8px 16px 0"},children:r.map(N=>{var _,v,I;const L=(_=N.participants||N.participantIds)==null?void 0:_.find(x=>x!==(t==null?void 0:t.id)),E=((v=N.participantNames)==null?void 0:v[L])||"Unknown";return d.jsx(q3,{name:E,lastMessage:N.lastMessage,lastMessageTime:N.lastMessageTime||N.lastMessageAt,unreadCount:((I=N.unreadCount)==null?void 0:I[t==null?void 0:t.id])||0,onClick:()=>e(`/chat/${N.id}`)},N.id)})})]}),f&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>m(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:N=>N.stopPropagation(),style:{maxHeight:"80vh",overflowY:"auto"},children:[d.jsx("h3",{style:{fontSize:18,fontWeight:800,marginBottom:14},children:"New Message"}),d.jsx("input",{className:"input",placeholder:"Search people...",value:A,onChange:N=>b(N.target.value),style:{marginBottom:12}}),n&&d.jsxs("div",{onClick:()=>{m(!1),k()},style:{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",borderRadius:10,background:"#EFF6FF",marginBottom:10,cursor:"pointer"},children:[d.jsx("div",{style:{width:40,height:40,borderRadius:12,background:"#2563EB",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18},children:"📢"}),d.jsxs("div",{children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:"Announcements"}),d.jsx("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:"Broadcast to all employees"})]})]}),M.map(N=>{const L=(N.name||"?").split(" ").map(E=>E[0]).join("").toUpperCase().slice(0,2);return d.jsxs("div",{onClick:()=>!y&&S(N),style:{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",borderRadius:10,marginBottom:6,border:"1px solid var(--border)",cursor:"pointer"},children:[d.jsx("div",{style:{width:40,height:40,borderRadius:"50%",background:IA(N.name),color:"#fff",fontSize:14,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:L}),d.jsxs("div",{children:[d.jsx("div",{style:{fontWeight:600,fontSize:14},children:N.name}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-muted)"},children:[N.role==="admin"?"Administrator":"Employee"," ",N.department?`· ${N.department}`:""]})]})]},N.id)})]})})]})}function H3({conv:t,isAdmin:e,userId:n,onClick:r}){var s;const i=!e&&(t==null?void 0:t.lastMessageTime)&&(!((s=t.lastSeenAt)!=null&&s[n])||(()=>{var l,c,h,f,m,y;const o=(l=t.lastMessageTime)!=null&&l.toDate?t.lastMessageTime.toDate().getTime():((c=t.lastMessageTime)==null?void 0:c.seconds)*1e3,a=(f=(h=t.lastSeenAt[n])==null?void 0:h.readAt)!=null&&f.toDate?t.lastSeenAt[n].readAt.toDate().getTime():((y=(m=t.lastSeenAt[n])==null?void 0:m.readAt)==null?void 0:y.seconds)*1e3;return o>a})());return d.jsxs("div",{onClick:r,style:{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:14,background:"#EFF6FF",border:`1.5px solid ${i?"#2563EB":"#BFDBFE"}`,marginBottom:4,cursor:"pointer"},children:[d.jsx("div",{style:{width:46,height:46,borderRadius:14,background:"#2563EB",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0},children:"📢"}),d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("div",{style:{fontWeight:i?800:700,fontSize:15},children:"Announcements"}),d.jsx("div",{style:{fontSize:12,color:"#2563EB",fontWeight:600},children:e?"Broadcast channel · Admin only":"Read-only announcements"}),(t==null?void 0:t.lastMessage)&&d.jsx("div",{style:{fontSize:13,color:i?"var(--text)":"var(--text-secondary)",fontWeight:i?600:400,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",marginTop:2},children:t.lastMessage})]}),d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4},children:[(t==null?void 0:t.lastMessageTime)&&d.jsx("div",{style:{fontSize:11,color:i?"#2563EB":"var(--text-muted)"},children:xA(t.lastMessageTime)}),i&&d.jsx("div",{style:{width:10,height:10,borderRadius:"50%",background:"#2563EB"}})]})]})}function q3({name:t,lastMessage:e,lastMessageTime:n,unreadCount:r,onClick:i}){const s=(t||"?").split(" ").map(a=>a[0]).join("").toUpperCase().slice(0,2),o=IA(t);return d.jsxs("div",{onClick:i,style:{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:12,background:"var(--surface)",border:"1px solid var(--border)",marginBottom:6,cursor:"pointer"},children:[d.jsx("div",{style:{width:44,height:44,borderRadius:"50%",background:o,color:"#fff",fontSize:15,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:s}),d.jsxs("div",{style:{flex:1,minWidth:0},children:[d.jsx("div",{style:{fontWeight:700,fontSize:14},children:t}),d.jsx("div",{style:{fontSize:13,color:"var(--text-muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:e||"No messages yet"})]}),d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4},children:[n&&d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)"},children:xA(n)}),r>0&&d.jsx("div",{style:{background:"var(--primary)",color:"#fff",borderRadius:"50%",width:18,height:18,fontSize:10,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center"},children:r>9?"9+":r})]})]})}const G3="broadcast";function K3(t){if(!t)return null;const e=new Date(t);return jz(e)?"Today":Fz(e)?"Yesterday":et(e,"EEEE, d MMMM yyyy")}function Q3(t){const e=[];let n=null;return t.forEach(r=>{const i=r.timestamp;if(!i){e.push(r);return}const s=new Date(i),o=et(s,"yyyy-MM-dd");o!==n&&(n=o,e.push({id:`div_${o}`,isDivider:!0,label:K3(i)})),e.push(r)}),e}function Y3(t,e){return!e||!t?0:Object.values(e).filter(({readAt:n})=>n?(n!=null&&n.toDate?n.toDate().getTime():(n==null?void 0:n.seconds)*1e3)>=t:!1).length}function X3(t,e){return!e||!t?[]:Object.entries(e).filter(([,{readAt:n}])=>n?(n!=null&&n.toDate?n.toDate().getTime():(n==null?void 0:n.seconds)*1e3)>=t:!1).map(([n,{name:r,readAt:i}])=>({uid:n,name:r,readAtMs:i!=null&&i.toDate?i.toDate().getTime():(i==null?void 0:i.seconds)*1e3})).sort((n,r)=>n.readAtMs-r.readAtMs)}function J3(){var _,v;const{conversationId:t}=uN(),{profile:e}=dn(),n=tr(),r=(e==null?void 0:e.role)==="admin",i=t===G3,[s,o]=P.useState([]),[a,l]=P.useState(""),[c,h]=P.useState(!1),[f,m]=P.useState(null),[y,T]=P.useState(null),[A,b]=P.useState(null),C=P.useRef(null);P.useEffect(()=>{i||Nl(Le(Q,"conversations",t)).then(I=>{I.exists()&&m({id:I.id,...I.data()})}).catch(()=>{})},[t,i]),P.useEffect(()=>{if(i)return gn.subscribeToBroadcastChannel(I=>T(I))},[i]),P.useEffect(()=>gn.subscribeToMessages(t,x=>{o(x),!i&&(e!=null&&e.id)&&gn.markAsRead(t,e.id)}),[t,i,e==null?void 0:e.id]),P.useEffect(()=>{!i||!(e!=null&&e.id)||gn.markBroadcastSeen(e.id,e.name||"Unknown")},[i,e==null?void 0:e.id,e==null?void 0:e.name]),P.useEffect(()=>{var I;(I=C.current)==null||I.scrollIntoView({behavior:"smooth"})},[s]);const S=P.useMemo(()=>Q3(s),[s]);let k="Chat",M="";if(i)k="Announcements",M=r?"Broadcast channel · Admin only":"Read-only announcements";else if(f){const I=(_=f.participants||f.participantIds)==null?void 0:_.find(x=>x!==(e==null?void 0:e.id));k=((v=f.participantNames)==null?void 0:v[I])||"Chat"}const N=i?r:!0,L=async I=>{if(I.preventDefault(),!a.trim()||!N)return;h(!0);const x=a.trim();l("");try{await gn.sendMessage(t,e.id,e.name,x)}catch{ne.error("Failed to send message."),l(x)}finally{h(!1)}},E=(y==null?void 0:y.lastSeenAt)||{};return d.jsxs("div",{style:{display:"flex",flexDirection:"column",height:"100vh"},children:[d.jsxs("div",{style:xa.header,children:[d.jsx("button",{onClick:()=>n(-1),style:xa.backBtn,children:"‹"}),i&&d.jsx("div",{style:{width:38,height:38,borderRadius:10,background:"#2563EB",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18},children:"📢"}),d.jsxs("div",{style:{flex:1},children:[d.jsx("div",{style:{fontWeight:700,fontSize:16},children:k}),M&&d.jsx("div",{style:{fontSize:12,color:"var(--text-secondary)"},children:M})]})]}),d.jsxs("div",{style:xa.messages,children:[S.length===0&&d.jsxs("div",{style:{textAlign:"center",padding:40,color:"var(--text-muted)"},children:[d.jsx("div",{style:{fontSize:32,marginBottom:8},children:i?"📢":"💬"}),d.jsx("div",{style:{fontSize:14},children:i?r?"Send an announcement to all employees.":"No announcements yet.":"No messages yet. Say hello!"})]}),S.map(I=>{if(I.isDivider)return d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:10,margin:"12px 0"},children:[d.jsx("div",{style:{flex:1,height:1,background:"var(--border)"}}),d.jsx("div",{style:{fontSize:11,fontWeight:600,color:"var(--text-muted)",background:"var(--bg)",padding:"3px 10px",borderRadius:99,border:"1px solid var(--border)"},children:I.label}),d.jsx("div",{style:{flex:1,height:1,background:"var(--border)"}})]},I.id);const x=I.senderId===(e==null?void 0:e.id),D=I.timestamp?et(new Date(I.timestamp),"HH:mm"):"",R=i&&r&&x?Y3(I.timestamp,E):0;return d.jsx("div",{style:{display:"flex",justifyContent:x?"flex-end":"flex-start",marginBottom:8},children:d.jsxs("div",{style:{maxWidth:"72%"},children:[!x&&d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)",marginBottom:2,marginLeft:4},children:I.senderName}),d.jsx("div",{style:{background:x?"var(--primary)":"var(--surface)",color:x?"#fff":"var(--text)",borderRadius:x?"18px 18px 4px 18px":"18px 18px 18px 4px",padding:"10px 14px",fontSize:14,border:x?"none":"1px solid var(--border)",boxShadow:"var(--shadow-sm)"},children:I.text}),d.jsxs("div",{style:{fontSize:10,color:"var(--text-muted)",marginTop:3,textAlign:x?"right":"left",marginLeft:4,marginRight:4,display:"flex",justifyContent:x?"flex-end":"flex-start",alignItems:"center",gap:6},children:[d.jsx("span",{children:D}),i&&r&&x&&d.jsxs("button",{onClick:()=>b(I),style:{background:"none",border:"none",cursor:"pointer",color:R>0?"#2563EB":"var(--text-muted)",fontSize:10,fontWeight:700,padding:"0 2px",display:"flex",alignItems:"center",gap:2},children:["👁 ",R]})]})]})},I.id)}),d.jsx("div",{ref:C})]}),N?d.jsxs("form",{onSubmit:L,style:xa.inputBar,children:[d.jsx("input",{className:"input",style:{flex:1,marginBottom:0},placeholder:i?"Write an announcement…":"Type a message…",value:a,onChange:I=>l(I.target.value),autoComplete:"off"}),d.jsx("button",{type:"submit",className:"btn btn-primary",disabled:!a.trim()||c,style:{borderRadius:12,padding:"12px 16px"},children:c?d.jsx("span",{className:"spinner",style:{width:16,height:16}}):"➤"})]}):d.jsx("div",{style:{...xa.inputBar,justifyContent:"center",background:"var(--bg)",color:"var(--text-muted)",fontSize:13,fontWeight:600},children:"📢 Read-only · Admin announcements only"}),A&&d.jsx(Z3,{message:A,lastSeenAt:E,onClose:()=>b(null)})]})}function Z3({message:t,lastSeenAt:e,onClose:n}){const r=X3(t.timestamp,e),i=t.timestamp?et(new Date(t.timestamp),"HH:mm"):"";return d.jsx("div",{className:"modal-overlay modal-center",onClick:n,children:d.jsxs("div",{className:"modal-sheet",onClick:s=>s.stopPropagation(),style:{maxHeight:"80vh",display:"flex",flexDirection:"column"},children:[d.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16},children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontWeight:800,fontSize:17},children:"Message Info"}),d.jsxs("div",{style:{fontSize:12,color:"var(--text-muted)",marginTop:2},children:["Sent at ",i]})]}),d.jsx("button",{onClick:n,style:{background:"none",border:"none",fontSize:22,cursor:"pointer",color:"var(--text-muted)",lineHeight:1},children:"✕"})]}),d.jsx("div",{style:{background:"var(--bg)",borderRadius:10,padding:"10px 14px",fontSize:14,color:"var(--text)",marginBottom:16,border:"1px solid var(--border)"},children:t.text}),d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8,marginBottom:10},children:[d.jsx("span",{style:{fontSize:14,fontWeight:700,color:"var(--text)"},children:"👁 Read by"}),d.jsx("span",{style:{background:"#2563EB",color:"#fff",borderRadius:99,fontSize:11,fontWeight:800,padding:"2px 8px"},children:r.length})]}),d.jsx("div",{style:{overflowY:"auto",flex:1},children:r.length===0?d.jsx("div",{style:{textAlign:"center",padding:"20px 0",color:"var(--text-muted)",fontSize:13},children:"No one has read this message yet."}):r.map(({uid:s,name:o,readAtMs:a})=>{const l=(o||"?").split(" ").map(m=>m[0]).join("").toUpperCase().slice(0,2),c=["#2563EB","#7C3AED","#059669","#D97706","#DC2626","#0284C7","#DB2777","#65A30D"],h=c[((o==null?void 0:o.charCodeAt(0))||0)%c.length],f=a?et(new Date(a),"dd/MM/yyyy 'at' HH:mm"):"";return d.jsxs("div",{style:{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:"1px solid var(--border)"},children:[d.jsx("div",{style:{width:38,height:38,borderRadius:"50%",background:h,color:"#fff",fontSize:13,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:l}),d.jsxs("div",{style:{flex:1},children:[d.jsx("div",{style:{fontWeight:600,fontSize:14},children:o}),d.jsx("div",{style:{fontSize:11,color:"var(--text-muted)"},children:f})]}),d.jsx("div",{style:{fontSize:14,color:"#2563EB"},children:"✓✓"})]},s)})})]})})}const xa={header:{display:"flex",alignItems:"center",gap:10,padding:"14px 16px",background:"var(--surface)",borderBottom:"1px solid var(--border)",position:"sticky",top:0,zIndex:100},backBtn:{background:"none",border:"none",fontSize:28,cursor:"pointer",color:"var(--primary)",lineHeight:1,padding:"0 4px"},messages:{flex:1,overflowY:"auto",padding:"16px",background:"var(--bg)",WebkitOverflowScrolling:"touch",paddingBottom:80},inputBar:{display:"flex",gap:8,padding:"12px 16px",background:"var(--surface)",borderTop:"1px solid var(--border)",position:"fixed",bottom:0,left:0,right:0,paddingBottom:"max(12px, env(safe-area-inset-bottom))"}},CT=["#2563EB","#7C3AED","#059669","#D97706","#DC2626","#0284C7","#DB2777","#65A30D"],eW=(t="")=>CT[(t.charCodeAt(0)||0)%CT.length];function tW(t){return String(t).padStart(2,"0")}function kT(t,e){const n=t>=12?"PM":"AM";return`${t%12||12}:${tW(e)} ${n}`}function nW(){var E;const{profile:t,logout:e}=dn(),[n,r]=P.useState(!1),[i,s]=P.useState({name:(t==null?void 0:t.name)||"",phone:(t==null?void 0:t.phone)||"",department:(t==null?void 0:t.department)||"",jobTitle:(t==null?void 0:t.jobTitle)||""}),[o,a]=P.useState(!1),[l,c]=P.useState(!1),[h,f]=P.useState(""),[m,y]=P.useState(""),[T,A]=P.useState(!1),[b,C]=P.useState(null);P.useEffect(()=>{$t.getOfficeSettings().then(C).catch(()=>{})},[]);const S=async _=>{if(_.preventDefault(),!i.name.trim()){ne.error("Name is required.");return}a(!0);try{await vn(Le(Q,Oe.USERS,t.id),{name:i.name.trim(),phone:i.phone.trim(),department:i.department.trim(),jobTitle:i.jobTitle.trim()}),ne.success("Profile updated."),r(!1)}catch(v){ne.error(v.message)}finally{a(!1)}},k=async _=>{if(_.preventDefault(),!h||!m){ne.error("Fill in both fields.");return}if(m.length<6){ne.error("New password must be at least 6 characters.");return}A(!0);try{const v=ks.credential(ni.currentUser.email,h);await nM(ni.currentUser,v),await oM(ni.currentUser,m),ne.success("Password changed successfully."),c(!1),f(""),y("")}catch(v){ne.error(v.message)}finally{A(!1)}},M=((t==null?void 0:t.name)||"?").split(" ").map(_=>_[0]).join("").toUpperCase().slice(0,2),N=eW((t==null?void 0:t.name)||""),L=(t==null?void 0:t.role)==="admin";return d.jsxs("div",{className:"page",children:[d.jsxs("div",{style:{background:"var(--primary)",color:"#fff",padding:"20px 16px 16px",display:"flex",justifyContent:"space-between",alignItems:"flex-start"},children:[d.jsxs("div",{children:[d.jsx("div",{style:{fontSize:14,opacity:.85},children:"Account"}),d.jsx("div",{style:{fontSize:20,fontWeight:800},children:"Profile"})]}),!n&&d.jsx("button",{onClick:()=>{s({name:(t==null?void 0:t.name)||"",phone:(t==null?void 0:t.phone)||"",department:(t==null?void 0:t.department)||"",jobTitle:(t==null?void 0:t.jobTitle)||""}),r(!0)},style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:8,color:"#fff",fontSize:13,fontWeight:600,padding:"6px 14px",cursor:"pointer"},children:"Edit"})]}),d.jsxs("div",{className:"page-scroll",children:[d.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center",padding:"28px 0 20px"},children:[d.jsx("div",{style:{width:84,height:84,borderRadius:"50%",background:N,border:"4px solid var(--border)",color:"#fff",fontSize:30,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:12},children:M}),d.jsx("div",{style:{fontSize:20,fontWeight:800},children:t==null?void 0:t.name}),d.jsx("div",{style:{fontSize:14,color:"var(--text-secondary)",marginTop:4},children:t==null?void 0:t.email}),d.jsx("span",{style:{marginTop:8,fontSize:12,fontWeight:700,padding:"4px 14px",borderRadius:99,background:L?"var(--primary-light)":"var(--success-light)",color:L?"var(--primary)":"var(--success)"},children:L?"Administrator":"Employee"})]}),d.jsxs("div",{style:{padding:"0 16px"},children:[n?d.jsxs("form",{className:"card",style:{padding:20,marginBottom:16},onSubmit:S,children:[d.jsx("h3",{style:{fontSize:16,fontWeight:700,marginBottom:16},children:"Edit Profile"}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Full Name *"}),d.jsx("input",{className:"input",value:i.name,onChange:_=>s({...i,name:_.target.value}),required:!0})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Phone"}),d.jsx("input",{className:"input",type:"tel",value:i.phone,onChange:_=>s({...i,phone:_.target.value})})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Department"}),d.jsx("input",{className:"input",value:i.department,onChange:_=>s({...i,department:_.target.value})})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Job Title"}),d.jsx("input",{className:"input",value:i.jobTitle,onChange:_=>s({...i,jobTitle:_.target.value})})]}),d.jsxs("div",{style:{display:"flex",gap:10},children:[d.jsx("button",{type:"button",className:"btn btn-outline btn-full",onClick:()=>r(!1),children:"Cancel"}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-full",disabled:o,children:o?d.jsx("span",{className:"spinner"}):"Save Changes"})]})]}):d.jsxs("div",{className:"card",style:{padding:0,overflow:"hidden",marginBottom:16},children:[d.jsx(Gr,{label:"Employee ID",value:(t==null?void 0:t.employeeId)||((E=t==null?void 0:t.id)==null?void 0:E.slice(0,8).toUpperCase())||"—"}),d.jsx(Gr,{label:"Phone",value:(t==null?void 0:t.phone)||"—"}),d.jsx(Gr,{label:"Department",value:(t==null?void 0:t.department)||"—"}),d.jsx(Gr,{label:"Job Title",value:(t==null?void 0:t.jobTitle)||"—"})]}),!L&&b&&d.jsxs("div",{className:"card",style:{padding:0,overflow:"hidden",marginBottom:16},children:[d.jsxs("div",{style:{padding:"12px 16px",borderBottom:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center"},children:[d.jsx("span",{style:{fontSize:13,fontWeight:700,color:"var(--text)"},children:"🕘 Work Schedule"}),d.jsx("span",{style:{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:99,background:"#EFF6FF",color:"#2563EB"},children:t!=null&&t.customSchedule?"Custom":"Global"})]}),d.jsx(Gr,{label:"Office Start",value:kT(b.startHour,b.startMinute)}),d.jsx(Gr,{label:"Office End",value:kT(b.endHour,b.endMinute)}),d.jsx(Gr,{label:"Grace Period",value:`${b.lateGraceMinutes} min`}),d.jsx(Gr,{label:"Min Work Hours",value:`${b.minWorkHours}h`})]}),d.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:10,marginBottom:16},children:[d.jsx("button",{className:"btn btn-outline btn-full",onClick:()=>c(!0),children:"🔑 Change Password"}),d.jsx("button",{className:"btn btn-error btn-full",onClick:e,children:"Sign Out"})]})]})]}),l&&d.jsx("div",{className:"modal-overlay modal-center",onClick:()=>c(!1),children:d.jsxs("div",{className:"modal-sheet",onClick:_=>_.stopPropagation(),children:[d.jsxs("div",{style:{textAlign:"center",marginBottom:16},children:[d.jsx("div",{style:{width:56,height:56,borderRadius:"50%",background:"var(--primary-light)",display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:26,marginBottom:8},children:"🔑"}),d.jsx("h3",{style:{fontSize:18,fontWeight:800},children:"Change Password"})]}),d.jsxs("form",{onSubmit:k,children:[d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"Current Password"}),d.jsx("input",{className:"input",type:"password",value:h,onChange:_=>f(_.target.value),required:!0})]}),d.jsxs("div",{className:"input-group",children:[d.jsx("label",{className:"input-label",children:"New Password"}),d.jsx("input",{className:"input",type:"password",value:m,onChange:_=>y(_.target.value),required:!0,minLength:6})]}),d.jsx("button",{type:"submit",className:"btn btn-primary btn-lg btn-full",disabled:T,children:T?d.jsx("span",{className:"spinner"}):"Update Password"}),d.jsx("button",{type:"button",className:"btn btn-ghost btn-full",style:{marginTop:10},onClick:()=>c(!1),children:"Cancel"})]})]})})]})}function Gr({label:t,value:e}){return d.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 16px",borderBottom:"1px solid var(--border)"},children:[d.jsx("span",{style:{fontSize:14,color:"var(--text-secondary)"},children:t}),d.jsx("span",{style:{fontSize:14,fontWeight:600},children:e})]})}function rW(){var r;const t=tr(),n=(r=Fo().state)==null?void 0:r.employee;return n?d.jsx(z3,{employee:n,onBack:()=>t(-1)}):d.jsx(hm,{to:"/employees",replace:!0})}function iW(){const t=tr();return d.jsx(j3,{onBack:()=>t(-1)})}function sW(){const t=tr();return d.jsx(N3,{onBack:()=>t(-1)})}function oW(){const{user:t,profile:e,loading:n}=dn(),r=Fo();if(P.useEffect(()=>{var a;const o=l=>{var c;((c=l.data)==null?void 0:c.type)==="NAVIGATE"&&l.data.url&&(window.location.href=l.data.url)};return(a=navigator.serviceWorker)==null||a.addEventListener("message",o),()=>{var l;return(l=navigator.serviceWorker)==null?void 0:l.removeEventListener("message",o)}},[]),n)return d.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",flexDirection:"column",gap:16},children:[d.jsx("div",{style:{width:56,height:56,borderRadius:16,background:"var(--primary)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:28,color:"#fff",fontWeight:800},children:"A"}),d.jsx("span",{className:"spinner spinner-dark",style:{width:28,height:28}})]});if(!t||!e)return d.jsx(Qw,{children:d.jsx(It,{path:"*",element:d.jsx(PB,{})})});const i=e.role==="admin",s=r.pathname.startsWith("/chat/");return d.jsxs(d.Fragment,{children:[d.jsxs(Qw,{children:[!i&&d.jsxs(d.Fragment,{children:[d.jsx(It,{path:"/dashboard",element:d.jsx(r3,{})}),d.jsx(It,{path:"/history",element:d.jsx(a3,{})}),d.jsx(It,{path:"/leave",element:d.jsx(c3,{})})]}),i&&d.jsxs(d.Fragment,{children:[d.jsx(It,{path:"/admin",element:d.jsx(f3,{})}),d.jsx(It,{path:"/employees",element:d.jsx(y3,{})}),d.jsx(It,{path:"/requests",element:d.jsx(C3,{})}),d.jsx(It,{path:"/reports",element:d.jsx(sW,{})}),d.jsx(It,{path:"/settings",element:d.jsx(iW,{})}),d.jsx(It,{path:"/employee-detail",element:d.jsx(rW,{})})]}),d.jsx(It,{path:"/conversations",element:d.jsx($3,{})}),d.jsx(It,{path:"/chat/:conversationId",element:d.jsx(J3,{})}),d.jsx(It,{path:"/profile",element:d.jsx(nW,{})}),d.jsx(It,{path:"/",element:d.jsx(hm,{to:i?"/admin":"/dashboard",replace:!0})}),d.jsx(It,{path:"*",element:d.jsx(hm,{to:i?"/admin":"/dashboard",replace:!0})})]}),!s&&d.jsx(kB,{}),d.jsx(RB,{})]})}function aW(){return d.jsx(kN,{children:d.jsxs(EB,{children:[d.jsx(TB,{}),d.jsx(lW,{})]})})}function lW(){return d.jsx(oW,{})}BI(document.getElementById("root")).render(d.jsx(FT.StrictMode,{children:d.jsx(aW,{})}));
