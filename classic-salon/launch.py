#!/usr/bin/env python3
"""Start the local salon and open it in the default macOS browser."""
from pathlib import Path
import subprocess
import sys
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parent
APP_URL = "http://127.0.0.1:8765/"


def app_status(url=APP_URL):
    # Bypass configured proxies for this strictly local health check.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(url, timeout=1) as response:
            page = response.read(65536).decode("utf-8", errors="replace")
        return "salon" if '<title>클래식 살롱</title>' in page else "other"
    except urllib.error.HTTPError:
        return "other"
    except (urllib.error.URLError, OSError):
        return "offline"


def open_app():
    subprocess.run(["/usr/bin/open", APP_URL], check=True)


def main():
    print("클래식 살롱을 열고 있어요…", flush=True)
    status = app_status()
    if status == "salon":
        open_app()
        print("이미 실행 중인 클래식 살롱을 열었어요. 이 창은 닫아도 됩니다.")
        return 0
    if status == "other":
        print("다른 프로그램이 앱 주소를 사용 중이에요. 8765번 포트를 확인해 주세요.")
        return 1

    log_path = ROOT / ".cache" / "launcher.log"
    log_path.parent.mkdir(parents=True, exist_ok=True)
    server = None
    try:
        with log_path.open("a", encoding="utf-8") as log:
            server = subprocess.Popen([sys.executable, str(ROOT / "server.py")],
                                      cwd=ROOT, stdout=log, stderr=log)
            for _ in range(50):
                status = app_status()
                if status == "salon":
                    break
                if server.poll() is not None or status == "other":
                    raise RuntimeError("서버를 실행하지 못했어요.")
                time.sleep(0.1)
            else:
                raise RuntimeError("서버 준비 시간이 초과됐어요.")
            open_app()
            print("클래식 살롱이 열렸어요!", flush=True)
            print("앱을 사용하는 동안 이 터미널 창을 켜 두세요.", flush=True)
            print("종료하려면 이 창에서 Control + C를 누르세요.", flush=True)
            return server.wait()
    except KeyboardInterrupt:
        print("\n클래식 살롱 서버를 종료합니다.")
        return 0
    except (OSError, subprocess.SubprocessError, RuntimeError) as error:
        print(f"앱을 열지 못했어요: {error}")
        print(f"확인용 기록: {log_path}")
        return 1
    finally:
        if server is not None and server.poll() is None:
            server.terminate()
            try:
                server.wait(timeout=3)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()


if __name__ == "__main__":
    sys.exit(main())
