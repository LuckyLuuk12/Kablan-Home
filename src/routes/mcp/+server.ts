
import { json } from "@sveltejs/kit";
import { projects } from "$lib/projects";
import type { RequestHandler } from "./$types";

const tools=[
 {name:"search_projects",description:"Search Luuk Kablan's public project index by name, purpose, category, technology or maintenance status.",inputSchema:{type:"object",properties:{query:{type:"string"},category:{type:"string"},status:{type:"string"}},additionalProperties:false}},
 {name:"get_project",description:"Retrieve the public details of one project by slug or name.",inputSchema:{type:"object",properties:{project:{type:"string"}},required:["project"],additionalProperties:false}},
 {name:"get_profile",description:"Retrieve the public developer profile for Luuk Kablan.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
 {name:"get_skills",description:"Retrieve technologies represented in the public project catalogue.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
 {name:"get_repositories",description:"List public source repositories linked from the project catalogue.",inputSchema:{type:"object",properties:{},additionalProperties:false}},
 {name:"get_contact",description:"Retrieve public contact and profile links.",inputSchema:{type:"object",properties:{},additionalProperties:false}}
];
const profile={name:"Luuk Kablan",website:"https://kablan.nl",github:"https://github.com/LuckyLuuk12",linkedin:"https://linkedin.com/in/luuk-kablan",description:"Software developer interested in desktop applications, developer tooling, compiler-related projects and the Minecraft ecosystem."};
function result(value:unknown){return {content:[{type:"text",text:JSON.stringify(value,null,2)}]};}
function callTool(name:string,args:any){
 switch(name){
  case "search_projects":{const q=String(args.query||"").toLowerCase();return result(projects.filter(p=>(!q||[p.name,p.description,...p.categories,...p.technologies].join(" ").toLowerCase().includes(q))&&(!args.category||p.categories.some(c=>c.toLowerCase()===String(args.category).toLowerCase()))&&(!args.status||p.status===args.status)));}
  case "get_project":{const q=String(args.project||"").toLowerCase();const p=projects.find(x=>x.slug===q||x.name.toLowerCase()===q);return p?result(p):{...result({error:"Project not found",available:projects.map(x=>x.slug)}),isError:true};}
  case "get_profile":return result(profile);
  case "get_skills":return result([...new Set(projects.flatMap(p=>p.technologies))].sort());
  case "get_repositories":return result(projects.filter(p=>p.repository).map(p=>({name:p.name,url:p.repository})));
  case "get_contact":return result({github:"https://github.com/LuckyLuuk12",linkedin:"https://linkedin.com/in/luuk-kablan",discord:"https://discord.gg/qRTevFvHbx",directMessage:"https://discord.com/users/463695638094282772"});
  default:return {isError:true,...result({error:`Unknown tool: ${name}`})};
 }
}
export const GET:RequestHandler=()=>new Response("MCP endpoint. Use POST with JSON-RPC; tools/list and tools/call are supported.",{headers:{"content-type":"text/plain; charset=utf-8"}});
export const POST:RequestHandler=async({request})=>{
 const origin=request.headers.get("origin");
 const host=request.headers.get("host");
 if(origin&&host){try{if(new URL(origin).host!==host)return new Response("Forbidden",{status:403});}catch{return new Response("Forbidden",{status:403});}}
 let body:any;try{body=await request.json();}catch{return json({jsonrpc:"2.0",id:null,error:{code:-32700,message:"Parse error"}},{status:400});}
 const {id,method,params={}}=body||{};
 const response=(result:any)=>json({jsonrpc:"2.0",id,result});
 if(body?.jsonrpc!=="2.0"||typeof method!=="string")return json({jsonrpc:"2.0",id:id??null,error:{code:-32600,message:"Invalid Request"}},{status:400});
 if(method==="notifications/initialized"||method==="notifications/cancelled")return new Response(null,{status:202});
 if(method==="initialize")return response({protocolVersion:"2025-03-26",capabilities:{tools:{listChanged:false}},serverInfo:{name:"kablan-portfolio",version:"1.0.0"},instructions:"Read-only public portfolio access for Kablan.nl. Project data is also available at /api/projects.json."});
 if(method==="ping")return response({});
 if(method==="tools/list")return response({tools});
 if(method==="tools/call"){const name=params.name;const tool=tools.find(t=>t.name===name);if(!tool)return response({content:[{type:"text",text:"Unknown tool"}],isError:true});return response(callTool(name,params.arguments||{}));}
 if(method==="resources/list")return response({resources:[{uri:"kablan://projects",name:"Project catalogue",mimeType:"application/json"},{uri:"kablan://profile",name:"Developer profile",mimeType:"application/json"}]});
 if(method==="resources/read"){const uri=params.uri;const value=uri==="kablan://projects"?projects:uri==="kablan://profile"?profile:null;return value?response({contents:[{uri,mimeType:"application/json",text:JSON.stringify(value,null,2)}]}):response({contents:[]});}
 return json({jsonrpc:"2.0",id,error:{code:-32601,message:"Method not found"}},{status:404});
};
