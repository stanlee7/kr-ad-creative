# kr-ad-creative

한국어 메타(인스타, 페이스북) 광고 소재를 **JSON 한 파일**로 뽑는 도구입니다. 단일 이미지, 캐러셀, 접촉 시트를 1080x1350 PNG로 만듭니다. node와 크롬만 있으면 되고, 설치할 패키지가 없습니다.

문구, 가격, 배경 그림은 JSON에만 있고 코드와 분리되어 있습니다. 상품이 바뀌어도 JSON만 바꾸면 됩니다. 예시는 **지어낸 가상 상품**입니다.

## 쓰는 법

```bash
node kr-ad.mjs examples/sample.json -o out     # 그림 7장 + sheet.png
node kr-ad.mjs examples/sample.json --lint     # 그리지 않고 글자 검사와 정책 점검만
```

크롬 위치는 자동으로 찾고(맥, 리눅스, 윈도우 기본 경로), 못 찾으면 `CHROME=/경로/chrome`을 줍니다. 종료 코드는 0이 통과, 1이 오류나 넘침입니다.

## 소재 JSON

```json
{
  "brand": { "accent": "#39ff14", "bg": "#0b1020", "text": "#ffffff", "font": "선택", "fontUrl": "선택" },
  "price": { "label": "7일 노트", "old": "18,000원", "now": "9,900원", "note": "12/31까지" },
  "backgrounds": { "pain": "bg/paper.svg" },
  "singles":   [ { "id": "S1", "bg": "pain", "kicker": "작은 줄", "title": ["제목 1줄", "제목 2줄"], "sub": "설명 {강조}" } ],
  "carousels": [ { "id": "C1", "slides": [ { "bg": "pain", "title": ["..."], "price": true } ] } ]
}
```

- **제목**은 배열로 줄을 직접 나눕니다(3줄 이내).
- **강조색**은 글 안에 `{강조할 말}`로 표시하고, 한 장에 한 군데만 됩니다. 가격 줄은 강조색을 쓰지 않습니다.
- **배경**은 그림 파일(PNG, JPG, SVG), 또는 색과 그라데이션(`#123456`, `linear-gradient(...)`)입니다. 경로는 JSON 파일 기준입니다.
- 가격 줄은 슬라이드에 `"price": true`를 준 장에만 나옵니다. 캐러셀은 `n/N`과 「넘겨 보기 ▶」가 자동으로 붙습니다.
- 글꼴은 기본으로 Pretendard, Noto Sans KR, 맥과 윈도우의 기본 한글 글꼴 순입니다. 웹 글꼴을 쓰려면 `fontUrl`에 CSS 주소를 넣으세요(공개 라이선스 글꼴만 쓰세요).

## 결과

예시 JSON(`examples/sample.json`)으로 뽑은 결과입니다(`examples/out/`).

![접촉 시트](examples/out/sheet.png)

| 단일 | 캐러셀 1/5 | 캐러셀 5/5(가격) |
|---|---|---|
| ![](examples/out/S2_월요일.png) | ![](examples/out/C1_1.png) | ![](examples/out/C1_5.png) |

눈으로 볼 곳:
1. **한글 줄바꿈**: `word-break: keep-all`이라 낱말 중간에서 끊기지 않습니다(「주간보고 / 빈칸 그대로」).
2. **강조색 한 군데**: 장마다 초록은 `{}`로 표시한 한 부분뿐입니다. 두 군데를 쓰면 글자 검사가 오류로 멈춥니다.
3. **넘침 검사**: 긴 제목을 일부러 넣은 `examples/too-long.json`을 돌리면 아래처럼 잡습니다.

```
[넘침] L1_긴제목: 제목이 화면에서 5줄로 꺾임(3줄 이내)     (종료 코드 1)
```

## 검사 두 가지

**글자 검사**(그리기 전, 오류면 멈춤): 제목 3줄 이내, 장당 강조색 1군데, id 중복 없음, 정책 문구 점검.

**넘침 검사**(크롬이 실제로 그린 뒤 측정): 제목이 화면에서 3줄을 넘게 꺾이는가, 어느 블록이든 아래 여백을 넘거나 위 블록과 겹치는가, 가로로 삐져나오는가.

## 메타 광고 정책 점검표

자동 점검은 **보조**입니다(`policy.mjs`의 문구 패턴). 통과해도 정책을 지켰다는 뜻이 아니니, 올리기 전에 사람이 아래를 한 번 보세요. 정책은 바뀔 수 있으므로 [메타 광고 정책](https://transparency.meta.com/ko-kr/policies/ad-standards/)의 최신 내용을 확인하세요(이 표는 2026-11-26 기준 작성자의 정리이며 공식 문서가 아닙니다).

| 점검 | 걸리는 예 | 자동 |
|---|---|---|
| 전후 비교 | 「전후」, 「비포 애프터」, 「5kg 감량」 | 오류 |
| 개인 특성 단정 | 「당신은 빚이 많아서」, 「우울하시죠」(재정, 건강, 외모, 심리 상태를 단정하거나 암시) | 오류 |
| 결과 약속 | 「보장」, 「무조건」, 「100%」, 「월 300만원」, 「수익 인증」 | 오류 |
| 근거 없는 최상급 | 「업계 1위」, 「역대급」 | 주의 |
| 과한 압박 | 「마지막 기회」, 「놓치면 후회」 | 주의 |
| 사람이 볼 것 | 이미지 속 글자 비율, 가격과 마감일이 사실인지, 이미지와 도착 페이지가 같은 약속인지, 실제 후기를 쓸 때 본인 동의와 출처 | 수동 |

가격 줄과 「12/31까지」 같은 사실 표기는 걸리지 않습니다.

## 시험

`npm test` 5개 통과: 예시 검사, 나쁜 문구 5종 포착, 사실 문구 비포착, 오류 시 그리지 않음, 크롬으로 예시 7장 넘침 0과 긴 제목 포착. 크롬이 없으면 마지막 시험은 건너뜁니다. 한 장을 그리는 데 약 2~3초 걸립니다.

## 한계

- 글꼴이 설치되어 있지 않으면 기본 한글 글꼴로 그려지고 모양이 달라집니다. 넘침 검사는 그려진 그대로 재므로 글꼴이 바뀌면 다시 돌리세요.
- 레이아웃은 왼쪽 정렬 한 가지입니다. 사진 배경 위의 글자 가독성은 보장하지 않습니다(밝은 배경은 어둡게 처리한 그림을 쓰세요).

## English (short)

Generates Korean Meta ad creatives (1080x1350 PNG: single images, carousels, a contact sheet) from one JSON file, using only Node and a local Chrome. Korean line breaking (`word-break: keep-all`), a real-render overflow check, and a heuristic Meta-policy lint (before/after, personal-attribute assertions, result promises). The lint is advisory, not a compliance guarantee. Sample data is fictional. MIT license.

## 라이선스

MIT
