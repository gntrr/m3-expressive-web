# Packed Next.js consumer fixture

This is a permanent, minimal Next.js 16.4.6 App Router integration fixture. It
consumes `m3-expressive-web` only through a tarball made by `bun pm pack`.
There are no workspace links, source aliases, or `../src` imports.

Run the fixture from the repository root after building the library:

```sh
bun run test:next-fixture
```

Each run copies the fixture to a fresh ignored temporary directory and installs
its third-party dependencies with `bun install --frozen-lockfile`. The lockfile
pins Next, React, tooling, and the library's MCU runtime dependency. The test
packs the current library separately, logs the tarball SHA-512, extracts that
artifact and copies its files into the isolated consumer. It compares every
installed file byte-for-byte with the extracted archive and checks every export
target and the absence of `src/`. Runtime dependencies declared by the package
must also be pinned explicitly in the fixture manifest and lockfile.

Previously, the committed lockfile recorded an integrity hash for a mutable
tarball at a fixed path. A newly packed artifact correctly failed the frozen
install when its hash changed. Separating the artifact from the locked
third-party graph preserves integrity checking without updating the lockfile on
each build or using stale installed files. The temporary consumer and tarball
are cleaned after each run; no global cache is cleared.

The check runs `next build --webpack`, verifies client chunks for MCU, starts
`next start`, and uses the repository's Playwright Chromium dependency for
controlled hydration smoke tests. For an isolated regression test only,
`node scripts/test-next-fixture.mjs --test-artifact /absolute/path/package.tgz`
can supply an alternate tarball of the same package name and version. The
fixture dependencies do not enter the library's published package.

To run the clean-install, repeated-build, and changed-tarball regression suite:

```sh
node scripts/test-next-fixture-regression.mjs
```
