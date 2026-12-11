# MDX Blog Writer — Hook Examples, Diagram Guide & Quick Reference

> Companion reference extracted from `SKILL.md` to keep always-loaded skill instructions compact. Load when drafting hooks, choosing Mermaid diagram types, or doing a final pre-delivery scan.

## Hook Patterns (Part 1B)

**Hook patterns that work:**

- Open with a specific scenario: *"You've shipped the feature, the deploy is green, and the bug is still there."*
- Open with a number or fact that reframes: *"Most React performance problems don't live in the component — they live in how state flows."*
- Open with a direct admission: *"I spent three days debugging a race condition that had a one-line fix."*
- Open with a contrast: *"The docs make it look simple. The production logs tell a different story."*

**Hook patterns that fail (never use these):**

- Starting with a definition: *"Authentication is the process of verifying identity."*
- Starting with a vague claim: *"In the modern tech landscape..."*
- Starting with a rhetorical question as filler: *"Have you ever wondered why..."*
- Starting with a content summary disguised as a hook: *"In this article, I'll cover..."*

---

## Diagram Decision Table & Example (Part 1C)

Add a diagram when the content includes one of the following. The third column shows which guide in the **`design-doc-mermaid`** skill to load for node shapes, edge types, and styling:

| Content type | Mermaid diagram | design-doc-mermaid guide |
| --- | --- | --- |
| A multi-step process, workflow, or user flow | `flowchart TD` or `flowchart LR` | `references/guides/diagrams/activity-diagrams.md` |
| A sequence of API or service calls | `sequenceDiagram` | `references/guides/diagrams/sequence-diagrams.md` |
| A system with components and relationships | `graph TB` with subgraphs | `references/guides/diagrams/architecture-diagrams.md` |
| Infrastructure, cloud deployment, or K8s | `graph TB` or deployment-style graph | `references/guides/diagrams/deployment-diagrams.md` |
| A data model or schema | `erDiagram` | `references/guides/diagrams/architecture-diagrams.md` |
| State transitions in an entity | `stateDiagram-v2` | `references/guides/diagrams/activity-diagrams.md` |
| A class hierarchy or OOP design | `classDiagram` | `references/guides/diagrams/architecture-diagrams.md` |
| A project or release timeline | `gantt` | `references/guides/diagrams/activity-diagrams.md` |
| A mental map of a concept | `mindmap` | `references/guides/diagrams/activity-diagrams.md` |

**Minimal working example:**

```mermaid
flowchart TD
  A[Step one] --> B[Step two]
  B --> C{Branch?}
  C -->|yes| D[Path A]
  C -->|no| E[Path B]

  classDef step fill:#90EE90,stroke:#333,stroke-width:2px,color:darkgreen
  classDef decision fill:#FFD700,stroke:#333,stroke-width:2px,color:black
  class A,B,D,E step
  class C decision
```

---

## Quick Reference — What Not To Do

| Rule | Wrong | Right |
| ---- | ----- | ----- |
| Hook paragraph | Starting with a definition | Start with a scenario, fact, or direct admission |
| `---` before H2 | `## Section` with no separator | `---\n\n## Section` |
| No em dashes | "It works — most of the time." | "It works most of the time." |
| No colons in prose | "The answer is: use a hook." | "The answer is to use a hook." |
| No banned words | "This robust solution leverages..." | "This setup uses..." |
| No salesperson triads | "You can. You will. You must." | "You can do this in three steps." |
| No hollow contrasts | "This isn't a tutorial, it's a guide." | "This is a practical guide." |
| Active over passive | "The config was updated by the user." | "The user updated the config." |
| Specific link text | "Click here to learn more." | "Read the deployment guide." |
| Code block with lang | ` ```\ncode\n``` ` | ` ```js\ncode\n``` ` |
| Mermaid — no custom theme | `%%{init:...}%%` before graph | No init block — let the publisher theme it |
| Mermaid — style only when useful | Styling every node by default | Use plain Mermaid unless grouping or contrast needs styling |
| Mermaid — design rules | Guessing node shapes | Load `design-doc-mermaid` guide for the diagram type |
