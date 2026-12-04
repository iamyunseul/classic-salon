# 클래식 살롱

영어 고전을 읽고, 단어와 인용문장을 저장하며 독자들과 생각을 나누는 앱입니다.

앱 코드는 [`classic-salon/`](classic-salon/) 폴더에 있습니다.

## 실행하기

맥에서는 `classic-salon` 폴더의 **클래식살롱 실행.command**를 더블클릭하세요.
사용하는 동안 자동으로 열린 터미널 창을 켜 두면 됩니다.

직접 실행하려면:

```sh
cd classic-salon
python3 server.py
```

브라우저에서 <https://classicsalonforbetterworld.netlify.app>로접속하세요.
`index.html`을 직접 열면 책 목록과 원문 불러오기가 동작하지 않습니다.

자세한 기능과 테스트 방법은 [앱 사용 안내](classic-salon/README.md)를 참고하세요.

사용자 기록은 각 브라우저에 저장됩니다. GitHub에 코드를 올리는 것만으로
웹사이트가 배포되거나 독서 기록이 동기화되지는 않습니다.
