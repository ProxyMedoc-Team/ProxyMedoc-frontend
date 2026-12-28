import test from "node:test";
import assert from "node:assert/strict";
import { buildKernelHeaders, isPathAllowed } from "../src/kernel/server/kernelPolicy.ts";

const ENV_KEYS = [
  "KERNEL_ALLOWED_PATH_PREFIXES",
  "KERNEL_CLIENT_ID",
  "KERNEL_API_KEY",
  "KERNEL_TENANT_ID"
];

function withEnv(overrides, fn) {
  const saved = Object.fromEntries(ENV_KEYS.map(key => [key, process.env[key]]));
  for (const key of ENV_KEYS) delete process.env[key];
  Object.assign(process.env, overrides);
  try {
    return fn();
  } finally {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}

test("sans périmètre déclaré, aucun chemin Kernel n'est atteignable (fail-closed)", () => {
  withEnv({}, () => {
    assert.equal(isPathAllowed("api/users/me"), false);
  });
  withEnv({ KERNEL_ALLOWED_PATH_PREFIXES: "" }, () => {
    assert.equal(isPathAllowed("api/users/me"), false);
  });
});

test("un préfixe déclaré n'autorise que ses segments complets", () => {
  withEnv({ KERNEL_ALLOWED_PATH_PREFIXES: "api/auth/,api/users/" }, () => {
    assert.equal(isPathAllowed("api/users/me"), true);
    assert.equal(isPathAllowed("api/auth/logout"), true);
    assert.equal(isPathAllowed("api/users-admin/me"), false);
    assert.equal(isPathAllowed("api/orders/checkout"), false);
  });
});

test("les traversées de chemin, y compris encodées, sont bloquées", () => {
  withEnv({ KERNEL_ALLOWED_PATH_PREFIXES: "api/" }, () => {
    for (const suffix of [
      "api/users/../admin",
      "api/users/%2e%2e/admin",
      "api/users/..%2fadmin",
      "api/users/%2Fadmin",
      "api/users\\admin",
      "api/users/%00"
    ]) {
      assert.equal(isPathAllowed(suffix), false, `chemin autorisé à tort : ${suffix}`);
    }
  });
});

test("l'identité utilisateur et le tenant sont dérivés de la session, jamais des en-têtes client", () => {
  withEnv(
    {
      KERNEL_CLIENT_ID: "proxymedoc-frontend",
      KERNEL_API_KEY: "server-secret",
      KERNEL_TENANT_ID: "server-tenant"
    },
    () => {
      const incoming = new Headers({
        accept: "application/json",
        authorization: "Bearer jeton-usurpe",
        "x-api-key": "cle-usurpee",
        "x-client-id": "client-usurpe",
        "x-tenant-id": "tenant-usurpe",
        "x-organization-id": "org-1"
      });
      const headers = buildKernelHeaders(incoming, "jeton-session");
      assert.equal(headers.get("authorization"), "Bearer jeton-session");
      assert.equal(headers.get("x-api-key"), "server-secret");
      assert.equal(headers.get("x-client-id"), "proxymedoc-frontend");
      assert.equal(headers.get("x-tenant-id"), "server-tenant");
      assert.equal(headers.get("accept"), "application/json");
      assert.equal(headers.get("x-organization-id"), "org-1");
    }
  );
});

test("sans session vérifiée, aucune identité ni clé serveur n'est ajoutée", () => {
  withEnv(
    {
      KERNEL_CLIENT_ID: "proxymedoc-frontend",
      KERNEL_API_KEY: "server-secret",
      KERNEL_TENANT_ID: "server-tenant"
    },
    () => {
      const headers = buildKernelHeaders(new Headers({ authorization: "Bearer jeton-usurpe" }), null);
      assert.equal(headers.get("authorization"), null);
      assert.equal(headers.get("x-api-key"), null);
      assert.equal(headers.get("x-client-id"), null);
      assert.equal(headers.get("x-tenant-id"), null);
    }
  );
});
