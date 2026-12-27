# Third-party notices

The original code and documentation in this repository are licensed under the
**MIT + NO CLAUDE License (MITNC-1.0)** — see [`LICENSE`](LICENSE). Portions
that are adapted from third-party MIT-licensed works remain under the MIT
License; their notices and the full MIT text are reproduced below.

## dsh-opencode-go-plus (MIT)

`dsh-token-plan-usage` is an independent plugin. Its visual language (segmented
ring, usage rows, inline theme-token styling, reset-time formatting) and its
usage probe/cache approach are derived from the usage panel added to
`dsh-opencode-go-plus` by kongyuna:

- <https://github.com/yumusb/dsh-opencode-go-plus> — upstream, MIT,
  copyright (c) 2026 dsh-opencode-go-plus contributors.
- <https://github.com/kongyuna/kongyuna-opencode-go-plus> — personal fork with
  the usage ring/panel, MIT.

The implementation in this repository is otherwise original: it registers the
official `shell.overlay` / `plugins.bundle.config` slots, supports multiple
plans, and does not contain the upstream LLM adapter, model catalog, response
repair layer, or account-menu DOM injection.

## DeepSeek Harness — `FishLogo` (MIT)

The DeepSeek whale geometry embedded in `lib/client.js` (`DEEPSEEK_LOGO.path`,
23.16 × 17.04 viewBox) is copied from the `FISH_LOGO_PATH` constant in
`@deepseek-ai/dsh-client-ui-primitives` 0.4.0-rc.1
(`src/client/FishLogo.tsx`; geometry unchanged from 0.3.0-rc.4), part of
[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness):

- Copyright (c) 2026 DeepSeek — MIT License.

It is embedded as SVG path data so the client bundle keeps its no-import
contract. Only the whale mark is reused; no other DSH source code is copied.

## Brand names and marks

DeepSeek, OpenCode, Xiaomi and MiMo are trademarks of their respective owners
and are used only to identify the services whose usage this plugin reads.
The DeepSeek whale mark follows the official DeepSeek geometry shipped in
DeepSeek Harness (MIT, above). The OpenCode square mark is a simplified,
self-drawn service identifier taken from the V4 design prototype; it is not an
official OpenCode asset, and no Xiaomi or MiMo logo is bundled.

## MIT License

The following notice applies to the third-party portions identified above:

```text
MIT License

Copyright (c) 2026 dsh-opencode-go-plus contributors
Copyright (c) 2026 DeepSeek

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
