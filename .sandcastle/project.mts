import { readFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { validClaudeBudget, type ClaudeBudget } from './claude-budget.mts';

export type RoleProvider = 'codex' | 'claude';
export type RoleFile<Provider extends RoleProvider = RoleProvider> = { name: string; file: string; provider: Provider };
export const roleKinds = ['explorer', 'implementer', 'reviewer'] as const;
type RoleFiles<Provider extends RoleProvider> = Record<typeof roleKinds[number], RoleFile<Provider>>;
export type Check = { name: string; command: string; timeoutSeconds: number };
export type Project = {
  version: 1; id: string; repository: string; spec: number; tickets: number[]; base: string; branch: string;
  requiredClosedIssues: number[]; dockerImage: string; taskNamePrefix: string;
  roles: RoleFiles<'codex'> & { claude?: RoleFiles<'claude'> };
  routingFile: string; instructionsFile: string;
  claudeBudget?: ClaudeBudget;
  verification: { install: Omit<Check, 'name'>; checks: Check[] };
};
export const defaultProjectFile = fileURLToPath(new URL('./project.json', import.meta.url));

function object(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Invalid project configuration: ${label} must be an object.`);
  return value as Record<string, unknown>;
}
function fields(value: Record<string, unknown>, allowed: string[]) {
  const unknown = Object.keys(value).find(key => !allowed.includes(key));
  if (unknown) throw new Error(`Unknown project configuration option: ${unknown}`);
}
function string(value: unknown, label: string, pattern?: RegExp): asserts value is string {
  if (typeof value !== 'string' || !value.trim() || value.includes('\0') || (pattern && !pattern.test(value))) throw new Error(`Invalid project configuration: ${label}.`);
}
function positive(value: unknown, label: string): asserts value is number {
  if (!Number.isSafeInteger(value) || Number(value) <= 0) throw new Error(`Invalid project configuration: ${label} must be a positive integer.`);
}
function numbers(value: unknown, label: string, allowEmpty = false): asserts value is number[] {
  if (!Array.isArray(value) || (!allowEmpty && !value.length) || new Set(value).size !== value.length) throw new Error(`Invalid project configuration: ${label} must contain distinct issue numbers.`);
  value.forEach(number => positive(number, label));
}
export function projectPath(root: string, relative: string) {
  string(relative, 'relative file path');
  if (isAbsolute(relative) || /^[/\\]|^[A-Za-z]:/.test(relative) || relative.split(/[\\/]/).includes('..')) throw new Error('Project file paths must stay within their configured root.');
  const path = resolve(root, relative);
  if (!path.startsWith(resolve(root) + sep)) throw new Error('Project file paths must stay within their configured root.');
  return path;
}
function command(value: unknown, label: string) {
  const check = object(value, label);
  string(check.command, `${label}.command`);
  positive(check.timeoutSeconds, `${label}.timeoutSeconds`);
  if (check.timeoutSeconds > 1800) throw new Error(`Invalid project configuration: ${label} timeout exceeds 30 minutes.`);
}
function roleFiles<Provider extends RoleProvider>(roles: Record<string, unknown>, root: string, provider: Provider): RoleFiles<Provider> {
  const label = provider === 'codex' ? 'roles' : 'roles.claude';
  const validated = {} as RoleFiles<Provider>;
  for (const key of roleKinds) {
    const role = object(roles[key], `${label}.${key}`);
    fields(role, ['name', 'file', 'provider']);
    string(role.name, `${label}.${key}.name`, /^[a-z][a-z0-9_]{0,62}$/);
    string(role.file, `${label}.${key}.file`);
    projectPath(root, role.file);
    if (role.provider !== undefined && role.provider !== provider) {
      throw new Error(`Invalid project configuration: ${label}.${key}.provider must be ${provider}.`);
    }
    validated[key] = { name: role.name, file: role.file, provider };
  }
  if (new Set(roleKinds.map(key => validated[key].name)).size !== roleKinds.length) throw new Error('Project role names must be distinct.');
  return validated;
}
function projectRoles(value: unknown, root: string): Project['roles'] {
  const roles = object(value, 'roles');
  fields(roles, [...roleKinds, 'claude']);
  const validated: Project['roles'] = roleFiles(roles, root, 'codex');
  if (roles.claude !== undefined) {
    const claude = object(roles.claude, 'roles.claude');
    fields(claude, [...roleKinds]);
    validated.claude = roleFiles(claude, root, 'claude');
  }
  return validated;
}
export async function loadProject(path = defaultProjectFile): Promise<Project> {
  const value = object(JSON.parse(await readFile(path, 'utf8')), 'project');
  fields(value, ['version', 'id', 'repository', 'spec', 'tickets', 'base', 'branch', 'requiredClosedIssues', 'dockerImage', 'taskNamePrefix', 'roles', 'routingFile', 'instructionsFile', 'verification', 'claudeBudget']);
  if (value.version !== 1) throw new Error('Unsupported project configuration version.');
  string(value.id, 'id', /^[a-z0-9][a-z0-9-]{0,47}$/);
  string(value.repository, 'repository', /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/);
  positive(value.spec, 'spec'); numbers(value.tickets, 'tickets'); numbers(value.requiredClosedIssues, 'requiredClosedIssues', true);
  string(value.base, 'base', /^[a-f0-9]{40}$/);
  string(value.branch, 'branch', /^afk\/[a-zA-Z0-9][a-zA-Z0-9._/-]*$/);
  if (value.branch.includes('..') || value.branch.endsWith('/')) throw new Error('Invalid project branch.');
  string(value.dockerImage, 'dockerImage', /^[a-z0-9][a-z0-9._:/-]*$/);
  string(value.taskNamePrefix, 'taskNamePrefix', /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/);
  const roles = projectRoles(value.roles, dirname(path));
  if (value.claudeBudget !== undefined) {
    const budget = object(value.claudeBudget, 'claudeBudget');
    fields(budget, ['fiveHourCapUsd', 'weeklyCapUsd', 'reservePercent']);
    if (!validClaudeBudget(budget)) {
      throw new Error('Invalid project configuration: claudeBudget requires positive fiveHourCapUsd and weeklyCapUsd, with an optional reservePercent from 0 to below 100.');
    }
  }
  string(value.routingFile, 'routingFile'); projectPath(dirname(path), value.routingFile);
  string(value.instructionsFile, 'instructionsFile');
  string(await readContextFile(dirname(path), value.instructionsFile), 'instructions file content');
  const verification = object(value.verification, 'verification'); fields(verification, ['install', 'checks']); command(verification.install, 'verification.install');
  fields(object(verification.install, 'install'), ['command', 'timeoutSeconds']);
  if (!Array.isArray(verification.checks) || !verification.checks.length) throw new Error('At least one project verification check is required.');
  const checkNames: string[] = [];
  for (const check of verification.checks) {
    command(check, 'verification check');
    const item = object(check, 'verification check'); string(item.name, 'verification check name', /^[a-z][a-z0-9-]*$/); checkNames.push(item.name);
    fields(item, ['name', 'command', 'timeoutSeconds']);
  }
  if (new Set(checkNames).size !== checkNames.length) throw new Error('Verification check names must be distinct.');
  return { ...value, roles } as unknown as Project;
}
export async function projectInstructions(configFile: string, project: Project) {
  return readContextFile(dirname(configFile), project.instructionsFile);
}
export async function readContextFile(root: string, relative: string) {
  const path = await realpath(projectPath(root, relative));
  if (!path.startsWith(await realpath(root) + sep)) throw new Error('Project file resolves outside its configured root.');
  return readFile(path, 'utf8');
}
export async function assertCurrentProject(job: Project & { configFile: string; contextRoot: string }) {
  const { configFile, contextRoot, ...configured } = job;
  if (contextRoot && configFile) {
    const project = await loadProject(configFile);
    if (isDeepStrictEqual({ ...configured, roles: projectRoles(configured.roles, dirname(configFile)) }, project)) return project;
  }
  throw new Error('Project configuration changed; inspect and configure it again.');
}
