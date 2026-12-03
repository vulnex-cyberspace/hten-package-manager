# HPM — HTEN Package Manager

**HPM v0.2.0** installs HTEN `.hlib` libraries directly from GitHub or local folders.

> Early developer preview. Node.js 20+ and Git are required. TypeScript is not required by HPM users.

## Install HPM

After this repository is created at `vulnex-cyberspace/hten-package-manager`:

```bash
npm install --global github:vulnex-cyberspace/hten-package-manager
hpm help
```

## Create a project and install a library

```bash
mkdir my-hten-app
cd my-hten-app
hpm init my-hten-app
hpm install github:vulnex-cyberspace/hten-os-library
hpm list
```

Other supported sources:

```bash
hpm install https://github.com/OWNER/REPOSITORY.git
hpm install file:../local-library
hpm uninstall @hten/os
```

## Package repository format

Every library repository must contain a root `hpm.json`:

```json
{
  "name": "@hten/os",
  "version": "0.1.0",
  "description": "HTEN operating system library",
  "htenVersion": ">=0.1.0",
  "entry": "os.hlib",
  "files": ["os.hlib"]
}
```

HPM copies the repository into `hten_modules/` and records it in `hten.json` and `hten.lock.json`.

## Importing in HTEN

The intended import remains:

```hten
ten.imp/lib="os"
```

The HTEN interpreter still needs module-resolver support for `hten_modules/`; installing files does not implement that interpreter feature.

## Commands

| Command | Description |
|---|---|
| `hpm init [name]` | Create HTEN project |
| `hpm install github:OWNER/REPO` | Install GitHub package |
| `hpm install file:../folder` | Install local package |
| `hpm uninstall NAME` | Remove package |
| `hpm list` | List installed packages |
| `hpm help` | Show help |

## Current limitations

- No HPM registry or publish command yet.
- No transitive dependency resolution or semantic-version solver.
- GitHub installs use the repository's default branch; commit/tag pinning is planned.
- No package signatures or cryptographic integrity verification yet.
- Review package code before installing. HPM does not run package lifecycle scripts.

## Roadmap

- [x] JavaScript CLI; no TypeScript compilation required for users
- [x] GitHub and local-folder installation
- [x] Project and lock manifests
- [ ] Tag/commit pinning and dependency resolution
- [ ] Package integrity verification and signing
- [ ] HPM registry and publishing
- [ ] HTEN interpreter module resolver integration

## License

MIT.
