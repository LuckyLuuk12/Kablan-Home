export type ProjectStatus = "active" | "occasional" | "experimental" | "archived";
export type Project = {
  slug:string; name:string; description:string; categories:string[]; technologies:string[];
  status:ProjectStatus; featured?:boolean; website?:string; repository?:string; summary?:string;
};

const gh = (repo: string) => `https://github.com/LuckyLuuk12/${repo}`;

/**
 * Every public, non-fork repository on github.com/LuckyLuuk12 (except the profile
 * README), plus a few projects that only exist as hosted sites.
 * Ordered roughly by how actively they are maintained.
 */
export const projects:Project[] = [
 // Actively maintained
 {slug:"creacore",name:"CreaCore",description:"An open-source, all-in-one creative workspace that brings image editing, 3D modelling, video editing, notes and more together in one configurable editor.",summary:"A local-first creativity and productivity suite with customizable layouts, dockable panels and a modular design, available as a desktop app and in the browser.",categories:["Design","Developer tooling","Web","Open source"],technologies:["TypeScript","Svelte","Rust","Tauri"],status:"active",featured:true,website:"https://creacore.kablan.nl",repository:gh("creacore")},
 {slug:"kable",name:"Kable",description:"An open-source Minecraft launcher for players, modders and developers who want control over their installations.",summary:"A desktop launcher focused on configurable profiles, project management and a transparent workflow for Minecraft modding.",categories:["Minecraft","Developer tooling","Open source"],technologies:["Rust","Tauri","Svelte","TypeScript"],status:"active",featured:true,website:"https://kable.kablan.nl",repository:gh("kable")},
 {slug:"sac-vscode",name:"SaC VS Code Extension",description:"Language support for Single Assignment C (SaC) in Visual Studio Code.",summary:"Editor tooling for the Single Assignment C programming language, connecting compiler workflows with an integrated development environment.",categories:["Developer tooling","Open source","Compilers"],technologies:["TypeScript","Visual Studio Code","Language tooling"],status:"active",repository:"https://github.com/SacBase/vscode"},
 {slug:"kable-site",name:"Kable Website",description:"The website for the Kable launcher: downloads, features and documentation.",categories:["Minecraft","Web"],technologies:["Svelte"],status:"active",website:"https://kable.kablan.nl",repository:gh("kable-site")},
 {slug:"kablan-home",name:"Kablan.nl",description:"This website: a procedurally grown 3D world tree that connects all of my projects and subsites.",categories:["Web","Design","Open source"],technologies:["SvelteKit","Three.js","TypeScript"],status:"active",website:"https://kablan.nl",repository:gh("Kablan-Home")},
 {slug:"lucky-tab",name:"LuckyTab",description:"A customizable browser new-tab page with as much static customizability as possible.",categories:["Developer tooling","Web"],technologies:["Svelte","Browser APIs"],status:"active",website:"https://luckytab.kablan.nl",repository:gh("LuckyTab")},
 {slug:"kippetje",name:"Het Kippetjes Spel",description:"An inside-joke browser game: dodge chickens falling from the sky as a farmer, with seeded runs and global leaderboards.",summary:"A 3D arcade game with procedural models, roosters, bouncers and exploding plofkips, four difficulties, replayable run seeds and a leaderboard per difficulty.",categories:["Games","Web","Open source"],technologies:["SvelteKit","Three.js","Cloudflare D1","Drizzle ORM"],status:"active",website:"https://kippetje.kablan.nl",repository:gh("kippetje")},
 {slug:"better-survival",name:"BetterSurvival",description:"A survival-improving Minecraft texture pack, with a healthy dose of inside jokes and memes.",categories:["Minecraft"],technologies:["Resource packs","Python"],status:"active",repository:gh("BetterSurvival")},

 // Maintained when needed
 {slug:"lucky-bindings",name:"LuckyBindings",description:"A Fabric mod with keybinding helpers for MMORPG and roleplay Minecraft servers.",categories:["Minecraft","Open source"],technologies:["Java","Fabric"],status:"occasional",website:"https://modrinth.com/mod/luckybindings",repository:gh("LuckyBindings")},
 {slug:"resource-merger",name:"ResourceMerger",description:"A Rust library for merging Minecraft resource packs.",categories:["Minecraft","Developer tooling","Open source"],technologies:["Rust"],status:"occasional",website:"https://crates.io/crates/resource_merger",repository:gh("ResourceMerger")},
 {slug:"rank-prefix-generator",name:"Rank Prefix Generator",description:"Create font-based resource-pack assets for Minecraft chat rank prefixes.",categories:["Minecraft","Developer tooling","Web"],technologies:["Svelte"],status:"occasional",website:"https://rank-prefix-generator.kablan.nl",repository:gh("RankPrefixGenerator")},
 {slug:"user-scripts",name:"UserScripts",description:"Personal userscripts that improve sites like GitHub and Modrinth.",categories:["Developer tooling","Open source"],technologies:["JavaScript","Tampermonkey"],status:"occasional",repository:gh("UserScripts")},
 {slug:"firefox-vertical-tabs",name:"Firefox Vertical Tabs",description:"Styling and usability fixes for Firefox's (still experimental) vertical tabs.",categories:["Developer tooling","Design"],technologies:["CSS","Firefox"],status:"occasional",repository:gh("firefox-vertical-tabs")},
 {slug:"firefox-new-tab",name:"Firefox New Tab",description:"A lightweight Firefox new-tab extension.",categories:["Developer tooling","Open source"],technologies:["Firefox","JavaScript"],status:"occasional",website:"https://new-tab.firefox.kablan.nl"},
 {slug:"luuks-lab",name:"Luuk’s Lab",description:"A small personal blog with projects, experiences and opinions.",categories:["Writing","Education"],technologies:["Svelte"],status:"occasional",website:"https://luuks-lab.kablan.nl",repository:gh("LuuksLab")},
 {slug:"math-graph",name:"MathGraph",description:"Visualizations and tools for the Information Systems courses at Radboud University.",categories:["Education","Web","Experiments"],technologies:["Svelte","Visualization"],status:"occasional",website:"https://mathgraph.kablan.nl",repository:gh("MathGraph")},
 {slug:"note-overlay",name:"NoteOverlay",description:"Load MusicXML (MXL) sheet music and overlay it with readable note annotations.",categories:["Education","Web"],technologies:["Svelte","MusicXML"],status:"occasional",website:"https://noteoverlay.kablan.nl",repository:gh("NoteOverlay")},
 {slug:"varint-converter",name:"VarInt Converter",description:"A focused utility for encoding and decoding Minecraft protocol VarInts.",categories:["Minecraft","Developer tooling","Web"],technologies:["JavaScript"],status:"occasional",website:"https://varint.kablan.nl",repository:gh("varint")},
 {slug:"mms",name:"My Meme Site",description:"A small site to host my memes and search through them more easily.",categories:["Web"],technologies:["Svelte"],status:"occasional",website:"https://mms.kablan.nl",repository:gh("MMS")},
 {slug:"matrix-hacker-wallpaper",name:"Matrix Hacker Wallpaper",description:"A multi-monitor “matrix hacker” animated wallpaper for Wallpaper Engine.",categories:["Design","Experiments"],technologies:["JavaScript","Wallpaper Engine"],status:"occasional",repository:gh("MatrixHackerWallpaper")},
 {slug:"random-mesh-wallpaper",name:"Random Mesh Wallpaper",description:"A generative wallpaper of dots, lines and planes in a rainbow palette.",categories:["Design","Experiments"],technologies:["JavaScript","Wallpaper Engine"],status:"occasional",repository:gh("RandomMeshWallpaper")},

 // Experiments
 {slug:"vsc-fop",name:"VSC-FoP",description:"A VS Code extension that brings FeatureIDE's feature-oriented programming to a modern editor.",categories:["Developer tooling","Compilers","Open source"],technologies:["Java","Visual Studio Code"],status:"experimental",repository:gh("VSC-FoP")},
 {slug:"luuk-ahead",name:"Luuk Ahead",description:"A custom scrum board for personal project planning.",categories:["Developer tooling","Web"],technologies:["Svelte"],status:"experimental",website:"https://luukahead.kablan.nl",repository:gh("LuukAhead")},
 {slug:"clean-ui",name:"CleanUI",description:"An attempt at a clean, reusable user-interface library to share across my projects.",categories:["Web","Design","Open source"],technologies:["CSS"],status:"experimental",repository:gh("CleanUI")},

 // Finished or no longer maintained
 {slug:"misleading-ad-detection",name:"Misleading Ad Detection",description:"Bachelor thesis code: classifying cryptocurrency scam ads in Facebook's ad library.",categories:["Education","Experiments"],technologies:["Python","Machine learning"],status:"archived",website:"https://www.cs.ru.nl/bachelors-theses/2025/Luuk_Kablan___1081254___Misleading_Ad_Detection_-_Cryptocurrency_scam_ad_classification_on_Facebooks_ad_library.pdf",repository:gh("MisleadingAdDetection")},
 {slug:"dav1d-zzuf-wrapper",name:"dav1d zzuf Wrapper",description:"A wrapper script and guide for fuzzing the dav1d AV1 decoder with zzuf.",categories:["Education","Developer tooling"],technologies:["Shell","Fuzzing"],status:"archived",repository:gh("dav1d-zzuf-wrapper")},
 {slug:"schoolrp-plus",name:"SchoolRP+",description:"A resource pack that improves the experience of playing on the SchoolRP server.",categories:["Minecraft"],technologies:["Resource packs","GLSL"],status:"archived",repository:gh("SchoolRP-plus")},
 {slug:"studio-terraverde",name:"Studio Terraverde",description:"A portfolio website for Studio Terraverde, exploring architecture and sustainable design.",categories:["Web","Design"],technologies:["TypeScript"],status:"archived",website:"https://studio-terraverde.pages.dev",repository:gh("studio-terraverde")},
 {slug:"reken-escape-room",name:"Reken Escape Room",description:"A small educational maths game built around puzzle-solving.",categories:["Education","Web","Games"],technologies:["Web technologies"],status:"archived",website:"https://reken-escape-room.kablan.nl"},
 {slug:"java-testing",name:"JavaTesting",description:"Java implementations of the pseudocode from my Computing Science studies.",categories:["Education"],technologies:["Java","Algorithms"],status:"archived",repository:gh("JavaTesting")}
];
