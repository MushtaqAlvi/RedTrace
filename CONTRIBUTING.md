# Contributing to RedTrace

Thank you for contributing. RedTrace is a privacy-first browser extension, so correctness, security, and a small permission footprint matter as much as features.

## Before opening a pull request

1. Search existing issues and pull requests.
2. Open an issue first for a substantial change so the approach can be discussed.
3. Keep pull requests focused and avoid unrelated formatting churn.
4. Never include client Redmine data, credentials, cookies, screenshots containing sensitive data, or production secrets.

## Local workflow

```powershell
npm install
npm run test
npm run build
npm run build:firefox
```

Use synthetic Redmine HTML and demonstration data only. Add or update tests whenever changing data persistence, parsing, import/export, or browser permissions.

## Pull request checklist

- [ ] The change has a clear user-facing purpose.
- [ ] `npm run test` passes.
- [ ] Chrome/Edge and Firefox builds complete.
- [ ] New permissions are justified in the pull request description.
- [ ] Sensitive client data is not included.
- [ ] Documentation and changelog entries are updated where relevant.

## Reporting issues

Use the issue tracker for reproducible bugs and feature proposals. Use the security policy for vulnerabilities.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
