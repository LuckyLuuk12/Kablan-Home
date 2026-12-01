
import { json } from "@sveltejs/kit";
import { projects } from "$lib/projects";
import type { RequestHandler } from "./$types";
export const GET:RequestHandler=({params})=>{
 const project=projects.find(item=>item.slug===params.slug);
 return project?json(project):json({error:"Project not found"},{status:404});
};
