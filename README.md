# 광주 성지 시세 (광주 휴대폰 성지 오늘 시세 비교)

광주 지역 휴대폰 매장 6곳이 공개 채널(당근 소식·카카오톡 채널)에 올린 시세를 한곳에 모아
통신사·가입유형(번호이동/기기변경)·기종별로 비교하는 정적 웹사이트입니다.
GitHub Pages(무료)로 배포되며, 별도 서버나 빌드 과정 없이 동작합니다.

> 각 매장의 공개 당근·카카오톡 채널 공지 기준 참고용이며, 재고·조건 변동이 있을 수 있으니
> 방문 전 해당 매장 채널에서 반드시 재확인하세요.

## 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 페이지 뼈대 (헤더·탭·시세/매장 조건 영역) |
| `styles.css` | 모바일 퍼스트 화이트/슬레이트 톤 스타일 |
| `app.js` | `data.json`을 읽어 필터·최저가 배지·매장 조건 카드 렌더링 |
| `data.json` | 날짜·매장·통신사·기종별 시세와 조건 데이터 (매일 갱신 대상) |

## data.json 구조

```jsonc
{
  "site": {
    "updatedAt": "2026-12-16",   // 오늘 기준일. 이 날짜와 baseDate가 같은 매장만 '최저가' 배지 대상
    "disclaimer": "...",          // 상·하단 안내 문구
    "priceGuide": "..."           // 가격 표기 안내
  },
  "carriers": [{ "id": "SKT", "name": "SKT", "color": "#e11d48" }, ...],
  "devices": [{ "id": "s26", "brand": "삼성", "name": "갤럭시 S26", "short": "S26" }, ...],
  "stores": [
    {
      "id": "dundun",
      "name": "든든통신",
      "area": "광산구 월곡동",
      "baseDate": "2026-12-16",  // 매장 공지 기준일 (12/14 등 이전 날짜면 UI에 배지 표시)
      "source": "카카오채널 공지",
      "url": "https://pf.kakao.com/_RWkAX",
      "urlLabel": "카카오채널에서 확인",
      "commonCondition": null,    // 모든 통신사 공통 조건 메모(없으면 null)
      "conditions": { "SKT": "...", "KT": "...", "LGU": "..." }, // 통신사별 조건(없으면 null)
      "prices": {
        "SKT": {
          "s26": { "transfer": -16, "change": -2 },          // 번호이동 / 기기변경 (단위: 만원)
          "s26p": { "status": "소진" },                        // 소진/미공개
          "ip18pm": { "transfer": 155, "change": 144, "flags": { "change": "선약" } }
        }
      }
    }
  ]
}
```

- 가격은 **만원 단위 숫자**이며 음수(-)는 기기값 0원에 현금을 받는 수준을 뜻합니다.
- 특정 가입유형만 선택약정 기준이면 `flags`에 `"선약"`을 표기합니다.
- 통신사 id는 `SKT`, `KT`, `LGU`(표시명 `LG U+`)를 사용합니다.

## 매일 데이터 갱신 방법

1. `data.json`의 `site.updatedAt`을 오늘 날짜로 바꿉니다.
2. 각 매장 `prices`·`conditions`·`baseDate`를 새 공지 내용으로 고칩니다.
3. 커밋 후 `main` 브랜치에 푸시하면 GitHub Pages에 자동 반영됩니다.

## 배포

- GitHub Pages, `main` 브랜치 루트(`/`) 배포.
- 저장소: <https://github.com/a01023368080-afk/gwangju-phone-price>
