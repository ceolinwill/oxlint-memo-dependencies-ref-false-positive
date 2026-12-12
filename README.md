# oxlint `react/memo-dependencies` reports a `useRef` ref as a missing dependency

Since oxlint 1.97.0, `react/memo-dependencies` reports a ref from `useRef` as a missing `useMemo` dependency when the `useMemo` callback holds a local that a nested function captures and that is hoisted or reassigned (a context variable), and the callback also captures a reactive value such as a prop. The message calls the ref a value that "may change over time", which a `useRef` result never does. oxlint 1.96.0 and `eslint-plugin-react-hooks` 7.1.1 report nothing on the same files.

Issue: https://github.com/oxc-project/oxc/issues/31223

## Reproduction

```sh
npm install
npm run lint        # oxlint 1.97.0: 2 errors
npm run lint:1.96   # oxlint 1.96.0: no errors
npm run lint:react  # eslint-plugin-react-hooks 7.1.1, react-hooks/memo-dependencies: no errors
```

The two cases are in `src/`:

- `src/hoisted-function.ts`: `start` calls `bump`, which is declared after it in the same `useMemo` callback.
- `src/reassigned-local.ts`: no hoisting. A `let` is reassigned in the callback and read by a nested function.

`.oxlintrc.json` enables only `react/memo-dependencies`.

`npm run lint` output:

```text
  x react(memo-dependencies): Found missing memoization dependencies
    ,-[src/hoisted-function.ts:17:6]
  7 |     function start() {
  8 |       countRef.current = 1;
    :       ^^^^|^^^
    :           `-- Missing dependency `countRef`. Refs, setState functions, and other "stable" values generally do not need to be added as dependencies, but this variable may change over time to point to different values
  9 |       bump();
 10 |     }
 11 | 
 12 |     function bump() {
 13 |       void send(countRef.current);
 14 |     }
 15 | 
 16 |     return { bump, start };
 17 |   }, [send]);
    :      ^^^|^^
    :         `-- This dependency list is missing values used by the callback
 18 | 
    `----
  help: Missing dependencies can cause a value to update less often than it should, resulting in stale UI
  note: React Compiler skipped optimizing this component or hook. Additional guidance: https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps

  x react(memo-dependencies): Found missing memoization dependencies
    ,-[src/reassigned-local.ts:17:6]
 12 |     function bump() {
 13 |       send(countRef.current, label);
    :            ^^^^|^^^
    :                `-- Missing dependency `countRef`. Refs, setState functions, and other "stable" values generally do not need to be added as dependencies, but this variable may change over time to point to different values
 14 |     }
 15 | 
 16 |     return { bump };
 17 |   }, [send, loud]);
    :      ^^^^^^|^^^^^
    :            `-- This dependency list is missing values used by the callback
 18 | }
    `----
  help: Missing dependencies can cause a value to update less often than it should, resulting in stale UI
  note: React Compiler skipped optimizing this component or hook. Additional guidance: https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps

Found 0 warnings and 2 errors.
```

`npm run lint:1.96` output:

```text
Found 0 warnings and 0 errors.
```

`npm run lint:react` exits 0 with no output.

`npm run lint:controls` shows both linters still report a real missing dependency (`control/real-missing-dep.ts`), and that oxlint 1.97.0 is clean when `bump` is declared before `start` (`control/declared-first.ts`).

For `src/hoisted-function.ts`, React's compiler stops before this check with `Todo: [PruneHoistedContexts] Rewrite hoisted function references` (`npx eslint --rule '{"react-hooks/todo":"error"}' src`). `src/reassigned-local.ts` has no hoisting and passes every `react-hooks` rule.

## Expected

No diagnostic. `countRef` comes from `useRef`, so it is stable and does not belong in the dependency list.

## Actual

`countRef` is reported as missing on both files.

Every case I found that reports has a context variable in the `useMemo` callback and a captured reactive value. Variants without a reactive value (deps `[]`) or without a context variable are clean on 1.97.0.

This started in 1.97.0, possibly with oxc-project/oxc#30561 ("fix(react-compiler): preserve useMemo callback scope and execution"), which shipped in it. That change sets `preserve_memo_callback_scope` in `drop_manual_memoization.rs` when the callback has a `DeclareContext` or a non-reassign `StoreContext`, and `inline_iifes.rs` then skips inlining that callback. My guess is that the non-inlined callback's `FunctionExpression` has `countRef` as a captured operand next to a reactive one, so the "mark mutable operands reactive" step in `infer_reactive_places.rs` marks `countRef` reactive. `is_optional_dependency` in `validate_exhaustive_dependencies.rs` returns `false` for any reactive identifier, so the stable ref is reported. I did not build oxc to confirm the exact step.

## Environment

- oxlint 1.97.0 (latest on npm, 2026-12-12), compared with 1.96.0
- eslint 10.17.0, eslint-plugin-react-hooks 7.1.1, typescript-eslint 8.75.0, typescript 6.0.3
- Node.js 24.22.0, npm 11.19.1
- macOS 27.2.1, arm64
