"""Exercise the Android update UX with a local, simulated installer and network."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url = Path("dist/update-test/index.html").resolve().as_uri()
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox","--disable-gpu"])
    p = browser.new_page(viewport=dict(width=360, height=800), has_touch=True)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(5000)
    p.add_init_script("""
        window.checks=0;
        window.code=91;
        window.fetch=async (url)=>{
          if(!url.endsWith('/latest/download/update.json'))throw Error('wrong URL');
          checks++;
          if(window.offline)throw Error('offline');
          return new Response(JSON.stringify({version:code===1?'0.1.0':'0.15.'+(code-90),versionCode:code,
            size:23000000,sha256:'a'.repeat(64),date:'2026-12-23',notes:['Новые варианты дебютов','Улучшена анимация фигур']}));
        };
        window.downloads=0;
        window.testAndroidUpdates={
          progress: async()=>45,
          prepare: async()=>{
            downloads++;
            if(downloads===1)throw {code:'INVALID_APK'};
            await new Promise(resolve=>setTimeout(resolve,950));
          },
          install: async()=> 'permission'
        };
    """)
    def tap(txt):
        p.get_by_text(txt, exact=True).first.tap()
    def button(txt):
        p.get_by_label(txt, exact=True).first.tap()
    p.goto(url)
    button("Открыть меню")
    expect(p.get_by_text("Доступно обновление 0.15.1")).to_be_visible()
    if os.getenv("UI_CAPTURES"):
        p.screenshot(path="/tmp/home9.png")
    button("Скрыть до следующей версии")
    p.reload()
    expect(p.get_by_label("Есть обновление")).to_have_count(1)
    button("Открыть меню")
    expect(p.get_by_text("Доступно обновление 0.15.1")).to_have_count(0)
    assert p.evaluate("checks") == 0
    button("Настройки")
    tap("Обновления")
    expect(p.get_by_text("Доступна версия 0.15.1")).to_be_visible()
    if os.getenv("UI_CAPTURES"):
        p.screenshot(path="/tmp/updates9.png")
    p.evaluate("window.offline=true")
    tap("Проверить обновления")
    expect(p.get_by_text("Не удалось проверить",exact=False)).to_be_visible()
    p.evaluate("window.offline=false;window.code=92")
    tap("Проверить обновления")
    expect(p.get_by_text("Доступна версия 0.15.2")).to_be_visible()
    button("Назад")
    button("Назад")
    button("Открыть меню")
    tap("Доступно обновление 0.15.2")
    tap("Скачать обновление")
    expect(p.get_by_text("APK не прошёл",exact=False)).to_be_visible()
    tap("Скачать обновление")
    expect(p.get_by_text("Скачано 45%")).to_be_visible()
    expect(p.get_by_text("Разреши установку",exact=False)).to_be_visible()
    tap("Установить обновление")
    assert p.evaluate("downloads") == 2
    p.evaluate("window.code=1")
    tap("Проверить обновления")
    expect(p.get_by_text("Установлена последняя версия")).to_be_visible()
    button("Автоматическая проверка")
    p.wait_for_timeout(200)
    p.evaluate('localStorage.removeItem("easydebut.updates.v1")')
    p.reload()
    expect(p.get_by_text("Дебюты",exact=True)).to_be_visible()
    p.wait_for_timeout(200)
    assert p.evaluate("checks") == 0
    assert not errors, errors
    browser.close()
    print("OK · banner, dot, manual check, offline, retry, permission and opt-out")
