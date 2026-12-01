
import { json } from "@sveltejs/kit";
import { projects } from "$lib/projects";
import type { RequestHandler } from "./$types";
export const GET:RequestHandler=()=>json({updated:"2026-12-01",count:projects.length,projects});
