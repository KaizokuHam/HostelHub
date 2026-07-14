# Security Policy

We take security vulnerabilities seriously. This document describes the supported versions of the Hostel Management System and how to report vulnerabilities.

---

## Supported Versions

Only the active stable release branches receive security patches.

| Version | Supported |
| --- | --- |
| 1.0.x | Yes |
| < 1.0.0 | No |

---

## Reporting a Vulnerability

If you discover a security vulnerability, please do **NOT** open a public issue on GitHub. Instead, report it privately through the following protocol:

1. **Email Contact:** Send your detailed bug report to `security@hambrand.org` or contact [KaizokuHam](https://github.com/KaizokuHam).
2. **Encrypted Communications:** Include code replication steps and proof-of-concept logs.
3. **Response Timeline:** A maintainer will respond to confirm receipt of the report within **48 hours**, validating or declining the issue scope.
4. **Resolution Schedule:** If validated, we aim to deliver a patch within **14 business days**, publishing the advisory alongside a minor package release.

---

## Out of Scope Items

The local deployment model assumes the server executes behind a trusted firewalled host network. The following items are out of scope for local-deployment security:
- Cleartext HTTP network exposure on `localhost`.
- Denial of Service (DoS) attacks targeted at local Express port 5000 from local system users.
- Insecure local filesystem write permissions where host administrative controls are compromised.
