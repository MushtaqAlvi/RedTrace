# Security Policy

## Supported versions

Security fixes are applied to the latest version on the `main` branch.

## Reporting a vulnerability

Do not report security vulnerabilities in public GitHub issues. Email [contact@saqlaindev.com](mailto:contact@saqlaindev.com) with a concise reproduction, impact assessment, and any suggested mitigation.

Please allow reasonable time for acknowledgement and investigation before public disclosure. Reports involving browser permissions, local-data exposure, page-access handling, import/backup handling, or Redmine integration are especially welcome.

## Security boundaries

RedTrace intentionally does not collect credentials, cookies, or Redmine API keys. Its local IndexedDB records are protected by the security of the browser profile and host operating system, not by application-level encryption. Exported JSON and Excel files are plaintext unless stored in an approved encrypted location.
