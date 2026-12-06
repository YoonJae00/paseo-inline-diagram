# inline-diagram

Paseo 채팅에서 에이전트가 쓴 ` ```diagram-html ` 코드 블록을 **그 자리에서** HTML/SVG 그림으로 보여주는 Paseo 플러그인입니다.
그림 앞뒤의 설명·질문·코드는 평소처럼 마크다운 채팅으로 이어집니다. 데스크톱·웹은 HTML 그대로, iOS·Android는 데몬이 렌더링한 PNG로 보여줍니다.

![다크 테마 예시](docs/img/chat-dark.png)

## 왜 만들었나

Paseo에서 소크라테스 튜터 스킬로 시험 공부를 하면서 `merge`의 짝짓기나 `how` 비교표 같은 내용을 그림으로 보고 싶었습니다.
처음에는 레지스트리 플러그인 `afeding/media-preview`(`show_media` 도구)를 썼는데 두 가지가 불편했습니다.

- HTML 파일이 카드로 붙고, 턴이 끝나면 카드가 **답변 맨 아래로** 다시 붙습니다.
- 그래서 그림을 보기 좋게 하려면 설명까지 전부 HTML 파일 안에 넣어야 했고, 채팅 흐름이 끊겼습니다.

원한 것은 **"도식만 그림으로, 나머지는 자연스러운 채팅으로"**였습니다. 이 플러그인은 그렇게 동작합니다.

## 답변이 써지는 동안

에이전트 답변은 한 글자씩 스트리밍됩니다. ` ```diagram-html ` 블록이 아직 닫히지 않은 동안에는 그 자리에 **"그림 그리는 중…"**이 보이고, 닫히는 순간 그림으로 바뀝니다. 그 뒤 문장은 그림 아래에 이어서 써집니다. 반쯤 쓴 HTML이 깨진 채로 보이는 일은 없습니다.

![스트리밍 중 "그림 그리는 중…" → 그림 → 이어지는 글](docs/img/streaming.gif)

## 전후 비교

같은 답변이 플러그인이 없을 때와 있을 때 어떻게 보이는지 비교한 화면입니다.

![플러그인 없음 vs inline-diagram](docs/img/before-after.png)

- 왼쪽: 플러그인이 없으면 HTML 원문이 코드 블록으로 그대로 보입니다.
- 오른쪽: 같은 자리에서 그림으로 바뀌고, 앞뒤 문장은 그대로입니다.

## 테마 대응

그림은 Paseo 테마 색을 CSS 변수로 받아서 그립니다. 테마를 바꾸면 그림 색도 같이 바뀝니다.

| 다크 | 라이트 |
|---|---|
| ![dark](docs/img/chat-dark.png) | ![light](docs/img/chat-light.png) |

## 모바일 (iOS / Android)

모바일 앱은 React Native라서 HTML을 직접 그릴 수 없습니다. 그래서 모바일에서는 **데몬이 같은 HTML을 헤드리스 Chromium으로 PNG로 렌더링해서** 이미지로 보냅니다. 색은 폰의 현재 테마 색을, 너비는 채팅 칸의 실제 너비를 그대로 씁니다.

실제 iPhone의 Paseo 앱 화면입니다(2026-12-06, Paseo 0.18.2).

| 채팅 안 그림 | 탭해서 크게 보기 |
|---|---|
| ![iPhone 채팅 화면](docs/img/phone-inline.png) | ![iPhone 확대 화면](docs/img/phone-zoom.png) |

- 첫 번째 그림은 채팅 칸에 맞는 크기라서 그대로 보입니다.
- 두 번째 그림은 너비가 720px로 고정된 표라서 칸 너비에 맞춰 줄어들고, 아래에 "탭하면 크게 볼 수 있어요"가 표시됩니다. 탭하면 원래 크기로 열리고 옆으로 스크롤할 수 있습니다.

- 그림을 탭하면 크게 볼 수 있습니다. 확대 화면에서는 가로·세로로 스크롤할 수 있고, iOS에서는 핀치 줌도 됩니다.
- 내용이 채팅 칸보다 넓으면(넓은 표, 고정 너비 SVG) 전체를 줄여서 보여 주고, "탭하면 크게 볼 수 있어요"를 표시합니다.
- 같은 그림·테마·너비 조합은 데몬 메모리(최대 200개)와 앱 쿼리 캐시에 저장되므로 다시 그리지 않습니다.

## 동작 방식

```
에이전트 답변 (assistant_message)
 ├─ 일반 마크다운           → Paseo Markdown 렌더러 (그대로)
 ├─ ```diagram-html 블록    → sandbox iframe 그림 (높이 자동)
 └─ 일반 마크다운           → Paseo Markdown 렌더러 (그대로)
```

| 구성 | 파일 | 역할 |
|---|---|---|
| 타임라인 트랜스포머 | `index.client.tsx`, `shared/diagram.ts` | `assistant_message`를 ` ```diagram-html ` 블록 기준으로 텍스트/그림 조각으로 나눕니다. 블록이 없는 답변은 건드리지 않습니다. 스트리밍 중 아직 닫히지 않은 블록은 "그림 그리는 중…"으로 표시합니다. |
| 렌더러 | `client/renderers.tsx` | 텍스트 조각은 Paseo `Markdown`으로, 그림 조각은 `DiagramFrame`으로 그립니다. |
| 그림 프레임 | `client/web.ts` | `sandbox="allow-scripts"` iframe(opaque origin)에 HTML을 넣고, 내용 높이를 `postMessage`로 받아 iframe 높이를 맞춥니다. 표 기본 테두리와 폰트, 테마 CSS 변수를 주입합니다. |
| PNG 렌더러 (모바일) | `server/render.ts`, `client/native-image.tsx` | `diagram.render` RPC를 받으면 데몬이 Chromium을 `--remote-debugging-pipe`로 띄워 Chrome DevTools Protocol로 직접 조종합니다(npm 의존성 없음). 페이지 하나를 재사용해 한 번에 하나씩 그리고, 내용 크기를 재서 2배 해상도 PNG로 캡처합니다. 외부 네트워크 요청은 모두 막습니다. 5분 동안 요청이 없으면 Chromium을 끕니다. |
| 시스템 프롬프트 | `index.server.ts`, `server/prompt.ts` | `agent.open.before` 훅이 모든 에이전트에게 블록 사용 규칙을 붙입니다. 그림이 필요할 때만 쓰고, 답 전체를 한 블록에 넣지 말라는 내용입니다. |

## 에이전트가 쓰는 형식

````markdown
결과 행은 화살표 하나가 한 행이 돼요.

```diagram-html
<div style="display:flex;gap:24px;align-items:center">
  <table><tr><th>id</th><th>name</th></tr><tr><td>1</td><td>철수</td></tr></table>
  <div style="color:var(--accent);font-size:20px">→</div>
  <table><tr><th>id</th><th>score</th></tr><tr><td style="background:var(--surface2)">1</td><td>90</td></tr></table>
</div>
```

화살표가 3개니까 inner 결과도 3행이에요.
````

블록 안의 규칙은 다음과 같습니다.

- `<html>`, `<head>`, `<body>` 없이 HTML 조각만 씁니다. 인라인 `<style>`과 `<svg>`를 쓸 수 있습니다.
- 너비는 채팅 칸(최대 약 800px)이고, 높이는 내용에 맞춰 자동으로 늘어납니다(최대 4000px).
- 외부 리소스(CDN, 웹폰트, 원격 이미지)는 쓰지 않습니다.
- 색은 아래 테마 변수로만 지정합니다.

| 변수 | Paseo 테마 색 | 용도 |
|---|---|---|
| `--fg` | `foreground` | 본문 글자 |
| `--muted` | `foregroundMuted` | 보조 글자, 라벨 |
| `--bg` | `surface0` | 배경 |
| `--surface` | `surface1` | 표 헤더, 칸 채우기 |
| `--surface2` | `surface2` | 강조 칸 |
| `--border` | `border` | 선, 테두리 |
| `--accent` / `--accent-fg` | `accent` / `accentForeground` | 화살표, 강조 |
| `--ok` / `--warn` / `--bad` | `statusSuccess` / `statusWarning` / `statusDanger` | ✓ / 주의 / ✗ |

## 설치

Paseo 데몬에서 플러그인이 켜져 있어야 합니다(`~/.paseo/config.json`의 `pluginsEnabled: true`).

```bash
git clone https://github.com/YoonJae00/paseo-inline-diagram ~/paseo-plugins/inline-diagram
cd ~/paseo-plugins/inline-diagram
npm install
npm run typecheck
paseo plugin install "$PWD" --id inline-diagram
paseo plugin ls   # inline-diagram 이 running 인지 확인
```

설치한 뒤에는 **Paseo 앱을 새로고침**해야 클라이언트 코드가 반영됩니다. 시스템 프롬프트는 에이전트가 다음 프롬프트를 받을 때부터 적용됩니다.

소스를 고친 뒤에는 다음을 실행합니다.

```bash
npm run typecheck && paseo plugin reload inline-diagram
```

## 서버 부하

모바일 그림은 데몬 머신에서 Chromium으로 그리므로, 그만큼 데몬 머신의 자원을 씁니다. dev 서버(4코어, 7GB RAM)에서 잰 값입니다.

| 항목 | 값 |
|---|---|
| Chromium 첫 실행 + 첫 그림 | 약 0.2~0.3초 |
| 그 뒤 그림 하나 | 약 0.05~0.1초 (20개 연속 1.7초) |
| 켜져 있는 동안 메모리 | 약 180MB (프로세스 7개 PSS 합계, `chrome-headless-shell` 기준) |
| 쉬는 동안 | 0 — 마지막 요청 후 5분이 지나면 Chromium을 끕니다 |
| 같은 그림 다시 보기 | 0 — 데몬 메모리 캐시와 앱 쿼리 캐시에서 바로 나옵니다 |

- Chromium은 **폰이 그림을 요청할 때만** 켜집니다. 데스크톱·웹 사용자만 있으면 켜지지 않습니다.
- 한 번에 하나씩만 그리므로(직렬 큐) 동시에 여러 요청이 와도 CPU를 한꺼번에 쓰지 않습니다.
- 가벼운 `chrome-headless-shell`이 있으면 그것을 먼저 씁니다(`npx playwright install chromium-headless-shell`).

## 제한과 주의점

- 모바일 그림은 **데몬 머신에 Chrome/Chromium이 있어야** 그려집니다. 다음 순서로 찾습니다: 환경변수 `INLINE_DIAGRAM_CHROME` → `~/.cache/ms-playwright`의 chromium-headless-shell / chromium → macOS Chrome·Chromium 앱 → `/usr/bin/google-chrome`, `chromium`, `/snap/bin/chromium`. 하나도 없으면 그림 자리에 오류 문구가 나옵니다. 처음 그릴 때 Chromium이 켜지는 데 약 0.3초가 걸리고, 그 뒤로는 그림 하나에 약 0.05~0.1초가 걸립니다.
- 모바일 그림은 정지 이미지입니다. 블록 안의 `<script>`나 hover 같은 상호작용은 데스크톱·웹에서만 동작합니다.
- 사용 규칙은 **모든 에이전트**의 시스템 프롬프트에 붙습니다(백그라운드 에이전트와 기록 조회는 제외). 그림이 필요할 때만 쓰도록 적었지만, 코딩 작업 세션에도 같은 규칙이 들어갑니다.
- 블록 HTML은 sandbox iframe에서 실행되므로 Paseo 화면이나 저장소에 접근할 수 없습니다.
- 채팅 검색(Ctrl/Cmd+F)은 그림 안의 글자를 찾지 못합니다.
- 렌더러 `kind` 이름에는 소문자와 하이픈만 쓰는 것이 안전합니다. 처음에 `inline-diagram.text`처럼 점을 넣었더니 앱이 `Invalid timeline renderer kind`로 거부했습니다. 이 검증은 앱 쪽에서 일어나서 SDK 타입체크로는 잡히지 않습니다.

## README 스크린샷 다시 만들기

`docs/demo/`의 HTML을 헤드리스 Chromium으로 캡처한 것입니다. 실제 Paseo 화면이 아니라, 같은 HTML을 Paseo와 비슷한 다크/라이트 색으로 그린 데모입니다. `mobile.html` 안의 그림은 실제 서버 렌더러(`server/render.ts`)가 360px 너비로 만든 PNG입니다.

```bash
cd docs
for spec in "chat-dark 820 800" "chat-light 820 800" "before-after 1160 350" "mobile 430 370"; do
  set -- $spec
  chromium --headless --no-sandbox --hide-scrollbars --force-device-scale-factor=2 \
    --window-size=$2,$3 --screenshot=$PWD/img/$1.png file://$PWD/demo/$1.html
done
```

스트리밍 GIF(`docs/img/streaming.gif`)는 `docs/demo/streaming.html`을 단계별로 캡처해서 만듭니다.

```bash
cd docs/demo && mkdir -p /tmp/frames
CHROME=/path/to/chrome npx -p playwright-core node capture-streaming.cjs /tmp/frames
ffmpeg -y -framerate 8 -i /tmp/frames/f%03d.png \
  -vf "tpad=stop_mode=clone:stop_duration=2.5,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=none" \
  -loop 0 ../img/streaming.gif
```

## 요구 사항

- Paseo `>= 0.18.2` (데몬과 앱 모두)
- 모바일 그림용: 데몬 머신의 Chrome 또는 Chromium (예: `npx playwright install chromium-headless-shell`)
- `@getpaseo/plugin` 0.18.2
