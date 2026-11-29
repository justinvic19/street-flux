import { readFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

export type RoleFile = { name: string; file: string };
export type Check = { name: string; command: string; timeoutSeconds: number };
export type Project = {
  version: 1; id: string; repository: string; spec: number; tickets: number[]; base: string; branch: string;
  requiredClosedIssues: number[]; dockerImage: string; taskNamePrefix: string;
  roles: { explorer: RoleFile; implementer: RoleFile; reviewer: RoleFile };
  routingFile: string; instructionsFile: string;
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
export async function loadProject(path = defaultProjectFile): Promise<Project> {
  const value = object(JSON.parse(await readFile(path, 'utf8')), 'project');
  fields(value, ['version', 'id', 'repository', 'spec', 'tickets', 'base', 'branch', 'requiredClosedIssues', 'dockerImage', 'taskNamePrefix', 'roles', 'routingFile', 'instructionsFile', 'verification']);
  if (value.version !== 1) throw new Error('Unsupported project configuration version.');
  string(value.id, 'id', /^[a-z0-9][a-z0-9-]{0,47}$/);
  string(value.repository, 'repository', /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/);
  positive(value.spec, 'spec'); numbers(value.tickets, 'tickets'); numbers(value.requiredClosedIssues, 'requiredClosedIssues', true);
  string(value.base, 'base', /^[a-f0-9]{40}$/);
  string(value.branch, 'branch', /^afk\/[a-zA-Z0-9][a-zA-Z0-9._/-]*$/);
  if (value.branch.includes('..') || value.branch.endsWith('/')) throw new Error('Invalid project branch.');
  string(value.dockerImage, 'dockerImage', /^[a-z0-9][a-z0-9._:/-]*$/);
  string(value.taskNamePrefix, 'taskNamePrefix', /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/);
  const roles = object(value.roles, 'roles');
  fields(roles, ['explorer', 'implementer', 'reviewer']);
  const names: string[] = [];
  for (const key of ['explorer', 'implementer', 'reviewer']) {
    const role = object(roles[key], `roles.${key}`);
    fields(role, ['name', 'file']);
    string(role.name, `roles.${key}.name`, /^[a-z][a-z0-9_]{0,62}$/);
    string(role.file, `roles.${key}.file`); projectPath(dirname(path), role.file); names.push(role.name);
  }
  if (new Set(names).size !== 3) throw new Error('Project role names must be distinct.');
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
  return value as unknown as Project;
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
  if (!contextRoot || !configFile || !isDeepStrictEqual(configured, await loadProject(configFile))) throw new Error('Project configuration changed; inspect and configure it again.');
}
