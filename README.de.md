# Aegisora

**Laufzeit-Sicherheit für KI-Agenten.**

Jede Agenten-Aktion erhält eine Entscheidung, bevor sie ausgeführt wird: `ALLOW`, `BLOCK` oder `ESCALATE`.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/aegisora-ai/aegisora/ci.yml?branch=main&label=CI)](https://github.com/aegisora-ai/aegisora/actions)
[![Release](https://img.shields.io/github/v/release/aegisora-ai/aegisora?label=release)](https://github.com/aegisora-ai/aegisora/releases)

[Fehlerbehebung](./docs/troubleshooting.md) · [Beweise](./docs/evidence/README.md) · [Sicherheitsrichtlinie](./SECURITY.md) · [Architektur](./docs/ARCHITECTURE.md) · [Threat Model](./docs/security/THREAT_MODEL.md) · [Changelog](./CHANGELOG.md) · [Live-Demo](https://www.aegisora.org/) · [Discord](https://discord.gg/8CM3PpQRT5)

---

Aegisora sitzt zwischen einem KI-Agenten und den Systemen, auf die er zugreifen kann. Es wertet einen Tool-Aufruf aus, bevor er ausgeführt wird, wendet Richtlinien, Berechtigungen und Risikoprüfungen an und zeichnet das Ergebnis als Prüfprotokoll auf.

| Entscheidung | Bedeutung |
|---|---|
| `ALLOW` | Die Aktion erfüllt die Richtlinie und darf ausgeführt werden. |
| `BLOCK` | Die Aktion verstößt gegen die Richtlinie und darf nicht ausgeführt werden. |
| `ESCALATE` | Die Aktion benötigt eine Überprüfung, bevor sie ausgeführt werden kann. |

```text
Agent --> Tool-Aufruf --> Aegisora (Identität, Richtlinie, Berechtigung, Risiko) --> Entscheidung --> Ausführung --> Prüfprotokoll
```

## Was sich in diesem Repository befindet

- Ein Laufzeit-Durchsetzungsgateway, das vor der Ausführung von Anbietern und Tools entscheidet.
- Ein Unternehmens-Zulassungsregister und eine Laufzeit-Zulassungs-Engine. Ein Antragsteller kann seine eigene Anfrage nicht genehmigen (Trennung der Aufgaben).
- Ein Beweis-Ledger und ein Prüfpfad für Entscheidungen.
- Eine Sicherheitstestsuite, ein Agenten-Sicherheits-Benchmark und ein ausführbares LangGraph-Beispiel.

Das gehostete Dashboard unter aegisora.org wird in einem separaten Repository entwickelt. Die hier aufgeführten Tests decken es nicht ab.

## Selbst überprüfen

Anforderungen: Node.js 22 oder höher und pnpm 11 (siehe `packageManager` in `package.json`).

```bash
git clone https://github.com/aegisora-ai/aegisora.git
cd aegisora
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

Die englische Version finden Sie in [README.md](./README.md).
