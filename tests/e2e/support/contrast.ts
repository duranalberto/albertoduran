/** WCAG contrast audit that runs inside the page. */
import type { Page } from "@playwright/test";

export interface ContrastFailure {
  text: string;
  ratio: number;
  needed: number;
}

/**
 * Returns up to 40 text elements below AA contrast, optionally limited to the
 * subtrees matching `scope`. Colours are resolved by painting them on a 1x1
 * canvas, which converts oklch/oklab/color-mix and alpha-blends the layers.
 * Opens every collapsed section on the page first.
 */
export async function contrastFailures(
  page: Page,
  scope = "body",
): Promise<ContrastFailure[]> {
  return page.evaluate((selector) => {
    // Text inside a closed section has no box, so it would be skipped.
    document.querySelectorAll<HTMLDetailsElement>("main details").forEach(
      (section) => {
        section.open = true;
      },
    );

    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    const cache = new Map<string, number[]>();

    type Layer = [color: string, alpha: number];

    const paint = (layers: Layer[]) => {
      const key = JSON.stringify(layers);
      let rgb = cache.get(key);

      if (!rgb) {
        context.globalAlpha = 1;
        context.fillStyle = "#fff";
        context.fillRect(0, 0, 1, 1);

        for (const [color, alpha] of layers) {
          context.globalAlpha = alpha;
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
        }

        rgb = Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
        cache.set(key, rgb);
      }

      return rgb;
    };

    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((channel) => {
        const value = channel / 255;
        return value <= 0.04045
          ? value / 12.92
          : ((value + 0.055) / 1.055) ** 2.4;
      });

      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };

    const isOpaque = (color: string) => {
      context.globalAlpha = 1;
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = "transparent";
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return context.getImageData(0, 0, 1, 1).data[3] === 255;
    };

    // daisyUI always declares a noise layer and sizes it to 0% when unused.
    const hasBackgroundImage = (style: CSSStyleDeclaration) => {
      const sizes = style.backgroundSize.split(/,\s*/);

      return style.backgroundImage
        .split(/,\s*(?=none|url\(|[a-z-]+gradient\()/)
        .some(
          (image, index) =>
            image !== "none" && sizes[index % sizes.length] !== "0%",
        );
    };

    const isVisuallyHidden = (element: Element) => {
      for (
        let node: Element | null = element;
        node;
        node = node.parentElement
      ) {
        const style = getComputedStyle(node);

        if (
          style.clipPath === "inset(50%)" ||
          /^rect\((0px|1px)/.test(style.clip)
        ) {
          return true;
        }

        const box = node.getBoundingClientRect();

        if (
          style.overflow !== "visible" &&
          style.display !== "contents" &&
          (box.width <= 1 || box.height <= 1)
        ) {
          return true;
        }
      }

      return false;
    };

    const sitsOnMedia = (element: Element, box: DOMRect) => {
      for (
        let node: Element | null = element;
        node;
        node = node.parentElement
      ) {
        const style = getComputedStyle(node);

        if (hasBackgroundImage(style)) return true;
        if (isOpaque(style.backgroundColor)) return false;

        const covered = Array.from(node.querySelectorAll("img, video")).some(
          (media) => {
            const rect = media.getBoundingClientRect();

            return (
              media.checkVisibility({
                checkOpacity: true,
                checkVisibilityCSS: true,
              }) &&
              rect.left < box.right &&
              rect.right > box.left &&
              rect.top < box.bottom &&
              rect.bottom > box.top
            );
          },
        );

        if (covered) return true;
      }

      return false;
    };

    const roots = Array.from(document.querySelectorAll(selector));
    const elements = new Set(
      roots.flatMap((root) => [root, ...root.querySelectorAll("*")]),
    );
    const failures = new Map<
      string,
      { text: string; ratio: number; needed: number }
    >();

    for (const element of elements) {
      const textNodes = Array.from(element.childNodes).filter(
        (node) =>
          node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== "",
      );

      if (
        textNodes.length === 0 ||
        element.closest(
          'svg, script, style, [aria-hidden="true"], .ui-panel, ' +
            ':disabled, [aria-disabled="true"], dialog:not([open])',
        ) ||
        element.closest("details:not([open]) > :not(summary)") ||
        !element.checkVisibility({
          checkOpacity: true,
          checkVisibilityCSS: true,
        }) ||
        isVisuallyHidden(element)
      ) {
        continue;
      }

      const range = document.createRange();
      range.selectNodeContents(textNodes[0]!);
      const box = range.getBoundingClientRect();

      if (box.width === 0 || box.height === 0 || sitsOnMedia(element, box)) {
        continue;
      }

      const chain: CSSStyleDeclaration[] = [];

      for (
        let node: Element | null = element;
        node;
        node = node.parentElement
      ) {
        chain.unshift(getComputedStyle(node));
      }

      let opacity = 1;
      const layers: Layer[] = chain.map((style) => {
        opacity *= Number(style.opacity);
        return [style.backgroundColor, opacity];
      });
      const style = chain.at(-1)!;
      const background = luminance(paint(layers));
      const foreground = luminance(paint([...layers, [style.color, opacity]]));
      const ratio =
        (Math.max(background, foreground) + 0.05) /
        (Math.min(background, foreground) + 0.05);
      const size = Number.parseFloat(style.fontSize);
      const large =
        size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      const needed = large ? 3 : 4.5;

      if (ratio < needed) {
        const failure = {
          text: textNodes
            .map((node) => node.textContent)
            .join(" ")
            .trim()
            .replace(/\s+/g, " ")
            .slice(0, 40),
          ratio: Math.round(ratio * 100) / 100,
          needed,
        };

        failures.set(`${failure.text}|${failure.ratio}`, failure);
      }
    }

    return Array.from(failures.values()).slice(0, 40);
  }, scope);
}
