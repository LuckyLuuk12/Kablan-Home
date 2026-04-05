export type ProjectCategory =
    | "web"
    | "minecraft"
    | "tooling"
    | "open-source"
    | "educational";

// Type/interface to hold project information and optional metadata used by project cards
export interface Site {
    url: string;
    name: string;
    description: string;
    place?: number;
    group?: string;
    icon?: string;
    categories?: ProjectCategory[];
    websiteUrl?: string;
    githubUrl?: string;
}
