# Project AI Skills

Project-local agent skills live in `.agents/skills/`, symlinked at `.claude/skills`. Restart the agent after changing them.

| Skill                | Use                                                             | Source                                                                                                                                                                                                                                                                              |
| :------------------- | :-------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `design-doc-mermaid` | Mermaid diagrams for design documents, from text or source code | [SpillwaveSolutions/design-doc-mermaid](https://github.com/SpillwaveSolutions/design-doc-mermaid), `main` at `e13f987306d5cd7a34f541927a3228343dd90e45`. The upstream README states an MIT license. The local copy omits the upstream examples, README and high-contrast changelog. |
| `mdx-blog-writer`    | Drafting and formatting MDX publications                        | Local skill, adapted from an `mdx-blog-writer.skill` bundle                                                                                                                                                                                                                         |

Journal articles are written in the `albertoduran-journal` repo, not under `src/thejournal/` here.

## Updating a Skill

1. Keep it in `.agents/skills/<skill-folder>/` with a `SKILL.md`.
2. Record the source repository and commit in this file.
3. Use `python3` in examples.
