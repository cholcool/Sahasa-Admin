import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { REQUIRED_PERMISSION } from './permission.guard.js';
import { LOGGED_IN_ONLY } from './require-permission.decorator.js';

/** Every controller in src/modules */
const modulesDir = join(import.meta.dirname, '..');
const modules: Record<string, unknown>[] = [];

beforeAll(async () => {
  const files = readdirSync(modulesDir, { recursive: true, encoding: 'utf8' }).filter((f) =>
    f.endsWith('.controller.ts'),
  );
  for (const file of files) {
    modules.push(
      (await import(pathToFileURL(join(modulesDir, file)).href)) as Record<string, unknown>,
    );
  }
});

type Target = object;

function has(key: string, ...targets: Target[]): boolean {
  return targets.some((t) => Reflect.getMetadata(key, t) !== undefined);
}

function routes() {
  const found: { name: string; access: boolean }[] = [];
  for (const exports of modules) {
    for (const value of Object.values(exports)) {
      if (typeof value !== 'function' || Reflect.getMetadata(PATH_METADATA, value) === undefined) {
        continue;
      }
      const proto = value.prototype as Record<string, unknown>;
      for (const method of Object.getOwnPropertyNames(proto)) {
        const handler = proto[method];
        if (typeof handler !== 'function' || !has(METHOD_METADATA, handler)) continue;
        found.push({
          name: `${value.name}.${method}`,
          access:
            has('PUBLIC', handler, value) ||
            has(LOGGED_IN_ONLY, handler, value) ||
            has(REQUIRED_PERMISSION.KEY, handler, value),
        });
      }
    }
  }
  return found;
}

describe('route access', () => {
  it('พบ controller ของทุกโมดูล', () => {
    expect(routes().map((r) => r.name)).toEqual(
      expect.arrayContaining(['MeController.get', 'UsersController.list', 'OrdersController.list']),
    );
  });

  it('ทุก route ต้องระบุ @AllowAnonymous(), @LoggedInOnly() หรือ @RequirePermission()', () => {
    expect(
      routes()
        .filter((r) => !r.access)
        .map((r) => r.name),
    ).toEqual([]);
  });
});
