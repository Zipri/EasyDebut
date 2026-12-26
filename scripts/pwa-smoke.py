"""Run after npm run build:web. Exercise a first visit, offline restart, and upgrade."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright, expect


class Site(SimpleHTTPRequestHandler):
    offline = False

    def do_GET(self):
        if self.offline:
            self.send_error(503)
            return
        super().do_GET()

    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def exercise(engine, url, directory):
    webkit = engine.name == "webkit"
    browser = engine.launch(**({} if webkit else {
        "executable_path": os.getenv("CHROMIUM_PATH"),
        "args": ["--no-sandbox", "--disable-gpu"]
    }))
    ctx = browser.new_context(viewport=dict(width=390, height=844),
                              is_mobile=True, has_touch=True,
                              user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1" if webkit else None)
    errors = []
    ctx.on("weberror", lambda e: errors.append(str(e.error)))
    ctx.set_default_timeout(12000)
    ctx.add_init_script("""window.played=[];
      const proto=AudioBufferSourceNode.prototype, orig=proto.start;
      proto.start=function(...args){window.played.push(this.buffer.length); return orig.apply(this,args)};
    """)
    p = ctx.new_page()

    def offline(value):
        # WebKit's network emulation can abort navigations before worker dispatch.
        # Have the server reject every request instead. The HTTP cache is disabled.
        if webkit and directory:
            Site.offline=value
        else:
            ctx.set_offline(value)

    def tap(name):
        p.get_by_text(name, exact=True).first.tap()

    def button(name):
        p.get_by_label(name, exact=True).first.tap()

    def shot(name):
        if os.getenv("UI_CAPTURES"):
            p.screenshot(path="/tmp/"+engine.name+"-"+name+".png")

    p.goto(url)
    expect(p.get_by_text("Дебюты",exact=True)).to_be_visible()
    shot("home")
    button("Открыть меню")
    tap("Установить EasyDebut")
    expect(p.get_by_text("Готово к работе без интернета")).to_be_visible()
    expect(p.get_by_text("Скачать APK для Android")).to_be_visible()
    if webkit:
        expect(p.get_by_text("Установка на iPhone и iPad")).to_be_visible()
    shot("install")
    button("Назад")
    expect(p.get_by_text("Напоминания", exact=True)).to_have_count(0)
    tap("Звуки")
    tap("Ход")
    p.wait_for_function("window.played.length>0")
    button("Назад")
    button("Назад")
    button("Открыть меню")
    button("Скрыть предложение установки")
    button("Закрыть меню")
    tap("Чёрные")
    p.wait_for_function("navigator.serviceWorker.controller !== null")
    p.wait_for_timeout(300)
    offline(True)
    p.close()
    p=ctx.new_page()
    p.goto(url+"?offline=1")
    expect(p.get_by_text("Дебюты",exact=True)).to_be_visible()
    button("Открыть меню")
    expect(p.get_by_text("Установить EasyDebut",exact=True)).to_have_count(0)
    tap("Дебютные ловушки")
    expect(p.get_by_text("Лёгкая ·",exact=False).first).to_have_css("color","rgb(188, 241, 132)")
    expect(p.get_by_text("Средняя ·",exact=False).first).to_have_css("color","rgb(255, 202, 128)")
    tap("Мат в два хода")
    board = p.locator('svg[viewBox="0 0 400 400"]').first
    rect = board.bounding_box()
    for rank in [2,4]:
        p.touchscreen.tap(rect["x"]+rect["width"]*4.5/8,
                          rect["y"]+rect["height"]*(8.5-rank)/8)
    expect(p.get_by_text("Ловушка обезврежена!")).to_be_visible()
    p.wait_for_function("window.played.length>0")
    tap("Ловушки")
    button("К дебютам")
    tap("Итальянская партия")
    tap("Тихая игра · с c3")
    expect(p.get_by_text("Чёрные · Ход 1")).to_be_visible()
    p.wait_for_timeout(600)
    rect=board.bounding_box()
    x=rect["x"]+rect["width"]*3.5/8
    p.mouse.move(x,rect["y"]+rect["height"]*6.5/8)
    p.mouse.down()
    p.mouse.move(x,rect["y"]+rect["height"]*4.5/8,steps=12)
    p.mouse.up()
    expect(p.get_by_text("Чёрные · Ход 2")).to_be_visible()
    shot("board")
    offline(False)
    if directory:
        worker=directory/"sw.js"
        worker.write_text(worker.read_text().replace('const revision="','const revision="upgrade-'))
        p.evaluate("async()=>{const r=await navigator.serviceWorker.ready;await r.update()}")
        p.wait_for_function("async()=>!!(await navigator.serviceWorker.ready).waiting")
        expect(p.get_by_text("Чёрные · Ход 2")).to_be_visible()
        button("К вариантам")
        button("К дебютам")
        button("Открыть меню")
        with p.expect_navigation():
            tap("Обновить EasyDebut")
        p.wait_for_function("navigator.serviceWorker.controller !== null")
        offline(True)
        p.reload()
        button("Открыть меню")
        tap("Дебютные ловушки")
        tap("Мат в два хода")
        expect(p.get_by_text("Атака · Чёрные")).to_be_visible()
    assert not errors,errors
    offline(False)
    browser.close()
    print("OK",engine.name,"· installation, sound, offline launch, touch, drag, persistence",flush=True)


with TemporaryDirectory() as tmp,sync_playwright() as pw:
    engines=os.getenv("PWA_ENGINES","chromium").split(",")
    for name in engines:
        if os.getenv("PWA_URL"):
            exercise(getattr(pw,name),os.environ["PWA_URL"],None)
            continue
        site=Path(tmp)/name
        shutil.copytree("dist/web",site)
        with ThreadingHTTPServer(("127.0.0.1",0),partial(Site,directory=site)) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            try:
                exercise(getattr(pw,name),"http://127.0.0.1:%d/"%server.server_port,site)
            finally:
                server.shutdown()
