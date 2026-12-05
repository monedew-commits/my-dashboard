# 진희의 대시보드

스킵금지템, 셀럽고수, 유튜브 쇼핑 쇼츠 수업을 화면을 나눠 보는 개인 대시보드입니다.

공개 주소: https://monedew-commits.github.io/my-dashboard/

상단 탭이 세 구역입니다.

- **스킵금지템 채널** — 상품 리뷰·유튜브 쇼핑 쇼츠. 실데이터, 성과 표, 업로드 시각, 파이프라인, 쇼핑 상품, 벤치마크, 아이디어, 목표.
- **셀럽고수** — 같은 모듈을 댓글·구독·맞대결 기획에 맞춰 둔 탭. 쇼핑 상품 칸은 없습니다.
- **쇼츠 교육 운영** — 유튜브 쇼핑 쇼츠 1기(월요일 8시~10시, 동탄 실리콘앨리 B동 1529호, 35만 원)와 이후 2개월 톡·줌.

채널을 더 넣으려면 `data/youtube/channels.json`의 `channels` 배열에 항목을 복사해 `slug`, `tabLabel`, `channelId`, `theme`, `features`를 고칩니다. 다음 배포부터 탭이 생깁니다.

## 무엇이 실데이터인가

| 내용 | 출처 |
|---|---|
| 제목, 썸네일, 게시 시각, 조회수, RSS 별점, 쇼츠 여부 | 공개 RSS `feeds/videos.xml` 와 쇼츠 주소. 키 없음 |
| 구독자, 채널 총 조회수, 영상 수, 좋아요, 댓글, 길이, 댓글률, 구독 증감 | `YOUTUBE_API_KEY`가 있을 때만 |
| 하루 스냅샷 | 배포마다 한국 날짜 한 줄. 같은 날이면 그 날만 갱신 |
| 파이프라인, 상품, 아이디어, 수강생, 준비물, 공지 | 브라우저 localStorage. 상단 백업 JSON |

공개 RSS는 채널당 최근 약 15개만 줍니다. 7일·28일 업로드 수는 그 피드 기준입니다.

`(예시)`는 가짜입니다. **예시 지우기**는 그 항목만 지우고 수업 일정·직접 입력은 남깁니다. 수강생 정보와 계좌번호는 코드에 넣지 않습니다. 예시 연락처는 `010-0000`입니다.

## 셀럽고수 채널 ID

2026-12-05에 유튜브에서 `셀럽고수`를 검색했고 `https://www.youtube.com/@셀럽고수` 도 열어 봤습니다. 같은 이름의 채널은 없었고 그 주소는 404였습니다. 셀럽쿡(`@셀럽쿡`), 셀럽갓수다, 셀럽장, 셀럽뿅감독은 다른 채널이라 연결하지 않았습니다.

맞히는 채널을 알면 `data/youtube/channels.json`의 `celeb` 항목에 다음처럼 넣고 커밋합니다.

```json
"channelId": "UCxxxxxxxxxxxxxxxxxxxxxx",
"handle": "@핸들",
"url": "https://www.youtube.com/@핸들",
"verified": true
```

채널 ID는 채널 페이지 주소의 `UC…` 또는 페이지 소스의 `externalId`입니다.

## YouTube Data API 키

1. [Google Cloud Console](https://console.cloud.google.com/)에서 프로젝트를 만들고 **YouTube Data API v3**를 켭니다.
2. 사용자 인증 정보에서 API 키를 만듭니다. 가능하면 YouTube Data API v3만 허용합니다.
3. 이 저장소 **Settings → Secrets and variables → Actions → New repository secret**. 이름은 정확히 `YOUTUBE_API_KEY`.
4. Actions에서 **유튜브 데이터 + 페이지 배포**를 **Run workflow**로 다시 실행합니다.

키는 워크플로 환경변수로만 읽고, JSON이나 코드에 저장하지 않습니다. 키가 없으면 RSS만으로 동작하고 화면에 안내가 남습니다.

## 배포

`main`에 푸시되거나 6시간마다, 그리고 수동 실행 때 `.github/workflows/pages.yml`이 데이터를 받아 GitHub Pages에 올립니다.

처음 만든 모듈형 참고는 [AI빌더스랩 dashboard-reference](https://github.com/aihubos/dashboard-reference)입니다. 지금 화면은 그 구조를 쓰지 않고 채널·교육용으로 다시 만들었습니다.
