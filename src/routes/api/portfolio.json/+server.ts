
import { json } from "@sveltejs/kit";
import { projects } from "$lib/projects";
import type { RequestHandler } from "./$types";
export const GET:RequestHandler=()=>json({
 person:{name:"Luuk Kablan",website:"https://kablan.nl",github:"https://github.com/LuckyLuuk12",linkedin:"https://linkedin.com/in/luuk-kablan"},
 description:"Software developer building desktop applications, developer tooling, open-source projects and experiments.",
 featuredProjects:projects.filter(p=>p.featured),projectCount:projects.length,projects
});
