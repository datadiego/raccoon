/**
 * Recetas de instalación por módulo. Solo se ejecutan comandos fijos y
 * whitelisteados: el nombre del módulo nunca se interpola en un shell.
 */
import { missingBinaries } from "./scan";

type InstallStep = {
  label: string;
  cmd?: string[];
  cwd?: string;
  skipIfExists?: string;
  write?: { path: string; content: string; mode?: number };
};

const home = Bun.env.HOME ?? "";
/** Go instala en GOBIN, o en GOPATH/bin; si no hay nada de eso, en ~/go/bin. */
const goBin = Bun.env.GOBIN ?? (Bun.env.GOPATH ? `${Bun.env.GOPATH}/bin` : `${home}/go/bin`);
const toolsDir = `${home}/recon-tools`;
const massdnsDir = `${toolsDir}/massdns`;
const ctfrDir = `${toolsDir}/ctfr`;
const ctfrVenv = `${toolsDir}/ctfr-venv`;
const analyticsDir = `${toolsDir}/AnalyticsRelationships`;
const sublist3rDir = `${toolsDir}/Sublist3r`;
const sublist3rVenv = `${toolsDir}/sublist3r-venv`;
const reconFtwDir = `${home}/reconftw`;

/** Orden en el que se muestran los módulos en /configuración. */
export const moduleOrder = [
  "resolvalid",
  "shuffledns",
  "subfinder",
  "assetfinder",
  "sublist3r",
  "alterx",
  "crtsh",
  "ctfr",
  "analyticsrelationships",
  "cero",
  "dig",
  "whois",
  "nmap",
  "katana",
  "gau",
  "burningbase",
  "gowitness",
  "reconftw",
];

export const moduleTitles: Record<string, string> = {
  resolvalid: "resolvalid (resolvers)",
  shuffledns: "shuffledns",
  subfinder: "subfinder",
  assetfinder: "assetfinder",
  sublist3r: "Sublist3r",
  alterx: "alterx + dnsx",
  crtsh: "crt.sh + httpx",
  ctfr: "ctfr",
  analyticsrelationships: "analyticsrelationships",
  cero: "cero",
  dig: "dig",
  whois: "whois",
  nmap: "nmap",
  katana: "katana",
  gau: "gau",
  burningbase: "burningbase",
  gowitness: "gowitness",
  reconftw: "ReconFTW",
};

const prepareDirs: InstallStep = {
  label: "Preparar directorios",
  cmd: ["mkdir", "-p", toolsDir, goBin],
};

const goInstall = (label: string, pkg: string): InstallStep => ({
  label,
  cmd: ["go", "install", "-v", pkg],
});

/** Módulos instalables automáticamente desde la interfaz. */
export const installSteps: Record<string, InstallStep[]> = {
  resolvalid: [goInstall("Instalar resolvalid", "github.com/mmarting/resolvalid@latest")],
  shuffledns: [
    goInstall("Instalar shuffledns", "github.com/projectdiscovery/shuffledns/cmd/shuffledns@latest"),
    prepareDirs,
    {
      label: "Clonar massdns",
      cmd: ["git", "clone", "--depth", "1", "https://github.com/blechschmidt/massdns.git", massdnsDir],
      skipIfExists: massdnsDir,
    },
    { label: "Compilar massdns (requiere gcc y make)", cmd: ["make", "-C", massdnsDir] },
    {
      label: "Instalar massdns",
      cmd: ["install", "-m", "755", `${massdnsDir}/bin/massdns`, `${goBin}/massdns`],
    },
  ],
  subfinder: [
    goInstall("Instalar subfinder", "github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest"),
  ],
  assetfinder: [
    goInstall("Instalar assetfinder", "github.com/tomnomnom/assetfinder@latest"),
  ],
  sublist3r: [
    prepareDirs,
    {
      label: "Clonar Sublist3r",
      cmd: ["git", "clone", "--depth", "1", "https://github.com/aboul3la/Sublist3r.git", sublist3rDir],
      skipIfExists: sublist3rDir,
    },
    { label: "Crear entorno virtual", cmd: ["python3", "-m", "venv", sublist3rVenv] },
    {
      label: "Instalar dependencias de Sublist3r",
      cmd: [`${sublist3rVenv}/bin/pip`, "install", "-r", `${sublist3rDir}/requirements.txt`],
    },
    {
      label: "Crear ejecutable Sublist3r",
      write: {
        path: `${goBin}/sublist3r`,
        content: `#!/usr/bin/env bash\nexec "${sublist3rVenv}/bin/python" "${sublist3rDir}/sublist3r.py" "$@"\n`,
        mode: 0o755,
      },
    },
  ],
  alterx: [
    goInstall("Instalar alterx", "github.com/projectdiscovery/alterx/cmd/alterx@latest"),
    goInstall("Instalar dnsx", "github.com/projectdiscovery/dnsx/cmd/dnsx@latest"),
  ],
  crtsh: [
    goInstall("Instalar crt.sh", "github.com/az7rb/crt.sh/v3@latest"),
    goInstall("Instalar httpx", "github.com/projectdiscovery/httpx/cmd/httpx@latest"),
  ],
  ctfr: [
    prepareDirs,
    {
      label: "Clonar ctfr",
      cmd: ["git", "clone", "--depth", "1", "https://github.com/UnaPibaGeek/ctfr.git", ctfrDir],
      skipIfExists: ctfrDir,
    },
    { label: "Crear entorno virtual", cmd: ["python3", "-m", "venv", ctfrVenv] },
    {
      label: "Instalar dependencias de ctfr",
      cmd: [`${ctfrVenv}/bin/pip`, "install", "-r", `${ctfrDir}/requirements.txt`],
    },
    {
      label: "Crear ejecutable ctfr",
      write: {
        path: `${goBin}/ctfr`,
        content: `#!/usr/bin/env bash\nexec "${ctfrVenv}/bin/python" "${ctfrDir}/ctfr.py" "$@"\n`,
        mode: 0o755,
      },
    },
  ],
  analyticsrelationships: [
    prepareDirs,
    {
      label: "Clonar AnalyticsRelationships",
      cmd: ["git", "clone", "--depth", "1", "https://github.com/Josue87/AnalyticsRelationships.git", analyticsDir],
      skipIfExists: analyticsDir,
    },
    { label: "Compilar analyticsrelationships", cmd: ["go", "build", "-ldflags=-s -w"], cwd: analyticsDir },
    {
      label: "Instalar analyticsrelationships",
      cmd: ["install", "-m", "755", `${analyticsDir}/analyticsrelationships`, `${goBin}/analyticsrelationships`],
    },
  ],
  cero: [goInstall("Instalar cero", "github.com/glebarez/cero@latest")],
  katana: [
    goInstall("Instalar katana", "github.com/projectdiscovery/katana/cmd/katana@latest"),
    goInstall("Instalar unfurl", "github.com/tomnomnom/unfurl@latest"),
  ],
  gau: [goInstall("Instalar gau", "github.com/lc/gau/v2/cmd/gau@latest")],
  gowitness: [
    goInstall("Instalar gowitness", "github.com/sensepost/gowitness@latest"),
  ],
};

/**
 * Módulos que requieren sudo o un script interactivo: se muestran los comandos
 * para que el usuario los copie y pegue, nunca se ejecutan desde la app.
 */
const manualSteps: Record<string, { apt: string[]; arch: string[]; dnf: string[] }> = {
  dig: {
    apt: ["sudo apt-get update", "sudo apt-get install -y dnsutils"],
    arch: ["sudo pacman -S --needed bind"],
    dnf: ["sudo dnf install -y bind-utils"],
  },
  whois: {
    apt: ["sudo apt-get install -y whois"],
    arch: ["sudo pacman -S --needed whois"],
    dnf: ["sudo dnf install -y whois"],
  },
  burningbase: {
    apt: ["mkdir -p ~/.local/bin && curl -L https://github.com/datadiego/burningbase/releases/latest/download/burningbase-linux-x64 -o ~/.local/bin/burningbase && chmod +x ~/.local/bin/burningbase"],
    arch: ["mkdir -p ~/.local/bin && curl -L https://github.com/datadiego/burningbase/releases/latest/download/burningbase-linux-x64 -o ~/.local/bin/burningbase && chmod +x ~/.local/bin/burningbase"],
    dnf: ["mkdir -p ~/.local/bin && curl -L https://github.com/datadiego/burningbase/releases/latest/download/burningbase-linux-x64 -o ~/.local/bin/burningbase && chmod +x ~/.local/bin/burningbase"],
  },
  nmap: {
    apt: ["sudo apt-get update", "sudo apt-get install -y nmap"],
    arch: ["sudo pacman -S --needed nmap"],
    dnf: ["sudo dnf install -y nmap"],
  },
  reconftw: {
    apt: [
      "test -d ~/reconftw || git clone --depth 1 https://github.com/six2dez/reconftw ~/reconftw",
      "cd ~/reconftw && ./install.sh --verbose",
    ],
    arch: [
      "test -d ~/reconftw || git clone --depth 1 https://github.com/six2dez/reconftw ~/reconftw",
      "cd ~/reconftw && ./install.sh --verbose",
    ],
    dnf: [
      "test -d ~/reconftw || git clone --depth 1 https://github.com/six2dez/reconftw ~/reconftw",
      "cd ~/reconftw && ./install.sh --verbose",
    ],
  },
};

/** En Docker (root) los comandos no necesitan sudo. */
function sudoPrefix(): string {
  return typeof process.getuid === "function" && process.getuid() === 0 ? "" : "sudo ";
}

function withSudo(command: string): string {
  const sudo = sudoPrefix();
  return sudo ? command : command.replace(/^sudo\s+/, "");
}

/** Comandos que el usuario ejecuta por su cuenta, agrupados por sistema. */
export function manualCommandGroups(module: string): { label: string; commands: string[] }[] {
  const steps = manualSteps[module];
  if (!steps) return [];
  return [
    { label: "Ubuntu/Debian", commands: steps.apt },
    { label: "Arch", commands: steps.arch },
    { label: "Fedora/RHEL", commands: steps.dnf },
  ].map((group) => ({
    label: group.label,
    // burningbase se instala en ~/.local/bin sin sudo: usamos la ruta del usuario.
    commands: [group.commands.map(module === "burningbase" ? (c) => c : withSudo).join(" && ")],
  }));
}

/** Prerrequisitos del sistema, mostrados encima de la lista de módulos. */
export function dependencyGroups(): { label: string; commands: string[] }[] {
  return [
    {
      label: "Ubuntu/Debian",
      commands: [
        "sudo apt-get update && sudo apt-get install -y build-essential git python3 python3-venv python3-pip curl",
      ],
    },
    {
      label: "Arch",
      commands: [
        "sudo pacman -S --needed base-devel git python python-pip curl",
      ],
    },
    {
      label: "Fedora/RHEL",
      commands: [
        "sudo dnf install -y gcc make git python3 python3-pip curl",
      ],
    },
  ].map((group) => ({ ...group, commands: group.commands.map(withSudo) }));
}

export function isInstallable(module: string): boolean {
  return module in installSteps;
}

export function isManual(module: string): boolean {
  return module in manualSteps;
}

function environment(): Record<string, string> {
  return {
    ...Bun.env,
    PATH: `/usr/local/go/bin:${goBin}:${Bun.env.PATH ?? ""}`,
  };
}

function pathExists(path: string): boolean {
  return Bun.spawnSync({
    cmd: ["test", "-e", path],
    stdout: "ignore",
    stderr: "ignore",
  }).exitCode === 0;
}

function meaningful(text: string): string {
  return text
    .replace(/\u001b\[[0-9;]*m/g, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    // `make` always prints these and they hide the real compiler error.
    .filter((line) => !/^make(?:\[\d+\])?: (?:Entering|Leaving) directory/.test(line))
    .join(" · ");
}

async function run(step: InstallStep): Promise<void> {
  if (!step.cmd) return;
  let child;
  try {
    child = Bun.spawn({
      cmd: step.cmd,
      ...(step.cwd ? { cwd: step.cwd } : {}),
      env: environment(),
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`No se pudo ejecutar ${step.cmd[0]} (${step.label}): ${message}`);
  }

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);

  if (exitCode !== 0) {
    // Los errores de compilación van a stderr; mostrar solo stdout ocultaba la causa.
    const detail = [meaningful(stderr), meaningful(stdout)].filter(Boolean).join(" · ")
      || "sin detalles";
    throw new Error(`${step.label} falló (código ${exitCode}): ${detail}`);
  }
}

/** Ejecuta las recetas de un módulo y devuelve un resumen legible. */
export async function installModule(module: string): Promise<string> {
  const steps = installSteps[module];
  if (!steps) {
    throw new Error("Ese módulo no se puede instalar desde el menú.");
  }

  const lines: string[] = [];
  for (const step of steps) {
    if (step.skipIfExists && pathExists(step.skipIfExists)) {
      lines.push(`· ${step.label}: ya existe`);
      continue;
    }
    if (step.write) {
      await Bun.write(step.write.path, step.write.content);
      if (step.write.mode !== undefined) {
        await run({
          label: `Permisos de ${step.write.path}`,
          cmd: ["chmod", (step.write.mode & 0o777).toString(8), step.write.path],
        });
      }
      lines.push(`· ${step.label}: OK`);
      continue;
    }
    await run(step);
    lines.push(`· ${step.label}: OK`);
  }

  return lines.join("\n");
}

/** Binarios que faltan para una herramienta, incluida la validación de resolvers. */
export async function missingFor(module: string): Promise<string[]> {
  if (module === "resolvalid") {
    return Bun.which("resolvalid") ? [] : ["resolvalid"];
  }
  return missingBinaries(module);
}

/** Estado actual de los módulos: binarios que faltan para cada uno. */
export async function modulesStatus(): Promise<Record<string, string[]>> {
  const status: Record<string, string[]> = {};
  for (const module of moduleOrder) {
    status[module] = await missingFor(module);
  }
  return status;
}
