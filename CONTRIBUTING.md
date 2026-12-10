# Contributing · 贡献指南

English and 中文 below. PRs that skip an Issue are rejected by CI.

先开 Issue，再用 `Fixes #编号` 开 PR。没有 Issue 的 PR 会被 GitHub Actions 关掉检查。

## 1. Talk first

| You want to… | Use |
|---|---|
| Report a bug | [Bug report](https://github.com/Misakago/langcore-live2d-studio/issues/new?template=01-bug-report.yml) |
| Propose a concrete feature | [Feature request](https://github.com/Misakago/langcore-live2d-studio/issues/new?template=02-feature-request.yml) |
| Fix docs / the Agent Skill | [Docs](https://github.com/Misakago/langcore-live2d-studio/issues/new?template=03-docs.yml) |
| Track a character remake | [Character remake](https://github.com/Misakago/langcore-live2d-studio/issues/new?template=04-character-remake.yml) |
| Ask how to run it | [Discussions › Q&A](https://github.com/Misakago/langcore-live2d-studio/discussions/categories/q-a) |
| Show a finished rig | [Discussions › Show and tell](https://github.com/Misakago/langcore-live2d-studio/discussions/categories/show-and-tell) |

Search existing issues before opening a new one.

## 2. Issue before PR

1. Open an issue and wait for a maintainer label (`status: confirmed` or a short “go ahead”).
2. Branch from `main`.
3. In the PR body, put **one** GitHub closing keyword pointing at **that issue**, for example:

   ```text
   Fixes #42
   ```

   `Closes` and `Resolves` also work. Linking another PR (`Fixes #12` when #12 is a pull request) does **not** count.
4. Dependabot is exempt. Everyone else, including maintainers, is not.

## 3. Local loop

```bash
npm install
npm run dev
npm run check:packs
```

Do not commit webcam recordings of other people. Character art you add must match [ASSETS_LICENSE.md](./ASSETS_LICENSE.md) (CC BY-NC-ND 4.0) or live outside `public/model/`.

## 4. Review bar

- Keep the WebGL2 engine **zero Cubism SDK**.
- Match existing i18n keys if you add UI copy (zh-CN / zh-TW / en / ja / ko).
- One concern per PR.

## 5. Newcomers

Filter issues by [`good first issue`](https://github.com/Misakago/langcore-live2d-studio/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) or [`help wanted`](https://github.com/Misakago/langcore-live2d-studio/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22).

Watch the repo (Releases) if you want update noise without starring.

## 行为守则

See [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md). Security reports: [SECURITY.md](./SECURITY.md).
