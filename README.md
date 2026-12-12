# 온게키 플레이북

[플레이북 열기](https://wise025.github.io/ongeki-playbook/)

다른 리듬게임을 즐기던 사람이 온게키를 시작할 때 필요한 내용을 정리한 한국어 가이드입니다. 판정과 점수부터 곡별 공략, 카드와 이벤트, 메인 스토리까지 관심 있는 주제부터 읽을 수 있습니다.

| 문서 | 다루는 내용 |
|---|---|
| [시스템 가이드](https://wise025.github.io/ongeki-playbook/system-guide/) | 판정 범위와 노트 배점, 탄막 피격, 설정 |
| [채보와 손배치](https://wise025.github.io/ongeki-playbook/chart-hands/) | 양쪽의 같은 색 버튼, 벽과 일반 노트의 복합 배치 |
| [무지개·극무지개](https://wise025.github.io/ongeki-playbook/rating/) | 레이팅 19와 21을 위한 기록 비교 |
| [탄막곡 공략](https://wise025.github.io/ongeki-playbook/barrage/) | 14·14+ LUNATIC 7곡의 구간별 공략과 가드 덱 |
| [카드와 덱](https://wise025.github.io/ongeki-playbook/card-deck/) | 결과창 점수의 차이, 덱 구성과 BP |
| [이벤트와 포인트](https://wise025.github.io/ongeki-playbook/events/) | 이벤트 진행 방식과 보상 효율 |
| [세계관과 캐릭터](https://wise025.github.io/ongeki-playbook/world/) | 학교와 유닛, 인물 검색 |
| [스토리 정리](https://wise025.github.io/ongeki-playbook/story/) | 메인 스토리 1~5장과 Memories의 결말을 포함한 요약 |

## 로컬에서 열기

별도 빌드 과정이 없는 HTML, CSS, JavaScript 사이트입니다. Python 3가 설치된 환경에서 아래 명령을 실행한 후 [로컬 홈](http://127.0.0.1:8080/)을 엽니다.

```sh
git clone https://github.com/Wise025/ongeki-playbook.git
cd ongeki-playbook
python -m http.server 8080 --bind 127.0.0.1
```

Windows에서는 마지막 명령의 `python` 대신 `py -3`을 사용할 수 있습니다. 서버는 Ctrl+C로 종료합니다. 외부 이미지는 인터넷 연결이 필요합니다.

## 유지보수

GitHub Pages는 `main` 브랜치의 루트에서 배포합니다. 각 문서 주소는 디렉터리 이름에 대응하며 배포 경로는 `/ongeki-playbook/`입니다. 문서별 파일과 검수 절차는 [AGENTS.md](AGENTS.md)에 정리했습니다.
