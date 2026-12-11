---
name: design-doc-mermaid
description: Create Mermaid diagrams (activity, deployment, sequence, architecture) from text descriptions or source code. Use when asked to "create a diagram", "generate mermaid", "document architecture", "code to diagram", "create design doc", or "convert code to diagram". Supports hierarchical on-demand guide loading, Unicode semantic symbols, and Python utilities for diagram extraction and image conversion.
---

# Mermaid Architect — Hierarchical Diagram & Documentation Skill

Mermaid diagram and documentation system using hierarchical on-demand guides, Unicode semantic symbols, high-contrast styling, and Python validation/conversion scripts.

## Maintenance Rule

Keep this skill project-agnostic. Updates may refine diagram quality, templates, references, utilities, workflows, or reusable examples, but must not depend on paths, docs, services, build systems, naming conventions, or architecture that only exist in this repository. Put project-specific guidance in local context or project documentation instead.

## Workflow Summary

1. **Analyze user intent** → Determine diagram type, document type, or script action.
2. **Load appropriate guide(s)** → Read only the specific guide(s) needed (token-efficient).
3. **Apply templates & Unicode symbols** → Reuse patterns from the loaded guide.
4. **Generate output** → Enforce high-contrast styling (`color:` in every `classDef`).
5. **Validate & recover** → Never add a diagram to Markdown until validated (see Resilient Workflow).
6. **Convert (optional)** → Export `.mmd` to PNG/SVG via `scripts/mermaid_to_image.py`.

> For the visual decision tree, CLI command snippets, Unicode diagram examples, Pattern 6 walkthrough, decision-tree examples, directory layout, and learning path, load **`references/skill-reference.md`**.

## Available Guides & Resources

### Diagram Type Guides (`references/guides/diagrams/`)

| Guide | Path | Load When User Wants | Examples |
| :--- | :--- | :--- | :--- |
| Activity | `references/guides/diagrams/activity-diagrams.md` | Workflows, processes, business logic, user flows, decision trees | "Show checkout flow", "Document ETL pipeline", "Create approval workflow" |
| Deployment | `references/guides/diagrams/deployment-diagrams.md` | Infrastructure, cloud architecture, K8s, serverless, network topology | "Show AWS architecture", "Document GCP deployment", "Create K8s diagram" |
| Architecture | `references/guides/diagrams/architecture-diagrams.md` | System architecture, component design, high-level structure | "Show system components", "Document microservices", "Architecture overview" |
| Sequence | `references/guides/diagrams/sequence-diagrams.md` | API interactions, service communication, request/response flows | "Show API call sequence", "Document auth flow", "Service interactions" |

### Code-to-Diagram Guide & Examples

| Resource | Path | Provides |
| :--- | :--- | :--- |
| **Master Guide** | `references/guides/code-to-diagram/README.md` | Complete workflow for analyzing any codebase and extracting diagrams |
| **Spring Boot** | `examples/spring-boot/README.md` | Controller→Service→Repository architecture, deployment, sequence, activity |
| **FastAPI** | `examples/fastapi/README.md` | Python async patterns, Pydantic models, DI, cloud deployment |
| **React** | `examples/react/README.md` | Component hierarchy, state management, data flow, build pipeline |
| **Python ETL** | `examples/python-etl/README.md` | Data pipeline, transformation steps, error handling, scheduling |
| **Node/Express** | `examples/node-webapp/README.md` | Middleware chain, route handlers, async patterns, deployment |
| **Java Web App** | `examples/java-webapp/README.md` | Traditional MVC, servlet containers, WAR deployment |

### Design Document Templates (`assets/`)

| Template | Path | Load When |
| :--- | :--- | :--- |
| Architecture Design | `assets/architecture-design-template.md` | "Create architecture doc", "Document system design" |
| API Design | `assets/api-design-template.md` | "API design doc", "Document REST API" |
| Feature Design | `assets/feature-design-template.md` | "Feature design", "Plan new feature" |
| Database Design | `assets/database-design-template.md` | "Database design", "Document schema" |
| System Design | `assets/system-design-template.md` | "System design doc", "Full system documentation" |

### Python Scripts (`scripts/`)

| Script | Use For | Load When |
| :--- | :--- | :--- |
| `scripts/extract_mermaid.py` | Extract diagrams from Markdown, validate syntax, replace with images | "extract diagrams", "validate mermaid", "find all diagrams" |
| `scripts/mermaid_to_image.py` | Convert `.mmd` to PNG/SVG, batch conversion, custom themes | "convert to image", "render diagram", "create PNG/SVG" |
| `scripts/resilient_diagram.py` | Full workflow: save `.mmd`, render image, validate, error recovery | "generate diagram", "create diagram with validation", "resilient diagram" |

## When to Use What (Quick Routing)

| User Request | Load This |
| :--- | :--- |
| "activity diagram", "workflow", "process flow" | `references/guides/diagrams/activity-diagrams.md` |
| "deployment", "infrastructure", "cloud", "k8s" | `references/guides/diagrams/deployment-diagrams.md` |
| "architecture", "system design", "components" | `references/guides/diagrams/architecture-diagrams.md` + design template |
| "API", "sequence", "interactions", "flow" | `references/guides/diagrams/sequence-diagrams.md` (or `references/mermaid-diagram-guide.md`) |
| "Spring Boot" / "FastAPI" / "React" / "ETL" / "Node" / "Java" code | Matching `examples/<framework>/README.md` + relevant diagram guide(s) |
| "symbols", "unicode", "emoji" | `references/guides/unicode-symbols/guide.md` |
| "syntax error", "diagram won't render", "troubleshoot" | `references/guides/troubleshooting.md` |
| "extract diagrams" / "convert to image" | `scripts/extract_mermaid.py` / `scripts/mermaid_to_image.py` (CLI flags in `references/skill-reference.md`) |
| "create diagram", "generate diagram", "add diagram to markdown" | `scripts/resilient_diagram.py` + `references/guides/resilient-workflow.md` |
| "design document", "full docs" | `assets/*-design-template.md` + relevant diagram guides |

## Resilient Workflow (Validation & Recovery)

**CRITICAL:** **NEVER add a diagram to Markdown until it passes validation.** Full guide: `references/guides/resilient-workflow.md` (CLI commands, manual fallback steps, and Pattern 6 live in `references/skill-reference.md`).

- **File naming:** `./diagrams/<markdown_file>_<num>_<type>_<title>.{mmd,png}` (e.g., `./diagrams/api_design_01_sequence_auth_flow.png`).
- **Error recovery priority:**
  1. Check `references/guides/troubleshooting.md` (28 documented errors)
  2. Search with `perplexity_ask` MCP for syntax questions
  3. Search with `brave_web_search` MCP for recent solutions
  4. Ask `gemini` skill for alternative perspective
  5. Fallback to `WebSearch` tool

## Unicode Semantic Symbols & High-Contrast Styling

Use semantic Unicode symbols for clarity (full guide: `references/guides/unicode-symbols/guide.md`; diagram examples in `references/skill-reference.md`):

- Infrastructure: `☁️ 🌐 🔌 📡 🗄️` | Compute: `⚙️ ⚡ 🔄 ♻️ 🚀 💨` | Data: `💾 📦 📊 📈 🗃️ 🧊`
- Messaging: `📨 📬 📤 📥 🐰 📢` | Security: `🔐 🔑 🛡️ 🚪 👤 🎫` | Monitoring: `📝 📊 🚨 ⚠️ ✅ ❌`

**High-Contrast Rules (mandatory for all styled diagrams):**
- Light background → dark text color; dark background → light text color.
- Always specify `color:` in every `classDef` (example snippet in `references/skill-reference.md`).

## Best Practices

1. **Single Responsibility:** One diagram = one concept.
2. **Unicode Enhancement:** Always use semantic symbols for clarity.
3. **High Contrast:** Never skip the `color:` property in `classDef` styles.
4. **Validate Early:** Use scripts to catch syntax errors before adding to Markdown.
5. **Template Reuse:** Leverage existing templates and framework examples.
6. **Load On-Demand:** Read only guides needed for the specific request.
7. **Token Efficiency:** Use hierarchical loading instead of reading everything upfront.

---

**Version:** 2.0 (Hierarchical Architecture) | **Last Updated:** 2025-01-13 | **Maintained by:** Claude Code Skills
