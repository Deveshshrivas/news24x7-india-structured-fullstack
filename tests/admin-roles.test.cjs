const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

const originalLoader = require.extensions[".ts"];
require.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  module._compile(
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
    }).outputText,
    filename,
  );
};
const { permissions } = require("../app/admin/roles.ts");
after(() => {
  require.extensions[".ts"] = originalLoader;
});

test("Contacts and Grievances admin tab is restricted to super_admin and admin roles", () => {
  const tab = "संपर्क व शिकायतें";
  assert.equal(permissions.super_admin.includes(tab), true);
  assert.equal(permissions.admin.includes(tab), true);
  assert.equal(permissions.editor.includes(tab), false);
  assert.equal(permissions.reporter.includes(tab), false);
  assert.equal(permissions.ad_manager.includes(tab), false);
});
