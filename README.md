# inline-diagram

Paseo 채팅에서 에이전트가 쓴 ` ```diagram-html ` 코드 블록을 **그 자리에서** HTML/SVG 그림으로 보여주는 Paseo 플러그인입니다.
그림 앞뒤의 설명·질문·코드는 평소처럼 마크다운 채팅으로 이어집니다.

![다크 테마 예시](docs/img/chat-dark.png)

## 왜 만들었나

Paseo에서 소크라테스 튜터 스킬로 시험 공부를 하면서 `merge`의 짝짓기나 `how` 비교표 같은 내용을 그림으로 보고 싶었습니다.
처음에는 레지스트리 플러그인 `afeding/media-preview`(`show_media` 도구)를 썼는데 두 가지가 불편했습니다.

- HTML 파일이 카드로 붙고, 턴이 끝나면 카드가 **답변 맨 아래로** 다시 붙습니다.
- 그래서 그림을 보기 좋게 하려면 설명까지 전부 HTML 파일 안에 넣어야 했고, 채팅 흐름이 끊겼습니다.

원한 것은 **"도식만 그림으로, 나머지는 자연스러운 채팅으로"**였습니다. 이 플러그인은 그렇게 동작합니다.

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

## 제한과 주의점

- **데스크톱·웹 앱 전용**입니다. iOS/Android 앱에서는 그림 대신 "(그림은 데스크톱·웹 앱에서 보입니다)"라는 안내가 나옵니다. 모바일 화면은 아직 직접 확인하지 않았습니다.
- 사용 규칙은 **모든 에이전트**의 시스템 프롬프트에 붙습니다(백그라운드 에이전트와 기록 조회는 제외). 그림이 필요할 때만 쓰도록 적었지만, 코딩 작업 세션에도 같은 규칙이 들어갑니다.
- 블록 HTML은 sandbox iframe에서 실행되므로 Paseo 화면이나 저장소에 접근할 수 없습니다.
- 채팅 검색(Ctrl/Cmd+F)은 그림 안의 글자를 찾지 못합니다.
- 렌더러 `kind` 이름에는 소문자와 하이픈만 쓰는 것이 안전합니다. 처음에 `inline-diagram.text`처럼 점을 넣었더니 앱이 `Invalid timeline renderer kind`로 거부했습니다. 이 검증은 앱 쪽에서 일어나서 SDK 타입체크로는 잡히지 않습니다.

## README 스크린샷 다시 만들기

`docs/demo/`의 HTML을 헤드리스 Chromium으로 캡처한 것입니다. 실제 Paseo 화면이 아니라, 같은 HTML을 Paseo와 비슷한 다크/라이트 색으로 그린 데모입니다.

```bash
cd docs
for spec in "chat-dark 820 800" "chat-light 820 800" "before-after 1160 350"; do
  set -- $spec
  chromium --headless --no-sandbox --hide-scrollbars --force-device-scale-factor=2 \
    --window-size=$2,$3 --screenshot=$PWD/img/$1.png file://$PWD/demo/$1.html
done
```

## 요구 사항

- Paseo `>= 0.18.2` (데몬과 앱 모두)
- `@getpaseo/plugin` 0.18.2
