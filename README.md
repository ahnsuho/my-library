# 📚 나의 서재 - 배포 가이드

## 🚀 방법 1: Vercel 배포 (가장 쉬움, 무료)

### 사전 준비
- GitHub 계정 (https://github.com)
- Vercel 계정 (https://vercel.com — GitHub으로 로그인 가능)

### 단계별 진행

**1단계: GitHub에 코드 올리기**
```bash
# Git 설치 확인
git --version

# 프로젝트 폴더로 이동
cd my-library

# Git 저장소 초기화
git init
git add .
git commit -m "나의 서재 앱"

# GitHub에서 새 저장소(Repository) 생성 후
git remote add origin https://github.com/내아이디/my-library.git
git branch -M main
git push -u origin main
```

**2단계: Vercel에서 배포**
1. https://vercel.com 접속 → GitHub 계정으로 로그인
2. "Add New Project" 클릭
3. 방금 올린 `my-library` 저장소 선택
4. Framework Preset: **Vite** 선택
5. "Deploy" 클릭 → 약 1분 후 배포 완료!

**3단계: 배포된 주소 확인**
- `https://my-library-xxxxx.vercel.app` 같은 주소가 생성됩니다
- 원하는 도메인으로 변경도 가능합니다

---

## 🚀 방법 2: Netlify 배포 (드래그 앤 드롭, 무료)

**1단계: 로컬에서 빌드**
```bash
cd my-library
npm install
npm run build
```

**2단계: Netlify에 업로드**
1. https://app.netlify.com 접속
2. "Sites" 페이지 하단에 빌드된 `dist` 폴더를 **드래그 앤 드롭**
3. 즉시 배포 완료!

---

## 📱 모바일에서 앱처럼 사용하기 (PWA)

배포 후 모바일에서 앱처럼 설치할 수 있습니다.

### iPhone (Safari)
1. 배포된 URL을 Safari로 열기
2. 하단 공유 버튼(□↑) 탭
3. "홈 화면에 추가" 선택
4. "추가" 탭 → 홈 화면에 앱 아이콘이 생깁니다!

### Android (Chrome)
1. 배포된 URL을 Chrome으로 열기
2. 주소창 우측 메뉴(⋮) 탭
3. "홈 화면에 추가" 또는 "앱 설치" 선택
4. 홈 화면에서 일반 앱처럼 사용 가능!

---

## 💾 데이터 관리

- **저장 위치**: 브라우저의 localStorage에 저장됩니다
- **백업**: 앱 내 ⋯ 메뉴 → "백업 내보내기"로 JSON 파일 다운로드
- **복원**: "백업 가져오기"로 JSON 파일을 불러올 수 있습니다
- **주의**: 브라우저 데이터를 삭제하면 책 데이터도 삭제되므로, 정기적으로 백업을 권장합니다

---

## 🛠 로컬에서 개발/테스트

```bash
cd my-library
npm install       # 최초 1회: 패키지 설치
npm run dev       # 개발 서버 실행 (http://localhost:5173)
npm run build     # 배포용 빌드
npm run preview   # 빌드 결과 미리보기
```

---

## 📋 프로젝트 구조

```
my-library/
├── index.html          ← HTML 진입점 (PWA 메타태그 포함)
├── package.json        ← 프로젝트 설정
├── vite.config.js      ← Vite 빌드 설정
├── public/
│   ├── manifest.json   ← PWA 매니페스트
│   ├── sw.js           ← 서비스 워커 (오프라인 지원)
│   ├── icon-192.png    ← 앱 아이콘
│   └── icon-512.png    ← 앱 아이콘 (고해상도)
└── src/
    ├── main.jsx        ← React 진입점
    └── App.jsx         ← 메인 앱 컴포넌트
```
