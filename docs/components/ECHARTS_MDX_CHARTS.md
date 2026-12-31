# ECharts MDX Charts

Charts render to SVG during `astro build`, so the article stays readable with
JavaScript disabled. Browser interaction is opt-in per chart.

In `.md` and `.mdx` content, use an
[`echart` fence](./MARKDOWN_MDX_CODE_FENCES.md#echarts-fences). It lists the chart
types and their data shapes. Use the component below for an option that needs
build-time functions, or anything else strict JSON cannot express.

The component, the fence compiler and the option builders live in the
`bloomwright-ui` package (`node_modules/bloomwright-ui/src/echarts/` and
`components/render/EChart.astro`). Change them in that repository.

## Usage

```mdx
import EChart from "bloomwright-ui/components/render/EChart.astro";
import { lineChartOption } from "bloomwright-ui/echarts";

<EChart
  title="Quarterly revenue"
  caption="USD, trailing four quarters"
  description="Line chart showing quarterly revenue rising from Q1 to Q4."
  option={lineChartOption({
    x: ["Q1", "Q2", "Q3", "Q4"],
    y: [12.4, 14.2, 16.1, 18.7],
    name: "Revenue",
  })}
/>
```

## Props

| Prop                 | Type                                                 | Default                                 | Purpose                                     |
| :------------------- | :--------------------------------------------------- | :-------------------------------------- | :------------------------------------------ |
| `option`             | `ChartOption`                                        | Required                                | ECharts option rendered at build time       |
| `width`, `height`    | `number`                                             | `760`, `420`                            | SVG size                                    |
| `render`             | `"svg-inline" \| "svg-file"`                         | `"svg-inline"`                          | Static output mode                          |
| `hydrate`            | `"none" \| "load" \| "idle" \| "visible" \| "media"` | `"none"`                                | When to enhance in the browser              |
| `enhance`            | Same as `hydrate`                                    | -                                       | Alias of `hydrate`; use `hydrate`           |
| `media`              | `string`                                             | -                                       | Media query, required for `hydrate="media"` |
| `theme`              | `string \| object`                                   | -                                       | ECharts theme                               |
| `aria`               | `object`                                             | `show: true` plus the description       | ECharts ARIA options                        |
| `title`, `caption`   | `string`                                             | -                                       | Visible figure text                         |
| `description`        | `string`                                             | `title`, then `caption`, then `"Chart"` | Accessible summary                          |
| `class`              | `string`                                             | -                                       | Wrapper class                               |
| `id`                 | `string`                                             | Content hash                            | Chart surface id                            |
| `cacheKey`           | `string`                                             | -                                       | Extra namespace for the `svg-file` hash     |
| `clientOption`       | `ChartOption`                                        | `option`                                | JSON-safe option used only for enhancement  |
| `optionClientPreset` | `"currency" \| "percent" \| "financeOhlc"`           | -                                       | Restores formatter callbacks in the browser |

The build fails when `hydrate` and `enhance` differ. `render="png-file"` and
`hydrate="light"` are not implemented and fail with a message.

## Render modes

- `svg-inline` puts the SVG in the page. It is the right choice for ordinary
  charts.
- `svg-file` emits a hashed, immutable file under `/_app/charts/`. Use it for
  repeated or large charts. `astro dev` inlines the SVG instead.

## Enhancement

| Mode      | Trigger                                        |
| :-------- | :--------------------------------------------- |
| `none`    | Never; no chart JavaScript                     |
| `load`    | On page load                                   |
| `idle`    | `requestIdleCallback`, or a timeout            |
| `visible` | `IntersectionObserver`, 200px before the chart |
| `media`   | `matchMedia(media)` matches                    |

The static SVG stays visible if enhancement fails. Prefer `visible` or `media`
for below-the-fold or desktop-only interaction.

An enhanced option must be JSON-compatible: no functions, symbols, `BigInt`,
`undefined`, circular references or non-finite numbers. When `option` has
functions, pass a clean `clientOption`, and use `optionClientPreset` for the
supported formatters:

| Preset        | Formats                                     |
| :------------ | :------------------------------------------ |
| `currency`    | Y-axis and tooltip values as USD            |
| `percent`     | Values divided by 100, shown as percentages |
| `financeOhlc` | OHLC tooltip rows with two decimals         |

## Option builders

`bloomwright-ui/echarts` exports builders that take data and return an option.
Their arguments are typed in `node_modules/bloomwright-ui/src/echarts/options.ts`.

| Group        | Builders                                                                                                                                                                                                                    |
| :----------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Common       | `lineChartOption`, `barChartOption`, `pieChartOption`, `scatterChartOption`, `histogramChartOption`, `heatmapChartOption`, `correlationHeatmapChartOption`, `treemapChartOption`, `sankeyChartOption`, `boxplotChartOption` |
| Finance      | `candlestickWithVolumeOption`, `ohlcChartOption`, `macdChartOption`, `rsiChartOption`, `bollingerBandsChartOption`, `depthChartOption`, `orderBookChartOption`                                                              |
| Math helpers | `calculateEma`, `calculateMacd`, `calculateRsi`, `calculateBollingerBands`, `calculateHistogramBins`                                                                                                                        |

Raw ECharts option objects also work.

Defaults worth knowing:

- Line charts hide dots above 24 points.
- Histograms use the square root of the value count, rounded up, as the bin count.
- The correlation heatmap scales from -1 to 1.
- MACD uses periods 12, 26 and 9; RSI uses 14 with lines at 70 and 30; Bollinger
  Bands use a period of 20 and 2 deviations.

## Testing

- Rendering, hashing, serialization and the builders are unit-tested in the
  `bloomwright-ui` repository.
- `/fixtures/charts/` exists only when `ALBERTODURAN_TEST_MODE=true`, and
  Playwright uses it.
- `src/thejournal/dummy_gallery.mdx` is the visual gallery of chart types.

## Guardrails

- Use `set:html` only for SVG produced by this build-time renderer.
- Never invent data. A chart states exactly what it measures.
