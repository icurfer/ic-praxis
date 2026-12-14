# ic-praxis

> 🌐 **English ([README.md](README.md)) is the canonical, always-latest version.**
> 이 한글 문서는 편의를 위한 번역이며 영문판보다 뒤처질 수 있습니다. 내용이 다를 경우 **영문판이 정본**입니다.
> [English](README.md) · **한국어**

---

**AI 코딩 에이전트를 위한 프락시스(praxis).** 성찰이 곧 실천이 된다 — 모든 회고(retro)가 pre-commit 게이트로 바뀌어, 같은 실수가 두 번 배포되지 않고 프로젝트가 스스로 배워 나간다.

대부분의 "AI 규칙" 세팅은 좋은 의도로 가득한 `CLAUDE.md` 한 장이지만 한 달이면 낡아버린다(stale). `ic-praxis`은 그 나머지 반쪽이다: *적어둔* 규칙이 커밋 시점에 *기계적으로 강제*된다. 무언가 깨지면 게이트를 하나 추가하고 — 그 규칙은 다시 풀리지 않는다.

> 이름의 뜻: *프락시스(praxis)* 는 성찰이 실천으로 바뀌는 것 — 교훈을 얻으면, 그것을 강제한다. 이 도구는 프로젝트의 규칙에 대해 그 순환을 자동화해, 팀(과 에이전트)이 문제를 반복이 아니라 한 번에 해결하도록 키운다.

---

## 왜 만들었나

실제 플랫폼을 운영하며 뽑아낸 것이다: 하나의 허브 레포가 웹 프론트엔드 1개와 백엔드 서비스 약 17개(각자 배포 파이프라인 보유)를 총괄하는 구조. 이 규모에서는 같은 종류의 실수가 반복됐다:

- **조용한 미배포.** 코드는 바꿨는데 CI가 감시하는 트리거 파일을 bump 안 해서 — 파이프라인이 안 돌고 수정이 운영에 반영되지 않았다. 다시 깨질 때까지 아무도 몰랐다.
- **증발하는 규칙.** 어렵게 얻은 교훈("항상 X 하기")이 `CLAUDE.md`나 누군가의 머릿속에만 있다가 3주 뒤 잊혀지고 — 똑같은 사고가 재발했다.

규칙을 적어두는 것만으로는 부족했다. **문서는 나쁜 커밋을 막지 못한다. 좋은 커밋이 어떤 모습인지 설명할 뿐이다.** 해결책은 한 수였다: 기계가 검증할 수 있는 규칙은 전부 커밋 시점에 강제한다. version bump를 깜빡했다? 이유와 함께 커밋이 차단된다. 시크릿을 붙여넣었다? 차단.

그게 프락시스다 — 사고 하나마다 프로젝트가 스스로에게 강제하는 규칙이 되어, 같은 교훈을 다시 배우지 않는다. 이 레포는 그 순환을 패키징해서 어떤 프로젝트든 명령 한 번으로 도입할 수 있게 한다.

---

## 무엇을 얻나

어떤 레포에든 넣을 수 있는 5축 스캐폴드:

| 축 | 파일 | 하는 일 |
|---|---|---|
| **1. 헌법(Constitution)** | `CLAUDE.md` + `AGENTS.md` | 에이전트가 매 세션 읽는 규칙: 작업 순서, 위임 책임, 강한 "하지 말 것"(각각 *왜*를 명시). 공유 규칙 블록 하나가 두 파일에 미러링되고 **drift가 게이트로 차단**된다 — Claude Code와 Codex가 같은 법을 읽는다. |
| **2. 4단 문서 체계** | `docs/` | 변경이 코드가 되기 전에 spec → scope → backlog → done 흐름으로 문서화된다. |
| **3. praxis 게이트** ⭐ | `scripts/check-conventions.sh` + `.githooks/pre-commit` + `.github/workflows/praxis-gate.yml` | 기계로 검증 가능한 규칙 위반 커밋을 차단: 배포 트리거 미bump, 잘못된 version 파일 형식, 시크릿/금지 패턴. **기본은 로컬 검사** — 훅 활성화 후 커밋할 때 실행한다. CI 워크플로는 `--ci`를 지정한 경우에만 설치하며, push나 PR 이후 저장소 호스팅 서비스에서 같은 검사를 실행한다. |
| **4. 공유 메모리** | `.claude/memory/` | 파일 1개=사실 1개로 인덱싱된 **팀 지식**. `MEMORY.md` 색인을 통해 **필요할 때 읽는다**. git으로 버전 관리돼 컨텍스트가 초기화돼도 교훈이 살아남고 PR로 공유된다. 개인 메모는 제외(`user-*.md` · `*.local.md` 는 git-ignore). 범용 스타터 규칙 몇 개 포함. |
| **5. 검증 스킬** | `.claude/skills/verify-app/` + `.agents/skills/verify-app/` | 일회성 스크립트 대신 재사용 가능한 end-to-end 검증(절차는 스킬에, 실행 스크립트는 `scripts/` 에). Claude Code와 Codex가 하나의 정본 절차로 이어지는 각자의 네이티브 진입점을 가진다. |

핵심은 축 3이 축 1로 이어지는 고리다: **검증 가능한 규칙을 낳은 회고는, 잊을 수 없는 게이트가 된다.**

이 다섯은 **코어**로 항상 적용된다. 형태에 종속된 관심사(모노레포, 여러 세션 병렬,
k8s 배포)는 맞는 곳에서만 켜는 [옵트인 모듈](#선택-적용--모듈)이라, 단순한 레포는 단순하게
유지된다.

### 어떤 에이전트와 함께 쓰나?

규칙은 praxis가 소유하고, 에이전트는 진입점만 제공한다. 강제 계층(git 훅)은
구조적으로 에이전트 중립이다 — *무엇이* 스테이징했든 커밋 시점에 발동한다.
헌법은 마커로 구획된 공유 규칙 블록 하나를 담은 두 개의 네이티브 진입점으로
배포되며, **두 블록이 어긋나면 Gate E가 커밋을 차단**한다 — Claude Code와
Codex를 오가며 써도 규칙이 갈라지지 않는다.

| 레이어 | Claude Code | Codex (`AGENTS.md` 리더) |
|---|---|---|
| 헌법 | `CLAUDE.md` — 네이티브 | `AGENTS.md` — 네이티브, `CLAUDE.md`와 **drift 게이트** |
| 커밋 게이트 + `docs/` 흐름 | portable (에이전트 무관) | portable |
| 메모리 `.claude/memory/` | 매 세션 자동 로드 | 필요 시 읽기 — `AGENTS.md`가 `MEMORY.md` 인덱스로 라우팅 |
| 스킬 | `.claude/skills/` — 네이티브 | `.agents/skills/` — 같은 정본 절차로 이어지는 네이티브 thin adapter |
| 훅 / 서브에이전트 (다중 세션 모듈 선택 시) | `.claude/settings.json`, `.claude/agents/worker.md` | `.codex/hooks.json`, `.codex/agents/praxis_worker.toml` |

에이전트를 하나만 쓴다면 안 쓰는 진입점을 지우면 된다 — 게이트는 두 파일이
모두 있을 때만 동기화를 검사한다.

AI 커밋은 식별 가능하게 유지된다: `AGENTS.md`에 `Co-Authored-By` trailer 규칙이
실려 있어 Codex 커밋도 Claude Code의 자동 trailer처럼 GitHub에서 AI 관여로
표시된다. 팀 정책이 다른가? `/praxis-init`이 물어보고 원치 않으면 제거한다.

---

## 아키텍처

5개 축은 세 가지 일로 나뉜다 — 규칙을 *쓰고*, *강제하고*, 교훈을 *간직한다* — 그리고 서로를 먹여 루프를 이룬다:

```mermaid
flowchart TB
    subgraph WRITE["✍️ 규칙을 쓴다"]
        A1["① 헌법<br/>CLAUDE.md + AGENTS.md<br/>(공유 블록 하나, drift 게이트)"]
        A2["② docs/<br/>4단 흐름"]
    end
    subgraph ENFORCE["🔒 커밋 시점에 강제한다"]
        A3["③ pre-commit 게이트<br/>check-conventions.sh<br/>(어떤 에이전트든 — 사람이든 발동)"]
    end
    subgraph RETAIN["🧠 교훈을 간직한다"]
        A4["④ 공유 메모리<br/>.claude/memory/ (일반 마크다운)"]
        A5["⑤ verify-app 스킬"]
    end

    CC(["🤖 Claude Code"]) -. "CLAUDE.md를 읽음" .-> A1
    CX(["🤖 Codex"]) -. "AGENTS.md를 읽음" .-> A1
    A1 -- "검증 가능한 규칙은<br/>게이트가 된다" --> A3
    A2 -- "검증 가능한 규칙은<br/>게이트가 된다" --> A3
    A3 == "차단된 커밋이<br/>새 규칙을 가르친다" ==> A1
    A4 -. "이후 작업에 반영" .-> A1
    A5 -. "변경이 실제 동작함을 증명" .-> A3
```

굵은 화살표가 핵심이다: 강제(enforce)가 다시 규칙으로 **되돌아 흐른다.** 차단된 커밋은 마찰이 아니라, 당신이 막 어기려던 규칙을 시스템이 가르쳐주는 순간이다.

### 커밋 시점에 일어나는 일

```mermaid
flowchart LR
    C["git commit"] --> H[".githooks/pre-commit"]
    H --> S["check-conventions.sh"]
    S --> G1{"배포 코드 변경됐는데<br/>version 미bump?"}
    S --> G2{"version 파일<br/>형식 오류?"}
    S --> G3{"시크릿 / 금지<br/>패턴 존재?"}
    S --> G4{"CLAUDE.md ↔ AGENTS.md<br/>규칙 drift?"}
    G1 -- 예 --> X["🚫 커밋 차단<br/>+ 이유 출력"]
    G2 -- 예 --> X
    G3 -- 예 --> X
    G4 -- 예 --> X
    G1 & G2 & G3 & G4 -- 모두 통과 --> OK["✅ 커밋 진행"]
    X -. "고치거나 --no-verify<br/>로 우회" .-> C
```

---

## 설치

> **그냥 돌리기보다, AI 에이전트와 *함께* 도입하는 것이 최선이다.** 설치 스크립트는
> 범용 파일을 복사할 뿐이고, 가치는 그것을 *당신의* 레포에 맞추는 데서 나온다 — 게이트를
> 실제 배포 경로에 튜닝하고, 프로젝트 형태가 필요로 하는 [모듈](#선택-적용--모듈)만 켜는
> 것(모노레포? 여러 세션 병렬? k8s 배포?). 이건 판단이 필요한 대화이고, `/praxis-init`이
> 바로 그 대화를 당신과 나누도록 만들어졌다. 설치만 하고 손 떼면 절반만 맞는 범용
> 스캐폴드가 남는데 — 그게 바로 이 도구가 없애려는 "낡아버리는 규칙" 문제다.
> **에이전트가 당신과 함께 도입하게 하라.**

> 설치 스크립트 자체는 **스캐폴드 파일만 당신의 레포에 복사**한다. 자신은 temp
> 디렉토리에 내려받고 끝나면 지운다 — ic-praxis의 레포/`.git`/`templates/`는
> 당신의 프로젝트에 남지 않는다. 기존 파일은 절대 덮어쓰지 않는다(덮어쓰려면 `--force`).

**A. AI 에이전트와 함께 도입 (권장)**

에이전트(Claude Code 또는 Codex)에게 이 레포를 가리키며 이렇게 말한다:

> "https://github.com/icurfer/ic-praxis 의 curl 원라이너로 이 프로젝트에 ic-praxis
> 스캐폴드를 구성해줘 (레포를 프로젝트 안에 clone하지 말고), 그다음 /praxis-init를 돌려."

그다음 Claude Code 안에서:

```
/praxis-init  <프로젝트를 한 줄로 설명>
```

Codex를 쓰는가? 스캐폴드가 레포 네이티브 스킬을 설치한다:

```
$praxis-init  <프로젝트를 한 줄로 설명>
```

`.agents/skills/praxis-init/`의 thin adapter가 Claude Code와 같은 정본 절차를
따르므로, `CLAUDE.md`와 `AGENTS.md`가 하나의 공유 규칙 블록에서 채워지고
게이트가 둘의 동기화를 유지한다.

`/praxis-init`은 레포를 분석해 `CLAUDE.md`와 게이트의 모든 `{{placeholder}}`를 채우고,
**프로젝트 형태를 감지해 어떤 모듈을 켤지 당신과 확인**하고, 게이트를 실제 배포 경로에
맞게 튜닝한 뒤 — **일부러 잘못된 커밋을 만들어 차단되는 것을 보여줌으로써 동작을 증명한다.**

> ⚠️ **ic-praxis를 프로젝트 *안에* `git clone`해서 거기서 실행하지 말 것** — 프로젝트에
> `ic-praxis/` 폴더(자체 `.git` 포함)가 남아 오염된다. 로컬 사본을 두고 싶으면 프로젝트
> **바깥**에 clone한 뒤 `/path/to/ic-praxis/install.sh /path/to/your/project` 로 실행한다.

**CI는 기본으로 꺼져 있습니다.** 설치 시 praxis CI 워크플로를 생성하지 않으며,
`--force`를 사용해도 동일합니다. 내 컴퓨터에서 하는 커밋 검사는 CI 없이 사용할 수 있습니다.
나중에 필요하면 에이전트에게 “praxis CI 켜줘”라고 요청하거나, `--force` 없이
`--ci` 옵션으로 설치 스크립트를 다시 실행하세요. 기존 워크플로는 보존하므로,
이미 설정된 CI가 재설치로 꺼지지는 않습니다.

**B. 원시 설치 스크립트 (스크립트/CI용)**

```bash
curl -fsSL https://raw.githubusercontent.com/icurfer/ic-praxis/main/install.sh | bash
# curl 없으면 →  wget -qO- https://raw.githubusercontent.com/icurfer/ic-praxis/main/install.sh | bash
#
# 플래그: --multi-session (허브 + 병렬 세션)  --no-version (영역별 version 레포)
#         --no-docs (이미 문서 체계 있음)       --force (덮어쓰기)
#         --ci (CI 검사 선택 활성화; 기본은 꺼짐)
# 파이프로 플래그를 넘길 때는 `bash -s --` 가 필요하다:
#   curl -fsSL .../install.sh | bash -s -- --multi-session
```

**Linux · macOS · Windows(Git Bash) 모두에서 동작한다.** 스크립트는 macOS 기본
bash 3.2에서도 돈다(`declare -A`/`mapfile` 미사용). 함께 배포되는 `.gitattributes`가
`*.sh`/훅/`version`을 LF로 고정해 CRLF 체크아웃이 게이트를 깨지 못하게 한다.
Windows에서는 모든 명령을 **Git Bash**에서 실행할 것.

설치 스크립트는 **대상 저장소 안에만** 쓴다 — 개인 `~/.claude/` 는 절대 건드리지
않는다. 저장소에 이미 `.gitignore` · `.gitattributes` 가 있으면 파일을 건너뛰지 않고
빠진 줄만 덧붙이므로, 개인 파일 차단 패턴(`settings.local.json` · `user-*.md` ·
`*.local.md`)이 항상 들어간다.

그다음 게이트를 활성화한다:

```bash
bash scripts/install-hooks.sh        # 커밋 게이트 활성화 (clone 마다)
```

원시 설치 스크립트를 돌린 뒤에도 `/praxis-init`은 꼭 실행하라 — 에이전트가 이 프로젝트에
맞게 튜닝하기 전까지 스캐폴드는 범용인 채로 남는다.

걷어내는 절차: [`docs/uninstall.md`](docs/uninstall.md).

---

## 회고 루프 (무엇이 다른가)

```mermaid
flowchart LR
    I["💥 사고<br/>무언가 깨짐"] --> W["헌법 / docs 에<br/>규칙으로 적기"]
    W --> Q{"기계로<br/>검증 가능한가?"}
    Q -- 예 --> G["check-conventions.sh 에<br/>게이트 추가"]
    Q -- 아니오 --> R["적어둔 규칙으로 남음<br/>(에이전트가 준수)"]
    G --> P["🔒 커밋 시점에 차단<br/>— 뒤로 못 풀림"]
    P -. "다음 사고가<br/>규칙을 하나 더 만든다" .-> I
```

사람의 기억에 의존하는 규칙은 언젠가 다시 깨진다. 이 체계는 사고 하나마다 가능한 많은 규칙을 게이트로 옮긴다.

---

## 새 규칙을 어디에 넣나 (라우팅)

회고는 규칙을 낳는다 — 하지만 그것을 *어느 레이어*에 두느냐가 도움이 될지, 아니면
매 세션에 세금만 물릴지를 가른다. ic-praxis는 새 컨벤션을 알맞은 자리로 보낸다:

```mermaid
flowchart TD
    N["새 컨벤션 / 교훈"] --> Q1{"커밋 시점에<br/>검증 가능한가?"}
    Q1 -- 예 --> GATE["🔒 git pre-commit 게이트<br/>scripts/check-conventions.sh"]
    Q1 -- 아니오 --> Q2{"에이전트의 툴 사용 중에<br/>발동해야 하나? 차단/수정/반응"}
    Q2 -- 예 --> HOOK["🪝 에이전트 훅<br/>Claude Code와 Codex<br/>선택형 푸시 전 알림"]
    Q2 -- 아니오 --> Q3{"반복되는 다단계<br/>절차인가?"}
    Q3 -- 예 --> SKILL["🧩 스킬<br/>.claude/skills/ + .agents/skills/"]
    Q3 -- 아니오 --> Q4{"관련될 때 떠올릴<br/>지속적 사실인가?"}
    Q4 -- 예 --> MEM["🧠 메모리<br/>.claude/memory/"]
    Q4 -- 아니오 --> RULE["📜 상시 규칙<br/>헌법 공유 블록<br/>(CLAUDE.md + AGENTS.md)"]
```

**의미 계층을 먼저** 고른다(게이트 / 훅 / 스킬 / 메모리 / 상시 규칙); 그 규칙이
놓이는 에이전트-네이티브 파일은 해당 계층의 adapter일 뿐이다.

| 자리 | 발동 시점 | 여기에 넣는 것 |
|---|---|---|
| **git 게이트** `check-conventions.sh` | 매 `git commit` — 어떤 에이전트든, 사람이든 | 기계로 검증되는 필수(version bump·시크릿·파일 형식·헌법 drift) |
| **에이전트 훅** — `.claude/settings.json` 또는 `.codex/hooks.json` | 지정한 도구 호출 시 | 에이전트 작업 중 검사나 알림 실행 |
| **스킬** — Claude Code는 `.claude/skills/`, Codex는 `.agents/skills/` thin adapter | 매칭되는 작업, 필요 시 | 하나의 정본 workflow를 쓰는 반복 절차(init·review·verify) |
| **메모리** `.claude/memory/` *(Claude Code는 자동 로드; Codex는 `AGENTS.md`가 인덱스로 라우팅)* | 관련성으로 소환 | 지속적 프로젝트 사실·피드백 |
| **헌법 규칙** — `CLAUDE.md` + `AGENTS.md`의 `praxis:shared` 블록 | 매 세션 상시 로드 | 에이전트가 항상 지켜야 할 판단 컨벤션 |

원칙: **더 기계적이고 더 자주 발동해야 할수록 더 단단한 레이어**(게이트 → 훅 → 스킬
→ 메모리 → 상시 규칙). 좁은 규칙을 상시 로드 레이어에 넣으면 무관한 모든 세션에
조용히 세금을 물린다. `/praxis-init`이 셋업 때 각 규칙의 자리를 잡아 주고,
`/praxis-review`가 프로젝트가 자라며 배치를 다시 점검한다.

---

## 게이트 커스터마이징

`scripts/check-conventions.sh` 상단의 설정 블록을 연다:

- `AREA_CODE_RE` / `AREA_VFILE` — 병렬 배열: 각 배포 단위마다 *반드시* 배포돼야 하는
  코드 경로 → 함께 bump돼야 하는 배포 트리거 파일. 단일 배포 레포는 영역 1개, 모노레포는
  단위마다 하나씩.
- `FORBIDDEN_PATTERNS` + `key: value` 시크릿 게이트 — 시크릿, 디버그 흔적, 금지 API.
  따옴표 값(`foo = "..."`, YAML/Helm `foo: "..."`)은 모든 파일에서, **따옴표 없는 값**
  (`foo: hunter2...`, `FOO=...`)은 설정형 파일(`.env`/`.yaml`/`.ini`/… — 필요하면
  `BARE_VALUE_FILES_RE`를 넓힐 것)에서 검사한다. placeholder 허용목록(`CHANGE_ME`,
  `{{...}}` 등)은 **추출된 값에만** 적용되므로, 같은 줄의 주석이 진짜 시크릿을
  면제시키지 못한다. 키 목록은 `password`/`token`/`api_key`/`secretKey` 에 더해
  `jwtSecret` · `clientSecret` 까지 잡는다 — 프로젝트가 다른 단어를 쓰면 여기에 추가한다.
- `SECRET_ALLOWLIST` *(선택)* — 정책적으로 평문이어야 하는 값(데모 관리자 비밀번호,
  픽스처 토큰)을 위한 **좁은 예외**. 한 줄에 하나씩 `'파일경로정규식|줄정규식'` 으로
  적고, 줄 정규식에 **실제 값을 그대로** 넣는다 → 값이 바뀌면 게이트가 다시 걸려
  누군가 재승인해야 한다. 게이트를 끄거나 `--no-verify` 하는 대신 쓰는 장치이며,
  리터럴 AWS 키·개인키(`FORBIDDEN_PATTERNS`)에는 예외를 적용할 수 없다.
- `DEPLOY_MANIFESTS` *(선택)* — version bump를 Helm/k8s/compose 매니페스트의 이미지 태그와
  동기화 → bump만 올라가고 옛 이미지가 배포되는 것을 막는다.

회고에서 검증 가능한 규칙이 나올 때마다 게이트를 추가한다. 그게 규율의 전부다.

## 선택 적용 — 모듈

ic-praxis는 한 레포의 형태에서 출발했지만, 모든 프로젝트가 그 형태는 아니다. 코어(헌법 +
게이트 + 문서 + 메모리 + 검증)는 항상 적용된다. 형태에 종속된 것은 전부 **옵트인 모듈**이다
— `/praxis-init`이 레포를 감지해 각각을 당신과 확인하거나, 설치 플래그로 명시한다:

| 모듈 | 켜는 때 | 추가되는 것 | 활성화 |
|---|---|---|---|
| **monorepo** | 배포 단위 >1 | 영역별 `AREA_CODE_RE`/`AREA_VFILE`, 루트 `version` 없음 | `/praxis-init` 감지 · `--no-version` |
| **multi-session** | 병렬 세션을 쓰는 프로젝트 | Claude Code와 Codex의 범위 지정 작업자 및 푸시 전 알림 | `install.sh --multi-session` · `/praxis-init` 질문 |
| **deploy-manifest** | k8s / Helm / compose | `DEPLOY_MANIFESTS` 동기 게이트(version ↔ 이미지 태그) | `/praxis-init` 감지 |

**multi-session** 모듈이 존재하는 이유: 5축은 *단일* 세션을 잘 규율하지만, 하나의 작업
트리를 공유하는 독립 세션들은 서로의 허브 편집을 조용히 덮어쓴다(git이 충돌을 못 본다).
작업자마다 별도 Git worktree와 수정 경로를 지정한다. 메인 세션이 공유 파일, 변경 통합,
푸시를 맡는다.

Codex에서는 프로젝트의 `praxis_worker`를 지정해 맡길 worktree와 경로를 전달한다.
푸시 전 알림을 쓰려면 Node.js 18 이상이 PATH에 있어야 하고, 신뢰된 프로젝트에서
`/hooks`로 새 훅을 검토해야 한다. 재설치는 기존 파일을 보존한다.
`.codex/hooks.json`이 이미 있으면 기존 설정과 새 훅을 검토해 병합한다.
[Codex 서브에이전트](https://learn.chatgpt.com/docs/agent-configuration/subagents) · [Codex 훅](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

## 공용 저장소인가? 두 가지를 먼저 정한다

혼자 쓰는 저장소와 팀 저장소는 기본값이 달라야 한다. ic-praxis 는 **공용**을 전제한다 —
설치되는 모든 것은 저장소 안에 있고, 개인 `~/.claude/` 는 건드리지 않는다. 경계 두 개를
분명히 해 두는 게 좋다.

**1. `.claude/memory/` 는 팀 지식이지 개인 노트가 아니다.** 코드처럼 커밋되고 리뷰되며,
**필요할 때 읽는다** — 헌장이 "주제에 닿으면 `MEMORY.md` 색인을 열어라"고 지시한다.
개인 메모는 `.claude/memory/user-*.md` 또는 `*.local.md` 에 두며, 배포되는 `.gitignore`
가 둘 다 무시한다. (v0.5.3 까지는 자동 로드를 얻으려고 `setup-claude-memory.sh` 가 저장소를
개인 메모리 경로에 symlink 했다. 공용 저장소에서는 개인 메모가 팀 작업트리로 새고,
인코딩된 경로가 "어느 디렉터리에서 세션을 열었는지"에 따라 달라졌다. v0.6.0 에서 제거했고,
`scripts/unlink-claude-memory.sh` 가 링크를 풀고 백업을 되돌린다.)

**2. 커밋된 `.claude/` 는 팀원 전원에게 적용된다.** 저장소의 `.claude/` 는 각자의
`~/.claude/` 보다 우선한다 — 여기 커밋된 `settings.json` 키가 개인 설정을 이기고, 여기
정의된 hook 은 팀원 세션에서도 함께 실행되며, 같은 이름의 커맨드·스킬은 개인 것을 가린다.
팀이 합의한 규칙이라면 좋은 일이지만, 그 말은 `.claude/settings.json` 을 커밋하는 것
(**multi-session** 모듈이 하는 일)이 **모두의 환경을 바꾸는 결정**이라는 뜻이다. 팀 결정으로
다루고, `/praxis-init` 은 그 모듈을 켜기 전에 묻는다.

## 다른 룰셋과 함께 쓰기

ic-praxis가 규율하는 것은 **프로세스** — 변경이 커밋되기 전에 무엇을 갖춰야 하는가다.
널리 쓰이는 룰셋 상당수는 **코드**를 규율한다(미니멀리즘 사다리, 스타일 가이드, 리뷰 휴리스틱).
둘은 직교하고 함께 쓰기 좋다. 실제로 부딪히는 지점은 헌법 파일 하나뿐이다. 분리하는 방법
세 가지, 좋은 순서대로:

1. **플러그인으로 설치한다.** 대부분의 룰셋은 Claude Code / Codex용 플러그인을 제공한다.
   플러그인은 에이전트 자체 레이어에 살고 레포를 건드리지 않으므로 부딪힐 것이 없다.
   파일 복사 안내는 보통 플러그인 체계가 없는 에이전트를 위한 폴백이다 — 먼저 손대지 말 것.
2. **전역 헌법에 둔다.** `AGENTS.md`를 읽는 에이전트는 전역 파일도 읽는다(Codex는
   `~/.codex/AGENTS.md`). *모든* 프로젝트에 적용하고 싶은 코드 레벨 룰셋이라면 애초에 거기가
   제자리이고, 프로젝트의 `AGENTS.md`는 그대로 남는다.
3. **마커 아래에 덧붙인다.** 꼭 이 레포에 넣어야 한다면 **`<!-- praxis:shared:end -->` 뒤에**
   별도 섹션으로 추가한다. 그 아래는 자유 영역이다 — 배포되는 `AGENTS.md`도 자기 섹션들을
   거기에 두고 있다. 덮어쓰지 말고 덧붙일 것.

**하지 말아야 할 것은 `CLAUDE.md`나 `AGENTS.md`를 다른 프로젝트의 파일로 통째로 바꾸는
것이다** — 헌법이 조용히 사라진다. Gate E가 이것을 잡는다: 한쪽 진입점만 `praxis:shared`
블록을 갖고 있거나 두 블록이 어긋나면 이유를 출력하며 커밋을 막는다.

## 게이트가 하지 *않는* 것

게이트는 **규율 누락**(잊은 version bump, 붙여넣은 시크릿, 깨진 파일 형식)을 막지,
**논리 버그**를 막지 않는다. 실제 316커밋 도입 사례에서 측정하니, 게이트는 version bump
누락과 시크릿 유출은 잡았을 것이고 — `fix:` 커밋 57건 중 0건을 잡았다. 기대치를 그렇게
맞춰라: 가치는 반복되는 "뒷수습" 커밋 제거와 조용한 미배포 차단이지, 버그 잡기가 아니다.

## 스타터 규칙 — 맞는 것만 남기고 나머지는 지운다

`.claude/memory/` 에는 **범용** 작업 규칙 몇 개가 들어 있고, 각각
`(STARTER RULE — keep it or delete it.)` 로 표기돼 있다:

- `feedback_diagnose_before_assume` — 추정 전에 실제 probe 로 재현
- `feedback_no_quick_fix` — 진단 → 계획 → 구현; 진단을 건너뛰는 우회 금지
- `feedback_verify_before_done` — 완료 선언 전 end-to-end 로 동작 확인
- `feedback_push_is_one_cycle` — 코드 + 문서/작업내역 함께 push; 배포 묶기

이건 **법이 아니라 출발점이다.** 팀에 맞는 것만 남기고 나머지는 지운 뒤,
`.claude/memory/MEMORY.md` 의 해당 줄도 함께 정리한다. 진짜 가치는 *당신의* 사고가
가르쳐 준 규칙에서 나온다 — 그런 규칙을 그때그때 추가하라. (첫 셋업 때
`/praxis-init` 이 취사선택을 도와준다.)

## 함께 자라고 — 선별된 채로 유지된다

이 체계는 **자라도록** 설계됐다: 사고 하나마다 규칙·게이트·메모리가 하나씩 쌓인다.
그 복리가 핵심이지만, 선별 없는 성장은 노이즈(stale 규칙·죽은 게이트·어긋난 인덱스)가
된다. 그래서 두 힘이 균형을 이룬다 — **성장**(성찰 → 새 규칙)과 **선별**(더 이상
제 몫을 못 하는 것 가지치기):

```mermaid
flowchart TB
    A["도입<br/>작은 스캐폴드 — 스크립트 몇 개 + 스타터 규칙"] --> B{"사고 또는 교훈?"}
    B -- "매번" --> C["성찰 → 규칙으로 인코딩<br/>+ 검증 가능하면 게이트"]
    C --> D["📈 성장(GROW)<br/>규칙·게이트·메모리가 쌓임"]
    D --> E["매 커밋에 강제<br/>— 팀이 그것을 반복하지 않음"]
    E --> B
    D -. "주기적으로" .-> F["🧹 선별(CURATE) — /praxis-review<br/>stale 규칙·죽은 게이트 가지치기"]
    F --> G["가볍고 신호 높게 유지<br/>사고가 번 것만 살아남음"]
    G -. 되먹임 .-> D
```

**선별** 반쪽을 담당하는 두 명령:

```bash
bash scripts/praxis-review.sh   # 구조적 sprawl: 고아/dangling 메모리, 성장 통계
```
```
/praxis-review                  # + 판단: stale 규칙·죽은 게이트 가지치기 (제안 후 확인)
```

결과는 **작게 시작해, 당신의 사고가 번 것만 자라고, 스스로 선별되는** 체계다 —
첫날부터 남의 메가 프레임워크를 통째로 짊어지는 것과 정반대다.

## 개인용 / 프로젝트 공통용 적용

도입할 때 **개인용인지, 프로젝트 공통 도구로 공유할 것인지**를 묻습니다.
AI에게 “적절히 적용해줘”처럼 판단을 맡기면 **개인용을 기본으로 선택하고 안내**합니다.
이미 명시한 선택은 우선하며, 개발용·인프라용 구분과는 별개의 설정입니다.

| 범위 | 하네스와 개발 기록 | 공개 사용 가이드·변경 이력 |
|---|---|---|
| 개인용(기본) | `harness/`, `docs/requirements/`, `spec/`, `scope/`, `deferred/`, `done/`, `adr/`을 로컬에 유지 | 커밋 가능 |
| 프로젝트 공통용(명시적 선택) | 검토한 도구·문서를 커밋 가능 | 커밋 가능 |

```bash
bash install.sh /path/to/project          # 기본 개인용, 기존 선택은 보존
bash install.sh --shared /path/to/project # 명시적 공통용 선택
# 설치된 프로젝트에서 사용자와 공유 범위를 검토한 뒤:
bash scripts/configure-sharing.sh personal
bash scripts/configure-sharing.sh shared
```

개인용 제외 규칙은 `.git/info/exclude`에 넣어 팀의 `.gitignore`에 불필요한 규칙을
추가하지 않습니다. 아직 Git 저장소가 아니거나 Git 메타데이터가 외부에 있는 worktree는
관리 구간을 둔 `.gitignore`로 대신 보호합니다. `git init` 후 스크립트를 다시 실행하면
로컬 제외 파일로 옮깁니다. 기존 제외 규칙은 보존하며 선택은 `harness/config/sharing`에 저장합니다.

로컬 커밋 검사는 강제 추가를 포함한 개인용 파일과 실행 기록의 스테이징을 차단합니다.
공통용 파일은 공유 선언 파일도 함께 스테이징해야 합니다. 이미 추적 중인 파일은 목록을
안내하며 자동 추적 해제나 이력 삭제를 하지 않습니다. 단순 “push” 요청은 개인 기록의
공개 승인이 아닙니다. 실제 내용을 검토한 뒤 공통용으로 전환하고, 일부 결과만 공개한다면
별도 공개 요약으로 내보냅니다. 훅은 우회 가능하며 사람의 승인을 증명하지는 않습니다.
기존 커스텀 훅에는 `scripts/check-sharing.sh`를 연결해야 합니다. CI 기본 비활성은 유지합니다.

에이전트 규약·공유 메모리·기타 스크립트는 기존 공개 정책을 유지합니다. 이 설정은
저장소 전체를 비공개로 만드는 기능이 아닙니다. ic-praxis 자체의 `templates/`는 계속
배포 원본으로 버전 관리합니다.

## 사용자 승인 기반 설계 결정 기록(ADR)

ADR은 **무엇을 왜 결정했는지** 남기는 문서입니다. “이 설계를 ADR로 제안해줘”라고
요청하거나 Codex의 `$praxis-adr`, Claude Code의 `/praxis-adr`를 사용하세요.
AI가 대안·권장안·영향을 설명하고 구체적인 초안을 채택할지 사용자에게 묻습니다.
일상적인 수정마다 ADR이 필요한 것은 아닙니다. 개발·인프라 공통 기능이며,
하네스 종류를 선택하기 전에도 외부 태스크 서비스 없이 사용할 수 있습니다.

```bash
node harness/bin/praxis.mjs adr propose storage-choice --title "저장소 선택"
# docs/adr/storage-choice.md의 Context, Decision, Alternatives, Consequences 작성
node harness/bin/praxis.mjs adr check storage-choice
# 이 내용을 사용자에게 보여주고 출력된 SHA256을 보관합니다.
# 명시적으로 승인받은 뒤 민감정보 없는 승인 근거를 작성하고 실행합니다.
node harness/bin/praxis.mjs adr accept storage-choice --by "사용자" --evidence docs/adr/evidence/storage-choice.md --reviewed-hash <sha256>
node harness/bin/praxis.mjs adr check storage-choice
node harness/bin/praxis.mjs adr list
```

첫 제안 시 `docs/adr/`에 결정 본문 Markdown과 상태·승인 메타데이터 JSON이 생기며,
승인 기록 시 `evidence/`에 근거를 남깁니다. 초안은 명시적 승인 전까지 **proposed**이며,
초안 검사 통과는 필수 항목 작성 확인입니다. 승인 시 검토한 본문과 근거의 SHA256을
기록하고 이후 내용이 바뀌면 검사에 실패합니다. 승인된 이력은 보존하고, 결정을
바꿀 때는 이전 ADR을 참조하는 새 ADR을 작성합니다. CLI는 승인 기록의 일관성을
검사하며 실제 사용자 신원이나 동의의 진위를 인증하지 않습니다. AI가 실제 승인을
받아야 하며 무응답을 승인으로 처리하지 않습니다.

개인용에서는 승인 근거를 포함한 `docs/adr/`을 로컬에 유지하고 강제 추가 커밋도
검사합니다. 공개하려면 기존 공통용 전환 절차에서 명시적으로 선택해야 합니다.
ADR 승인 자체가 구현·배포·서버 조작을 허가하지는 않습니다. CI는 계속 기본 꺼짐입니다.
[ADR 처리 절차](templates/.claude/commands/praxis-adr.md)를 참고하세요.

## 하네스 종류 선택

에이전트에게 “하네스 적용해줘”라고 요청하면 `/praxis-init`(Codex: `$praxis-init`)에서
먼저 **개발용 / 인프라용**을 선택합니다. 이미 명시한 선택은 그대로 사용합니다.
새 설치의 `harness/config/profile.json`은 미선택 상태이며, 선택 없이 개발 작업을
자동으로 시작하지 않습니다.

| 종류 | 현재 동작 | 안내 |
|---|---|---|
| `development` — 개발용 | 기존 작업 생성·조건 검사·검증·상태 조회. 검사 설정은 `config/project.json` | `harness/profiles/development/README.md` |
| `infrastructure` — 인프라용 | 외부 태스크와 연결한 기록·근거 검사·상태 대조. 설정은 `config/infrastructure.json`. 서버 실행 없음 | `harness/profiles/infrastructure/README.md` |

운영용 초안은 기존 운영 규약을 보존하고, 사용자가 지정한 태스크 관리처를 사용합니다.
최신 전체 조회 결과와 대조해 작업 문서 누락·중복 연결·담당/상태 불일치·완료 근거
부족을 찾습니다. 조사·계획·실제 변경은 각각 다른 완료 근거가 필요합니다.
실시간 조회, 외부 태스크 변경, 서버 명령은 실행하지 않습니다.
[설계와 다음 세션 범위](docs/architecture/infrastructure-harness.md),
[운영용 안내](templates/harness/profiles/infrastructure/README.md)를 참고하세요.
두 종류 모두 CI는 기본으로 꺼져 있습니다. 설치 후 직접 선택하는 명령은 다음과 같습니다.

```bash
node harness/bin/praxis.mjs profile select development
# 또는: node harness/bin/praxis.mjs profile select infrastructure
node harness/bin/praxis.mjs profile status
```

일반 재설치는 선택·검사 설정·로컬 기록을 보존합니다. 유형 구분 이전 버전에서
업데이트하면 한 번 유형을 선택합니다. 이미 선택한 유형의 변경은 기록과 설정의
이전 계획을 검토한 후 진행해야 하며, `--force`를 유형 변경 용도로 사용하지 않습니다.
설치 스크립트 자체는 파일을 복사하고 선택을 에이전트/CLI에 맡기므로, 파이프로 실행할
때 터미널 입력을 요구하지 않습니다.

운영용은 태스크 조회·변경 절차를 설정하고 민감정보를 제외한 조회 결과를 갱신한 뒤
`task list`, `task init <id> --registry-id <기존-ID> --kind investigation|plan|change`,
`task validate <id>`, `task reconcile`을 사용합니다. 작업 기록과 근거는
`harness/operations/`, 임시 조회 결과는 `.state/`에 둡니다. 개인용/공통용 공개 범위는
별도로 선택합니다. 일반 재설치는 기존 파일을 보존하므로 실행기·절차·새 관리처
설정을 검토해 직접 병합해야 새 기능을 사용할 수 있습니다. 검사 통과는 기록 정합성이며
실제 운영 정상이나 적용 승인이 아닙니다.

## 기본 작업 하네스

설치하면 `harness/`가 기본 생성됩니다. 작업 생성, 시작 조건 검사, 프로젝트 검증,
상태 조회를 실행하는 로컬 도구입니다. **CI는 기본으로 꺼져 있습니다.** 하네스는
Node.js 18+와 Git이 필요하며 npm 패키지 설치는 필요 없습니다. Node가 없어도 기존
Bash 커밋 검사는 사용할 수 있습니다.

에이전트에게 **“이 작업 시작해줘”**, **“변경 사항 검증해줘”**, **“현재 상태 알려줘”**라고
요청하면 됩니다. Claude Code에서는 `/praxis-task`, Codex에서는 `$praxis-task`로도
호출합니다. `/praxis-init`에서 개발용을 선택한 뒤 에이전트가 실제 테스트·빌드 명령을
`harness/config/project.json`에 설정합니다. 검사 명령이 없으면 검증을 통과시키지 않습니다.

```bash
node harness/bin/praxis.mjs profile select development
node harness/bin/praxis.mjs task init fix-login --title "로그인 수정" --size small
node harness/bin/praxis.mjs task check fix-login
node harness/bin/praxis.mjs task validate fix-login
node harness/bin/praxis.mjs task status fix-login
```

기본 변경 크기는 `big`이며, 큰 변경에는 `--plan`으로 내용이 있는 계획 문서를 지정해야
합니다. 검증은 기존 staged 커밋 게이트와 프로젝트 검사 명령을 실행합니다. 결과는 Git이
무시하는 `harness/.state/`에 로컬로 기록하며, HEAD·스테이징 상태·추적 파일 또는 무시되지
않은 파일이 바뀌면 이전 통과 결과는 재검증 대상으로 표시합니다. 계획 내용의 타당성,
무시된 빌드 산출물과 외부 환경은 별도 판단이 필요합니다. 자동으로 stage·commit·push·배포하거나
CI를 켜지 않습니다. 설정·제약·테스트는 [하네스 안내](templates/harness/README.md)를 참고하세요.

## 라이선스

Apache-2.0


### 하네스 검증 보완 (0.8.1)

검증 증거가 없거나 실패·재검증 상태이면 종료 코드 1을 반환합니다.
스테이징된 의미적 버전은 HEAD보다 증가해야 합니다. 첫 push CI는 빈 기준
커밋을 사용합니다. 시간 초과·중단 시 POSIX에서는 실행한 프로세스 그룹을,
Windows에서는 직접 실행한 프로세스를 종료합니다. CI는 선택 설치입니다.


### 배포물 경계와 검사 입력 (0.8.2)

`node scripts/check-portability.mjs templates`로 배포물을 검사합니다.
외부 JSON 정책의 deny 목록으로 소비자별 금칙어를 추가할 수 있습니다.
소비자 정책은 스캐폴드에 넣지 않습니다. 루트 커밋 게이트는 staged 배포물을
검사합니다. 패턴 검사는 사람의 검토를 보완하며 모든 업무 종속성을 판별하지는 않습니다.
실행형 커밋 검사 앞에 `bash scripts/check-index-clean.sh <pathspec>...`를
호출하면 미스테이징·미추적 입력을 차단합니다. 파일은 수정하지 않습니다.
Git이 무시하는 의존성은 범위 밖이며 lockfile로 설치합니다.
