// Run locally as Zipri with GitHub CLI. Never run this script in Actions.
import { createSecureContext } from "node:tls";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";

const repo = "Zipri/EasyDebut",
  base = "repos/" + repo,
  env = "android-release";
function cli(args, input) {
  const result = spawnSync("gh", args, {
    input,
    encoding: "utf8",
    shell: false,
    env: { ...process.env, GH_HOST: "github.com", GH_PROMPT_DISABLED: "1" },
  });
  if (result.error || result.status !== 0)
    throw Error(
      "GitHub CLI не выполнил " +
        args.slice(0, 3).join(" ") +
        ". Проверь вход через gh auth login и права администратора.",
    );
  return result.stdout.trim();
}
function api(path, method = "GET", body) {
  const json = cli(
    ["api", "--method", method, path, ...(body ? ["--input", "-"] : [])],
    body ? JSON.stringify(body) : undefined,
  );
  return json ? JSON.parse(json) : null;
}
function setup() {
  if (process.env.GITHUB_ACTIONS) throw Error("Запусти локально");
  const directory = process.argv[2] || join(homedir(), "Downloads");
  const key = readFileSync(join(directory, "EasyDebut-signing.p12"));
  const password = readFileSync(
    join(directory, "EasyDebut-signing-password.txt"),
    "utf8",
  ).trim();
  if (
    key.length < 256 ||
    key.length > 34000 ||
    !password ||
    /[\r\n]/.test(password)
  )
    throw Error("Проверь файлы подписи");
  try {
    createSecureContext({ pfx: key, passphrase: password });
  } catch {
    throw Error("Не удалось открыть ключ. Проверь пароль.");
  }
  if (
    api("user").login.toLowerCase() !== "zipri" ||
    !api(base).permissions?.admin
  )
    throw Error("Нужен администратор Zipri/EasyDebut");
  const target = base + "/environments/" + env;
  const environments = api(base + "/environments?per_page=100").environments;
  const existing = environments.find((e) => e.name === env);
  if (!existing || !existing.deployment_branch_policy) {
    if (existing?.protection_rules?.length)
      throw Error(
        "Сохрани существующие ограничения и разреши только main и теги v* в android-release",
      );
    api(target, "PUT", {
      deployment_branch_policy: {
        protected_branches: false,
        custom_branch_policies: true,
      },
    });
  } else if (!existing.deployment_branch_policy.custom_branch_policies)
    throw Error("В android-release уже настроены особые ограничения веток");
  const policyPath = target + "/deployment-branch-policies";
  const policies = api(policyPath + "?per_page=100");
  const wanted = [
    { type: "branch", name: "main" },
    { type: "tag", name: "v*" },
  ];
  const same = (a, b) => a.type === b.type && a.name === b.name;
  if (
    policies.total_count > 2 ||
    policies.branch_policies.some((p) => !wanted.some((w) => same(p, w)))
  )
    throw Error(
      "Проверь ограничения android-release. Разрешены только main и теги v*.",
    );
  for (const policy of wanted)
    if (!policies.branch_policies.some((p) => same(p, policy)))
      api(policyPath, "POST", policy);
  const rules = api(base + "/rulesets?per_page=100");
  for (const [target, pattern, types] of [
    ["branch", "refs/heads/main", ["deletion", "non_fast_forward"]],
    ["tag", "refs/tags/v*", ["deletion", "update"]],
  ]) {
    const name = "EasyDebut " + target + " protection";
    if (!rules.some((r) => r.name === name)) {
      api(base + "/rulesets", "POST", {
        name,
        target,
        enforcement: "active",
        conditions: { ref_name: { include: [pattern], exclude: [] } },
        rules: types.map((type) => ({ type })),
      });
    }
  }
  for (const [name, value] of Object.entries({
    ANDROID_KEYSTORE_BASE64: key.toString("base64"),
    ANDROID_KEYSTORE_PASSWORD: password,
    ANDROID_KEY_ALIAS: "easydebut",
    ANDROID_KEY_PASSWORD: password,
  })) {
    cli(["secret", "set", name, "-R", repo, "--env", env], value);
    console.log(name + " — сохранено");
  }
  console.log("Готово. Следующий релиз можно выпустить тегом из main.");
}
try {
  setup();
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
