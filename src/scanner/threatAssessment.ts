import type { Prediction } from "../types";
import type { UrlAnalysis } from "./urlIntelligence";
import type { HeaderAnalysis, IntelligenceFinding } from "./headerIntelligence";
import type { SocialAnalysis } from "./socialIntelligence";
import type { ContentAnalysis } from "./contentIntelligence";

export const POLICY_VERSION = "hammer-local-v1";
export const CAPS = { model:20, links:25, sender:15, requests:20, markup:20, files:20 } as const;
type Family = keyof typeof CAPS;
export type Engine = "ML" | "URLs" | "Headers" | "Social" | "HTML" | "Attachments" | "QR";
export type CoverageState = "complete" | "partial" | "unavailable" | "not-provided";
export interface AssessmentInput {
  prediction: Prediction | null; hasText: boolean; modelUnavailable?: boolean;
  urls: UrlAnalysis | null; headers: HeaderAnalysis | null; social: SocialAnalysis | null;
  html: ContentAnalysis | null; attachments: ContentAnalysis | null; fileCount: number;
  qr: string; qrUrls: UrlAnalysis | null; qrFailed?: boolean;
}
export interface Signal { id:string; family:Family; weight:number; points:number; explanation:string; sources:Engine[]; evidence:string[] }
export interface ThreatAssessment {
  policy:string; score:number; level:"Low observed risk"|"Moderate risk"|"High risk"|"Critical risk"|"Insufficient evidence";
  signals:Signal[]; coverage:{ engine:Engine; state:CoverageState; detail:string }[];
  warnings:string[]; recommendations:string[]; unknownRules:string[];
}
// Equivalent/overlapping indicators share an ID: strongest weight wins, never sum duplicates.
const rules:Record<string,[string,Family,number]> = {
  "url:brand":["destination-identity","links",12], "url:lookalike":["destination-identity","links",12],
  "url:credentials":["destination-identity","links",12], "url:encoding":["destination-identity","links",6], "url:obfuscation":["destination-identity","links",6],
  "url:ip":["ip-destination","links",10], "url:invalid":["invalid-destination","links",5], "url:protocol":["unsupported-protocol","links",5],
  "url:http":["transport","links",3], "url:port":["transport","links",3], "url:depth":["domain-structure","links",3], "url:idn":["domain-structure","links",3], "url:shortener":["shortener","links",5],
  "header:reply-mismatch":["reply-routing","sender",10], "header:reply-domain-mismatch":["reply-routing","sender",10], "header:return-domain-mismatch":["reply-routing","sender",3],
  "header:display-name":["sender-identity","sender",10], "header:duplicate-header":["ambiguous-header","sender",5], "header:malformed-address":["ambiguous-header","sender",3],
  "social:credential":["credential-request","requests",18], "social:sensitive":["credential-request","requests",18], "html:form":["credential-request","requests",12],
  "social:urgency":["pressure","requests",5], "social:threat":["pressure","requests",5], "social:authority":["pressure","requests",3],
  "social:secrecy":["secrecy","requests",12], "social:payment":["financial-request","requests",6], "social:reward":["financial-request","requests",6],
  "html:active":["active-content","markup",18], "html:handler":["active-content","markup",18], "html:scheme":["active-content","markup",18],
  "html:hidden":["hidden-content","markup",5], "html:remote-image":["remote-content","markup",2], "html:link-mismatch":["link-mismatch","links",12],
  "file:active-file":["attachment-disguise","files",16], "file:double-extension":["attachment-disguise","files",18], "file:bidi":["attachment-disguise","files",18],
  "file:mime":["attachment-disguise","files",8], "file:archive":["archive","files",3], "file:size":["attachment-size","files",2],
};
const order = (a:string,b:string) => a<b?-1:a>b?1:0;
export function assessThreat(input:AssessmentInput):ThreatAssessment {
  const found=new Map<string,Signal>(), unknown=new Set<string>();
  const add=(rule:[string,Family,number], source:Engine, explanation:string, evidence:string)=>{
    const [id,family,weight]=rule, previous=found.get(id);
    if(!previous)found.set(id,{id,family,weight,points:0,explanation,sources:[source],evidence:evidence?[evidence.slice(0,300)]:[]});
    else {
      if(weight>previous.weight || (weight===previous.weight && order(explanation,previous.explanation)<0)){previous.weight=weight;previous.explanation=explanation;}
      previous.sources=[...new Set([...previous.sources,source])].sort(order);
      previous.evidence=[...new Set([...previous.evidence,...(evidence?[evidence.slice(0,300)]:[])])].sort(order).slice(0,3);
    }
  };
  const list=(prefix:string, source:Engine, findings:IntelligenceFinding[])=>findings.forEach(f=>{
    if(prefix==="header" && f.code==="authentication-reported") {
      if(/=\s*(?:fail|softfail|temperror|permerror)\b/i.test(f.evidence))add(["reported-auth-failure","sender",3],source,"Pasted headers report an authentication failure; this was not verified.",f.evidence);
      return; // Claimed pass never subtracts risk or verifies identity.
    }
    const rule=rules[prefix+":"+f.code];
    if(prefix==="html" && f.code==="active" && /^(meta|base)$/i.test(f.evidence))add(["navigation-markup","markup",3],source,f.explanation,f.evidence);
    else if(rule)add(rule,source,f.explanation,f.evidence);else unknown.add(prefix+":"+f.code);
  });
  const urls=(analysis:UrlAnalysis|null, source:Engine)=>{
    if(!analysis || analysis.unavailable)return;
    for(const u of analysis.urls)for(const f of u.findings){const rule=rules["url:"+f.code];if(rule)add(rule,source,f.explanation,u.text);else unknown.add("url:"+f.code);}
  };
  const p=input.prediction;
  const modelValid=!!p && Number.isFinite(p.spamProbability) && p.spamProbability>=0 && p.spamProbability<=1 && (p.label==="spam"||p.label==="ham");
  if(modelValid && p.label==="spam")add(["model-spam","model",20],"ML","The unchanged production classifier predicts spam. Its probability is shown separately.","");
  urls(input.urls,"URLs");urls(input.html?.unavailable?null:input.html?.urls??null,"HTML");urls(input.qrUrls,"QR");
  if(input.headers && !input.headers.unavailable)list("header","Headers",input.headers.findings);
  if(input.social && !input.social.unavailable)list("social","Social",input.social.findings);
  if(input.html && !input.html.unavailable)list("html","HTML",input.html.findings);
  if(input.attachments && !input.attachments.unavailable)list("file","Attachments",input.attachments.findings);
  const signals=[...found.values()].sort((a,b)=>b.weight-a.weight || order(a.id,b.id));
  const remaining:Record<Family,number>={...CAPS};let budget=100;
  for(const s of signals){s.points=Math.min(s.weight,remaining[s.family],budget);remaining[s.family]-=s.points;budget-=s.points;}
  const score=100-budget, nonModel=signals.filter(s=>s.family!=="model" && s.points>0);
  const level=!modelValid && score<15?"Insufficient evidence":score>=70 && new Set(nonModel.map(s=>s.family)).size>=3?"Critical risk":score>=40?"High risk":score>=15?"Moderate risk":"Low observed risk";
  const state=(a:{truncated:boolean;unavailable?:boolean}|null, provided:boolean):CoverageState=>!provided?"not-provided":!a||a.unavailable?"unavailable":a.truncated?"partial":"complete";
  const urlSources=[...(input.hasText?[input.urls,input.html?.unavailable?null:input.html?.urls??null]:[]),...(input.qr?[input.qrUrls]:[])];
  const urlCoverage:CoverageState=!urlSources.length?"not-provided":urlSources.every(s=>!s||s.unavailable)?"unavailable":urlSources.some(s=>!s||s.unavailable||s.truncated)?"partial":"complete";
  const coverage:ThreatAssessment["coverage"]=[
    {engine:"ML",state:modelValid?"complete":input.modelUnavailable?"unavailable":input.hasText?"partial":"not-provided",detail:modelValid?"Text classifier only; probability is not a safety guarantee.":"No supported model prediction available."},
    {engine:"URLs",state:urlCoverage,detail:"Explicit destinations from text, HTML and QR; no visits, DNS or reputation checks."},
    {engine:"Headers",state:input.headers?.unavailable?"unavailable":state(input.headers,!!input.headers?.available),detail:"Pasted headers are untrusted, including authentication claims."},
    {engine:"Social",state:state(input.social,input.hasText),detail:"Limited language patterns; context and intent are not established."},
    {engine:"HTML",state:state(input.html,input.hasText),detail:"Inert markup rules; no rendering or external stylesheet evaluation."},
    {engine:"Attachments",state:state(input.attachments,input.fileCount>0),detail:"Metadata only; file contents, malware and signatures not inspected."},
    {engine:"QR",state:input.qrFailed?"unavailable":input.qr?(!input.qrUrls?"partial":input.qrUrls.unavailable?"unavailable":input.qrUrls.truncated?"partial":"complete"):"not-provided",detail:"Decoded local PNG text only; destinations were not visited."},
  ];
  const warnings=["Heuristic index, not a calibrated probability. No listed indicators does not establish safety."];
  if(coverage.some(c=>c.state!=="complete"))warnings.push("Coverage is incomplete. Missing or unavailable evidence never reduces the index.");
  if(modelValid && p.label==="ham" && nonModel.reduce((n,s)=>n+s.points,0)>=15)warnings.push("The ML model predicts legitimate text, but contextual indicators warrant attention; neither result cancels the other.");
  if(modelValid && p.label==="spam" && !nonModel.length)warnings.push("Only the ML classifier contributes points; contextual engines add no listed indicators.");
  if(unknown.size)warnings.push("Some rule codes are not covered by this policy and contributed no points.");
  const auth=input.headers?.findings.filter(f=>f.code==="authentication-reported")??[];
  if(["spf","dkim","dmarc"].some(method=>auth.some(f=>new RegExp("^"+method+"=pass$","i").test(f.evidence)) && auth.some(f=>new RegExp("^"+method+"=(fail|softfail)$","i").test(f.evidence))))warnings.push("Pasted authentication claims conflict. No authentication result was independently verified.");
  const recommendations=["Verify unexpected requests through a contact method you already trust."];
  if(nonModel.some(s=>s.family==="links"))recommendations.push("Use a known official address instead of following message links or QR destinations.");
  if(nonModel.some(s=>s.family==="requests"))recommendations.push("Do not provide passwords, verification codes or payments in response to an unverified request.");
  if(nonModel.some(s=>s.family==="files"||s.family==="markup"))recommendations.push("Avoid opening unexpected attachments or enabling active content; metadata checks do not scan for malware.");
  return {policy:POLICY_VERSION,score,level,signals,coverage,warnings,recommendations,unknownRules:[...unknown].sort(order)};
}
