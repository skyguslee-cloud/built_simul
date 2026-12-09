# built_simul

집 한 채에서 시작해 작은 동네까지 지어 보는 3D 건설 시뮬레이션입니다. 브라우저에서 돌아가며, PC와 휴대폰 모두에서 쓸 수 있습니다.

## 실행 (이 PC)
설치할 것이 없습니다. PowerShell에서 아래 명령을 실행한 뒤 브라우저로 http://localhost:5173 을 엽니다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File C:\dev\built_simul\serve.ps1
```

- Three.js(3D 엔진)는 처음 열 때 인터넷(cdn.jsdelivr.net)에서 불러옵니다. 한 번 연 뒤에는 오프라인에서도 동작합니다.
- `index.html`을 파일로 바로 열면(file://) 동작하지 않습니다. 반드시 위 서버나 웹 호스팅으로 여세요.

## 바로 쓰기 (PC·휴대폰)
- GitHub Pages: **https://skyguslee-cloud.github.io/built_simul/**
- Vercel: **https://builtsimul-47lf.vercel.app/** (`main`에 올리면 자동으로 다시 배포)

휴대폰 브라우저로 열고 "홈 화면에 추가"를 하면 앱처럼 설치되고 오프라인으로도 쓸 수 있습니다.

사이트는 `gh-pages` 브랜치에서 배포됩니다. 고친 뒤에는 `main`을 올리고 `gh-pages`에도 반영하세요.

```powershell
git push origin main
git push origin main:gh-pages
```

## 데이터 저장과 옮기기
- 모든 데이터는 각 기기의 브라우저 저장소(IndexedDB)에만 저장됩니다.
- 메뉴 → 데이터 → **백업 내보내기**를 누르면 `built_simul_backup_YYYYMMDD.json` 파일이 만들어집니다.
- 다른 기기에서 **백업 가져오기**로 그 파일을 고르면 그대로 옮겨집니다. 이때 그 기기의 기존 데이터는 백업 내용으로 바뀝니다.

## 모드
1. **직접 만들기**: 열린 재료로 짓습니다. 평가 항목을 처음 충족할 때마다 실적이 쌓입니다.
2. **가이드**: "2층집", "창 많은 집"처럼 적으면 설계도와 단계별 시공 안내를 보여 줍니다.
3. **자유롭게 해 보기**: 모든 재료와 단계가 열려 있습니다. 실적은 쌓이지 않습니다.

## 단계
- 1단계 주택: 집 짓기와 인테리어 (16×16 격자)
- 2단계 작은 동네: 누적 실적 350부터 열립니다 (64×64 지도). 집과 1차 산업 시설, 우물, 길을 배치합니다.
- 3단계 마을(2차 산업), 4단계 도시(3차 산업): 다음 버전 예정

## 폴더 구조
- `js/data/`: 재료, 설계도, 가이드 데이터
- `js/engine/`: 3D 화면, 격자 모델, 블록·가구 모양, 무늬
- `js/sim/`: 주택·동네 평가, 실적과 개방
- `js/storage/`: 기기 저장, 백업
